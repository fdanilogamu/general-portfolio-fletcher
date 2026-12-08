import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { enrichWordWeb } from '../../assets/js/word-web-enrichment.mjs';
import { recommend } from '../../assets/js/word-web-ranking.mjs';
import { describeMatch } from '../../assets/js/word-web-explanations.mjs';

const root = new URL('../../', import.meta.url);
const read = name => JSON.parse(fs.readFileSync(new URL(name + '.json', root)));
const data = name => read('_data/' + name);
const records = data('playlists');
const titles = Object.fromEntries(records.map(row => [row.id, row.title]));
const raw = {
  terms: data('word_web_terms'), model: data('word_web_semantic'), editorial: data('word_web_editorial'),
  settings: data('word_web_settings'), explanations: data('word_web_explanations'),
  enrichment: data('word_web_enrichment'), artistEnrichment: data('word_web_artist_enrichment'),
  catalog: Object.fromEntries(records.map(row => [row.id, row.vibe])),
  recordMetadata: Object.fromEntries(records.map(row => [row.id,
    [row.title, row.artists ?? null, row.language ?? null, row.songs ?? null, row.hours ?? null, row.link ?? null]])),
};
const production = enrichWordWeb(raw);
const historical = read('playlist-review/word-web-enrichment/artist-comparison');
const observations = [
  ['A', ['Gentle', 'Eerie', 'Explosive'], { acceptedLead: ['Unhinged Hype'], weaker: ['Sway on the drop', 'Marshmallow Hype'] }],
  ['B', ['Heartbroken', 'Sexy', 'Tropical'], { expectedLead: ['Perreo despechoso'] }],
  ['C', ['Bouncy', 'Groovy', 'Theatrical'], { successful: ["Bumpin' Somethin'", 'Funky jams', 'Sway on the drop'] }],
  ['D', ['Chaotic', 'Heavy', 'Mischievous'], { expectedLead: ['Creatures', 'Evil Boy Playlist'], rejected: ['Sexy Hype Solle'] }],
  ['E', ['Confident', 'Mystical', 'Sensual'], { expected: ['Elven Party', 'Forest afterparty'], possible: ['Soda Monito'], relevantBelowLead: ['Lime Hype'] }],
  ['F', ['Anguished', 'Euphoric', 'Familiar'], { acceptableLead: ['Twenty tens'], expected: ['Heartwrenching shit', 'Camilo Yearn'], possible: ['Early 2k rock'], overemphasized: ['Emo', 'Pain songs'] }],
  ['G', ['Eerie', 'Gentle', 'Masculine', 'Reflective'], { expected: ['Rush Jams for Bois', 'Modern American Cowboy', 'Stifled Hype'], rejected: ['Fun poppy shit for boys', 'Sexy Mellow', 'Marshmallow Hype'] }],
  ['H', ['Guitar-driven', 'Nostalgic', 'Shimmering'], { expected: ['Jack jams'], possible: ['acousticky guitarry jams'], acceptable: ['Elven Party', 'Modern American Cowboy'], rejected: ['Early 2k Spanish'] }],
];
const encodedKey = query => [...query].sort().join('|');
const known = new Map(historical.comparisons.map(row => [encodedKey(row.query), row]));
const queries = new Map(historical.comparisons.map(row => [encodedKey(row.query), row.query]));
const additional = [
  ['Playful', 'Sexy', 'Mischievous'], ['Chaotic', 'Heavy'], ['Gentle', 'Reflective'],
  ['Acoustic', 'Tender', 'Intimate', 'Folk', 'Wistful', 'Warm', 'Gentle', 'Reflective', 'Yearning', 'Mellow'],
  ['Dark', 'Shimmering', 'Tense', 'Melodic', 'Bright', 'Reflective', 'Danceable', 'Warm', 'Eerie', 'Gentle', 'Chaotic', 'Dreamlike'],
  raw.terms.slice(0, -1).map(term => term.label),
];
for (const query of [...observations.map(([, query]) => query), ...additional]) queries.set(encodedKey(query), query);
assert([...queries.values()].every(query => query.length > 0 && query.length < raw.terms.length));
const allTerms = raw.terms.map(term => term.label);
const facets = Object.fromEntries(recommend(production, allTerms, records.length).map(row => [row.id, row.facets]));
const documents = records.map(({ id, vibe }) => {
  const documented = [];
  const inferred = [];
  for (const facet of facets[id]) {
    if (facet.source !== 'editorial' || facet.affinity < raw.settings.evidenceFloor) continue;
    const enrichment = production.activeEnrichment[id]?.[facet.label];
    const target = enrichment && enrichment.kind !== 'canonical' ? inferred : documented;
    const text = enrichment?.reason || facet.evidence;
    target.push({ term: facet.label, text, strength: facet.affinity });
  }
  return { id, vibe, documented, inferred };
});
const [python, modelDirectory] = process.argv.slice(2);
assert(python && modelDirectory, 'Provide the Python executable and local MiniLM directory.');
const input = { queries: [...queries.values()], terms: raw.terms, documents,
  hashes: { model: raw.model.modelSha256, tokenizer: raw.model.tokenizerSha256 } };
const inference = spawnSync(python, ['-B', fileURLToPath(new URL('investigate_word_web_joint.py', import.meta.url)), modelDirectory], {
  input: JSON.stringify(input), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
});
if (inference.status !== 0) throw new Error(inference.stderr || String(inference.error));
const encoded = JSON.parse(inference.stdout);
const standardize = values => {
  const mean = values.reduce((sum, x) => sum + x, 0) / values.length;
  const spread = Math.sqrt(values.reduce((sum, x) => sum + (x - mean) ** 2, 0) / values.length);
  return values.map(x => spread ? (x - mean) / spread : 0);
};
const comparisons = input.queries.map((query, index) => {
  const start = performance.now();
  const baseline = recommend(production, query, records.length);
  const productionMs = performance.now() - start;
  const expected = known.get(encodedKey(query));
  if (expected) assert.deepEqual(baseline.slice(0, 3).map(row => row.id), expected.artist.map(row => row.id));
  const byId = new Map(baseline.map(row => [row.id, row]));
  const original = records.map(row => byId.get(row.id).score);
  const standardized = standardize(original);
  const vectors = encoded.queries[index];
  const hybrid = (semantics, weight) => standardize(semantics).map((value, i) => {
    const blocked = query.some(term => raw.editorial.associations[records[i].id]?.[term]?.strength <= 0);
    const change = weight * (value - standardized[i]);
    return standardized[i] + (blocked ? Math.min(0, change) : change);
  });
  const scores = { production: original, ...vectors.scores,
    hybrid25: hybrid(vectors.scores.sentenceEnriched, 0.25),
    hybrid50: hybrid(vectors.scores.sentenceEnriched, 0.50),
    hybrid75: hybrid(vectors.scores.sentenceEnriched, 0.75),
    pairHybrid50: hybrid(vectors.scores.pairEnriched, 0.50),
    definitionsHybrid25: hybrid(vectors.scores.definitionsEnriched, 0.25),
    centeredHybrid25: hybrid(vectors.scores.centeredSentenceEnriched, 0.25),
  };
  const rankings = Object.fromEntries(Object.entries(scores).map(([name, values]) => [
    name, records.map(({ id }, i) => ({ id, score: values[i] }))
      .sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1))
      .map(row => ({ ...row, title: titles[row.id] })),
  ]));
  const observation = observations.find(([, words]) => encodedKey(words) === encodedKey(query));
  const assessment = observation && Object.fromEntries(Object.entries(rankings).map(([method, rows]) => [
    method, Object.fromEntries(Object.entries(observation[2]).map(([judgment, names]) => [
      judgment, Object.fromEntries(names.map(title => {
        const rank = rows.findIndex(row => row.title === title) + 1;
        assert(rank, title);
        return [title, rank];
      })),
    ])),
  ]));
  const explain = rows => rows.slice(0, 3).map(({ id }) => describeMatch(byId.get(id), production));
  const { scores: ignored, ...diagnostics } = vectors;
  return {
    query, case: observation?.[0], assessment, diagnostics: { ...diagnostics, productionMs },
    topTen: Object.fromEntries(Object.entries(rankings).map(([method, rows]) => [method, rows.slice(0, 10)])),
    baselineFacets: observation && Object.fromEntries(baseline.slice(0, 3).map(row => [titles[row.id], row.facets])),
    explanations: Object.fromEntries(['production', 'sentenceEnriched', 'hybrid50', 'pairHybrid50'].map(method => [method, explain(rankings[method])])),
  };
});
const output = new URL('playlist-review/word-web-whole-query/', root);
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(new URL('results.json', output), JSON.stringify({
  records: records.length, observations,
  inputs: Object.fromEntries(['playlists', 'word_web_terms', 'word_web_settings', 'word_web_semantic',
    'word_web_editorial', 'word_web_enrichment', 'word_web_artist_enrichment'].map(name => [
    name, createHash('sha256').update(fs.readFileSync(new URL(`_data/${name}.json`, root))).digest('hex'),
  ])),
  rankerSha256: encoded.rankerSha256, environment: encoded.environment,
  metrics: encoded.metrics, comparisons,
}, null, 2) + '\n');
console.log(`${comparisons.length} queries, ${records.length} candidates each`);
