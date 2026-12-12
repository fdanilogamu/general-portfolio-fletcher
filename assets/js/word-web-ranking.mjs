const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

function excerpt(text) {
  if (text.length <= 185) return text;
  const lastSpace = text.lastIndexOf(' ', 180);
  return text.slice(0, lastSpace > 0 ? lastSpace : 180) + '…';
}

function explain(facets, settings) {
  const supported = facets.filter(item => item.affinity >= settings.evidenceFloor && item.evidence);
  const strongest = [...(supported.length ? supported : facets)]
    .filter(item => item.evidence && item.affinity > 0)
    .sort((a, b) => Number(b.source === 'editorial') - Number(a.source === 'editorial') || b.affinity - a.affinity);
  const quotes = [...new Set(strongest.map(item => item.evidence))]
    .filter(text => !strongest.some(item => item.evidence !== text && item.evidence.includes(text)))
    .slice(0, 2);
  const complete = supported.length === facets.length && supported.every(item => item.source === 'editorial');
  if (!quotes.length) return 'A closest available match. The playlist notes below do not establish a strong fit for this selection.';
  const evidence = quotes.map(text => `“${excerpt(text)}”`).join(' · ');
  const lead = complete ? 'The playlist notes describe' : 'A partial match in the playlist notes';
  return `${lead}: ${evidence}${complete ? '' : ' The notes leave part of your selection unconfirmed.'}`;
}

export function recommend({ terms, model, editorial, settings, catalog, contextual, energyByPlaylist }, selection, limit = 3) {
  const selected = new Set(selection);
  const active = terms.flatMap((term, index) => selected.has(term.label) ? [{ ...term, index }] : []);
  if (!active.length) return [];
  const groupSizes = new Map();
  for (const term of active) {
    const key = term.family || term.label;
    groupSizes.set(key, (groupSizes.get(key) || 0) + 1);
  }

  return Object.entries(catalog).map(([id, vibe]) => {
    const profile = model.profiles[id];
    const context = contextual?.profiles[id];
    const related = new Set(context?.related.filter(group => group.every(label => selected.has(label))).flat());
    const facets = active.map(term => {
      const weight = 1 / groupSizes.get(term.family || term.label);
      if (term.energyBranch) {
        const affinity = Number(energyByPlaylist?.[id] === term.energyBranch);
        return { label: term.label, source: 'catalogue', affinity, evidence: '', weight };
      }
      const edit = editorial.associations[id]?.[term.label];
      const similarity = model.labels[term.index] === term.label ? profile?.affinity[term.index] / 1000 : NaN;
      const usable = Number.isFinite(similarity) && !settings.editorialOnly.includes(term.label);
      const suppression = contextual?.suppressions[id]?.[term.label];
      if (suppression === 'rejected') {
        return { label: term.label, source: 'suppressed', affinity: 0, evidence: '', weight };
      }
      const reviewed = context?.terms[term.label];
      if (reviewed?.kind === 'qualified') {
        return { label: term.label, source: 'qualified', affinity: contextual.affinities.qualified, evidence: '', weight };
      }
      const legacy = () => {
        if (edit && vibe.includes(edit.evidence)) {
          return { label: term.label, source: 'editorial', review: edit.review, affinity: edit.strength, evidence: edit.evidence, weight };
        }
        if (usable) {
          const affinity = settings.modelWeight * clamp((similarity - settings.modelFloor) /
            (settings.modelCeiling - settings.modelFloor), 0, 1);
          const evidence = profile.excerpts[profile.passage[term.index]];
          return { label: term.label, source: 'model', affinity, evidence: vibe.includes(evidence) ? evidence : '', weight };
        }
        return { label: term.label, source: 'unknown', affinity: 0, evidence: '', weight };
      };
      const prior = legacy();
      if (!reviewed ||
          (prior.affinity <= 0 && prior.source === 'editorial' && ['reviewed', 'corrected'].includes(prior.review))) return prior;
      const isRelated = related.has(term.label);
      const descriptor = context.descriptors[term.label];
      const lift = isRelated ? contextual.affinities.relatedLift : descriptor ? contextual.affinities.descriptorLift : 0;
      const floor = reviewed.kind === 'reaffirmed' && prior.affinity >= settings.evidenceFloor
        ? prior.affinity : contextual.affinities[reviewed.scope];
      const affinity = Math.max(prior.affinity, Math.min(1, floor + lift));
      if (affinity === prior.affinity) return prior;
      return { label: term.label, source: 'contextual', affinity, evidence: '', weight, scope: reviewed.scope,
        ...(descriptor ? { descriptor } : {}), ...(isRelated ? { related: true } : {}) };
    });
    const average = facets.reduce((sum, facet) => sum + facet.affinity * facet.weight, 0) / groupSizes.size;
    // A continuous shortfall penalty rewards breadth without counting matched labels.
    const shortfall = facets.reduce((sum, facet) => sum +
      Math.max(0, settings.evidenceFloor - facet.affinity) ** 2 * facet.weight, 0) / groupSizes.size;
    const score = average - settings.coverageWeight * Math.sqrt(shortfall);
    return { id, score, facets };
  }).sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1))
    .slice(0, limit)
    .map(result => ({ ...result, explanation: explain(result.facets, settings) }));
}
