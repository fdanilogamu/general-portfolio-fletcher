import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { enrichWordWeb } from '../../assets/js/word-web-enrichment.mjs';
import { recommend } from '../../assets/js/word-web-ranking.mjs';
import { describeMatch } from '../../assets/js/word-web-explanations.mjs';

const root = new URL('../../', import.meta.url);
const read = name => JSON.parse(fs.readFileSync(new URL(name + '.json', root)));
const get = name => read('_data/' + name);
const rows = get('playlists');
const previous = read('playlist-review/word-web-whole-query/results');
const names = Object.fromEntries(rows.map(row => [row.id, row.title]));
const raw = {
  terms: get('word_web_terms'), model: get('word_web_semantic'), settings: get('word_web_settings'),
  editorial: get('word_web_editorial'), enrichment: get('word_web_enrichment'),
  artistEnrichment: get('word_web_artist_enrichment'), explanations: get('word_web_explanations'),
  catalog: Object.fromEntries(rows.map(row => [row.id, row.vibe])),
  recordMetadata: Object.fromEntries(rows.map(row => [row.id,
    [row.title, row.artists ?? null, row.language ?? null, row.songs ?? null, row.hours ?? null, row.link ?? null]])),
};
const production = enrichWordWeb(raw);
const families = Object.fromEntries(raw.terms.map(term => [term.label, term.family || term.label]));
const key = query => [...query].sort().join('|');
const heldOut = [
  ['Intimate'], ['Distorted'], ['Warm', 'Reflective'], ['Heavy', 'Tender'],
  ['Wistful', 'Gentle', 'Acoustic', 'Folk'], ['Bright', 'Anguished', 'Catchy'],
  ['Mischievous', 'Flirty'], ['Mischievous', 'Eerie'], ['Mischievous', 'Eerie', 'Gritty'],
  ['Mischievous', 'Eerie', 'Gritty', 'Bass-driven'],
  ['Mischievous', 'Flirty', 'Sensual', 'Groovy'],
  ['Shimmering', 'Danceable', 'Tropical', 'Warm', 'Electronic', 'Mellow', 'Melodic'],
  ['Gentle', 'Heavy', 'Reflective', 'Confident', 'Acoustic', 'Funky', 'Tense', 'Hopeful', 'Familiar'],
  ['Reflective', 'Folk', 'Dark', 'Sad', 'Warm', 'Nostalgic', 'Dreamlike', 'Intimate', 'Driving', 'Smooth', 'Eerie', 'Lonely'],
].map(query => ({ query, heldOut: true }));
const queryRows = [...previous.comparisons.map(({ query, case: name }) => ({ query, ...(name ? { case: name } : {}) })), ...heldOut]
  .map(item => ({ ...item, query: Object.keys(families).filter(term => item.query.includes(term)) }));
assert.equal(new Set(queryRows.map(item => key(item.query))).size, queryRows.length);
assert(queryRows.every(item => item.query.length && item.query.length < raw.terms.length));
assert.equal(rows.length, 167);
assert.equal(raw.terms.length, 87);

function evidence(id, facet) {
  const entry = production.activeEnrichment[id]?.[facet.label] || production.artistEvidence[id]?.[facet.label];
  if (entry && entry.kind !== 'canonical') return { kind: entry.kind, text: entry.reason };
  if (facet.source !== 'editorial' || facet.affinity < raw.settings.evidenceFloor || !facet.evidence) return null;
  return { kind: 'documented', text: facet.evidence };
}
const profiles = recommend(production, Object.keys(families), rows.length);
const documentRows = rows.map(row => {
  const facets = profiles.find(item => item.id === row.id).facets;
  const all = facets.flatMap(facet => {
    const item = evidence(row.id, facet);
    return item ? [{ ...item, label: facet.label, affinity: facet.affinity }] : [];
  }).sort((a, b) => b.affinity - a.affinity);
  const group = items => [...new Set(items.map(item => item.text))].slice(0, 6).map(text => ({
    text,
    terms: items.filter(item => item.text === text).map(item => item.label).join(', '),
  }));
  return { id: row.id, vibe: row.vibe,
    documented: group(all.filter(item => item.kind === 'documented')),
    inferred: group(all.filter(item => item.kind !== 'documented')) };
});
const request = { records: documentRows, queries: queryRows,
  definitions: Object.fromEntries(raw.terms.map(term => [term.label, term.meaning])) };
const [mode, requestPath, crossPath] = process.argv.slice(2);
assert(['prepare', 'report'].includes(mode) && requestPath);
const serialized = JSON.stringify(request);
if (mode === 'prepare') {
  fs.writeFileSync(requestPath, serialized);
  process.exit(0);
}
const cross = JSON.parse(fs.readFileSync(crossPath, 'utf8'));
assert.equal(cross.requestSha256, createHash('sha256').update(serialized).digest('hex'));
assert.deepEqual(cross.records, rows.map(row => row.id));
assert.deepEqual(cross.queries, queryRows.map(item => item.query));

const split = text => text.match(/[^.!?]+[.!?]?/g)?.map(x => x.trim().toLowerCase()) || [];
function compatibility(id, facets) {
  let pairTotal = 0;
  let contribution = 0;
  const links = [];
  const good = facets.filter(facet => facet.affinity >= raw.settings.evidenceFloor);
  const passages = split(raw.catalog[id]);
  const available = Object.fromEntries(good.map(facet => [facet.label, evidence(id, facet)]));
  for (const [index, a] of facets.entries()) {
    for (const b of facets.slice(index + 1)) {
      if (families[a.label] === families[b.label]) continue;
      const pairWeight = a.weight * b.weight;
      pairTotal += pairWeight;
      const left = available[a.label];
      const right = available[b.label];
      if (!left || !right) continue;
      const documented = left.kind === 'documented' && right.kind === 'documented';
      const sameText = left.text === right.text;
      const inPassage = documented && passages.some(passage => [left.text, right.text].every(text =>
        split(text).some(piece => piece.length > 12 && passage.includes(piece))));
      const relation = inPassage ? 'shared canonical passage' :
        documented ? 'separate documented evidence' :
          sameText ? 'shared inference' : 'separate document and inference or separate inferences';
      const factor = inPassage ? 1 : documented ? 0.45 : sameText ? 0.45 : 0.25;
      const value = factor * Math.min(a.affinity, b.affinity) * pairWeight;
      contribution += value;
      links.push({ terms: [a.label, b.label], relation, value, evidence: [left, right] });
    }
  }
  const strongest = Math.max(...facets.map(item => item.affinity), 0);
  const dominantFamilies = new Set(facets.filter(item => item.affinity === strongest).map(item => families[item.label]));
  const next = Math.max(...facets.filter(item => !dominantFamilies.has(families[item.label])).map(item => item.affinity), 0);
  return {
    corroboration: pairTotal ? contribution / pairTotal : 0,
    isolation: pairTotal ? Math.max(0, strongest - 0.55) * Math.max(0, 1 - next / 0.44) : 0,
    links: links.sort((a, b) => b.value - a.value).slice(0, 4),
  };
}
const rank = scores => rows.map(({ id }, i) => ({ id, title: names[id], score: scores[i] }))
  .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
const percentiles = scores => {
  const order = scores.map((score, i) => [score, i]).sort((a, b) => a[0] - b[0]);
  const out = [];
  for (let i = 0; i < order.length;) {
    let end = i + 1;
    while (end < order.length && order[i][0] === order[end][0]) end++;
    const value = (i + end - 1) / (order.length - 1) - 1;
    for (const [, index] of order.slice(i, end)) out[index] = value;
    i = end;
  }
  return out;
};
const observations = new Map(previous.observations.map(([name, , judgments]) => [name, judgments]));
const comparisons = queryRows.map((item, index) => {
  const { query } = item;
  const started = performance.now();
  const baseline = recommend(production, query, rows.length);
  const known = previous.comparisons[index];
  if (known) assert.deepEqual(baseline.slice(0, 3).map(row => row.id), known.topTen.production.slice(0, 3).map(row => row.id));
  const candidates = new Map(baseline.map(row => [row.id, row]));
  const base = rows.map(row => candidates.get(row.id).score);
  const baseMs = performance.now() - started;
  const blocked = rows.map(row => query.some(label => raw.editorial.associations[row.id]?.[label]?.strength <= 0));
  const compatibilityStart = performance.now();
  const details = rows.map(row => compatibility(row.id, candidates.get(row.id).facets));
  const evidenceMs = performance.now() - compatibilityStart;
  const gated = (amount, i) => blocked[i] ? Math.min(amount, 0) : amount;
  const blendEvidence = (weight, discount) => details.map((d, i) =>
    base[i] + gated(weight * (d.corroboration - discount * d.isolation), i));
  const crossMethods = cross.results[index];
  const model = Object.fromEntries(Object.entries(crossMethods).map(([name, value]) => [name, value.scores]));
  const forward = percentiles(model.labelsEnriched);
  const reverse = percentiles(model.reverseLabels);
  const crossSignal = forward.map((value, i) => (value + reverse[i]) / 2);
  const bounded = (baseScores, weight) => baseScores.map((score, i) => score + gated(weight * crossSignal[i], i));
  const scores = {
    production: base, evidence08: blendEvidence(0.08, 0), evidence16: blendEvidence(0.16, 0),
    evidenceContrast: blendEvidence(0.16, 1), ...model, symmetricCross: crossSignal,
    hybrid04: bounded(base, 0.04), hybrid08: bounded(base, 0.08),
    combined: bounded(blendEvidence(0.08, 0.5), 0.04),
  };
  const rankings = Object.fromEntries(Object.entries(scores).map(([name, values]) => [name, rank(values)]));
  const judged = observations.get(item.case);
  const assessment = judged && Object.fromEntries(Object.entries(rankings).map(([method, ordered]) => [
    method, Object.fromEntries(Object.entries(judged).map(([judgment, titles]) => [judgment,
      Object.fromEntries(titles.map(title => [title, ordered.findIndex(row => row.title === title) + 1]))])),
  ]));
  const topTen = Object.fromEntries(Object.entries(rankings).map(([name, ordered]) => [name, ordered.slice(0, 10)]));
  const include = new Set(['production', 'evidenceContrast', 'symmetricCross', 'hybrid04', 'combined']
    .flatMap(method => rankings[method].slice(0, 3).map(row => row.id)));
  if (judged) for (const title of Object.values(judged).flat()) include.add(rows.find(row => row.title === title).id);
  const decomposition = [...include].map(id => {
    const i = rows.findIndex(row => row.id === id);
    return { id, title: names[id], production: base[i], productionRank: baseline.findIndex(row => row.id === id) + 1,
      crossLogit: model.labelsEnriched[i], crossSignal: crossSignal[i], blocked: blocked[i], ...details[i],
      explanation: describeMatch(candidates.get(id), production) };
  });
  return { ...item, topTen, assessment, decomposition, baseMs, evidenceMs,
    crossTelemetry: Object.fromEntries(Object.entries(crossMethods).map(([name, { scores: ignored, ...rest }]) => [name, rest])) };
});
const folder = new URL('playlist-review/word-web-candidate-context/', root);
fs.mkdirSync(folder, { recursive: true });
const hashes = Object.fromEntries([
  'assets/js/word-web-ranking.mjs', 'assets/js/word-web-enrichment.mjs', '_data/playlists.json',
  '_data/word_web_terms.json', '_data/word_web_semantic.json', '_data/word_web_settings.json',
  '_data/word_web_editorial.json', '_data/word_web_enrichment.json', '_data/word_web_artist_enrichment.json',
].map(path => [path, createHash('sha256').update(fs.readFileSync(new URL(path, root))).digest('hex')]));
const { results: ignoredResults, queries: ignoredQueries, records: ignoredRecords, ...runtime } = cross;
const bands = [[1, 1], [2, 2], [3, 3], [4, 5], [6, 10], [11, 86]];
const changedMembership = (list, variant, reference = 'production') => list.filter(row =>
  row.topTen[variant].slice(0, 3).some(candidate =>
    !row.topTen[reference].slice(0, 3).some(prior => prior.id === candidate.id))).length;
const commonMethods = Object.keys(comparisons[0].topTen).filter(name => comparisons.every(row => row.topTen[name]));
const counts = list => Object.fromEntries(commonMethods.map(method => {
  const appearances = {};
  const topLengths = list.flatMap(row => row.topTen[method].slice(0, 3)).map(({ id, title }) => {
    appearances[title] = (appearances[title] || 0) + 1;
    return raw.catalog[id].length;
  });
  return [method, { changed: changedMembership(list, method),
    meanDescriptionLength: topLengths.reduce((sum, value) => sum + value, 0) / topLengths.length,
    frequent: Object.entries(appearances).sort((a, b) => b[1] - a[1]).slice(0, 5) }];
}));
const diagnostics = {
  historical: counts(comparisons.filter(row => !row.heldOut)),
  heldOut: counts(comparisons.filter(row => row.heldOut)),
  cardinality: bands.map(([min, max]) => {
    const list = comparisons.filter(row => row.query.length >= min && row.query.length <= max);
    return { min, max, queries: list.length, evidence: changedMembership(list, 'evidenceContrast'),
      cross: changedMembership(list, 'symmetricCross'), combined: changedMembership(list, 'combined'),
      orderSensitivity: changedMembership(list, 'reverseLabels', 'labelsEnriched') };
  }),
  evidenceOrderSensitivity: changedMembership(comparisons.filter(row => row.topTen.reverseEvidence),
    'reverseEvidence', 'labelsEnriched'),
  shortEvidenceSensitivity: changedMembership(comparisons.filter(row => row.topTen.shortEvidence),
    'shortEvidence', 'labelsEnriched'),
  productionShortlists: [10, 30, 50].map(limit => ({
    limit,
    excluded: comparisons.flatMap(row => Object.entries(row.assessment?.production || {})
      .filter(([kind]) => ['expected', 'expectedLead', 'acceptedLead', 'acceptableLead', 'successful',
        'acceptable', 'relevantBelowLead', 'possible'].includes(kind))
      .flatMap(([judgment, candidates]) => Object.entries(candidates).filter(([, rank]) => rank > limit)
        .map(([title, rank]) => ({ case: row.case, judgment, title, rank })))),
  })),
};
fs.writeFileSync(new URL('results.json', folder), JSON.stringify({
  runtime, hashes, observations: previous.observations, count: comparisons.length,
  records: rows.length, diagnostics, comparisons,
}, null, 2) + '\n');
console.log(`${comparisons.length} selections, ${rows.length} candidates each`);
