import assert from 'node:assert/strict';
import fs from 'node:fs';
import { enrichWordWeb } from '../../assets/js/word-web-enrichment.mjs';
import { recommend } from '../../assets/js/word-web-ranking.mjs';

const root = new URL('../../', import.meta.url);
const finalSecondary = process.argv.includes('--secondary-final');
const secondary = finalSecondary || process.argv.includes('--secondary');
const output = new URL(secondary ? 'playlist-review/word-web-secondary-audit/' : 'playlist-review/word-web-richness-audit/', root);
const requestedBatch = process.argv.find(argument => /^--batch-00[234]$/.test(argument))?.slice(8);
const nextBatch = Boolean(requestedBatch) || secondary;
const batchPriority = finalSecondary ? 'Secondary batch 2' : secondary ? 'Secondary batch 1' :
  { '002': 'Next batch', '003': 'Catalogue follow-up', '004': 'Targeted control' }[requestedBatch] || 'First batch';
const read = path => JSON.parse(fs.readFileSync(new URL(path + '.json', root)));
const data = name => read('_data/' + name);
const rows = data('playlists');
const raw = {
  terms: data('word_web_terms'), model: data('word_web_semantic'), settings: data('word_web_settings'),
  editorial: data('word_web_editorial'), enrichment: data('word_web_enrichment'),
  artistEnrichment: data('word_web_artist_enrichment'),
  catalog: Object.fromEntries(rows.map(x => [x.id, x.vibe])),
  recordMetadata: Object.fromEntries(rows.map(x => [x.id, [x.title, x.artists ?? null,
    x.language ?? null, x.songs ?? null, x.hours ?? null, x.link ?? null]])),
};
const production = enrichWordWeb(raw);
const legacy = read('scripts/playlist/legacy');
const old = read('playlist-review/word-web-whole-query/results');
const latest = read('playlist-review/word-web-candidate-context/results');
const authorNotes = read(secondary ? 'playlist-review/word-web-secondary-audit/nominations' : 'playlist-review/word-web-richness-audit/nominations');
const key = query => [...query].sort().join('|');
const historical = new Map(old.comparisons.map(x => [key(x.query), x]));
const labels = raw.terms.map(x => x.label);
const family = new Map(raw.terms.map(x => [x.label, x.family || x.label]));
const all = new Map(recommend(production, labels, rows.length).map(x => [x.id, x.facets]));
assert.equal(rows.length, 167);
assert.equal(labels.length, 87);
assert.equal(latest.comparisons.length, 83);
if (!secondary) assert.equal(authorNotes.filter(x => x.priority === 'First batch').length, 5);
assert(authorNotes.every(note => rows.some(row => row.title === note.title)));

const queryRanks = latest.comparisons.map(query => {
  assert(query.query.length < labels.length);
  const ranks = recommend(production, query.query, rows.length);
  assert.deepEqual(ranks.slice(0, 3).map(x => x.id), query.topTen.production.slice(0, 3).map(x => x.id));
  return new Map(ranks.map((x, i) => [x.id, i + 1]));
});
const editorialKind = (id, term) => production.activeEnrichment[id]?.[term]?.kind;
const tally = (id, comparisons, method) => {
  const found = comparisons.map(x => x.topTen[method].findIndex(y => y.id === id) + 1);
  return { top3: found.filter(rank => rank && rank <= 3).length,
    top10: found.filter(Boolean).length };
};
const evidenceKind = (id, facet) => {
  if (facet.source !== 'editorial') return facet.source;
  return editorialKind(id, facet.label) || 'editorial';
};
const currentStatus = (id, source, term) => {
  const candidate = production.activeEnrichment[id]?.[term];
  if (source === 'first pass' && candidate === raw.enrichment.profiles[id]?.associations[term]) return 'effective';
  if (source === 'artist pass') {
    const artist = raw.artistEnrichment.profiles[id]?.associations[term];
    if (candidate === artist) return 'effective';
    if (production.artistEvidence[id]?.[term] === artist) return 'explanation evidence only';
  }
  return source === 'editorial' ? 'editorial precedence' : 'archived proposal; no scoring increase';
};
const audit = rows.map(row => {
  const { id } = row;
  const facets = [...all.get(id)].sort((a, b) => b.affinity - a.affinity);
  const supported = facets.filter(x => x.affinity >= raw.settings.evidenceFloor);
  const documented = supported.filter(f => ['editorial', 'canonical'].includes(evidenceKind(id, f)));
  const model = supported.filter(f => f.source === 'model');
  const inferred = supported.filter(f => ['artist', 'contextual'].includes(evidenceKind(id, f)));
  const sums = new Map();
  for (const facet of supported) sums.set(family.get(facet.label),
    Math.max(sums.get(family.get(facet.label)) || 0, facet.affinity));
  const masses = [...sums.values()].sort((a, b) => b - a);
  const total = masses.reduce((a, b) => a + b, 0);
  const topTwoShare = total ? masses.slice(0, 2).reduce((a, b) => a + b, 0) / total : null;
  const associations = [
    ['editorial', raw.editorial.associations[id]],
    ['first pass', raw.enrichment.profiles[id]?.associations],
    ['artist pass', raw.artistEnrichment.profiles[id]?.associations],
  ].flatMap(([source, entries]) => Object.entries(entries || {}).map(([term, entry]) => ({
    term, layer: source, status: currentStatus(id, source, term), ...entry,
  })));
  const evidenceUnits = entries => new Set(entries.map(f => {
    const item = production.activeEnrichment[id]?.[f.label];
    return item && item.kind !== 'canonical' ? item.reason : f.evidence;
  }).filter(Boolean)).size;
  const canonicalUnits = evidenceUnits(documented);
  const inferredUnits = evidenceUnits(inferred);
  const context = raw.artistEnrichment.profiles[id];
  const reading = documented.length ?
    (canonicalUnits > 1 ? 'multiple description excerpts support selected facets' : 'documented facets share one excerpt') :
    inferred.length ? 'qualifying non-model traits mainly attributed to inference' : 'no qualifying documented or inferred traits';
  const ranks = queryRanks.map(query => query.get(id));
  const relevant = latest.comparisons.flatMap(q => {
    const judgments = q.assessment?.production || {};
    const roles = Object.entries(judgments).filter(([, set]) => Object.hasOwn(set, row.title)).map(([role]) => role);
    if (!roles.length) return [];
    const namedRanks = (test, methods) => Object.fromEntries(methods.map(method => [
      method, Object.values(test.assessment[method]).find(group => row.title in group)?.[row.title],
    ]));
    return [{ case: q.case, query: q.query, roles,
      prior: namedRanks(historical.get(key(q.query)), ['production', 'sentenceEnriched', 'hybrid50', 'pairHybrid50']),
      current: namedRanks(q, ['production', 'evidenceContrast', 'labelsCanonical', 'labelsEditorial',
        'definitionsEnriched', 'symmetricCross', 'combined']) }];
  });
  const legacyHeader = legacy.find(entry => entry.spotify_id && entry.spotify_id === row.spotify_id)?.snapshot ?? null;
  return {
    ...row, legacyHeader,
    richness: { documented: documented.length, inferred: inferred.length, modelOnly: model.length,
      families: masses.length, reading },
    concentration: { topTwoShare, strongest: facets.slice(0, 5).map(({ label, affinity }) => ({ label, affinity })) },
    specificity: { canonicalUnits, inferredUnits, caveat: 'Excerpts are evidence units; counts do not establish co-occurrence.' },
    curatorialComplexity: { scope: context.scope, roster: context.shape, note: context.assessment },
    visibility: { production: { top3: ranks.filter(n => n <= 3).length, top10: ranks.filter(n => n <= 10).length,
      best: Math.min(...ranks) }, wholeHybrid: tally(id, old.comparisons, 'hybrid50'),
    contextCross: tally(id, latest.comparisons, 'symmetricCross'),
    candidateCombined: tally(id, latest.comparisons, 'combined'), judged: relevant },
    facets: facets.map(f => ({ ...f, kind: evidenceKind(id, f) })),
    associations, unscoredFirstPass: raw.enrichment.profiles[id]?.unresolved || [],
    nomination: authorNotes.find(x => x.title === row.title) || null,
  };
});
const count = fn => audit.filter(fn).length;
const summary = {
  total: audit.length, vocabulary: labels.length,
  withArtists: count(x => x.artists), withTrackCount: count(x => Number.isFinite(x.songs)),
  withDuration: count(x => Number.isFinite(x.hours)), withLegacyHeader: count(x => x.legacyHeader),
  withQualifyingDocumented: count(x => x.richness.documented),
  withQualifyingInferred: count(x => x.richness.inferred),
  noQualifyingFacet: count(x => !x.richness.families),
  oneOrTwoFamilies: count(x => x.richness.families > 0 && x.richness.families <= 2),
  concentrated: count(x => x.concentration.topTwoShare >= 0.6),
  withoutDocumentedButInferred: count(x => !x.richness.documented && x.richness.inferred),
  noProductionTop10: count(x => !x.visibility.production.top10),
  noProductionTop3: count(x => !x.visibility.production.top3),
  lowVisibilityInAllFour: count(x => ['production', 'wholeHybrid', 'contextCross', 'candidateCombined']
    .every(method => !x.visibility[method].top10)),
};
if (!nextBatch) fs.writeFileSync(new URL('catalogue.json', output), JSON.stringify({ summary, playlists: audit }, null, 2) + '\n');

const tableCell = text => String(text ?? '—').replaceAll('|', '\\|').replace(/\s*\n\s*/g, ' ');
const table = (head, entries) => [head, head.map(() => '---'), ...entries].map(row =>
  '| ' + row.map(tableCell).join(' | ') + ' |').join('\n');
const catalogue = [
  '# Catalogue-wide diagnostic audit', '',
  'Each row covers one public exhibition playlist. Counts track the current scoring evidence. They describe representation and retrieval behavior; consultation determines whether a real musical gap exists.', '',
  '**D / I / M** counts vocabulary terms at or above the 0.44 production evidence floor supported by canonical/editorial entries, attributed inference, or the model alone. **Units** are reusable evidence excerpts or reasons, not verified musical interactions. **Top two** is the share of qualifying family mass captured by the two strongest families. **Visibility** counts query selections with an appearance in ranks 1–3 / 1–10.', '',
  'The full JSON companion includes canonical records, all 87 effective facets and their provenance, source-level associations, ranked judgment evidence and author notes.', '',
  table(['Playlist', 'Stable ID', 'Branch / group', 'D / I / M', 'Units D / I', 'Families / top two', 'Curatorial scope and roster', 'Production (83)', 'Whole hybrid (69)', 'Context cross (83)', 'Combined (83)', 'Review'],
    audit.map(x => [x.title, x.id, x.branch + ' / ' + x.group,
      [x.richness.documented, x.richness.inferred, x.richness.modelOnly].join(' / '),
      [x.specificity.canonicalUnits, x.specificity.inferredUnits].join(' / '),
      x.richness.families + ' / ' + (x.concentration.topTwoShare === null ? '—' : Math.round(x.concentration.topTwoShare * 100) + '%'),
      x.curatorialComplexity.scope + ' / ' + x.curatorialComplexity.roster,
      ...['production', 'wholeHybrid', 'contextCross', 'candidateCombined'].map(m => x.visibility[m].top3 + ' / ' + x.visibility[m].top10),
      x.nomination?.priority || x.richness.reading])), '',
].join('\n');
if (!nextBatch) fs.writeFileSync(new URL('catalogue.md', output), catalogue);

const nominationReport = ['# Prioritized review inventory', '',
  'Ordered by curatorial evidence, significance of the missing relationship, and the chance that a conversation can resolve it.', ''];
const packageReport = [finalSecondary ? '# Secondary review — final six playlist dossiers' :
  secondary ? '# Secondary review — first six playlist dossiers' :
  nextBatch ? `# Batch ${requestedBatch} playlist dossiers` : '# First five playlist dossiers', '',
  'For Fletcher and George 82. Review questions describe uncertainties. The descriptions are verbatim and association strengths are internal retrieval values.', ''];
let dossierIndex = 0;
for (const [index, note] of authorNotes.entries()) {
  const x = audit.find(row => row.title === note.title);
  const heading = `## ${index + 1}. ${x.title}`;
  nominationReport.push(heading, '', `**${note.priority}** · \`${x.id}\``, '', note.gap, '', `**Basis.** ${note.basis}`,
    '', `**Why it matters.** ${note.significance}`, '',
    `**Audit evidence.** ${x.richness.documented} documented/editorial, ${x.richness.inferred} inferred and ${x.richness.modelOnly} model-only qualifying facets. Production top ten in ${x.visibility.production.top10} of 83 selections. Two-order cross-encoder top ten in ${x.visibility.contextCross.top10} of 83.`,
    '', ...x.visibility.judged.map(q => `Case ${q.case} (${q.roles.join(', ')}), production #${q.current.production}, contextual cross #${q.current.symmetricCross}.`),
    ...(note.archive ? [note.archive] : []), '', ...note.questions.map(q => '- ' + q), '');
  if (note.priority !== batchPriority) continue;
  packageReport.push(`## ${++dossierIndex}. ${x.title}`, '', `\`${x.id}\` · ${x.branch} / ${x.group}`, '', '> ' + x.vibe, '',
    `**Representative artists.** ${x.artists ?? 'Unavailable'}`, '',
    `**Canonical metadata.** ${x.language ?? 'Language unavailable'} · ${x.songs ?? 'Track count unavailable'}${x.songs != null ? ' tracks' : ''} · ${x.hours == null ? 'Duration unavailable' : x.hours + ' hours'}${x.link ? ` · [Spotify playlist](${x.link})` : ' · Individual Spotify link unavailable'}.`, '',
    note.archive ? `${note.archive} [Archived header](../../${note.archiveFile}).` : 'Track titles are unavailable in the exhibition data. The representative artist field supplies context for review.', '',
    '### Existing evidence', '',
    table(['Term', 'Layer and status', 'Affinity', 'Supporting evidence'], x.associations.map(a => [
      a.term, [a.layer, a.kind, a.review, a.confidence, a.status].filter(Boolean).join(' · '),
      a.strength, [a.evidence, a.reason, a.artists?.join(', '), ...(Array.isArray(a.source) ? a.source : [])].filter(Boolean).join(' — '),
    ])), '',
    'The model-only values below are the five strongest such affinities with their highest-scoring canonical passages. Their presence does not establish the musical trait.', '',
    table(['Term', 'Model affinity', 'Best canonical passage'], x.facets.filter(f => f.source === 'model').slice(0, 5)
      .map(f => [f.label, f.affinity.toFixed(3), f.evidence || '—'])), '',
    '### Retrieval and questions', '',
    `Production top three / top ten across 83 selections: **${x.visibility.production.top3} / ${x.visibility.production.top10}**. Enriched two-order cross-encoder: **${x.visibility.contextCross.top3} / ${x.visibility.contextCross.top10}**.`, '');
  for (const q of x.visibility.judged) packageReport.push(
    `**Case ${q.case} · ${q.query.join(' + ')}**. Curator judgment: ${q.roles.join(', ')}.`, '',
    table(['Production', 'Whole-query hybrid 50', 'Compatibility contrast', 'Cross canonical', 'Cross documented', 'Cross definitions', 'Two-order cross', 'Combined'],
      [[q.current.production, q.prior.hybrid50, q.current.evidenceContrast, q.current.labelsCanonical,
        q.current.labelsEditorial, q.current.definitionsEnriched, q.current.symmetricCross, q.current.combined]]), '');
  if ((secondary || ['003', '004'].includes(requestedBatch)) && !x.visibility.judged.length) {
    const best = x.visibility.production.best;
    const exampleIndex = queryRanks.findIndex(ranks => ranks.get(x.id) === best);
    packageReport.push(`**Exploratory retrieval.** Best observed production rank was ${best} for ${latest.comparisons[exampleIndex].query.join(' + ')}. No curator relevance judgment is recorded for this playlist in the suite. The rank is a visibility observation.`, '');
  }
  packageReport.push(note.gap, '', `**Status.** ${note.basis}`, '', ...note.questions.map(q => '- ' + q), '');
}
if (!nextBatch) fs.writeFileSync(new URL('priorities.md', output), nominationReport.join('\n'));
assert.equal(dossierIndex, secondary ? 6 : requestedBatch === '004' ? 4 : 5);
fs.writeFileSync(new URL(finalSecondary ? 'batch-02.md' : secondary ? 'batch-01.md' : `batch-${requestedBatch || '001'}.md`, output), packageReport.join('\n'));
if (!nextBatch) console.log(JSON.stringify(summary, null, 2));
