export function describeMatch(result, { settings, contextual, explanations = {} }) {
  const profile = contextual?.profiles[result.id];
  const validated = [];
  const possible = [];
  const discovery = [];
  const catalogue = [];
  const context = new Set();

  for (const facet of result.facets) {
    if (facet.source === 'suppressed' || facet.affinity < settings.evidenceFloor) continue;
    const { label } = facet;
    if (facet.source === 'catalogue') {
      catalogue.push(label);
      continue;
    }
    if (facet.source === 'qualified') {
      discovery.push(label);
      continue;
    }

    const reviewedEditorial = facet.source === 'editorial' &&
      ['reviewed', 'corrected'].includes(facet.review);
    const reviewed = profile?.terms[label];
    if (reviewed || reviewedEditorial) {
      validated.push({ label, representative: reviewed?.scope === 'examples' });
      const descriptor = profile?.descriptors[label];
      if (descriptor && descriptor.toLowerCase() !== label.toLowerCase()) {
        context.add(`${label} — ${descriptor}`);
      } else if (reviewedEditorial && explanations[result.id]?.[facet.evidence]) {
        context.add(explanations[result.id][facet.evidence]);
      }
    } else if (facet.source === 'model') {
      possible.push(label);
    }
  }

  return { validated, possible, discovery, catalogue, context: [...context].slice(0, 2) };
}

export function renderMatchExplanation(container, result, data) {
  const { validated, possible, discovery, catalogue, context } = describeMatch(result, data);
  const categories = [
    ['Curator-validated matches', validated.map(({ label, representative }) =>
      representative ? `${label} (track examples)` : label), context],
    ['Possible matches', possible, []],
    ['Discovery connections', discovery, []],
    ['Catalogue energy classification', catalogue, []],
  ];

  container.replaceChildren();
  for (const [title, labels, notes] of categories) {
    if (!labels.length) continue;
    const group = document.createElement('div');
    group.className = 'word-web-explanation-category';
    const heading = document.createElement('p');
    heading.className = 'word-web-explanation-label';
    heading.textContent = title;

    const list = document.createElement('ul');
    list.className = 'word-web-support';
    list.setAttribute('aria-label', title);
    for (const label of labels) {
      const entry = document.createElement('li');
      entry.textContent = label;
      list.append(entry);
    }
    group.append(heading, list);
    for (const note of notes) {
      const paragraph = document.createElement('p');
      paragraph.textContent = note;
      group.append(paragraph);
    }
    container.append(group);
  }
  container.hidden = !container.childElementCount;
}
