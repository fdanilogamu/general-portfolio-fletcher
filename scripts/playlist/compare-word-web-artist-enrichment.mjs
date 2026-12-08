import assert from 'node:assert/strict';
import fs from 'node:fs';
import { enrichWordWeb } from '../../assets/js/word-web-enrichment.mjs';
import { recommend } from '../../assets/js/word-web-ranking.mjs';
import { describeMatch } from '../../assets/js/word-web-explanations.mjs';

const read = name => JSON.parse(fs.readFileSync(new URL(`../../${name}.json`, import.meta.url)));
const data = name => read(`_data/${name}`);
const records = data('playlists');
const titles = Object.fromEntries(records.map(row => [row.id, row.title]));
const original = {
  terms: data('word_web_terms'), model: data('word_web_semantic'), editorial: data('word_web_editorial'),
  settings: data('word_web_settings'), explanations: data('word_web_explanations'),
  catalog: Object.fromEntries(records.map(row => [row.id, row.vibe])),
  recordMetadata: Object.fromEntries(records.map(row => [row.id,
    [row.title, row.artists ?? null, row.language ?? null, row.songs ?? null, row.hours ?? null, row.link ?? null]])),
};
const firstPass = { ...original, enrichment: data('word_web_enrichment') };
const artistEnrichment = data('word_web_artist_enrichment');
const first = enrichWordWeb(firstPass);
const second = enrichWordWeb({ ...firstPass, artistEnrichment });

const previous = read('playlist-review/word-web-enrichment/comparison');
const comparisons = previous.comparisons.map(({ query, previous: expectedOriginal, enriched: expectedFirst }) => {
  assert(query.length < original.terms.length);
  const baseline = recommend(original, query);
  const before = recommend(first, query, records.length);
  const after = recommend(second, query, records.length);
  assert.deepEqual(baseline.map(row => row.id), expectedOriginal.map(row => row.id));
  assert.deepEqual(before.slice(0, 3).map(row => row.id), expectedFirst.map(row => row.id));
  const beforeById = new Map(before.map((result, index) => [result.id, { ...result, rank: index + 1 }]));
  const top = results => results.slice(0, 3).map(({ id, score }) => ({ id, title: titles[id], score }));
  return {
    query, original: top(baseline), first: top(before), artist: top(after),
    orderChanged: before.slice(0, 3).some((row, index) => row.id !== after[index].id),
    membershipChanged: before.slice(0, 3).some(row => !after.slice(0, 3).some(next => row.id === next.id)),
    evidence: after.slice(0, 3).map(row => {
      const prior = beforeById.get(row.id);
      return {
        title: titles[row.id], rankBefore: prior.rank,
        changes: row.facets.flatMap((facet, index) => facet.affinity !== prior.facets[index].affinity
          ? [{ term: facet.label, from: prior.facets[index].affinity, to: facet.affinity,
            artists: second.artistEvidence[row.id][facet.label].artists }] : []),
        explanation: describeMatch(row, second),
      };
    }),
  };
});
const count = value => Object.keys(value || {}).length;
const perPlaylist = records.map(row => {
  const profile = artistEnrichment.profiles[row.id];
  const active = Object.entries(second.activeEnrichment[row.id] || {})
    .filter(([term, evidence]) => second.artistEvidence[row.id]?.[term] === evidence).length;
  return {
    title: row.title, id: row.id, branch: row.branch, scope: profile.scope, shape: profile.shape,
    length: row.vibe.length, first: count(first.activeEnrichment[row.id]),
    proposed: count(profile.associations), usable: count(second.artistEvidence[row.id]), active,
  };
});
const summarize = rows => ({
  playlists: rows.length,
  proposed: rows.reduce((sum, row) => sum + row.proposed, 0),
  usable: rows.reduce((sum, row) => sum + row.usable, 0),
  active: rows.reduce((sum, row) => sum + row.active, 0),
  first: rows.reduce((sum, row) => sum + row.first, 0),
});
const report = {
  totals: summarize(perPlaylist),
  orderChanges: comparisons.filter(row => row.orderChanged).length,
  membershipChanges: comparisons.filter(row => row.membershipChanged).length,
  distribution: Object.fromEntries(['proposed', 'active'].map(key => [key, {
    none: perPlaylist.filter(row => !row[key]).length,
    oneToFour: perPlaylist.filter(row => row[key] > 0 && row[key] < 5).length,
    fiveOrMore: perPlaylist.filter(row => row[key] >= 5).length,
  }])),
  high: Object.values(artistEnrichment.profiles).flatMap(p => Object.values(p.associations)).filter(a => a.confidence === 'high').length,
  coverage: {
    short: summarize(perPlaylist.filter(row => row.length <= 90)),
    long: summarize(perPlaylist.filter(row => row.length > 220)),
    ...Object.fromEntries(['hype', 'medium', 'chill', 'artist-specific', 'mixed artists', 'no artists',
      'broad aggregate', 'specific collection'].map(group => [group, summarize(perPlaylist.filter(row =>
      [row.branch, row.scope, row.shape].includes(group)))])),
  },
  perPlaylist, comparisons,
};
const output = new URL('../../playlist-review/word-web-enrichment/artist-comparison.json', import.meta.url);
fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ...report, perPlaylist: undefined, comparisons: comparisons.length }, null, 2));
