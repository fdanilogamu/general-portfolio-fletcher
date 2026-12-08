import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = name => JSON.parse(fs.readFileSync(new URL(`../../_data/${name}.json`, import.meta.url)));
const playlists = read('playlists');
const target = new URL('../../_data/word_web_artist_enrichment.json', import.meta.url);
const previous = fs.existsSync(target) ? read('word_web_artist_enrichment').profiles : {};
const rechecked = new Set(process.argv.slice(2));
const labels = new Set(read('word_web_terms').map(term => term.label));
const notes = new Map();
const strong = new Set([
  'Hardcore Pain', 'The Rave', 'Block Party', 'Beep Boops', 'DIGITAL stuff',
  'Digital creatures', 'Multi-cultural Grunge', 'Picky romantic', 'Midnight Molasses',
  'Weyo weyo', 'Soda Monito', 'Bossa novita', 'Camilo Depresso', 'Elven Party',
]);
const narrow = new Set(['Camilo Depresso', 'Camilo Yearn', 'Camilo Romanticoso', 'Camilo recent jams',
  'Camilo Hype', 'Shakira Hype', 'Bad bunny hype']);
const rejected = {
  'Camilo Depresso': 'Upbeat tropical pop and cheerful romantic delivery characterize other Camilo material. They do not follow for a selection of his saddest songs.',
  'Multi-cultural Grunge': 'Shakira’s dance-pop and Say Anything’s pop-punk scene identity do not independently establish the shared sound. The documented pairing supports overlapping guitar texture, melody and expressive delivery.',
  'Picky romantic': 'The taste for bright pop and romantic feeling does not supply an Emo or R&B association just because Fall Out Boy and Beyoncé appear.',
  'Elven Party': 'Florence’s theatrical intensity alone does not establish Intense for the quirky electronic dance selection.',
  'Midnight Molasses': 'T-Pain’s more energetic club material does not establish Party or Explosive for this slow-feeling R&B selection.',
  'Shrek B-Side': 'A hypothetical soundtrack can accommodate pop-punk and ballads side by side. Neither can be inferred across the selection from the mixed roster.',
  'Shorties': 'Duration explains why the named artists coexist. It does not establish a shared instrumental or expressive trait.',
  "Closer and that's it": 'The title coincidence links artists as different as Nine Inch Nails and Ne-Yo. Their general styles do not transfer to the whole playlist.',
  'Perreo despechoso': 'A danceable dembow pulse does not establish Sexy. Hard club cuts from some of these artists are prior knowledge about their catalogs, not evidence about this selection.',
  'Camilo recent jams': 'Recency and rotation supply no additional stylistic constraint. Artist-wide proposals are already recorded for the general Camilo collection.',
};
const source = new URL('word-web-artist-notes.txt', import.meta.url);
for (const line of fs.readFileSync(source, 'utf8').trim().split(/\r?\n/)) {
  const [title, artists, words, reason] = line.split('|');
  assert(!notes.has(title) && reason, title);
  assert(words.split(',').every(word => labels.has(word)), `${title}: ${words}`);
  notes.set(title, { artists: artists.split(', '), words: words.split(','), reason });
}
const profiles = {};
for (const row of playlists) {
  const { id, title, vibe, artists } = row;
  const note = notes.get(title);
  notes.delete(title);
  assert(!note || note.artists.every(artist => artists?.includes(artist)), title);
  const scope = /catch-all|aggregate|variety of genres|time capsule|across genres and moods|massive collection/i.test(vibe)
    ? 'broad aggregate' : 'specific collection';
  const shape = !artists ? 'no artists' : narrow.has(title) || !artists.includes(',')
    ? 'artist-specific' : 'mixed artists';
  const confidence = strong.has(title) ? 'high' : 'medium';
  const strength = confidence === 'high' ? 0.51 : 0.46;
  const associations = Object.fromEntries((note?.words || []).map(term => [term, {
    kind: 'artist',
    artists: note.artists,
    evidence: vibe,
    reason: note.reason,
    confidence,
    strength,
    provenance: 'assistant musical knowledge',
    review: 'proposed',
  }]));
  profiles[id] = {
    snapshot: JSON.stringify([vibe, title, artists ?? null, row.language ?? null,
      row.songs ?? null, row.hours ?? null, row.link ?? null]),
    scope, shape,
    assessment: rejected[title] || (note ? 'Read the musical context alongside the documented selection.' :
      artists ? 'The artist list and selection criterion did not establish a sufficiently specific additional musical quality.' :
        'Representative artists are unavailable.'),
    associations,
  };
  if (note && previous[id] && previous[id].snapshot !== profiles[id].snapshot) {
    assert(rechecked.has(id), `Recheck musical notes for ${title}, then pass ${id} to acknowledge the metadata change.`);
  }
}
assert.equal(notes.size, 0, [...notes.keys()].join(', '));
fs.writeFileSync(target,
  JSON.stringify({ version: 1, profiles }, null, 2) + '\n');
