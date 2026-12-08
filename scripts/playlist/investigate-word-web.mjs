import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { recommend } from '../../assets/js/word-web-ranking.mjs';

const read = name => JSON.parse(fs.readFileSync(new URL(`../../_data/${name}.json`, import.meta.url), 'utf8'));
const records = read('playlists');
const titles = Object.fromEntries(records.map(row => [row.id, row.title]));
const data = {
  terms: read('word_web_terms'),
  model: read('word_web_semantic'),
  editorial: read('word_web_editorial'),
  settings: read('word_web_settings'),
  catalog: Object.fromEntries(records.map(row => [row.id, row.vibe])),
};
const byTerm = new Map(data.terms.map((term, index) => [term.label, { index, family: term.family || term.label }]));
const observed = [['Gentle', 'Eerie', 'Explosive'], ['Bubbly', 'Romantic', 'Groovy']];
const original = [
  observed[1], ['Sad', 'Yearning', 'Intense'], ['Bright', 'Heartbroken', 'Danceable'],
  ['Relaxed', 'Groovy', 'Driving'], ['Mystical', 'Shimmering', 'Danceable'],
  ['Sexy', 'Playful', 'Energetic', 'Tender', 'Mischievous'], ['Acoustic', 'Bright', 'Folk'],
  ['Dark', 'Wild', 'Electronic'],
];
const expansions = [
  ['Groovy', 'Romantic', 'Bubbly', 'Warm', 'Danceable', 'Sensual', 'Smooth', 'Flirty', 'Intimate', 'Mellow', 'Background', 'Tender'],
  ['Explosive', 'Eerie', 'Gentle', 'Tense', 'Dreamlike', 'Mystical', 'Heavy', 'Sleepy', 'Poppy', 'Background', 'Driving', 'Cathartic'],
  ['Folk', 'Acoustic', 'Bright', 'Guitar-driven', 'Melodic', 'Warm', 'Relaxed', 'Driving', 'Nostalgic', 'Wistful', 'Retro', 'Reflective'],
];
const suite = [
  observed[0], ...original, ['Funky'], ['Bubbly'], ['Eerie'], ['Gentle', 'Eerie'],
  ['Relaxed', 'Energetic', 'Bright', 'Sad'], ['Mellow', 'Relaxed', 'Gentle'],
  ['Wistful', 'Nostalgic', 'Retro'], ['Electronic', 'Reggae', 'Gritty', 'Retro', 'Sleepy'],
  ['Salsa', 'Reggaetón', 'Romantic', 'Warm', 'Danceable', 'Tropical'],
  ['Feminine', 'Masculine', 'Queer', 'Cinematic', 'Sleepy', 'Explosive', 'Ballads'],
  ...expansions.flatMap(words => words.map((_, index) => words.slice(0, index + 1))),
  // The complete vocabulary is reserved for a separate submission behavior.
  data.model.labels.filter((_, i) => i % 2 === 0),
];
const mean = xs => xs.reduce((sum, x) => sum + x, 0) / xs.length;
const topIds = ranked => ranked.slice(0, 3).map(row => row.id);
const overlap = (a, b) => a.filter(id => b.includes(id)).length;
const round = value => Number(value.toFixed(6));

function parts(row) {
  const size = new Set(row.facets.map(f => byTerm.get(f.label).family)).size;
  const weightedMean = row.facets.reduce((sum, f) => sum + f.affinity * f.weight, 0) / size;
  const rmsShortfall = Math.sqrt(row.facets.reduce((sum, f) =>
    sum + Math.max(0, data.settings.evidenceFloor - f.affinity) ** 2 * f.weight, 0) / size);
  return { size, weightedMean, rmsShortfall };
}

const methods = {
  v1: row => row.score,
  strongerCoverage: row => parts(row).weightedMean - .65 * parts(row).rmsShortfall,
  balancedGeometric: row => {
    const { size, weightedMean } = parts(row);
    const logMean = row.facets.reduce((sum, f) =>
      sum + Math.log(.18 + Math.max(0, f.affinity)) * f.weight, 0) / size;
    const contradiction = row.facets.reduce((sum, f) => sum + Math.min(0, f.affinity) * f.weight, 0) / size;
    return .45 * weightedMean + .55 * (Math.exp(logMean) - .18 + contradiction);
  },
  trimPeak: row => {
    const { size, weightedMean, rmsShortfall } = parts(row);
    if (size === 1) return row.score;
    const groups = new Map();
    for (const f of row.facets) {
      const family = byTerm.get(f.label).family;
      groups.set(family, (groups.get(family) || 0) + f.affinity * f.weight);
    }
    const remaining = (size * weightedMean - Math.max(...groups.values())) / (size - 1);
    return .55 * weightedMean + .45 * remaining - .28 * rmsShortfall;
  },
  calibratedModel: row => {
    const { size } = parts(row);
    // Keep the override as the source of truth. Reduce the gap in scale between sources.
    const facets = row.facets.map(f => ({
      ...f, affinity: f.source === 'model' ? Math.min(.82, f.affinity * 1.25) :
        f.affinity > 0 && f.review === 'proposed' ? f.affinity * .85 : f.affinity,
    }));
    const average = facets.reduce((sum, f) => sum + f.affinity * f.weight, 0) / size;
    const rms = Math.sqrt(facets.reduce((sum, f) =>
      sum + Math.max(0, data.settings.evidenceFloor - f.affinity) ** 2 * f.weight, 0) / size);
    return average - data.settings.coverageWeight * rms;
  },
};
const cache = new Map();
function evaluate(query) {
  for (const term of query) assert(byTerm.has(term), term);
  const key = [...query].sort().join('|');
  if (cache.has(key)) return cache.get(key);
  const baseline = recommend(data, query, records.length);
  for (const row of baseline) assert(Math.abs(row.score -
    (parts(row).weightedMean - data.settings.coverageWeight * parts(row).rmsShortfall)) < 1e-12);
  const result = Object.fromEntries(Object.entries(methods).map(([method, score]) => [
    method, baseline.map(row => ({ ...row, experimentalScore: score(row) }))
      .sort((a, b) => b.experimentalScore - a.experimentalScore || (a.id < b.id ? -1 : 1)),
  ]));
  cache.set(key, result);
  return result;
}

function diagnostic(ranked, baseline) {
  const avg = mean(ranked.map(row => row.experimentalScore));
  return {
    topThree: ranked.slice(0, 3).map(row => ({
      id: row.id, title: titles[row.id], score: round(row.experimentalScore),
      facets: row.facets.map(f => ({ label: f.label, source: f.source, affinity: round(f.affinity) })),
    })),
    standardDeviation: round(Math.sqrt(mean(ranked.map(row => (row.experimentalScore - avg) ** 2)))),
    firstToThird: round(ranked[0].experimentalScore - ranked[2].experimentalScore),
    thirdToFourth: round(ranked[2].experimentalScore - ranked[3].experimentalScore),
    overlapWithV1: overlap(topIds(ranked), topIds(baseline)),
  };
}

const comparisons = [...new Map(suite.map(query => [[...query].sort().join('|'), query])).values()].map(query => {
  const results = evaluate(query);
  return { query, words: query.length, methods: Object.fromEntries(
    Object.entries(results).map(([method, ranked]) => [method, diagnostic(ranked, results.v1)]),
  ) };
});
const forensics = observed.map(query => {
  const { v1 } = evaluate(query);
  return {
    query,
    topTen: v1.slice(0, 10).map(row => {
      const { size, weightedMean, rmsShortfall } = parts(row);
      return {
        id: row.id, title: titles[row.id], score: round(row.score), weightedMean: round(weightedMean),
        penalty: round(data.settings.coverageWeight * rmsShortfall),
        facets: row.facets.map(f => {
          const cosine = data.model.profiles[row.id].affinity[byTerm.get(f.label).index] / 1000;
          return { ...f, rawCosine: cosine, modelCalibrated: round(data.settings.modelWeight *
            Math.max(0, Math.min(1, (cosine - data.settings.modelFloor) /
              (data.settings.modelCeiling - data.settings.modelFloor)))),
          meanContribution: round(f.affinity * f.weight / size), effectiveWeight: round(f.weight / size) };
        }),
      };
    }),
    leaveOneOut: query.map(term => ({
      omitted: term, topThree: topIds(evaluate(query.filter(word => word !== term)).v1).map(id => titles[id]),
      overlap: overlap(topIds(v1), topIds(evaluate(query.filter(word => word !== term)).v1)),
    })),
  };
});
const growth = expansions.map(words => words.map((newWord, index) => {
  const query = words.slice(0, index + 1);
  const results = evaluate(query);
  const prior = index ? evaluate(query.slice(0, -1)) : null;
  return {
    added: newWord, words: query.length,
    methods: Object.fromEntries(Object.entries(results).map(([method, ranked]) => {
      const top = ranked[0];
      const facet = top.facets.find(item => item.label === newWord);
      const size = parts(top).size;
      return [method, {
        winner: titles[top.id], topThreeOverlapWithPrevious: prior ? overlap(topIds(ranked), topIds(prior[method])) : null,
        winnerNewWordAffinityV1Scale: round(facet.affinity), newWordShareOfV1Mean: round(facet.weight / size),
        standardDeviation: diagnostic(ranked, results.v1).standardDeviation,
      }];
    })),
  };
}));
const report = { records: records.length, vocabulary: data.terms.length, queries: comparisons.length,
  productionSettings: data.settings, forensics, comparisons, growth };
const output = path.resolve(process.argv[2] || 'playlist-review/word-web-investigation/forensics.json');
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
console.log(`Compared ${comparisons.length} queries across ${records.length} playlists.`);
