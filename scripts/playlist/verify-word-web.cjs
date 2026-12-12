const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const records = require('../../_data/playlists.json');
const artwork = require('../../_data/playlist_artwork.json');
const glossaryMemberships = require('../../_data/glossary_memberships.json');
const crypto = require('node:crypto');

const prefix = '/0-things-i-do-for-fun/spotify/';
const base = process.argv[2];
const output = path.resolve(process.argv[3] || 'playlist-review/word-web-v1');
const queries = [
  ['Heartbroken', 'Sexy', 'Tropical'],
  ['Gentle', 'Eerie', 'Explosive'],
  ['Bubbly', 'Romantic', 'Groovy'],
  ['Sad', 'Yearning', 'Intense'],
  ['Bright', 'Heartbroken', 'Danceable'],
  ['Relaxed', 'Groovy', 'Driving'],
  ['Mystical', 'Shimmering', 'Danceable'],
  ['Sexy', 'Playful', 'Energetic', 'Tender', 'Mischievous'],
  ['Acoustic', 'Bright', 'Folk'],
  ['Dark', 'Wild', 'Electronic'],
  ['Funky'],
  ['Mellow', 'Relaxed', 'Gentle'],
  ['Relaxed', 'Energetic', 'Bright', 'Sad'],
  ['Melancholy', 'Hype'],
];

async function verify() {
  const { recommend } = await import('../../assets/js/word-web-ranking.mjs');
  const { recommendForDisplay } = await import('../../assets/js/word-web-display.mjs');
  const { describeMatch } = await import('../../assets/js/word-web-explanations.mjs');
  const response = await fetch(base + prefix + 'word-web-data.json');
  assert.equal(response.status, 200);
  const raw = await response.json();
  const { enrichWordWeb } = await import('../../assets/js/word-web-enrichment.mjs');
  const data = enrichWordWeb(raw);
  assert.deepEqual(Object.keys(raw.artistEnrichment.profiles).sort(), Object.keys(raw.catalog).sort());
  const jack = records.find(record => record.title === 'Jack jams').id;
  assert(data.artistEvidence[jack].Groovy.artists.includes('Jack Johnson'));
  const legacy = { ...data, contextual: undefined };
  const jackResult = recommend(legacy, ['Groovy'], records.length).find(row => row.id === jack);
  const jackExplanation = describeMatch(jackResult, legacy);
  assert.deepEqual(jackExplanation.validated, []);
  assert.deepEqual(jackExplanation.context, []);
  const evidenceProbe = describeMatch({ id: 'probe', facets: [
    { label: 'Eerie', source: 'model', affinity: 0.9, evidence: 'Internal excerpt' },
    { label: 'Hypnotic', source: 'model', affinity: 0.9, evidence: 'Another internal excerpt' },
    { label: 'Sad', source: 'qualified', affinity: 0.48 },
    { label: 'Bright', source: 'editorial', review: 'proposed', affinity: 0.9 },
    { label: 'Fast', source: 'suppressed', affinity: 0 },
  ] }, { ...data, contextual: { profiles: { probe: {
    terms: { Hypnotic: { kind: 'additional', scope: 'examples' } },
    descriptors: { Hypnotic: 'Sustained rhythmic repetition' },
  } } } });
  assert.deepEqual(evidenceProbe, {
    validated: [{ label: 'Hypnotic', representative: true }],
    possible: ['Eerie'],
    discovery: ['Sad'],
    catalogue: [],
    context: ['Hypnotic — Sustained rhythmic repetition'],
  });
  const artistEdit = structuredClone(raw);
  artistEdit.editorial.associations[jack] ||= {};
  artistEdit.editorial.associations[jack].Groovy = {
    strength: 0, evidence: raw.catalog[jack], review: 'corrected',
  };
  assert.equal(enrichWordWeb(artistEdit).editorial.associations[jack].Groovy.strength, 0);
  assert.equal(enrichWordWeb(artistEdit).artistEvidence[jack]?.Groovy, undefined);
  artistEdit.recordMetadata[jack][1] = 'Changed artists';
  assert.equal(enrichWordWeb(artistEdit).artistEvidence[jack], undefined);
  assert.deepEqual(new Set(Object.keys(raw.enrichment.profiles)), new Set(records.map(record => record.id)));
  for (const [id, profile] of Object.entries(raw.enrichment.profiles)) {
    assert.equal(profile.snapshot, JSON.stringify([raw.catalog[id], ...raw.recordMetadata[id]]));
    for (const [term, proposal] of Object.entries(profile.associations)) {
      assert(raw.catalog[id].includes(proposal.evidence));
      assert(raw.model.labels.includes(term));
      assert(!Object.hasOwn(raw.editorial.associations[id] || {}, term));
      assert(['canonical', 'contextual', 'artist'].includes(proposal.kind));
    }
  }
  const [enrichedId, additions] = Object.entries(data.activeEnrichment)[0];
  const [enrichedTerm] = Object.keys(additions);
  const stale = structuredClone(raw);
  stale.recordMetadata[enrichedId][1] = 'Changed artists';
  assert.equal(enrichWordWeb(stale).activeEnrichment[enrichedId], undefined);
  stale.recordMetadata[enrichedId] = raw.recordMetadata[enrichedId];
  stale.editorial.associations[enrichedId] ||= {};
  stale.editorial.associations[enrichedId][enrichedTerm] = {
    strength: -1, review: 'corrected', evidence: raw.catalog[enrichedId],
  };
  assert.equal(enrichWordWeb(stale).editorial.associations[enrichedId][enrichedTerm].strength, -1);
  assert.equal(data.terms.length, 110);
  assert.equal(new Set(data.terms.map(term => term.label)).size, data.terms.length);
  assert.deepEqual(data.model.labels, data.terms.filter(term => !term.energyBranch).map(term => term.label));
  for (const [file, hash] of Object.entries(data.model.inputSha256)) {
    const input = fs.readFileSync(path.resolve(__dirname, '../../_data', file), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    assert.equal(crypto.createHash('sha256').update(input).digest('hex'), hash, file);
  }
  assert.deepEqual(new Set(Object.keys(data.catalog)), new Set(records.map(record => record.id)));
  assert.deepEqual(new Set(Object.keys(data.model.profiles)), new Set(Object.keys(data.catalog)));
  assert.equal(Object.keys(data.catalog).length, records.length);
  assert.equal(records.length, 162);
  assert.deepEqual(data.energyByPlaylist, Object.fromEntries(records.map(record => [record.id, record.branch])));
  const energyMatches = recommend(data, ['Hype', 'Medium', 'Chill'], records.length);
  assert.equal(energyMatches.length, records.length);
  for (const row of energyMatches) {
    assert.deepEqual(row.facets.map(facet => [facet.label, facet.source, facet.affinity]),
      ['Hype', 'Medium', 'Chill'].map(label => [label, 'catalogue', Number(label.toLowerCase() === data.energyByPlaylist[row.id])]));
    assert.equal(row.facets.filter(facet => facet.affinity === 1).length, 1);
  }
  for (const record of records) {
    assert.equal(data.catalog[record.id], record.vibe);
    const profile = data.model.profiles[record.id];
    assert.equal(profile.affinity.length, data.model.labels.length);
    assert.equal(profile.passage.length, data.model.labels.length);
    assert(profile.excerpts.every(excerpt => record.vibe.includes(excerpt)));
  }
  for (const [id, terms] of Object.entries(raw.editorial.associations)) {
    for (const [label, edit] of Object.entries(terms)) {
      assert(data.model.labels.includes(label));
      assert(data.catalog[id].includes(edit.evidence), `${id} ${label}`);
      assert(edit.strength >= -1 && edit.strength <= 1);
      assert(['proposed', 'reviewed', 'corrected'].includes(edit.review));
    }
  }
  for (const [id, notes] of Object.entries(data.explanations)) {
    for (const evidence of Object.keys(notes)) {
      assert(Object.values(data.editorial.associations[id]).some(edit => edit.evidence === evidence));
      assert(data.catalog[id].includes(evidence));
    }
  }
  const portfolio = Object.keys(data.catalog).length;
  const allTerms = data.terms.map(term => term.label);
  const fullRank = recommend(data, queries[0], portfolio);
  assert.equal(new Set(fullRank.map(row => row.id)).size, portfolio);
  assert.deepEqual(recommend(data, []), []);
  const overrideId = fullRank.at(-1).id;
  const revised = structuredClone(legacy);
  revised.editorial.associations[overrideId] = Object.fromEntries(queries[0].map(label => [
    label, { strength: 1, review: 'corrected', evidence: data.catalog[overrideId] },
  ]));
  assert.equal(recommend(revised, queries[0])[0].id, overrideId);
  const positiveScore = recommend(revised, queries[0])[0].score;
  revised.editorial.associations[overrideId][queries[0][0]].strength = -1;
  assert(recommend(revised, queries[0], portfolio).find(row => row.id === overrideId).score < positiveScore);
  const stifled = records.find(record => record.title === 'Stifled Hype').id;
  assert.equal(recommend(data, ['Explosive'], portfolio).find(row => row.id === stifled).facets[0].affinity, -.72);

  fs.mkdirSync(output, { recursive: true });
  const report = queries.map(query => ({
    query,
    evaluated: portfolio,
    results: recommendForDisplay(data, query).map(({ explanation, ...row }) => ({
      title: records.find(record => record.id === row.id).title, ...row, presentation: describeMatch(row, data),
    })),
  }));
  fs.writeFileSync(path.join(output, 'recommendation-tests.json'), JSON.stringify(report, null, 2) + '\n');

  const browser = await chromium.launch({ executablePath: process.env.PLAYLIST_CHROME });
  try {
    for (const [name, width, height] of [['desktop', 1440, 1000], ['mobile', 390, 844], ['narrow', 320, 740]]) {
      const context = await browser.newContext({ viewport: { width, height }, permissions: ['clipboard-read', 'clipboard-write'] });
      const page = await context.newPage();
      const errors = [];
      let dataRequests = 0;
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request => { if (request.url().endsWith('word-web-data.json')) dataRequests++; });
      await page.goto(base + prefix + 'spotify.html');
      await page.getByRole('link', { name: "I've got a particular vibe in mind." }).click();
      assert.equal(new URL(page.url()).pathname, prefix + 'word-web.html');
      await page.getByRole('link', { name: 'Playlist Journey', exact: true }).click();
      assert.equal(new URL(page.url()).pathname, prefix + 'spotify.html');
      await page.getByRole('link', { name: "I've got a particular vibe in mind." }).click();
      await page.evaluate(() => document.fonts.ready);
      const field = page.locator('.word-web-field');
      const buttons = field.getByRole('button');
      assert.deepEqual(new Set((await buttons.allTextContents()).map(label => label.trim())), new Set(allTerms));
      const positions = () => field.evaluate(container => {
        const fieldRect = container.getBoundingClientRect();
        return [...container.querySelectorAll('button')].map(element => {
          const r = element.getBoundingClientRect();
          return { x: r.left - fieldRect.left, y: r.top - fieldRect.top, w: r.width, h: r.height };
        });
      });
      const layout = await positions();
      const bounds = await field.boundingBox();
      for (const [index, a] of layout.entries()) {
        assert(a.w >= 44 && a.h >= 44 && a.x >= 0 && a.y >= 0 &&
          a.x + a.w <= bounds.width && a.y + a.h <= bounds.height, `${name} term ${index}`);
        for (const b of layout.slice(index + 1)) {
          assert(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${name} overlap`);
        }
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      const submit = page.getByRole('button', { name: 'Find my playlists' });
      await submit.click();
      await page.getByText('Pick at least one word to find playlists.').waitFor();
      assert.equal(dataRequests, 0);
      const first = field.getByRole('button', { name: 'Bubbly', exact: true });
      const defaultColor = await first.evaluate(button => getComputedStyle(button).color);
      await first.focus();
      await page.keyboard.press('Space');
      assert.equal(await first.getAttribute('aria-pressed'), 'true');
      assert.notEqual(await first.evaluate(button => getComputedStyle(button).color), defaultColor);
      assert(await first.evaluate(button => button.matches(':focus-visible')));
      assert.deepEqual(await positions(), layout);
      assert.equal(dataRequests, 0);
      await page.keyboard.press('Space');
      assert.equal(await first.getAttribute('aria-pressed'), 'false');
      const uiQueries = name === 'desktop' ? report : [report[0], report[1], report[7], report.at(-1)];
      for (const [run, entry] of uiQueries.entries()) {
        const currentCards = page.locator('[data-word-web-matches] article');
        const previousIds = await currentCards.evaluateAll(items => items.map(item => item.id));
        await page.getByRole('button', { name: 'Clear selection' }).click();
        for (const label of entry.query) await field.getByRole('button', { name: label, exact: true }).evaluate(button => button.click());
        assert.deepEqual(await currentCards.evaluateAll(items => items.map(item => item.id)), previousIds);
        if (run === 0) {
          assert.equal(dataRequests, 0);
          assert.equal(await page.locator('.word-web-results:visible').count(), 0);
          await page.locator('.word-web').evaluate(element => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
          if (name !== 'narrow') await page.screenshot({ path: path.join(output, `${name}-word-web.png`) });
        }
        await submit.click();
        await page.locator('#word-web-results-title:focus').waitFor();
        const cards = page.locator('[data-word-web-matches] article');
        assert.deepEqual(await cards.evaluateAll(items => items.map(item => item.id)), entry.results.map(row => row.id));
        assert.equal(await field.locator('[aria-pressed="true"]').count(), entry.query.length);
        for (const row of entry.results) {
          const card = cards.locator(`xpath=self::article[@id="${row.id}"]`);
          assert.deepEqual(
            await card.locator('[data-glossary-links] a').evaluateAll(links => links.map(link => link.pathname)),
            glossaryMemberships.filter(member => member.playlist_id === row.id)
              .map(member => prefix + 'glossary/' + member.concept_id + '/')
          );
          const box = card.locator('[data-word-web-explanation]');
          const { validated, possible, discovery, catalogue, context } = row.presentation;
          const categories = [
            ['Curator-validated matches', validated.map(({ label, representative }) =>
              representative ? `${label} (track examples)` : label)],
            ['Possible matches', possible],
            ['Discovery connections', discovery],
            ['Catalogue energy classification', catalogue],
          ].filter(([, labels]) => labels.length);
          assert.equal(await box.isVisible(), Boolean(categories.length));
          assert.deepEqual(await box.locator('.word-web-explanation-label').allTextContents(),
            categories.map(([title]) => title));
          for (const [title, labels] of categories) {
            assert.deepEqual(await box.getByRole('list', { name: title }).locator('li').allTextContents(), labels);
          }
          assert.deepEqual(await box.locator('p:not(.word-web-explanation-label)').allTextContents(), context);
          const record = records.find(record => record.id === row.id);
          const hero = card.getByRole('heading', { name: row.title, exact: true });
          assert.equal(await hero.count(), 1);
          if (artwork[row.id]) {
            const img = hero.locator('img');
            assert.equal(await img.getAttribute('src'), artwork[row.id]);
            assert.deepEqual(await img.evaluate(async image => {
              image.loading = 'eager';
              await image.decode();
              return [image.naturalWidth, image.naturalHeight];
            }), [1500, 600]);
          } else {
            assert.equal(await hero.locator('img').count(), 0);
          }
          if (record.link) assert.equal(await card.getByRole('link', { name: 'Open on Spotify' }).getAttribute('href'), record.link);
          else {
            await card.getByRole('link', { name: 'Find this playlist on my Spotify' }).waitFor();
            await card.getByRole('button', { name: 'Copy playlist name' }).click();
            assert.equal(await page.evaluate(() => navigator.clipboard.readText()), record.title);
          }
        }
        if (run < 2 && name !== 'narrow') {
          await cards.first().locator('[data-word-web-explanation]').evaluate(element =>
            element.scrollIntoView({ block: 'center', behavior: 'instant' }));
          await page.screenshot({ path: path.join(output, `${name}-explanation-${run === 0 ? 'a' : 'b'}.png`) });
        }
        if (run === 0) {
          await submit.click();
          await page.locator('#word-web-results-title:focus').waitFor();
          assert.deepEqual(await cards.evaluateAll(items => items.map(item => item.id)), entry.results.map(row => row.id));
          if (name !== 'narrow') {
            await page.locator('.word-web-results').evaluate(element => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
            await page.screenshot({ path: path.join(output, `${name}-word-web-results.png`) });
          }
        }
      }
      await page.getByRole('button', { name: 'Clear selection' }).click();
      for (const button of await buttons.all()) await button.evaluate(element => element.click());
      assert.equal(await field.locator('[aria-pressed="true"]').count(), allTerms.length);
      await submit.click();
      await page.locator('#word-web-results-title:focus').waitFor();
      const tripCards = page.locator('[data-word-web-matches] article');
      assert.deepEqual(await tripCards.evaluateAll(items => items.map(item => item.id)), ['playlist-1cf96799853b0fae']);
      await tripCards.getByRole('heading', { name: 'Road trip', exact: true }).waitFor();
      assert.equal(await tripCards.locator('[data-word-web-explanation]').textContent(), "Get in. We're going on a road trip.");
      await tripCards.getByRole('link', { name: 'Find this playlist on my Spotify' }).waitFor();
      await tripCards.getByRole('button', { name: 'Copy playlist name' }).click();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'Road trip');
      await field.getByRole('button', { name: allTerms[0], exact: true }).evaluate(button => button.click());
      assert.equal(await tripCards.count(), 1);
      await submit.click();
      await page.locator('#word-web-results-title:focus').waitFor();
      assert.deepEqual(await tripCards.evaluateAll(items => items.map(item => item.id)),
        recommendForDisplay(data, allTerms.slice(1)).map(row => row.id));
      assert.notDeepEqual(await tripCards.evaluateAll(items => items.map(item => item.id)), ['playlist-1cf96799853b0fae']);
      assert.equal(dataRequests, 1);
      assert.deepEqual(errors, []);
      await context.close();
      console.log(`${name}: ${allTerms.length} words, layout, keyboard, explicit submission, ranking and playlist cards verified`);
    }
  } finally {
    await browser.close();
  }
}

verify().catch(error => { console.error(error); process.exitCode = 1; });
