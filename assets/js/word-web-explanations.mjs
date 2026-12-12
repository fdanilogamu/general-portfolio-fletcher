function concise(text) {
  if (text.length <= 180) return text;
  const boundary = text.lastIndexOf(' ', 177);
  return text.slice(0, boundary > 0 ? boundary : 177) + '…';
}

export function describeMatch(result, { settings, explanations = {}, activeEnrichment = {}, artistEvidence = {} }) {
  const additions = { ...artistEvidence[result.id], ...activeEnrichment[result.id] };
  const documented = result.facets
    .filter(facet => facet.source === 'editorial' && facet.affinity >= settings.evidenceFloor && facet.evidence &&
      (!additions[facet.label] || additions[facet.label].kind === 'canonical'))
    .sort((left, right) => right.affinity - left.affinity);
  const labels = documented.map(facet => facet.label);
  const inferred = result.facets
    .filter(facet => !['suppressed', 'contextual', 'qualified'].includes(facet.source) &&
      additions[facet.label] && additions[facet.label].kind !== 'canonical' &&
      facet.affinity >= settings.evidenceFloor)
    .sort((a, b) => b.affinity - a.affinity);
  const contextual = result.facets.filter(facet => facet.source === 'contextual');
  const qualified = result.facets.filter(facet => facet.source === 'qualified');
  const uncovered = result.facets.filter(facet => !['contextual', 'qualified'].includes(facet.source) && !labels.includes(facet.label) &&
    facet.label !== inferred[0]?.label).map(facet => facet.label);
  const notes = [...new Set(documented.map(facet => facet.evidence))].slice(0, 2);
  const reasons = notes.map(evidence => {
    const summary = explanations[result.id]?.[evidence];
    if (summary) return summary;
    const terms = documented.filter(facet => facet.evidence === evidence).map(facet => facet.label);
    return `For ${terms.join(' and ')}, the notes say “${concise(evidence)}”`;
  });
  if (contextual.length) {
    const first = contextual.find(facet => facet.descriptor) ?? contextual[0];
    const broadlySupported = contextual.filter(facet => facet.scope !== 'examples');
    const representative = contextual.filter(facet => facet.scope === 'examples');
    if (broadlySupported.length) {
      const extra = broadlySupported.length > 3 ? ' and other selected qualities' : '';
      const terms = broadlySupported.slice(0, 3).map(facet => facet.label).join(', ');
      reasons.push(`The playlist review supports ${terms}${extra}.`);
    }
    if (representative.length) {
      reasons.push(`Representative tracks illustrate ${representative.slice(0, 2).map(facet => facet.label).join(' and ')}.`);
    }
    if (first.descriptor) reasons.push(`The review described its ${first.label.toLowerCase()} character as ${first.descriptor.toLowerCase()}.`);
  }
  if (qualified.length) {
    reasons.push(`The curator approved ${qualified.map(facet => facet.label).join(', ')} as a discovery connection with a qualified fit.`);
  }

  const modelSuggestion = !notes.length && !inferred.length && result.facets
    .filter(facet => facet.source === 'model' && facet.affinity >= settings.evidenceFloor && facet.evidence)
    .sort((left, right) => right.affinity - left.affinity)[0];

  return {
    labels: [...labels, ...contextual.filter(facet => facet.scope !== 'examples').map(facet => facet.label)],
    reason: reasons.join(' '),
    possible: inferred.length ? `Possible ${inferred[0].label.toLowerCase()} connection. ${additions[inferred[0].label].reason}` : modelSuggestion ?
      `For ${modelSuggestion.label}, the model surfaced this related passage from the notes. “${concise(modelSuggestion.evidence)}”` : '',
    missing: uncovered.length && uncovered.length <= 3 && result.facets.length <= 5 ?
      `The notes don’t establish ${uncovered.join(', ')}.` : '',
  };
}

export function renderMatchExplanation(container, result, data) {
  const explanation = describeMatch(result, data);
  if (explanation.labels.length) {
    const list = document.createElement('ul');
    list.className = 'word-web-support';
    list.setAttribute('aria-label', 'Supported qualities');
    for (const label of explanation.labels) {
      const entry = document.createElement('li');
      entry.textContent = label;
      list.append(entry);
    }
    container.append(list);
  }
  for (const [name, text] of Object.entries(explanation)) {
    if (name === 'labels' || !text) continue;
    const paragraph = document.createElement('p');
    paragraph.className = `word-web-${name}`;
    paragraph.textContent = text;
    container.append(paragraph);
  }
  if (!container.childNodes.length) {
    const paragraph = document.createElement('p');
    paragraph.textContent = 'Closest available result. Read the playlist description below.';
    container.append(paragraph);
  }
}
