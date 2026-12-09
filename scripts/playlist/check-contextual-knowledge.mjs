import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = path => JSON.parse(fs.readFileSync(new URL(path, root)));
const catalogue = new Map(read('_data/playlists.json').map(row => [row.id, row]));
const liveTerms = read('_data/word_web_terms.json');
const approvedTerms = read('playlist-review/word-web-expanded-inventory/vocabulary-107-v2.json').terms;
assert.deepEqual(approvedTerms.slice(0, liveTerms.length), liveTerms);
const vocabulary = new Set(approvedTerms.map(row => row.label));
const editorial = read('_data/word_web_editorial.json').associations;
const location = new URL('scripts/playlist/contextual-knowledge/', root);
const files = fs.readdirSync(location).filter(name => /^batch-\d+\.json$/.test(name)).sort();
const coverage = new Set(['collection', 'recurring', 'examples', 'unspecified']);
const validatedTerms = new Map();
const basisFor = row => ({
  selectionSha256: createHash('sha256').update(JSON.stringify([row.title, row.vibe, row.artists ?? null])).digest('hex'),
  importedTrackCount: row.songs ?? null,
});

for (const file of files) {
  const url = new URL(file, location);
  const batch = JSON.parse(fs.readFileSync(url));
  assert.equal(batch.schemaVersion, 1);
  assert.equal(file, `batch-${batch.batch}.json`);
  const counts = { reaffirmed: 0, additional: 0, confirmedProposals: 0, notAccepted: 0, retainedNegative: 0, relationships: 0,
    evidenceGroups: 0, descriptors: 0 };
  let sealed = false;
  for (const [id, record] of Object.entries(batch.records)) {
    const current = catalogue.get(id);
    assert(current, `${id} is absent from the current exhibition`);
    assert.equal(record.title, current.title);
    const basis = basisFor(current);
    if (process.argv.includes('--seal-new') && !record.basis) {
      record.basis = basis;
      sealed = true;
    }
    assert.deepEqual(record.basis, basis, `${id}: selection or track-count basis changed. Recheck the record against the reviewed evidence.`);
    const positive = [...record.associations.reaffirmed, ...record.associations.additional,
      ...(record.associations.confirmedProposals || [])];
    for (const term of record.associations.confirmedProposals || []) {
      assert(record.reconciliation?.some(entry =>
        entry.term === term && entry.decision === 'confirmedProposals' && entry.previousExpandedStatus === 'proposed'), id);
    }
    for (const [term, qualification] of Object.entries(record.associationQualifications || {})) {
      assert(record.associations.reaffirmed.includes(term) && qualification.status, id);
      assert(batch.provenance[qualification.source] && qualification.evidenceGroups.length, id);
      assert(qualification.evidenceGroups.every(ref => Object.hasOwn(record.trackEvidence, ref)), id);
    }
    const notAccepted = Object.keys(record.associations.notAccepted || {});
    const negative = Object.keys(record.associations.retainedNegative || {});
    const all = [...positive, ...notAccepted, ...negative];
    assert.equal(new Set(all).size, all.length, id);
    assert(all.every(term => vocabulary.has(term)), id);
    if (record.selectionCriteria) {
      const { operator, terms, descriptors = [], source } = record.selectionCriteria;
      assert(['any', 'all'].includes(operator) && terms.length > 0, id);
      assert(terms.every(term => positive.includes(term) && record.coverage?.[term] === 'collection'), id);
      assert(descriptors.every(descriptor => record.descriptors?.includes(descriptor)), id);
      assert(batch.provenance[source ?? 'validation'], id);
    }
    validatedTerms.set(id, new Set(positive));
    for (const term of negative) assert(editorial[id]?.[term]?.strength < 0, `${id}: ${term}`);
    for (const [term, scope] of Object.entries(record.coverage || {})) {
      assert(positive.includes(term) && coverage.has(scope), `${id}: ${term}`);
    }
    // A reviewed internal descriptor may later become approved vocabulary.
    // Keep the original descriptor and require a separate association decision.
    for (const descriptor of record.descriptors || []) assert(typeof descriptor === 'string' && descriptor.trim(), id);
    for (const relation of record.relationships) {
      assert(['coexistence', 'contrast', 'mechanism', 'manifestation', 'comparison'].includes(relation.type), id);
      assert(coverage.has(relation.scope) && relation.summary, id);
      assert((relation.terms.length || relation.descriptors?.length || relation.textOnly === true) &&
        relation.terms.every(term => positive.includes(term)), id);
      assert((relation.descriptors || []).every(term => record.descriptors?.includes(term)), id);
      assert((relation.examples || []).every(ref => Object.hasOwn(record.trackEvidence, ref)), id);
      assert(batch.provenance[relation.source ?? 'validation'], id);
    }
    for (const group of Object.values(record.trackEvidence)) {
      assert(group.focus && group.tracks.length && group.tracks.every(title => typeof title === 'string' && title.trim()), id);
      assert(batch.provenance[group.source ?? 'interpretation'], id);
    }
    if (record.playback) {
      const { mode, source, summary, stages } = record.playback;
      assert(['ordered', 'shuffle'].includes(mode) && batch.provenance[source] && summary, id);
      if (mode === 'ordered') {
        let nextPosition = 1;
        assert(stages?.length, id);
        for (const stage of stages) {
          assert(stage.title && stage.context && stage.tracks.length, id);
          assert(stage.terms.every(term => positive.includes(term)), id);
          for (const track of stage.tracks) {
            assert.equal(track.position, nextPosition++, id);
            assert(track.title && track.artists.length && track.artists.every(artist => typeof artist === 'string' && artist.trim()), id);
          }
        }
      } else assert(!stages, id);
    }
    const representativeTracks = new Set(Object.values(record.trackEvidence).flatMap(group => group.tracks));
    for (const pair of record.trackComparisons || []) {
      assert(pair.type && pair.summary && pair.tracks.length === 2 && new Set(pair.tracks).size === 2, id);
      assert(pair.tracks.every(track => representativeTracks.has(track)), id);
    }
    for (const observation of record.observations || []) {
      assert(['current', 'historical'].includes(observation.status), id);
      assert(batch.provenance[observation.source], id);
      assert(Object.hasOwn(observation, 'value'), id);
    }
    counts.reaffirmed += record.associations.reaffirmed.length;
    counts.additional += record.associations.additional.length;
    counts.confirmedProposals += record.associations.confirmedProposals?.length || 0;
    counts.notAccepted += notAccepted.length;
    counts.retainedNegative += negative.length;
    counts.relationships += record.relationships.length;
    counts.evidenceGroups += Object.keys(record.trackEvidence).length;
    counts.descriptors += record.descriptors?.length || 0;
  }
  const comparisons = batch.comparisons || [];
  for (const { term, aspect, manifestations, source, externalReferences = [], sharedTrackEvidence } of comparisons) {
    assert(Boolean(term) !== Boolean(aspect), 'A comparison needs one term or aspect');
    assert(term ? vocabulary.has(term) : typeof aspect === 'string' && aspect.trim(), term || aspect);
    assert(batch.provenance[source ?? 'validation'], term || aspect);
    assert(Object.keys(manifestations).length >= 2, term || aspect);
    assert(externalReferences.every(id => aspect && catalogue.has(id) && Object.hasOwn(manifestations, id)), aspect);
    if (sharedTrackEvidence) {
      assert(sharedTrackEvidence.summary && sharedTrackEvidence.tracks.length, term || aspect);
      assert(sharedTrackEvidence.tracks.every(track => typeof track === 'string' && track.trim()), term || aspect);
      assert(batch.provenance[sharedTrackEvidence.source ?? 'interpretation'], term || aspect);
    }
    for (const [id, text] of Object.entries(manifestations)) {
      assert(validatedTerms.has(id) || externalReferences.includes(id), `${id}: unreviewed comparison playlist`);
      if (term) assert(validatedTerms.get(id).has(term), `${id}: comparison term ${term} has not been validated`);
      assert(typeof text === 'string' && text.trim(), `${id}: ${term || aspect}`);
    }
  }
  if (sealed) fs.writeFileSync(url, JSON.stringify(batch, null, 2) + '\n');
  console.log(batch.batch, Object.keys(batch.records).length, { ...counts, comparisons: comparisons.length });
}
