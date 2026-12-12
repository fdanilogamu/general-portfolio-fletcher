import { recommend } from './word-web-ranking.mjs';

export function recommendForDisplay(data, selection) {
  if (new Set(selection).size < 2) return recommend(data, selection);

  const ranked = recommend(data, selection, Object.keys(data.catalog).length);
  const qualifying = ranked.filter(result =>
    result.facets.filter(facet => facet.affinity >= data.settings.evidenceFloor).length >= 2
  );
  return qualifying.length > 3 ? qualifying.slice(0, 5) : ranked.slice(0, 3);
}
