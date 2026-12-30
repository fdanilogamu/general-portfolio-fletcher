// Run against a built Jekyll site with the same Playwright settings as rabbit-hole-browser.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const site = path.resolve(process.env.SITE_DIR || '_site');
const output = path.resolve(process.env.QA_ARTIFACTS || 'tests/.qa');
const origin = 'http://localhost/';
const errors = [];
const devices = [[1440,900], [1920,1080], [1024,768], [768,1024], [390,844], [360,800]];
const frame = '.workshop-frame';
const active = '.workshop-wall:not([hidden])';
const pieces = active + ' [data-piece]';

async function open(browser, options = {}) {
  const page = await browser.newPage({reducedMotion:'reduce', ...options});
  page.setDefaultTimeout(6000);
  page.on('pageerror', error => errors.push(error.message));
  // Resolve real generated files, keeping this regression independent of the network.
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(origin).origin) return route.abort();
    const file = path.resolve(site, '.' + decodeURIComponent(url.pathname) +
      (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(site + path.sep) || !fs.existsSync(file)) {
      errors.push(url.pathname);
      return route.fulfill({status:404,body:'Missing file'});
    }
    return route.fulfill({path:file});
  });
  await page.goto(origin);
  return page;
}

async function ready(page) {
  await page.locator(active + ' img').evaluateAll(images => Promise.all(images.map(i => i.decode())));
}

async function screenshot(locator, name) {
  await locator.screenshot({path:path.join(output, name + '.png'), animations:'disabled'});
}

async function checkLayout(page, walls) {
  for (const [width,height] of devices) {
    await page.setViewportSize({width,height});
    for (const theme of ['dark','light']) {
      await page.evaluate(t => localStorage.setItem('theme',t),theme);
      await page.goto(origin);
      await page.mouse.move(0,0);
      await ready(page);
      assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
      assert.ok(await page.locator('.profile-photo').evaluate(i => i.naturalWidth > 0));
      if (width === 1440 || width === 390) await screenshot(page,'home-' + width + '-' + theme);
      await page.locator('.workshop-welcome a').first().click();
      for (const wall of walls) {
        await page.locator('[data-wall="' + wall + '"]').click();
        await page.mouse.move(0,0);
        await ready(page);
        assert.equal(await page.locator(active).getAttribute('data-view'),wall);
        assert.equal(await page.locator('[data-wall][aria-current]').getAttribute('data-wall'),wall);
        assert.equal(await page.locator('.is-named').count(),0);
        assert.equal(await page.locator('.workshop-pan').isVisible(),false);
        assert.equal(await page.locator(active).evaluate(el=>getComputedStyle(el).animationName),'none');
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth + 1));
        const boxes = await page.locator(pieces).evaluateAll(buttons=>buttons.map(el=>{
          const {x,y,width,height} = el.getBoundingClientRect();
          return {x,y,width,height,id:el.dataset.piece};
        }));
        for (const [i,a] of boxes.entries()) {
          assert.ok(a.width >= 44 && a.height >= 38, 'Target too small ' + a.id);
          for (const b of boxes.slice(i+1)) {
            assert.ok(a.x+a.width <= b.x || a.y+a.height <= b.y || b.x+b.width <= a.x ||
              b.y+b.height <= a.y, a.id + ' overlaps ' + b.id);
          }
        }
        if (width === 1440 && theme === 'dark') await screenshot(page.locator(frame),wall);
        if (width === 390 && wall === 'workbench' && theme === 'light') await screenshot(page,'mobile');
        if (wall === 'library') await screenshot(page,'library-' + width + '-' + theme);
      }
    }
  }
  console.log('PASS four walls at six viewport sizes, both themes, portrait, targets and reduced motion');
}

async function checkPieces(page, walls) {
  await page.setViewportSize({width:1440,height:900});
  await page.goto(origin + '#workshop');
  const seen = new Set();
  for (const wall of walls) {
    await page.locator('[data-wall="' + wall + '"]').click();
    await ready(page);
    const buttons = await page.locator(pieces).all();
    for (const piece of buttons) {
      const id = await piece.getAttribute('data-piece');
      assert.ok(!seen.has(id));
      seen.add(id);
      const item = page.locator('#entry-' + id);
      const name = await item.locator('h4').textContent();
      assert.ok(name && (await piece.getAttribute('aria-label')).includes(name));
      const tip = piece.locator('span');
      await page.locator('[data-wall][aria-current]').focus();
      await piece.hover();
      assert.ok(await tip.isVisible(), 'Hover name ' + id);
      assert.equal(await tip.textContent(),name);
      const label = await tip.boundingBox();
      const room = await page.locator('.workshop-viewport').boundingBox();
      assert.ok(label.y >= room.y && label.x >= room.x && label.x+label.width <= room.x+room.width, id);
      if (id === 'history-cyoa') await screenshot(page.locator(frame),'tooltip');
      await page.mouse.move(0,0);
      await page.keyboard.press('Shift+Tab');
      await piece.focus();
      assert.ok(await tip.isVisible(), 'Keyboard name ' + id);
      await page.keyboard.press('Enter');
      const dialog = page.locator('dialog[open]');
      assert.ok(await dialog.isVisible(), id);
      assert.equal(await dialog.locator('h2').innerText(),name);
      assert.deepEqual(await dialog.locator('a').evaluateAll(as=>as.map(a=>a.href)),
        await item.locator('a').evaluateAll(as=>as.map(a=>a.href)));
      await dialog.locator('img').evaluate(img => img.decode());
      if (id === 'lemonade') await screenshot(page,'inspection');
      await page.keyboard.press('Escape');
      assert.ok(await piece.evaluate(el=>document.activeElement===el),id);
    }
  }
  assert.equal(seen.size,await page.locator('#workshop-list li').count());
  await page.locator('[data-step="1"]').click();
  assert.equal(await page.locator(active).getAttribute('data-view'),walls[0]);
  await page.locator('[data-step="-1"]').click();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator(active).getAttribute('data-view'),walls[0]);
  await page.locator('[data-wall="library"]').click();
  const piece = page.locator('[data-piece="ingles"]');
  await piece.click();
  await page.mouse.click(5,5);
  assert.equal(await page.locator('dialog[open]').count(),0);
  await piece.click();
  await page.locator('dialog a').first().click();
  await page.goBack();
  assert.equal(await page.locator(active).getAttribute('data-view'),'library');
  await page.locator('#workshop-toggle').click();
  assert.ok(await page.locator('#workshop-list').isVisible());
  assert.ok(!await page.locator(frame).isVisible());
  console.log('PASS hover and focus names, panels, links and focus return for',seen.size,'objects, wrapping, list and Back');
}

async function checkTouch(browser) {
  const page = await open(browser,{hasTouch:true, isMobile:true, viewport:{width:390,height:844}});
  await page.locator('.workshop-welcome a').first().tap();
  assert.ok(await page.locator('.workshop-pan').isVisible());
  const session = await page.context().newCDPSession(page);
  async function swipe(selector) {
    const {y,height} = await page.locator(selector).boundingBox();
    for (let i=0;i<=8;i++) {
      const point = {x:295-i*25, y:y+height/2};
      await session.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[point]});
    }
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  await page.locator('[data-piece="problem"]').tap();
  assert.ok(await page.locator('dialog[open]').isVisible());
  await page.locator('dialog button').tap();
  const before = await page.locator('.workshop-viewport').evaluate(el=>el.scrollLeft);
  await swipe('.workshop-viewport');
  assert.ok(await page.locator('.workshop-viewport').evaluate(el=>el.scrollLeft)>before);
  assert.equal(await page.locator(active).getAttribute('data-view'),'workbench');
  await swipe('.workshop-controls');
  assert.equal(await page.locator(active).getAttribute('data-view'),'machine-shop');
  assert.equal(await page.locator('dialog[open]').count(),0);
  for (const tab of await page.locator('[data-wall]').all()) {
    await tab.tap();
    await ready(page);
    for (const toy of await page.locator(pieces).all()) {
      await toy.tap();
      assert.equal(await page.locator('dialog[open] h2').textContent(),await toy.locator('span').textContent());
      await page.locator('dialog button').tap();
    }
  }
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('[data-wall="workbench"]').tap();
  await page.locator('[data-wall="machine-shop"]').tap();
  await page.locator(active).evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  assert.equal(await page.locator('.workshop-pan').isVisible(),false);
  assert.equal(await page.locator('.workshop-viewport.can-pan').count(),0);
  await swipe('.workshop-viewport');
  assert.equal(await page.locator(active).getAttribute('data-view'),'library');
  await page.close();
  console.log('PASS touch taps on every toy, close, pan, wall swipe and animated full-width turns');
}

(async()=>{
  const browser = await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXECUTABLE});
  try {
    const page = await open(browser);
    const walls = await page.locator('[data-wall]').evaluateAll(links=>links.map(el=>el.dataset.wall));
    assert.ok(walls.length >= 4);
    assert.equal(await page.locator(active).getAttribute('data-view'),'workbench');
    assert.ok(await page.evaluate(()=>performance.getEntriesByType('resource')
      .filter(r=>r.name.includes('/workshop/rooms/')).every(r=>r.name.includes('workbench'))));
    await checkLayout(page,walls);
    await checkPieces(page,walls);
    await checkTouch(browser);
    const plain = await open(browser,{javaScriptEnabled:false});
    assert.ok(await plain.locator('#workshop-list').isVisible());
    const hrefs = await plain.locator('#workshop-list a').evaluateAll(as=>as.map(a=>a.href));
    assert.ok(hrefs.length >= await page.locator('[data-piece]').count());
    for (const href of new Set(hrefs)) {
      assert.ok(href.startsWith(origin) || href.startsWith('https://'),href);
      if (!href.startsWith(origin)) continue;
      const url = new URL(href);
      assert.ok(url.pathname !== '/',href);
      await page.goto(href);
      if (url.hash) await page.locator(url.hash).waitFor({state:'attached'});
    }
    assert.deepEqual(errors,[]);
    console.log('PASS static fallback, internal destinations, fragments and browser errors');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
