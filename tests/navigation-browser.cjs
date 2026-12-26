// Called from rabbit-hole-browser.cjs with its local static server and Chromium.
const assert = require('node:assert/strict');
const path = require('node:path');

module.exports = async function verifyNavigation(browser, origin, artifacts) {
  const context = await browser.newContext({reducedMotion: 'reduce'});
  await context.route('**/*', route => new URL(route.request().url()).origin === origin
    ? route.continue() : route.abort());
  const tab = await context.newPage();
  tab.setDefaultTimeout(6500);
  const errors = [];
  tab.on('pageerror', error => errors.push(error.message));
  tab.on('response', response => {
    if (response.status() >= 400) errors.push(response.url());
  });
  const landing = origin + '/site-navigation.html';
  const routes = {
    landing, start: origin + '/navigation/start/',
    questions: origin + '/navigation/questions/', directory: origin + '/navigation/directory/'
  };
  await tab.goto(landing);
  assert.equal(await tab.locator('.rabbit-hole-nav').isVisible(), false);
  await tab.keyboard.press('Tab');
  assert.equal(await tab.locator('.navigation-skip:focus').count(), 1);
  await tab.keyboard.press('Enter');
  await tab.keyboard.press('Tab');
  assert.equal(await tab.locator('.entrances a:focus').count(), 1);
  await tab.keyboard.press('Enter');
  await tab.waitForURL(routes.start);
  await tab.locator('#path-professional summary').press('Space');
  assert.equal(await tab.locator('#path-professional a:visible').count(), 4);
  await tab.locator('.route-strip a[href$="/questions/"]').press('Enter');
  await tab.waitForURL(routes.questions);
  await tab.locator('.route-strip a[href$="/directory/"]').press('Enter');
  await tab.waitForURL(routes.directory);
  await tab.locator('.return-link').press('Enter');
  await tab.waitForURL(landing);
  assert.equal(await tab.locator('.bookmarks a:visible').count(), 0);

  for (const [width, height] of [[1440,900], [1024,768], [768,1024], [390,844], [320,640]]) {
    await tab.setViewportSize({width, height});
    for (const theme of ['dark', 'light']) {
      await tab.evaluate(value => localStorage.setItem('theme', value), theme);
      for (const [key, url] of Object.entries(routes)) {
        await tab.goto(url);
        assert.equal(await tab.locator('html').getAttribute('data-theme'), theme);
        assert.equal(await tab.locator('.sidebar').isVisible(), false);
        assert.ok(await tab.locator('main img').evaluateAll(images => images.length > 0 &&
          images.every(img => img.naturalWidth > 0 && img.width > 55)));
        assert.ok(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), key + width);
        if (key === 'start') {
          const gaps = await tab.locator('.index-number').evaluateAll(numbers => numbers.map(number => {
            const range = document.createRange();
            range.selectNodeContents(number);
            return number.nextElementSibling.getBoundingClientRect().left - range.getBoundingClientRect().right;
          }));
          assert.ok(gaps.length === 9 && gaps.every(gap => gap >= 16), 'Number spacing ' + gaps);
        }
        if ([1440,768,390].includes(width)) {
          await tab.screenshot({path: path.join(artifacts, key + '-' + width + '-' + theme + '.png'),
            fullPage: true, animations: 'disabled'});
        }
      }
    }
    const menu = tab.locator('.portfolio-menu > summary');
    await menu.press('Enter');
    assert.ok(await tab.locator('.sidebar').isVisible());
    await tab.keyboard.press('Escape');
    assert.equal(await tab.locator('.sidebar').isVisible(), false);
    assert.ok(await menu.evaluate(el => el === document.activeElement));
    await tab.locator('[data-expand]').click();
    assert.equal(await tab.locator('.navigation-directory a:visible').count(), 90);
    const histories = tab.locator('.ri-history-directory li');
    assert.equal(await histories.count(), 9);
    assert.ok(await histories.evaluateAll(rows => rows.every((row, i) =>
      !i || row.getBoundingClientRect().top >= rows[i-1].getBoundingClientRect().bottom)), 'stacked history links');
    assert.ok(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'expanded ' + width);
    await tab.locator('[data-collapse]').click();
    assert.equal(await tab.locator('.navigation-category[open]').count(), 0);
    if ([1440, 390].includes(width)) {
      await tab.goto(routes.directory + '#directory-inventions');
      await tab.screenshot({path: path.join(artifacts, 'histories-' + width + '-light.png')});
      await tab.goto(routes.start + '#path-professional');
      await tab.screenshot({path: path.join(artifacts, 'professional-' + width + '-light.png')});
      await tab.goto(routes.directory);
      await tab.locator('#directory-search').fill('Porpoise');
      await tab.screenshot({path: path.join(artifacts, 'search-' + width + '-light.png'), fullPage: true});
    }
  }

  await tab.setViewportSize({width: 1440, height: 900});
  await tab.goto(routes.directory);
  const search = tab.locator('#directory-search');
  await tab.locator('#directory-writing summary').click();
  for (const [term, selector] of [['resume', '[data-entry="resume"]'], ['ingles rebelde','[data-entry="ingles"]'],
    ['chair', 'a[href*="/histories/anchorpoint/"]'], ['word web','a[href$="word-web.html"]'],
    ['coltejer','a[href$="coltejer.html"]'], ['fletcherdgaleano', 'a[href^="mailto:"]']]) {
    await search.fill(term);
    assert.ok(await tab.locator('#directory-entries ' + selector).first().isVisible(), term);
  }
  await search.fill('zzzznoresult');
  assert.equal(await tab.locator('.navigation-category:visible').count(), 0);
  assert.match(await tab.locator('#directory-status').innerText(), /No matches/);
  await search.fill('');
  assert.deepEqual(await tab.locator('.navigation-category[open]').evaluateAll(rows => rows.map(r => r.id)),
    ['directory-writing']);
  await tab.locator('.navigation-jumps a[href="#directory-software"]').click();
  await tab.waitForSelector('#directory-software[open]');

  // Verify the complete generated legacy map, including aliases for headings.
  await tab.goto(landing);
  const bookmarks = await tab.locator('.bookmarks a').evaluateAll(links => links.map(a => [a.id, a.href]));
  for (const [id, url] of bookmarks) {
    await tab.goto(landing + '#' + id, {waitUntil: 'commit'});
    await tab.waitForURL(url);
    const hash = new URL(url).hash;
    if (hash) {
      await tab.waitForFunction(() => {
        const target = document.querySelector(':target');
        const details = target?.closest('details');
        return target && (!details || details.open);
      });
    }
  }
  assert.deepEqual(errors, []);
  await context.close();
  console.log('PASS navigation: ' + bookmarks.length + ' bookmarks, five widths, both themes, keyboard, spacing, menus, search and all three routes.');
};
