import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = path => JSON.parse(fs.readFileSync(new URL(path, root), 'utf8'));
const source = 'scripts/playlist/contextual-knowledge/';
const vocabulary = new Set(read('_data/word_web_active_terms.json').map(term => term.label));
const catalogue = new Map(read('_data/playlists.json').map(row => [row.id, row]));
const batches = fs.readdirSync(new URL(source, root)).filter(name => /^batch-\d+\.json$/.test(name)).sort();
const profiles = {};
const suppressions = {};
const descriptorLabels = {
  'treble-forward': 'Bright', 'bass-led': 'Bass-driven', 'bass-heavy': 'Bass-driven',
  syncopated: 'Groovy', 'riff-led': 'Guitar-driven', 'hook-oriented': 'Catchy',
  'attention-flexible': 'Background', 'rhythmically imposing': 'Heavy'
};

for (const file of batches) {
  const batch = read(source + file);
  for (const [id, record] of Object.entries(batch.records)) {
    const row = catalogue.get(id);
    if (!row) continue;
    const fingerprint = createHash('sha256').update(JSON.stringify([row.title, row.vibe, row.artists ?? null])).digest('hex');
    assert.equal(record.basis.selectionSha256, fingerprint, id + ' contextual review needs reconciliation');
    assert.equal(record.basis.importedTrackCount, row.songs ?? null, id + ' contextual track basis changed');
    const qualified = new Set((record.observations ?? []).filter(o => o.field === 'qualifiedAcceptance').map(o => o.value.term));
    const terms = {};
    for (const [field, kind] of [['reaffirmed', 'reaffirmed'], ['additional', 'validated'], ['confirmedProposals', 'validated']]) {
      for (const label of record.associations[field] ?? []) {
        assert(vocabulary.has(label), label);
        if (record.associationQualifications?.[label]?.status.includes('not separately reaffirmed')) continue;
        terms[label] = { kind: qualified.has(label) ? 'qualified' : kind, scope: record.coverage?.[label] ?? 'unspecified' };
      }
    }
    for (const qualification of record.reconciliation ?? []) {
      if (qualification.qualification && terms[qualification.term]) terms[qualification.term].kind = 'qualified';
    }
    const rejected = Object.keys(record.associations.notAccepted ?? {});
    const retained = Object.keys(record.associations.retainedNegative ?? {}).filter(label => !rejected.includes(label));
    for (const label of [...rejected, ...retained]) {
      assert(vocabulary.has(label), label);
      delete terms[label];
    }
    const usable = label => terms[label] && terms[label].kind !== 'qualified' && terms[label].scope !== 'examples';
    const related = record.relationships
      .filter(relation => ['coexistence', 'manifestation', 'mechanism'].includes(relation.type)
        && ['collection', 'recurring'].includes(relation.scope)
        && relation.terms.length > 1 && relation.terms.every(usable)
        && !/\b(?:not|without|no|rejected|unproposed|independently|rather than|versus|distinct from)\b/i.test(relation.summary))
      .map(relation => [...new Set(relation.terms)].sort())
      .filter(labels => labels.length > 1);
    const descriptors = {};
    for (const descriptor of record.descriptors ?? []) {
      const key = descriptor.toLowerCase();
      const label = Object.keys(terms).find(term => term.toLowerCase() === key) ??
        (Object.hasOwn(descriptorLabels, key) ? descriptorLabels[key] : undefined);
      if (label && usable(label)) descriptors[label] ??= descriptor;
    }
    profiles[id] = { terms, related, descriptors, batch: batch.batch };
    suppressions[id] = { ...Object.fromEntries(rejected.map(label => [label, 'rejected'])),
      ...Object.fromEntries(retained.map(label => [label, 'retained'])) };
  }
}

const additionalRejections = [
  ...read(source + 'catalogue-calibration-batch-003.json').additionalRejections,
  ...read(source + 'association-revisions.json').additionalRejections,
];
for (const { id, term } of additionalRejections) {
  assert(catalogue.has(id) && vocabulary.has(term));
  (suppressions[id] ??= {})[term] = 'rejected';
  if (profiles[id]) delete profiles[id].terms[term];
}
for (const [id, profile] of Object.entries(profiles)) {
  profile.related = profile.related.filter(group => group.every(label => profile.terms[label]));
  for (const label of Object.keys(profile.descriptors)) if (!profile.terms[label]) delete profile.descriptors[label];
}
for (const [id, labels] of Object.entries(suppressions)) if (Object.keys(labels).length === 0) delete suppressions[id];

const output = { version: 1, throughBatch: batches.at(-1), affinities: {
  collection: 0.73, recurring: 0.66, unspecified: 0.63, examples: 0.50,
  qualified: 0.48, relatedLift: 0.035, descriptorLift: 0.015
}, profiles, suppressions };
fs.writeFileSync(new URL('_data/word_web_contextual.json', root), JSON.stringify(output, null, 2) + '\n');
console.log(`Compiled ${Object.keys(profiles).length} reviewed playlists and ${Object.values(suppressions).reduce((n, labels) => n + Object.keys(labels).length, 0)} explicit controls.`);
