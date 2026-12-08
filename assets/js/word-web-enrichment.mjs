// Assemble evidence for the existing scorer. The scorer and its settings stay independent.
export function enrichWordWeb(data) {
  const associations = { ...data.editorial.associations };
  const activeEnrichment = {};
  for (const [id, profile] of Object.entries(data.enrichment?.profiles || {})) {
    const vibe = data.catalog[id];
    const metadata = data.recordMetadata?.[id];
    if (!vibe || !metadata || profile.snapshot !== JSON.stringify([vibe, ...metadata])) continue;
    const entries = { ...associations[id] };
    for (const [term, candidate] of Object.entries(profile.associations)) {
      if (Object.hasOwn(entries, term) || candidate.review === 'rejected' || !vibe.includes(candidate.evidence)) continue;
      entries[term] = { strength: candidate.strength, evidence: candidate.evidence, review: 'enrichment' };
      (activeEnrichment[id] ||= {})[term] = candidate;
    }
    associations[id] = entries;
  }
  const artistEvidence = {};
  const { model, settings } = data;
  const indexes = new Map(model.labels.map((label, index) => [label, index]));
  for (const [id, profile] of Object.entries(data.artistEnrichment?.profiles || {})) {
    const vibe = data.catalog[id];
    const metadata = data.recordMetadata?.[id];
    if (!vibe || !metadata || profile.snapshot !== JSON.stringify([vibe, ...metadata])) continue;
    const entries = { ...associations[id] };
    for (const [term, candidate] of Object.entries(profile.associations)) {
      const index = indexes.get(term);
      if (index === undefined || Object.hasOwn(entries, term) ||
          settings.editorialOnly.includes(term) || candidate.review !== 'proposed' ||
          !vibe.includes(candidate.evidence)) continue;
      (artistEvidence[id] ||= {})[term] = candidate;
      const similarity = model.profiles[id]?.affinity[index] / 1000;
      const normalized = (similarity - settings.modelFloor) / (settings.modelCeiling - settings.modelFloor);
      const modelAffinity = Number.isFinite(normalized)
        ? settings.modelWeight * Math.max(0, Math.min(1, normalized)) : 0;
      if (candidate.strength <= modelAffinity) continue;
      entries[term] = { strength: candidate.strength, evidence: candidate.evidence, review: 'artist-inference' };
      (activeEnrichment[id] ||= {})[term] = candidate;
    }
    associations[id] = entries;
  }
  return { ...data, activeEnrichment, artistEvidence, editorial: { ...data.editorial, associations } };
}
