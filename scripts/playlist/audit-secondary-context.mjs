import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = path => JSON.parse(fs.readFileSync(new URL(path, root)));
const output = 'playlist-review/word-web-secondary-audit/';
const primary = new Map();
for (const batch of ['001', '002', '003', '004']) {
  const { records } = read(`scripts/playlist/contextual-knowledge/batch-${batch}.json`);
  for (const [id, record] of Object.entries(records)) {
    assert(!primary.has(id), id);
    primary.set(id, { ...record, batch });
  }
}
const existing = read('playlist-review/word-web-richness-audit/catalogue.json').playlists;
const current = read('_data/playlists.json');
const nominations = read(output + 'nominations.json');
assert.equal(existing.length, 167);
assert.deepEqual(current.map(row => row.id), existing.map(row => row.id));
assert.equal(primary.size, 19);
assert.equal(new Set(nominations.map(n => n.title)).size, nominations.length);
assert(nominations.every(n => current.some(row => row.title === n.title && !primary.has(row.id))));

const md = text => String(text).replaceAll('|', '\\|').replace(/\s*\n\s*/g, ' ');
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map(
  row => `| ${row.map(md).join(' | ')} |`).join('\n');
const screened = existing.map((row, i) => {
  const now = current[i];
  assert.equal(row.vibe, now.vibe);
  assert.equal(row.artists, now.artists);
  const context = primary.get(row.id);
  const note = nominations.find(n => n.title === row.title);
  const cues = [];
  if (/\b(catch.all|all kinds|large|massive|wide variety|across genres|time capsule|various manifestations)\b/i.test(row.vibe)) cues.push('breadth or archive');
  if (/\b(imagine|you.re at|you’re at|feels like|essence|soundtrack|as if|for when)\b/i.test(row.vibe)) cues.push('scene, feeling or metaphor');
  if (/\b(without|alongside|coexist|despite|rather than|even when|at the same time|compared|along with)\b/i.test(row.vibe)) cues.push('contrast or boundary');
  if (/\b(starting|eventually|listen in order|progress|arc|build|gradually)\b/i.test(row.vibe)) cues.push('sequence or change');
  if (/\b(familiar|nostalgi\w+|grew up|childhood|remember|time capsule|recogniz\w+)\b/i.test(row.vibe)) cues.push('recognition or memory');
  if (/\b(title|runtime|duration|language|the word|songs with the same|length)\b/i.test(row.vibe)) cues.push('possible nonsonic rule');
  const flags = [];
  if (!row.richness.families) flags.push('no qualifying facet');
  else if (row.richness.families <= 3) flags.push('narrow qualifying breadth');
  if (!row.richness.documented && row.richness.inferred) flags.push('inference without qualifying documented facet');
  if (row.concentration.topTwoShare >= 0.6) flags.push('top two families at least 60%');
  if (row.specificity.canonicalUnits < 2) flags.push('fewer than two documented excerpts');
  if (!row.visibility.production.top10) flags.push('no production top ten');
  const decision = context ? 'Primary complete' : note?.priority || 'Deferred';
  return {
    id: row.id, title: row.title, branch: row.branch, group: row.group, decision,
    description: row.vibe, artists: now.artists ?? null, songs: now.songs ?? null,
    richness: row.richness, concentration: row.concentration, specificity: row.specificity,
    visibility: row.visibility, curatorialComplexity: row.curatorialComplexity, cues, flags,
    contextualEvidence: context ? { batch: context.batch, additional: context.associations.additional.length,
      reaffirmed: context.associations.reaffirmed.length, relationships: context.relationships.length,
      descriptors: context.descriptors?.length || 0, representativeGroups: Object.keys(context.trackEvidence).length } : null,
  };
});
const remaining = screened.filter(row => !row.contextualEvidence);
const counts = {
  screened: screened.length, primaryComplete: primary.size, remaining: remaining.length,
  shortlisted: nominations.length, deferred: remaining.length - nominations.length,
  noQualifyingFacet: remaining.filter(x => !x.richness.families).length,
  narrowBreadth: remaining.filter(x => x.richness.families > 0 && x.richness.families <= 3).length,
  concentrated: remaining.filter(x => x.concentration.topTwoShare >= 0.6).length,
  inferenceWithoutDocumented: remaining.filter(x => !x.richness.documented && x.richness.inferred).length,
  noProductionTopTen: remaining.filter(x => !x.visibility.production.top10).length,
  noTopTenInFourViews: remaining.filter(x => ['production','wholeHybrid','contextCross','candidateCombined']
    .every(view => !x.visibility[view].top10)).length,
};
const primaryTotals = Object.fromEntries(['additional', 'reaffirmed', 'relationships', 'descriptors', 'representativeGroups']
  .map(key => [key, screened.reduce((sum, x) => sum + (x.contextualEvidence?.[key] || 0), 0)]));
assert.equal(primaryTotals.additional, 538);
fs.writeFileSync(new URL(output + 'catalogue.json', root), JSON.stringify({ counts, primaryTotals, screened }, null, 2) + '\n');
const overview = [
  '# Secondary semantic vulnerability audit', '',
  `Screened **${counts.screened}** playlists, including **${primary.size}** completed primary records. Shortlisted **${counts.shortlisted}** of the ${counts.remaining} remaining and deferred ${counts.deferred}.`, '',
  '## Method and limits', '',
  'Start with the existing production facets, canonical text and roster, then check evidence provenance, concentration by semantic family, and retrieval exposure in four saved ranking views. Use the validated primary records as examples of what the old representation misses. Their relationships and track examples remain unscored. Production visibility reports baseline behavior and offers no measure of whether the primary enrichment improved retrieval.', '',
  'Review suggests a vulnerability when there is a credible musical question about how the selection works and a realistic way to resolve it from a track sample. Broad or metaphorical descriptions can be highly specific to a listener even when usable sonic evidence is sparse. Screening cues are descriptive text matches for triage. They are neither labels nor automatic reasons for nomination. The shortlist also considers value as a comparison or taxonomy anchor.', '',
  'The five dimensions appear below as qualifying breadth and provenance, concentration in the two strongest families, distinct canonical and inferred evidence units, saved-suite exposure, and scope, roster and conceptual cues. A single canonical excerpt can describe rich context. Excerpt counts indicate traceability and do not measure how often musical traits coexist. Absence from the top ten does not establish low relevance on untested queries.', '',
  `Among the ${remaining.length} outside the primary round, ${counts.noQualifyingFacet} have no qualifying facets, ${counts.narrowBreadth} have one to three qualifying families, ${counts.concentrated} place at least 60% of qualifying family mass in their two strongest families, and ${counts.inferenceWithoutDocumented} rely on qualifying inferred traits without a qualifying documented or editorial trait. ${counts.noProductionTopTen} never appear in a production top ten in this suite and ${counts.noTopTenInFourViews} never appear in any of the four tracked top-ten views. These groups overlap.`, '',
  '## How primary findings changed the screen', '',
  '- **Criteria versus available experiences.** acousticky guitarry jams admits acoustic and guitar-driven tracks through separate routes. This motivates questions about minimum qualifying gestures in Hoedown party and the underlying test in Picky.',
  '- **Purpose versus content.** Hype Sad sustains sadness, Rush Jams discharges tension and Heartwrenching shit seeks overwhelming depth. Strength potion adds an ordered transformation that a flat feature list cannot capture.',
  '- **Manifestation versus label.** Creatures and Suburban Creatures both support Wild through different relationships to social restraint. Multi-cultural Grunge and Rush Jams for Girls likewise warrant specific cross-collection comparisons.',
  '- **Multiple kinds of recognition.** Soda Mono and Heartwrenching shit illustrate cultural and experiential familiarity. Early 2k Hip Hop and R&B is a candidate for distinguishing era, scene and personal recognition across a broad collection.', '',
  'Low visibility alone did not earn a place. For example, Shorties and Closer and that’s it have clear nonsonic inclusion rules. Camilo recent jams is governed by rotation. Their low scores do not alone justify imposing a shared sonic identity. Conversely, documented emotional transformation earned Strength potion a place even with stronger starting evidence.', '',
  '## Catalogue screen', '',
  table(['Playlist', 'Stable ID', 'Richness D/I/M', 'Families / top-two share', 'Evidence units D/I',
    'Top tens P/W/X/C', 'Scope / roster and cues', 'Decision'],
    screened.map(x => [x.title, x.id, [x.richness.documented, x.richness.inferred, x.richness.modelOnly].join('/'),
      `${x.richness.families} / ${x.concentration.topTwoShare == null ? '—' : Math.round(x.concentration.topTwoShare * 100) + '%'}`,
      `${x.specificity.canonicalUnits}/${x.specificity.inferredUnits}`,
      ['production','wholeHybrid','contextCross','candidateCombined'].map(view => x.visibility[view].top10).join('/'),
      [x.curatorialComplexity.scope, x.curatorialComplexity.roster, ...x.cues].join(' · '),
      x.contextualEvidence ? `Primary complete · ${x.contextualEvidence.additional} additions, ${x.contextualEvidence.relationships} relationships` : x.decision])), '',
  'D/I/M denotes documented or editorial, inferred, and model-only facets at the production evidence floor. P/W/X/C denotes production, whole-query hybrid, contextual cross-encoder, and combined. Whole-query contains 69 trials. The other three contain 83.',
];
fs.writeFileSync(new URL(output + 'catalogue.md', root), overview.join('\n') + '\n');
const ranks = [
  '# Secondary shortlist and review order', '',
  'Review **12 candidates in two batches of six**. This keeps two integration and verification cycles and avoids a separate two-playlist tail. The first batch covers foundational distinctions. The second adds contrasting cases and broad collections. These are audit hypotheses for collaborative validation.', '',
];
for (const [i, n] of nominations.entries()) {
  const x = screened.find(row => row.title === n.title);
  ranks.push(`## ${i + 1}. ${n.title}`, '', `**${n.priority}** · \`${x.id}\``, '', n.gap, '',
    `**Review focus.** ${n.diagnostic}. ${x.richness.families} qualifying families. Production top ten in ${x.visibility.production.top10} of 83 selections.`,
    '', ...n.questions.map(q => '- ' + q), '');
}
fs.writeFileSync(new URL(output + 'priorities.md', root), ranks.join('\n'));
const inventory = ['# Complete primary enrichment inventory', '',
  'All 19 primary nominations have a validated internal record. Additional and reaffirmed terms remain unscored.', '',
  table(['Batch', 'Playlist', 'Stable ID', 'Additional', 'Reaffirmed', 'Relationships', 'Internal descriptors', 'Evidence groups'],
    [...primary].map(([id, r]) => [r.batch, r.title, id, r.associations.additional.length, r.associations.reaffirmed.length,
      r.relationships.length, r.descriptors?.length || 0, Object.keys(r.trackEvidence).length])),
  '', `Cumulative totals are **${primaryTotals.additional} additional terms, ${primaryTotals.reaffirmed} reaffirmations, ${primaryTotals.relationships} relationships, ${primaryTotals.descriptors} descriptors, and ${primaryTotals.representativeGroups} track-evidence groups**.`, ''];
fs.writeFileSync(new URL(output + 'primary-inventory.md', root), inventory.join('\n'));
console.log(JSON.stringify({ counts, primaryTotals }, null, 2));
