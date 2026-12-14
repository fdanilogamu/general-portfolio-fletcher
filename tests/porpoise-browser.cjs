// Run against Jekyll output with the same optional Playwright setup as rabbit-hole-browser.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const site = path.resolve(process.env.SITE_DIR || '_site');
const tabs = ['Library', 'Examples', 'How to use', 'Philosophy', 'FAQ'];
const ids = ['stances', 'demo', 'how-to', 'philosophy', 'faq'];

async function run(browser, origin) {
  const home = origin + '/porpoise/';
  const library = home + 'stance-library/';
  const essay = home + 'frankenessay/';
  const context = await browser.newContext();
  const requests = [];
  let offline = false;
  // Serve only the local build. Never send QA downloads to the public counter.
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    if (url.origin === 'https://general-portfolio-fletcher-porpoise.vercel.app' &&
        /^\/api\/download\/[a-z-]+$/.test(url.pathname)) {
      const slug = url.pathname.split('/').pop();
      requests.push(slug);
      if (!offline) return route.fulfill({
        path: path.join(site, 'porpoise', 'stances', slug + '.yaml'),
        contentType: 'application/yaml', headers: { 'Access-Control-Allow-Origin': origin }
      });
    }
    return route.abort();
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const selected = async id => {
    await page.locator('#' + id + '[role="tabpanel"]:visible').waitFor({ timeout: 3000 });
    assert.equal(await page.getByRole('tabpanel').count(), 1);
    assert.equal(await page.locator('[role="tab"][aria-selected="true"]').getAttribute('aria-controls'), id);
    assert.equal(await page.locator('[role="tab"][tabindex="0"]').count(), 1);
  };
  const fits = async () => assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    'Horizontal overflow at ' + page.viewportSize().width + ' on ' + page.url()
  );

  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 820 });
    await page.goto(home);
    await fits();
    const cards = page.locator('.offering');
    const positions = await cards.evaluateAll(items => items.map(item => item.getBoundingClientRect().top));
    assert.equal(positions[0] === positions[1], width > 720);
    assert.equal(await cards.filter({ hasText: 'Coming soon' }).locator('a,button').count(), 0);
    await page.getByRole('link', { name: 'Explore The Frankenessay' }).click();
    assert.equal(page.url(), essay);
    await selected('introduction');
    await fits();
    assert.deepEqual(await page.getByRole('tab').allTextContents(), ['Introduction', 'The methodology']);
    assert.equal(await page.locator('.offering-nav [aria-current="page"]').innerText(), 'The Frankenessay');
    assert.equal(await page.locator('a[download]').count(), 0);
    await page.getByRole('tab', { name: 'Introduction' }).press('ArrowRight');
    await selected('methodology');
    await fits();
    assert.equal(page.url(), essay + '#methodology');
    const flow = page.getByRole('figure', { name: 'The Frankenessay process' });
    const steps = flow.getByRole('listitem');
    assert.equal(await steps.count(), 4);
    const saved = await steps.first().locator('.flow-checkpoint').boundingBox();
    assert.ok(saved.y + saved.height < (await steps.nth(1).boundingBox()).y);
    const begin = await page.getByRole('heading', { name: 'Where to begin' }).boundingBox();
    const diagram = await flow.boundingBox();
    if (width > 960) assert.ok(begin.x + begin.width <= diagram.x);
    else assert.ok(begin.y < diagram.y && diagram.y + diagram.height <= (await page.locator('.essay-stages').boundingBox()).y);
    await page.goBack();
    await selected('introduction');
    await page.goForward();
    await selected('methodology');
    await page.reload();
    await selected('methodology');
    await page.locator('.brand').click();
    assert.equal(page.url(), home);
    await page.getByRole('link', { name: 'Explore the library' }).click();
    await selected('stances');
    assert.deepEqual(await page.getByRole('tab').allTextContents(), tabs);
    for (const id of ids) {
      await page.locator('#tab-' + id).click();
      await selected(id);
      assert.equal(page.url(), library + '#' + id);
      for (const summary of await page.getByRole('tabpanel').locator('summary').all()) {
        await summary.click();
        assert.equal(await summary.evaluate(el => el.parentElement.open), true);
      }
      await fits();
    }
    assert.equal(await page.locator('details[open]').count(), 7);
    await page.goBack();
    await selected('philosophy');
    await page.goForward();
    await selected('faq');
    for (const [key, id] of [['ArrowRight', 'stances'], ['ArrowLeft', 'faq'], ['Home', 'stances'],
                             ['End', 'faq'], ['ArrowLeft', 'philosophy']]) {
      await page.locator('[role="tab"][aria-selected="true"]').press(key);
      await selected(id);
      assert.equal(await page.locator(':focus').getAttribute('id'), 'tab-' + id);
    }
  }
  console.log('PASS: both offerings, four-stage flow and checkpoint, responsive cards, tabs, disclosures, keyboard and history at four widths.');

  const targets = { 'conversation-scope': 'how-to', 'conversation-scope-heading': 'how-to',
    'drafter-demo-title': 'demo', 'claude-initial-article': 'demo', 'claude-revised-article': 'demo',
    'faq-heading': 'faq', 'panic-room': 'stances' };
  for (const id of ids) targets[id] = id;
  for (const [anchor, id] of Object.entries(targets)) {
    await page.goto(home + '?ref=old#' + anchor);
    await page.waitForURL(library + '?ref=old#' + anchor);
    await selected(id);
    const target = page.locator('#' + anchor);
    if (anchor.startsWith('claude-')) assert.ok(await target.locator('.test-article').isVisible());
    const box = await target.boundingBox();
    const bar = await page.getByRole('tablist').boundingBox();
    assert.ok(box.y >= bar.y + bar.height - 1 && box.y < page.viewportSize().height, anchor);
  }
  console.log('PASS: preserved section, nested article and stance links with query strings.');

  await page.goto(library);
  const links = await page.locator('.download').all();
  assert.equal(links.length, 6);
  for (offline of [false, true]) {
    for (const link of links) {
      const filename = await link.getAttribute('download');
      const [file] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), link.click()]);
      assert.equal(file.suggestedFilename(), filename);
      if (offline) assert.equal(file.url(), home + 'stances/' + filename);
      else assert.ok(file.url().startsWith('blob:'), file.url());
      assert.equal(await file.failure(), null, file.url());
      assert.deepEqual(fs.readFileSync(await file.path()), fs.readFileSync(path.join('porpoise/stances', filename)));
      assert.deepEqual(requests.splice(0), [filename.replace('.yaml', '')]);
    }
  }
  assert.deepEqual(errors, []);
  console.log('PASS: all six API and fallback downloads match the original files, one request per click.');
}

(async () => {
  // Chromium's native download manager needs an HTTP origin for static fallback files.
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const file = path.resolve(site, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(site + path.sep) || !fs.existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.yaml': 'application/yaml' };
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    res.end(fs.readFileSync(file));
  });
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try { await run(browser, 'http://127.0.0.1:' + server.address().port); }
  finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
