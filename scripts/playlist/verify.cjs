const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const headers = require('../../_data/playlist_headers.json');
const playlists = require('../../_data/playlists.json');
const artwork = require('../../_data/playlist_artwork.json');
const archive = '/0-things-i-do-for-fun/spotify/';
const base = process.argv[2];
const review = path.resolve(process.argv[3] || 'playlist-review');

async function verify() {
  const playlistIds = new Set(playlists.map(entry => entry.id));
  for (const [id, asset] of Object.entries(artwork)) {
    assert(playlistIds.has(id), `Unknown artwork playlist ID: ${id}`);
    assert.match(asset, /^\/(?!\/)/, id);
  }
  fs.mkdirSync(review, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.PLAYLIST_CHROME });
  try {
    for (const [label, viewport] of [
      ['desktop', { width: 1440, height: 1000 }],
      ['mobile', { width: 390, height: 844 }],
    ]) {
      const context = await browser.newContext({ viewport, permissions: ['clipboard-read', 'clipboard-write'] });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const open = async route => {
        const response = await page.goto(base + route);
        assert.equal(response.status(), 200, route);
        await page.locator('.playlist-exhibition').waitFor();
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), route);
        assert.deepEqual(await page.locator('.playlist-navigation a').allTextContents(),
          route === archive + 'spotify.html' ? [] : ['Playlist Journey', 'Browse by energy', 'Word Web', 'The Glossary']);
      };
      const shot = async stage => {
        if (label === 'mobile' && stage === '3-group') {
          await page.locator('.playlist-exhibition').evaluate(main => main.scrollIntoView({ behavior: 'instant' }));
        } else {
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        }
        await page.screenshot({ path: path.join(review, `${label}-${stage}.png`), fullPage: stage === '0-journeys' && label === 'mobile' });
      };
      await open(archive + 'spotify.html');
      assert.equal(await page.locator('.playlist-journey').count(), 5);
      assert.deepEqual(await page.locator('.playlist-journey h2').allTextContents(), [
        'I want to understand this musical vocabulary.',
        'I know how much energy I want.',
        "I've got a particular vibe in mind.",
        "I've got a few songs in mind.",
        "I don't even know, man."
      ]);
      const [featured, energy, vibe, songs, surprise] = await page.locator('.playlist-journey')
        .evaluateAll(cards => cards.map(card => card.getBoundingClientRect().toJSON()));
      assert.equal(await page.locator('.playlist-journey').first().evaluate(card => card.classList.contains('playlist-journey-featured')), true);
      assert.equal(energy.left, featured.left);
      assert(energy.top > featured.bottom);
      if (label === 'desktop') {
        assert(Math.abs(vibe.right - featured.right) < 1);
        assert.equal(energy.top, vibe.top);
        assert.equal(songs.left, energy.left);
        assert.equal(surprise.left, vibe.left);
        assert.equal(songs.top, surprise.top);
        assert(songs.top > energy.bottom);
      } else {
        for (const [previous, current] of [[featured, energy], [energy, vibe], [vibe, songs], [songs, surprise]]) {
          assert.equal(current.left, featured.left);
          assert.equal(current.width, featured.width);
          assert(current.top > previous.bottom);
        }
      }
      assert.equal(await page.locator('.playlist-navigation').count(), 0);
      assert.equal(await page.locator('.playlist-journey-pending a').count(), 0);
      assert.equal(await page.getByText('Coming Soon', { exact: true }).count(), 2);
      assert.equal(await page.getByRole('link', { name: 'I want to understand this musical vocabulary.' }).getAttribute('href'), archive + 'glossary/');
      await shot('0-journeys');
      await page.getByRole('link', { name: 'I know how much energy I want.' }).click();
      assert.equal(new URL(page.url()).pathname, archive + 'energy.html');
      await page.getByRole('link', { name: 'Playlist Journey', exact: true }).click();
      assert.equal(new URL(page.url()).pathname, archive + 'spotify.html');
      await page.getByRole('link', { name: 'I know how much energy I want.' }).click();
      assert.deepEqual(await page.locator('.playlist-entrance ol a').allTextContents(), ['Chill', 'Medium', 'Hype']);
      await shot('1-entrance');
      await page.getByRole('link', { name: 'Medium', exact: true }).click();
      await page.getByRole('heading', { name: 'Medium', exact: true }).waitFor();
      await shot('2-branch');
      await page.getByRole('link', { name: 'These always slap', exact: true }).click();
      await page.getByRole('heading', { name: 'These always slap', exact: true }).waitFor();
      await shot('3-group');
      const direct = page.getByRole('link', { name: 'Open on Spotify' }).first();
      assert.match(await direct.getAttribute('href'), /^https:\/\/open\.spotify\.com\/playlist\/[A-Za-z0-9]{22}$/);
      const fallback = page.locator('.playlist-module').filter({ has: page.getByRole('button', { name: 'Copy playlist name' }) }).first();
      const title = await fallback.getByLabel('Playlist name').inputValue();
      await fallback.getByRole('button', { name: 'Copy playlist name' }).click();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), title);
      assert.equal(await fallback.getByRole('link', { name: 'Find this playlist on my Spotify' }).getAttribute('href'), 'https://open.spotify.com/user/22ahsyjj3ojwyb4agczdijkoi');
      await fallback.evaluate(card => card.scrollIntoView({ behavior: 'instant' }));
      await page.screenshot({ path: path.join(review, `${label}-4-discovery.png`) });

      for (const header of headers) {
        const imgResponse = await context.request.get(`${base}/${header.filename}`);
        assert.equal(imgResponse.status(), 200, header.filename);
        const bytes = await imgResponse.body();
        assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', header.filename);
        assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', header.filename);
        if (header.provisional) continue;
        await open(header.placement);
        const img = page.getByRole('heading', { name: header.title, exact: true }).locator('img');
        assert.deepEqual(await img.evaluate(async element => {
          await element.decode();
          return [element.naturalWidth, element.naturalHeight];
        }), [1600, 400], header.filename);
        assert(!/not for listening|top songs/i.test(await page.locator('.playlist-group-links').allTextContents().then(items => items.join(' '))));
        if (header.group) {
          const expected = playlists.filter(item => item.route === header.placement);
          assert.deepEqual(await page.locator('.playlist-module').evaluateAll(cards => cards.map(card => card.id)), expected.map(item => item.id));
          for (const entry of expected) {
            const card = page.locator(`#${entry.id}`);
            const hero = card.getByRole('heading', { name: entry.title, exact: true, level: 2 });
            assert.equal(await hero.count(), 1, entry.title);
            const image = hero.locator('img');
            const asset = artwork[entry.id];
            if (asset) {
              assert.equal(await image.getAttribute('src'), asset, entry.id);
              assert.deepEqual(await image.evaluate(async element => {
                element.loading = 'eager';
                await element.decode();
                return [element.naturalWidth, element.naturalHeight];
              }), [1500, 600], entry.id);
            } else {
              assert.equal(await image.count(), 0, entry.id);
              assert.equal((await hero.textContent()).trim(), entry.title);
            }
            assert.equal(await card.locator('.playlist-metadata dt').count(), ['artists', 'language', 'songs', 'hours'].filter(key => key in entry).length);
            assert.equal(await card.locator('.playlist-vibe').count(), entry.vibe ? 1 : 0);
          }
        }
      }
      assert.deepEqual(errors, []);
      await context.close();
      console.log(`${label}: navigation, artwork, responsive width, metadata and clipboard verified`);
    }
  } finally {
    await browser.close();
  }
}

verify().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
