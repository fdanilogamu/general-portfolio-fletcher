import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../../', import.meta.url);
const folder = new URL('playlist-review/word-web-vocabulary-discovery/', root);
const batchFolder = new URL('scripts/playlist/contextual-knowledge/', root);
const read = url => JSON.parse(fs.readFileSync(url, 'utf8'));
const write = (name, lines) => fs.writeFileSync(new URL(name, folder), lines.join('\n') + '\n');
const catalogue = read(new URL('_data/playlists.json', root));
const ids = new Map(catalogue.map(row => [row.id, row.title]));
const titles = new Set(catalogue.map(row => row.title));
const vocabulary = new Set(read(new URL('_data/word_web_terms.json', root)).map(x => x.label));
const batches = fs.readdirSync(batchFolder).filter(x => /^batch-00[1-6]\.json$/.test(x)).sort()
  .map(file => read(new URL(file, batchFolder)));
const records = new Map();
const descriptors = new Map();
const inventory = ['# Complete contextual relationship inventory', '',
  'All relationships are scoped, unscored findings from the reviewed batches. Each identifier is the stable playlist ID plus the relationship number within its record. The supplementary review is marked separately.', ''];
const totals = { playlists: 0, additional: 0, reaffirmed: 0, relationships: 0, descriptorOccurrences: 0,
  evidenceGroups: 0, comparisons: 0 };
for (const batch of batches) {
  for (const [id, record] of Object.entries(batch.records)) {
    assert.equal(ids.get(id), record.title);
    assert(!records.has(record.title), record.title);
    records.set(record.title, { ...record, id });
    totals.playlists++;
    totals.additional += record.associations.additional.length;
    totals.reaffirmed += record.associations.reaffirmed.length;
    totals.relationships += record.relationships.length;
    totals.descriptorOccurrences += record.descriptors?.length || 0;
    totals.evidenceGroups += Object.keys(record.trackEvidence).length;
    inventory.push(`## ${record.title}`, '', `\`${id}\` · Internal batch ${batch.batch}${record.nomination ? ' · Supplementary review' : ''}`, '');
    if (record.identity) inventory.push(record.identity, '');
    if (record.playback) inventory.push(`Playback intent. ${record.playback.summary}`, '');
    for (const [i, relation] of record.relationships.entries()) {
      const evidence = (relation.examples || []).map(key => record.trackEvidence[key].tracks.join(' / '));
      inventory.push(`### ${id} / ${i + 1}`, '', relation.summary, '',
        `Scope and type. ${relation.scope}, ${relation.type}.`,
        `Vocabulary and descriptors. ${[...relation.terms, ...(relation.descriptors || [])].join(', ') || 'None specified'}.`,
        `Source. ${batch.provenance[relation.source ?? 'validation']}`, '');
      if (evidence.length) inventory.push('Representative evidence groups. ' + evidence.join(' · ') + '.', '');
    }
    for (const descriptor of record.descriptors || []) {
      const key = descriptor.toLowerCase();
      const entry = descriptors.get(key) || { descriptor, records: [] };
      entry.records.push(`${record.title} (\`${id}\`)`);
      descriptors.set(key, entry);
    }
  }
  totals.comparisons += (batch.comparisons || []).length;
}
assert.equal(totals.playlists, 32);
assert.equal(totals.additional, 1070);
write('relationships.md', inventory);
const related = ['# Internal descriptors and comparative knowledge', '',
  `${totals.descriptorOccurrences} descriptor occurrences across ${descriptors.size} distinct labels. This inventory includes the supplementary review. The labels remain internal.`, '',
  '| Descriptor | Reviewed playlists and stable IDs |', '| --- | --- |'];
for (const { descriptor, records: examples } of [...descriptors.values()].sort((a, b) => a.descriptor.localeCompare(b.descriptor))) {
  related.push(`| ${descriptor} | ${examples.join(', ')} |`);
}
related.push('', '## Comparative observations', '');
for (const batch of batches) {
  if (!batch.comparisons?.length) continue;
  related.push(`### Internal batch ${batch.batch}`, '');
  for (const { term, aspect, manifestations, sharedTrackEvidence, externalReferences = [] } of batch.comparisons) {
    related.push(`**${term || aspect}**`, '');
    for (const [id, summary] of Object.entries(manifestations)) {
      related.push(`- **${ids.get(id)}** (\`${id}\`)${externalReferences.includes(id) ? ' · External comparison' : ''}. ${summary}`);
    }
    if (sharedTrackEvidence) related.push(`- Shared evidence. ${sharedTrackEvidence.tracks.join(' / ')}. ${sharedTrackEvidence.summary}`);
    related.push('');
  }
}
write('descriptors-and-comparisons.md', related);
const candidates = read(new URL('candidates.json', folder));
assert.equal(vocabulary.size, 87);
assert.equal(candidates.filter(x => x.shortlisted).length, 13);
assert.equal(new Set(candidates.map(x => x.label.toLowerCase())).size, candidates.length);
const report = ['# Word Web vocabulary discovery', '',
  `This discovery pass begins with ${totals.relationships} validated contextual relationships across 31 planned reviews and the supplementary Songs to hate your ex to review. The complete relationship inventory stands independently. Candidate definitions and wider uses are proposals for Fletcher and George 82.`, '',
  '## Gaps in the 87 words', '',
  '- **Musical motion and control.** Groovy, Fast and Energetic describe feel, speed or energy. The reviews distinguish suspended flow, forward pressure and held-back release. Driving currently describes a listening situation.',
  '- **Expression and stance.** Anger, playfulness and empowerment can conceal whether delivery is sincere, resisting pressure, irreverent or spitefully dismissive.',
  '- **Texture and attention.** Shimmer, grain, heaviness and eeriness leave room for weightlessness, friction and how music absorbs a listener’s attention.',
  '- **Collective or emotional form.** Sing-along, Mystical and Theatrical leave room for anthemic identification and ritual-shaped participation.',
  '- **Useful distinctions that should remain contextual.** Cultural, melodic and experiential familiarity are manifestations of Familiar. Ordered transformation and the two routes into acousticky guitarry jams belong in sequence or selection criteria. Splitting every manifestation into a selectable word would obscure these relationships.', '',
  '## Recommended 13', '',
  candidates.filter(x => x.shortlisted).map(x => x.label).join(' · '), '',
  'These choices prioritize contrasting use. For example, Hypnotic + Tense could point to withheld release, while Hypnotic + Communal could point to ritual immersion. Earnest + Gritty could describe an exposed vocal performance. Viscous + Swaggering could describe fluid, unhurried delivery. These are interpretations to test, with no proposed forced results.', '',
  '## Candidate pool and evidence', '',
  'Quoted sentences are reproduced exactly from the internal inventory. A cited relationship may supply a nearby contrast rather than explicitly name the proposed word. Other catalogue examples are hypotheses, not new validations.', '',
];
for (const candidate of candidates) {
  const { label, exactEvidence, definition, plausible, nearest, delta, limit, rationale, shortlisted } = candidate;
  assert(![...vocabulary].some(word => word.toLowerCase() === label.toLowerCase()), label);
  report.push(`### ${label} · ${shortlisted ? 'Recommended' : 'Reserve or glossary'}`, '', definition, '', '**Supporting relationships**', '');
  for (const [title, number] of exactEvidence) {
    const record = records.get(title);
    const relation = record?.relationships[number - 1];
    assert(relation, `${label}: missing evidence for ${title} / ${number}`);
    report.push(`- **${title}** (\`${record.id}\` / ${number}${record.nomination ? ', supplementary review' : ''}). “${relation.summary}”`);
  }
  for (const example of plausible) assert(titles.has(example.split(' as a contrast')[0]), `${label}: unknown catalogue example ${example}`);
  report.push('', `**Plausible wider applications.** ${plausible.join(' · ')}.`, '',
    `**Closest existing words.** ${nearest}. ${delta}`, '', `**Ambiguity.** ${limit}`, '', `**Decision rationale.** ${rationale}`, '');
}
report.push('## Representing the eventual vocabulary across 167 playlists', '',
  '1. After approval, version each definition, its nearest approved terms and counterexamples. Keep the distinction between an expression, a listening effect and a selection rule explicit.',
  '2. Screen all 167 stable IDs against canonical copy, current evidence, attributed contextual relationships, representative tracks and the new definitions. Record supported, inferred, unresolved or explicitly reviewed negative evidence with scope. An absent association remains unknown.',
  '3. Preserve original excerpts, attribution, fingerprints, and relationship and playback links. Store new term evidence separately. Context-rich primary records can seed the process, while other records can start with source-grounded proposals without a quota.',
  '4. In a separately approved experiment, test contrast pairs, subset coverage and whole-query behavior before any calibration or interface changes. Include ordinary single-word and varied-cardinality combinations, and keep explanations grounded in attributed evidence.',
  '5. After separate implementation approval, verify all 100 selectable labels, the normal three-result path, and Road trip on complete selection using the canonical vocabulary length dynamically.', '');
write('discovery.md', report);
console.log(JSON.stringify({ ...totals, distinctDescriptors: descriptors.size, candidatePool: candidates.length, proposed: 13 }));
