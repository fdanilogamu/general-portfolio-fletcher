import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../../', import.meta.url);
const output = new URL('playlist-review/word-web-expanded-inventory/', root);
const read = path => JSON.parse(fs.readFileSync(new URL(path, root), 'utf8'));
const write = (name, value) => fs.writeFileSync(new URL(name, output), value);
const approved = ['Abrasive', 'Angular', 'Anthemic', 'Bittersweet', 'Buoyant', 'Ceremonial',
  'Defiant', 'Earnest', 'Ethereal', 'Hypnotic', 'Immersive', 'Irreverent', 'Propulsive',
  'Restrained', 'Sociable', 'Spiteful', 'Texturally rich', 'Unhurried', 'Visceral', 'Viscous'];
const decode = letter => approved[letter.charCodeAt(0) - 65];
const prior = read('_data/word_web_terms.json');
const candidates = new Map(read('playlist-review/word-web-vocabulary-discovery/candidates.json').map(x => [x.label, x]));
candidates.set('Bittersweet', {
  definition: 'Musical or emotional expression in which pleasure, beauty, affection or appreciation coexist with sadness, longing or emotional pain.',
  nearest: 'Melancholy, Wistful, Euphoric, Cathartic',
  delta: 'Requires positive and painful qualities to coexist. A primarily sad mood, longing for what might be, uplift alone, or the release of tension can occur separately.',
  limit: 'Contrasts across separate songs or sequential emotional states do not themselves establish coexistence. Check whether the positive part is in the sound, lyric, or listening experience.',
});
const additions = approved.map(label => {
  const { definition, nearest, delta, limit } = candidates.get(label);
  return { label, meaning: definition, closestExistingTerms: nearest.split(', '), distinction: delta, ambiguity: limit };
});
assert.equal(prior.length, 87);
assert.equal(new Set([...prior, ...additions].map(x => x.label.toLowerCase())).size, 107);
const spec = { version: 1, status: 'approved vocabulary, offline specification', total: 107, liveTotal: 87,
  terms: [...prior, ...additions], implementationNotes: {
    deferred: ['Poetic'], glossaryCandidate: ['Yeehaw'],
    completeSelection: 'Derive completeness from the canonical vocabulary length and selected canonical IDs; complete selection returns Road trip alone.',
  } };
write('vocabulary-107.json', JSON.stringify(spec, null, 2) + '\n');
const rows = read('_data/playlists.json');
const previous = new Map(read('playlist-review/word-web-richness-audit/catalogue.json').playlists.map(x => [x.id, x]));
const context = new Map();
const comparisons = [];
for (const batch of ['001', '002', '003', '004', '005', '006']) {
  const data = read(`scripts/playlist/contextual-knowledge/batch-${batch}.json`);
  for (const [id, record] of Object.entries(data.records)) {
    assert(!context.has(id));
    context.set(id, { batch, record, provenance: data.provenance });
  }
  for (const comparison of data.comparisons || []) comparisons.push({ batch, ...comparison });
}
const notes = read('playlist-review/word-web-expanded-inventory/screening-notes.json');
assert.equal(context.size, 32);
assert.equal(rows.length, 167);
assert.equal(Object.keys(notes.reviewed).length + Object.keys(notes.remaining).length, 167);
const scope = { c: 'collection', r: 'recurring', e: 'examples', u: 'unspecified' };
const aliases = {
  Abrasive: ['Gritty', 'Distorted'], Angular: ['Bouncy', 'Gritty', 'Tense'], Anthemic: ['Sing-along', 'Theatrical'],
  Bittersweet: ['Sad', 'Melancholy', 'Wistful', 'Euphoric'], Buoyant: ['Bouncy', 'Bubbly'], Ceremonial: ['Mystical', 'Communal'],
  Defiant: ['Angry', 'Empowering'], Earnest: ['Tender', 'Intimate'], Ethereal: ['Shimmering', 'Dreamlike'],
  Hypnotic: ['Groovy', 'Tense'], Immersive: ['Cinematic', 'Dreamlike'], Irreverent: ['Playful', 'Mischievous'],
  Propulsive: ['Fast', 'Energetic', 'Groovy'], Restrained: ['Gentle', 'Mellow', 'Tense'], Sociable: ['Communal', 'Party', 'Background'],
  Spiteful: ['Angry', 'Mischievous'], 'Texturally rich': ['Shimmering', 'Gritty', 'Electronic'],
  Unhurried: ['Relaxed', 'Mellow'], Visceral: ['Intense', 'Heavy'], Viscous: ['Smooth', 'Heavy'],
};
const records = rows.map(row => {
  const { id, title, vibe } = row;
  const old = previous.get(id);
  assert.equal(old.title, title);
  assert.equal(old.vibe, vibe);
  assert.equal(old.artists, row.artists);
  const checked = context.get(id);
  const note = notes.remaining[title];
  const signals = checked ? notes.reviewed[title] : note?.signals;
  assert(signals, `${title} is missing its screening pass`);
  assert(Boolean(note) !== Boolean(checked), title);
  const entries = {};
  for (const signal of signals.split(checked ? ' ' : ',')) {
    if (signal === '?') continue;
    const term = decode(signal[0]);
    assert(term && !entries[term], `${title} ${signal}`);
    if (checked) {
      const { record, provenance, batch } = checked;
      const [letter, reach, ...numbers] = signal;
      assert(scope[reach] && term === decode(letter));
      const evidence = numbers.join('').split(',').map(Number).map(n => {
        const rel = record.relationships[n - 1];
        assert(rel, `${title} ${signal}`);
        return { kind: 'validated contextual relationship', batch, id, number: n, quote: rel.summary,
          source: provenance[rel.source ?? 'validation'], originalScope: rel.scope,
          exampleGroups: (rel.examples || []).map(key => ({ key, ...record.trackEvidence[key],
            provenance: provenance[record.trackEvidence[key].source ?? 'interpretation'] })) };
      });
      if (title === 'Hello Mellow' && term === 'Earnest') evidence.push({
        kind: 'attributed representative-track evidence', batch, id, ...record.trackEvidence.earnestness,
        provenance: provenance.interpretation,
      });
      if (term === 'Viscous' || term === 'Ceremonial' || term === 'Sociable') {
        for (const x of comparisons.filter(x => Object.hasOwn(x.manifestations, id) &&
          (term === 'Viscous' ? x.aspect === 'Musical viscosity' : /Social character|Atmosphere|Mystical/.test(x.aspect ?? x.term)))) {
          evidence.push({ kind: 'comparative observation', batch: x.batch, quote: x.manifestations[id],
            aspect: x.aspect ?? x.term, provenance: 'Collaborative contextual comparison' });
        }
      }
      entries[term] = { status: reach === 'u' ? 'unresolved' : 'proposed', scope: scope[reach],
        validation: 'Prior evidence reviewed; the new association awaits curator review.', evidence };
    } else {
      assert(/^[A-T]\??$/.test(signal), signal);
      const supporting = old.associations.filter(a => aliases[term].includes(a.term) && a.strength > 0)
        .slice(0, 3).map(a => ({ term: a.term, layer: a.layer, review: a.review,
          source: a.source ?? a.provenance ?? a.layer, excerpt: a.evidence, reason: a.reason ?? null }));
      const evidence = [{ kind: 'canonical description', quote: vibe }];
      if (row.artists) evidence.push({ kind: 'representative roster, context only', names: row.artists });
      if (supporting.length) evidence.push({ kind: 'existing associations considered as context', entries: supporting });
      if (term === 'Viscous') {
        for (const x of comparisons.filter(x => x.aspect === 'Musical viscosity' && Object.hasOwn(x.manifestations, id))) {
          evidence.push({ kind: 'comparative observation', batch: x.batch, quote: x.manifestations[id],
            provenance: 'Collaborative contextual comparison' });
        }
      }
      entries[term] = { status: signal.endsWith('?') ? 'unresolved' : 'proposed',
        scope: 'unspecified', validation: 'Screening inference awaits curator review.', rationale: note.reason, evidence };
    }
  }
  const snapshot = createHash('sha256').update(JSON.stringify([title, vibe, row.artists ?? null, row.songs ?? null])).digest('hex');
  const assessments = Object.fromEntries(approved.map(term => [term, entries[term] ??
    { status: 'unresolved', scope: 'unspecified', reason: 'No discriminating evidence established in this screen.' }]));
  return { id, title, branch: row.branch, group: row.group, snapshot, individuallyReviewed: Boolean(checked),
    sourceBatch: checked?.batch ?? null, screeningNote: note?.reason ?? null, assessments };
});
const count = (r, status) => Object.values(r.assessments).filter(x => x.status === status).length;
const termStats = additions.map(({ label }) => ({
  term: label,
  proposed: records.filter(x => x.assessments[label].status === 'proposed').length,
  reviewedSource: records.filter(x => x.individuallyReviewed && x.assessments[label].status === 'proposed').length,
  unresolvedWithLead: records.filter(x => x.assessments[label].status === 'unresolved' && x.assessments[label].evidence).length,
}));
const group = items => ({
  playlists: items.length, withProposals: items.filter(x => count(x, 'proposed') > 0).length,
  proposals: items.reduce((sum, x) => sum + count(x, 'proposed'), 0),
});
const summary = {
  cells: rows.length * approved.length, all: group(records), reviewed: group(records.filter(r => r.individuallyReviewed)),
  other: group(records.filter(r => !r.individuallyReviewed)),
  unresolvedWithLead: termStats.reduce((n, r) => n + r.unresolvedWithLead, 0),
  byScope: Object.fromEntries(Object.values(scope).map(s => [s, records.flatMap(x => Object.values(x.assessments))
    .filter(x => x.status === 'proposed' && x.scope === s).length])),
};
assert.equal(summary.cells, 3340);
write('associations.json', JSON.stringify({ version: 1, summary, termStats, records }, null, 2) + '\n');
const cell = value => String(value).replaceAll('|', '\\|');
const table = (head, entries) => [head, head.map(() => '---'), ...entries].map(row => '| ' + row.map(cell).join(' | ') + ' |').join('\n');
const report = ['# Approved Word Web expansion — screening results', '',
  'The separate specification carries the 87 production terms in order and adds the 20 approved terms. The live selector still uses 87. New playlist associations are proposals. Existing curator validation applies to cited evidence, with new assignments awaiting review.', '',
  `All ${summary.cells.toLocaleString('en-US')} playlist–term pairs were screened. ${summary.all.proposals} proposals span ${summary.all.withProposals} playlists. ${summary.unresolvedWithLead} unresolved cells have an explicit lead or ambiguity. The remaining unresolved cells have no discriminating evidence established. Absence never means contradiction.`, '',
  `The 32 individually reviewed playlists contribute ${summary.reviewed.proposals} proposals. The other 135 contribute ${summary.other.proposals} proposals across ${summary.other.withProposals} playlists. Every other playlist has a specific screening note, including those without proposals. Evidence can be sparse, and no quota applies.`, '',
  '## Coverage by term', '',
  table(['Term', 'Proposed playlists', 'From reviewed records', 'From other records', 'Unresolved with lead', 'Unresolved total'],
    termStats.map(x => [x.term, x.proposed, x.reviewedSource, x.proposed - x.reviewedSource, x.unresolvedWithLead, 167 - x.proposed])), '',
  '## Coverage by playlist', '',
  table(['Playlist', 'Stable ID', 'Proposals', 'Unresolved', 'Unresolved with leads', 'Screening rationale'],
    records.map(x => [x.title, x.id, Object.entries(x.assessments).filter(([, e]) => e.status === 'proposed')
      .map(([label, e]) => label + ' (' + e.scope + ')').join(', ') || 'None',
    count(x, 'unresolved'),
    Object.entries(x.assessments).filter(([, e]) => e.status === 'unresolved' && e.evidence).map(([label]) => label).join(', ') || '—',
    x.screeningNote ?? 'See exact reviewed relationships and cited track groups in the data.'])), '',
];
write('coverage.md', report.join('\n') + '\n');
const vocabReport = ['# Approved 107-word vocabulary', '',
  'The original 87 definitions and semantic families are retained verbatim in the specification. The 20 additions below retain the approved discovery definitions. Bittersweet uses the supplied approved definition. This is an offline specification.', '',
  table(['Approved addition', 'Definition', 'Closest existing words', 'Distinction'],
    additions.map(x => [x.label, x.meaning, x.closestExistingTerms.join(', '), x.distinction])), '',
  '## Original 87', '',
  table(['Word', 'Unchanged definition'], prior.map(x => [x.label, x.meaning])), '',
  'Poetic is deferred. Yeehaw remains a Glossary of Musical Nonsense candidate. When the live vocabulary changes, determine whether every canonical label is selected by comparing against the vocabulary itself. That complete selection still returns Road trip alone.', ''];
write('vocabulary-107.md', vocabReport.join('\n'));
console.log(JSON.stringify({ summary, termStats }));
