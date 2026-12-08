import fs from 'node:fs';

const path = name => new URL(`../../_data/${name}.json`, import.meta.url);
const read = name => JSON.parse(fs.readFileSync(path(name), 'utf8'));
const records = read('playlists');
const terms = read('word_web_terms');
const editorial = read('word_web_editorial').associations;
const model = read('word_web_semantic');
const settings = read('word_web_settings');

const direct = {
  Sad: 'sadness|sad music|sad songs|feeling sad|you.re sad|saddest',
  Melancholy: 'melancholy|melancholic',
  Wistful: 'wistful|bittersweet',
  Heartbroken: 'heartbreak|breakup songs|romantic disappointment',
  Yearning: 'yearning|longing|wanting or missing someone',
  Lonely: 'loneliness|feeling lonely',
  Angry: 'anger|indignation|mad about it|resentment',
  Anguished: 'anguish|desperate vocals',
  Tender: 'tenderness|tender affection',
  Romantic: 'romance|romantic affection|romantic quality|being in love',
  Flirty: 'flirtation|flirtatious',
  Sensual: 'sensuality|sensual',
  Sexy: 'sexiness|sexy music|sexy songs|seductive|sexual desire|seduction|horniness|horny',
  Joyful: 'joyful|genuinely joyful|sheer delight',
  Hopeful: 'hopeful',
  Optimistic: 'optimistic|optimism',
  Empowering: 'restoring your confidence|romantic independence|empowering',
  Cathartic: 'scream some of that pain|cathartic',
  Relaxed: 'relaxed|laid.back|unhurried',
  Mellow: 'mellow|low.key',
  Gentle: 'gentle sound|softer and quieter|quieter and softer',
  Sleepy: 'already in bed|sleepy music',
  Energetic: 'high.energy|energetic|high.octane',
  Intense: 'intensely|emotional intensity|overwhelmingly strong',
  Fast: 'high bpm|rapid vocal delivery',
  Bouncy: 'bouncy|bouncing|bounciness',
  Groovy: 'groove|grooves|groovy',
  Funky: 'funky|syncopation',
  Tense: 'tense|waiting for a drop that never comes',
  Explosive: 'physically rattle|outrageously energetic',
  Chaotic: 'chaotic|chaos',
  Warm: 'warm vocals|warmth|full.bodied sound|warm.*?music',
  Smooth: 'smooth grooves|smooth r&b|smooth sound',
  Bright: 'bright instrumentation|melodic brightness|treble.heavy|bright, bubbly|bright, playful|bright, intensely',
  Shimmering: 'shimmering|sparkly',
  Heavy: 'heavy, emotionally|things are getting heavy|heavy instrumentation',
  Gritty: 'dirty instrumentation|grunginess|gritty',
  Distorted: 'distorted|distortion',
  'Bass-driven': 'expressive basslines|bass.driven|bass.heavy',
  Melodic: 'melodic|catchy melodies',
  Catchy: 'catchy|memorable hooks',
  Acoustic: 'acoustic|acousticky',
  'Guitar-driven': 'guitar.driven|guitar pop',
  Electronic: 'electronic|synths|synthesized',
  Soulful: 'soulful vocals|soulful delivery',
  Poppy: 'poppy|poppiness',
  Playful: 'playful|playfulness|playfully',
  Bubbly: 'bubbly|effervescent',
  Mischievous: 'mischievous|mischief',
  Dark: 'dark,|sinister|menacing',
  Eerie: 'ominous|uncanny|unsettling',
  Wild: 'wildness|untamed|feral',
  Mystical: 'mystical',
  Dreamlike: 'dreamlike|surreal|otherworldly',
  Theatrical: 'theatrical|imaginary audience',
  Cinematic: 'cinematic|coming.of.age movie|plot point',
  Intimate: 'intimate|intimacy',
  Swaggering: 'swagger|strutting',
  Euphoric: 'euphoria|euphoric',
  Tropical: 'tropical|afro.caribbean rhythms',
  Feminine: 'femininity|feminine|girliness|girlier musical repertoire',
  Masculine: 'boyish|masculine',
  Carefree: 'carefree',
  Confident: 'confident|confidence|cocky',
  Bohemian: 'bohemian',
  Nostalgic: 'nostalgia|nostalgic',
  Familiar: 'familiar|know practically every song|know the words',
  Retro: 'retro|oldies',
  Danceable: 'danceable|dance to|want to dance|wanna dance|dancing|dance moves',
  'Sing-along': 'sing along|sing loudly|sing dramatically|singing along',
  Background: 'background|carry on (a |your )?conversation|ignorable in conversation',
  Driving: 'driving|car with friends|road trip|unhurried drive',
  Workout: 'jogging|toe raises|workout',
  Party: 'at a party|party atmosphere|nightclub|dance floor|block party|rooftop party|wanna party',
  Communal: 'communal|collectively',
  Reflective: 'introspective|thought.provoking|reflective',
  Pop: 'pop|dance.pop|electropop',
  Rock: 'rock|pop.punk|post.punk',
  Folk: 'folk|folky|folk.rock',
  'Hip-hop': 'hip.hop|rap music|crunk',
  'R&B': 'r&b|rhythm and blues',
  Reggaetón: 'reggaet[oó]n|perreo',
  Reggae: 'reggae',
  Salsa: 'salsa',
  Ballads: 'ballads|baladas',
  Emo: 'emo|emo.est',
  Queer: 'queer|gay nightclub',
};
const contextual = {
  Hopeful: ['life ahead of you|things aren.t necessarily better yet', 'The notes frame the future as an open possibility.'],
  Tense: ['stressed|stressful', 'The listening scene in the notes involves stress.'],
  Distorted: ['faulty crt', 'The notes evoke a faulty CRT, suggesting a distorted texture.'],
  Mystical: ['ceremonial|bioluminescent trees', 'The notes evoke a ritual or an otherworldly scene.'],
  Bubbly: ['fluffiest music|sparkly.{0,35}bounciness|cheeky rhythms|bouncy, playful', 'The notes describe a buoyant, springy musical feel.'],
  Groovy: ['rhythmic momentum|contagious beats|consistently bumpin|wiggle a bit|rhythmically punchy', 'The notes emphasize rhythm that draws the listener into movement.'],
  Eerie: ['sinister|menacing|accidentally interrupted a ritual|dark, instinctive and untamed', 'The notes suggest an unsettling atmosphere.'],
  Wistful: ['sounds of my childhood|revisit the sounds|feeling of yearning|missing someone', 'The notes suggest looking back or missing something.'],
  Gentle: ['softer, more intimate|quieter, more intimate|without going full hype', 'The notes emphasize a softer or more restrained experience.'],
  Carefree: ['sing loudly and unflatteringly|whole day at your disposal|without having to summon any particular intensity', 'The scene suggests low-pressure enjoyment.'],
  Intimate: ['under the covers|quiet.*?soulful vocals', 'The notes suggest private or close listening.'],
  Reflective: ['musical history|emotional arc', 'The notes give the listener room to reflect on the feelings or memories involved.'],
  Communal: ['with your neighbors|imagine.*?everyone|everybody knows|obligatory group dances', 'The notes describe participation shared by a group.'],
  Electronic: ['robot band|robot dj|made on a computer|digitally mixed', 'The notes describe computer-made or digitally shaped sound.'],
  Relaxed: ['carry on (a |your )?conversation|go about whatever|comfortable.*?playing|ignorable in conversation', 'The notes describe music that leaves room for other activities.'],
};
const artistSources = {
  caribbean: 'https://www.loc.gov/static/programs/national-recording-preservation-board/documents/Gasolina_Rivera-Rideau.pdf',
  perreo: 'https://www.grammy.com/news/8-latinx-rappers-to-know-videos/',
  johnson: 'https://jackjohnsonmusic.com/a_conversation_with_jack_johnson/',
  atl: 'https://everythingiswine.alltimelow.com/pages/about',
  bass: 'https://thundercat.bandcamp.com/album/apocalypse-ten-year-anniversary-edition',
};
const strengths = { canonical: .72, contextual: .57, artist: .49, weak_artist: .34 };
const confidence = { canonical: 'high', contextual: 'medium', artist: 'medium', weak_artist: 'low' };
const scopes = {
  profiles: {},
  version: 1,
  method: 'description cues and context-gated, sourced artist anchors',
  strengths,
  artistSources,
};
const recognized = new Set(terms.map(term => term.label));

function match(vibe, pattern) {
  const expression = new RegExp(`(?<![\\p{L}])(?:${pattern})(?![\\p{L}])`, 'iu');
  return vibe.split(/(?<=[.!?])\s+(?=[A-Z¿¡])/).find(text => {
    const found = expression.exec(text);
    if (!found) return false;
    const prior = text.slice(Math.max(0, found.index - 45), found.index);
    return !/\b(?:not|without|never|isn.t|aren.t|weren.t|don.t|doesn.t|rather than|instead of)\b[^,;.!?]*$/i.test(prior);
  });
}

const normalize = text => text.normalize('NFC').toLowerCase().trim();
const artistNames = value => (value || '').split(',').map(normalize);

for (const row of records) {
  const current = editorial[row.id] || {};
  const artists = artistNames(row.artists);
  const associations = {};
  const unresolved = [];
  const modelProfile = model.profiles[row.id];
  function add(label, kind, evidence, reason, sources = [], anchors = []) {
    if (!recognized.has(label) || current[label] || associations[label] || !evidence) return;
    if (settings.editorialOnly.includes(label) && kind !== 'canonical') return;
    const index = model.labels.indexOf(label);
    const baseline = settings.editorialOnly.includes(label) ? 0 : settings.modelWeight *
      Math.min(1, Math.max(0, (modelProfile.affinity[index] / 1000 - settings.modelFloor) /
        (settings.modelCeiling - settings.modelFloor)));
    const candidate = {
      strength: strengths[kind], evidence, kind, confidence: confidence[kind],
      source: sources.length ? ['canonical vibe', 'representative artists', ...sources] : ['canonical vibe'],
      reason, review: 'proposed', ...(anchors.length && { artists: anchors }),
    };
    if (kind === 'weak_artist') {
      unresolved.push({ term: label, ...candidate });
      return;
    }
    if (candidate.strength - baseline >= .08) associations[label] = candidate;
  }
  for (const [label, pattern] of Object.entries(direct)) {
    const evidence = match(row.vibe, pattern);
    if (evidence) add(label, 'canonical', evidence, `The playlist notes directly describe ${label.toLowerCase()}.`);
  }
  for (const [label, [pattern, reason]] of Object.entries(contextual)) {
    add(label, 'contextual', match(row.vibe, pattern), reason);
  }

  const perreo = match(row.vibe, 'reggaet[oó]n|perreo');
  const caribbean = (row.artists || '').split(',').map(name => name.trim()).filter(name =>
    ['daddy yankee', 'don omar', 'tego calderon', 'tego calderón', 'wisin & yandel', 'bad bunny'].includes(normalize(name)));
  if (perreo && caribbean.length >= 2) {
    add('Tropical', 'artist', perreo,
      'The notes identify perreo or reggaetón, and the listed artists point to Caribbean dance rhythms.',
      [artistSources.caribbean, artistSources.perreo], caribbean);
    add('Groovy', 'artist', perreo,
      'The notes place it in reggaetón or perreo, and the listed artists give context for its dance rhythm.',
      [artistSources.caribbean, artistSources.perreo], caribbean);
    if (!match(row.vibe, direct.Sexy)) {
      add('Sexy', 'weak_artist', perreo,
        'Perreo can be sensual, but the roster and idiom alone do not establish sexiness for this collection.',
        [artistSources.caribbean], caribbean);
    }
  }
  // An artist is sufficient context only when the description explicitly makes
  // the record a collection built around that artist, rather than a mood subset.
  if (artists.length === 1 && artists[0] === 'jack johnson' && /catch-all jack johnson/i.test(row.vibe)) {
    for (const label of ['Acoustic', 'Guitar-driven', 'Mellow', 'Folk']) {
      add(label, 'artist', row.vibe,
        'The notes describe a broad Jack Johnson collection. His documented acoustic folk-rock style gives context.',
        [artistSources.johnson], ['Jack Johnson']);
    }
  }
  if (artists.length === 1 && artists[0] === 'all time low' && /just music by all time low/i.test(row.vibe)) {
    for (const label of ['Pop', 'Rock']) add(label, 'artist', row.vibe,
      'The notes identify an All Time Low collection. The band documents a catalogue spanning pop, punk and alternative rock.',
      [artistSources.atl], ['All Time Low']);
  }
  if (artists.includes('thundercat') && match(row.vibe, 'expressive basslines')) {
    add('Soulful', 'weak_artist', match(row.vibe, 'expressive basslines'),
      'Thundercat’s work crosses soul and funk, but the playlist notes specify bass and groove rather than vocal delivery.',
      [artistSources.bass], ['Thundercat']);
  }

  scopes.profiles[row.id] = {
    snapshot: JSON.stringify([row.vibe, row.title, row.artists ?? null, row.language ?? null,
      row.songs ?? null, row.hours ?? null, row.link ?? null]),
    existing: Object.keys(current),
    associations,
    ...(unresolved.length && { unresolved }),
    assessment: Object.keys(associations).length ? 'evidence-supported additions' :
      'no new supported association above the existing representation',
  };
}
fs.writeFileSync(path('word_web_enrichment'), JSON.stringify(scopes, null, 2) + '\n');
console.log(`Evaluated ${records.length} playlists against ${terms.length} terms.`);
