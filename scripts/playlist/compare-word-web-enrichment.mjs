import fs from 'node:fs';
import assert from 'node:assert/strict';
import { recommend } from '../../assets/js/word-web-ranking.mjs';
import { enrichWordWeb } from '../../assets/js/word-web-enrichment.mjs';
import { describeMatch } from '../../assets/js/word-web-explanations.mjs';

const read = name => JSON.parse(fs.readFileSync(new URL(`../../_data/${name}.json`, import.meta.url)));
const records = read('playlists');
const byId = Object.fromEntries(records.map(row => [row.id, row]));
const before = {
  terms: read('word_web_terms'), model: read('word_web_semantic'), editorial: read('word_web_editorial'),
  settings: read('word_web_settings'), explanations: read('word_web_explanations'),
  enrichment: read('word_web_enrichment'),
  catalog: Object.fromEntries(records.map(r => [r.id, r.vibe])),
  recordMetadata: Object.fromEntries(records.map(r =>
    [r.id, [r.title, r.artists ?? null, r.language ?? null, r.songs ?? null, r.hours ?? null, r.link ?? null]])),
};
const after = enrichWordWeb(before);
const historical = JSON.parse(fs.readFileSync(new URL('../../playlist-review/word-web-investigation/forensics.json', import.meta.url)));
const queries = [
  ...historical.comparisons.map(row => row.query).filter(query => query.length < before.terms.length),
  ['Heartbroken', 'Sexy', 'Tropical'],
  ['Acoustic', 'Mellow'], ['Folk', 'Acoustic', 'Mellow', 'Warm', 'Driving', 'Reflective'],
  ['Tropical', 'Reggaetón', 'Danceable', 'Warm', 'Heartbroken', 'Groovy', 'Relaxed', 'Reflective'],
];
const count = (items, key) => items.reduce((out, item) => {
  const name = key(item);
  out[name] = (out[name] || 0) + 1;
  return out;
}, {});
const proposals = Object.values(before.enrichment.profiles).flatMap(profile => Object.values(profile.associations));
const applied = Object.values(after.activeEnrichment).flatMap(entries => Object.values(entries));
assert.equal(applied.length, proposals.length);
const comparisons = queries.map(query => {
  const original = recommend(before, query, records.length);
  const enriched = recommend(after, query, records.length);
  const baselineById = new Map(original.map((row, index) => [row.id, { ...row, rank: index + 1 }]));
  const top = ranks => ranks.slice(0, 3).map(({ id, score, facets }) => ({
    id, title: byId[id].title, score, affinities: Object.fromEntries(facets.map(f => [f.label, f.affinity])),
  }));
  const priorTop = top(original);
  const enrichedTop = top(enriched);
  return {
    query, previous: priorTop, enriched: enrichedTop,
    membershipChanged: priorTop.some(row => !enrichedTop.some(other => row.id === other.id)),
    orderChanged: priorTop.some((row, i) => row.id !== enrichedTop[i].id),
    changes: enriched.slice(0, 3).map((row, index) => ({
      id: row.id, title: byId[row.id].title, beforeRank: baselineById.get(row.id).rank, afterRank: index + 1,
      scoreDelta: row.score - baselineById.get(row.id).score,
      additions: row.facets.filter(f => after.activeEnrichment[row.id]?.[f.label]).map(f => ({
        term: f.label, before: baselineById.get(row.id).facets.find(old => old.label === f.label).affinity,
        after: f.affinity, ...after.activeEnrichment[row.id][f.label],
      })),
      explanation: describeMatch(row, after),
    })),
  };
});
const limited = records.map(row => ({
  id: row.id, title: row.title, artists: row.artists ?? null,
  added: Object.keys(before.enrichment.profiles[row.id].associations).length,
  unresolved: before.enrichment.profiles[row.id].unresolved || [],
})).filter(row => row.added < 5);
const report = {
  evaluated: records.length, queries: comparisons.length, historicalQueries: historical.comparisons.length,
  active: applied.length, byEvidence: count(applied, item => item.kind),
  byConfidence: count(applied, item => item.confidence),
  byPlaylistCoverage: count(records, row => {
    const n = Object.keys(before.enrichment.profiles[row.id].associations).length;
    return n === 0 ? 'none' : n < 5 ? 'one to four' : n <= 10 ? 'five to ten' : 'over ten';
  }),
  byBranch: count(records.flatMap(row => Object.values(before.enrichment.profiles[row.id].associations)
    .map(() => row.branch)), branch => branch),
  unresolved: Object.values(before.enrichment.profiles).flatMap(profile => profile.unresolved || []).length,
  membershipChanges: comparisons.filter(row => row.membershipChanged).length,
  changedOrders: comparisons.filter(row => row.orderChanged).length,
  limited, comparisons,
};
const folder = new URL('../../playlist-review/word-web-enrichment/', import.meta.url);
fs.mkdirSync(folder, { recursive: true });
fs.writeFileSync(new URL('comparison.json', folder), JSON.stringify(report, null, 2) + '\n');
const { limited: limitedRows, comparisons: comparisonRows, ...summary } = report;
console.log(JSON.stringify(summary));
for (const selection of [
  'Heartbroken+Sexy+Tropical', 'Explosive+Eerie+Gentle', 'Groovy+Romantic+Bubbly',
  'Folk+Acoustic+Bright', 'Dark+Wild+Electronic', 'Acoustic+Mellow',
]) {
  const row = comparisonRows.find(item => item.query.join('+') === selection);
  if (row) console.log(selection, row.previous.map(r => r.title), '=>', row.enriched.map(r => r.title));
}
