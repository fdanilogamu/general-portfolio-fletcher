// Run against Jekyll output with the same optional Playwright setup as rabbit-hole-browser.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const site = path.resolve(process.env.SITE_DIR || '_site');
const tabs = ['Library', 'Examples', 'How to use', 'Philosophy', 'FAQ'];
const ids = ['stances', 'demo', 'how-to', 'philosophy', 'faq'];
const essayTabs = ['Introduction', 'The methodology', 'How it came to be', 'How to write a Frankenessay',
  'The Frankenessay in practice'];
const guideId = 'how-to-write-a-frankenessay';
const ecosystemTabs = ['Introduction', 'How it came to be', 'How it works'];
const topics = ['The Georges', 'Gossip George', 'George Prime', 'How knowledge travels',
  'A project moving through the ecosystem', 'The George Constitution', 'Preserving continuity'];
const published = ['The Stance Library', 'The Frankenessay', 'The George Ecosystem', 'The Richard Methodology'];
const navigation = [...published, 'Get in touch'];
const richardTabs = ['Unfamiliarity is a resource', 'Meet Richard', 'The architecture of ignorance',
  'What unfamiliarity can produce', 'How to establish your own Richard', 'Limitations and considerations'];
// The first Richard section is prose with two heading levels and one emphasized phrase.
const richardSource = fs.readFileSync('_includes/porpoise/richard-methodology/unfamiliarity-is-a-resource.md', 'utf8')
  .replace(/\r\n/g, '\n').trim();
const richardBlocks = richardSource.split(/\n[ \t]*\n/).map(block => [
  block.startsWith('### ') ? 'h3' : block.startsWith('## ') ? 'h2' : 'p',
  block.trim().replace(/^#{2,3} /, '').replace(/ \{#[\w-]+\}$/, '').replace(/_([^_]+)_/g, '$1').replace(/ {2}\n/g, '\n')
]);
const richardPrompt = fs.readFileSync('_includes/porpoise/richard-methodology/initiation-prompt.md', 'utf8')
  .replace(/\r\n/g, '\n').trim();
assert.equal(richardPrompt.split('\n\n').length, 9);
// Compare clipboard writes with the source blockquotes, independently of the rendered markup.
const guideSource = fs.readFileSync('_includes/porpoise/frankenessay/guide.md', 'utf8').replace(/\r\n/g, '\n');
const instructions = guideSource.match(/^>.*(?:\n>.*)*/gm).map(text => text.replace(/^> ?/gm, ''));
assert.deepEqual(instructions.map(text => text.split('\n\n').length), [7, 9, 7]);

async function run(browser, origin) {
  const home = origin + '/porpoise/';
  const whyCare = home + 'why-care/';
  const question = 'Why should I care about Porpoise?';
  const library = home + 'stance-library/';
  const essay = home + 'frankenessay/';
  const ecosystem = home + 'george-ecosystem/';
  const richard = home + 'richard-methodology/';
  const contact = home + 'contact/';
  const stances = ['Archivist', 'Challenger', 'Confidante', 'The Drafter', 'Explorer', 'Panic Room'];
  const destinations = ['archivist', 'challenger', 'confidante', 'drafter', 'explorer', 'panic-room']
    .map(id => library + '#' + id).concat(essay, ecosystem);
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

  for (const width of [1440, 1280, 1000, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 820 });
    await page.goto(home);
    await fits();
    const cards = page.locator('.offering');
    assert.deepEqual(await cards.locator('h2').allInnerTexts(), published);
    assert.deepEqual(await page.locator('.offering-nav a').allInnerTexts(), navigation);
    const navRows = await page.locator('.offering-nav a').evaluateAll(links =>
      links.map(link => Math.round(link.offsetTop + link.offsetHeight / 2)));
    assert.equal(new Set(navRows).size, width > 860 ? 1 : width > 640 ? 2 : 3);
    assert.equal(await cards.locator('.forthcoming').count(), 0);
    const boxes = await cards.evaluateAll(items =>
      items.map(item => item.getBoundingClientRect().toJSON()));
    const libraryCard = boxes[0];
    const cardColumns = width >= 1280 ? 4 : width > 720 ? 2 : 1;
    assert.equal(new Set(boxes.map(box => box.left)).size, cardColumns);
    assert.equal(new Set(boxes.map(box => box.top)).size, published.length / cardColumns);
    assert.equal(await cards.locator('.offering-icon').count(), published.length);
    const buttons = await cards.locator('.btn').evaluateAll(items => items.map(item => item.clientHeight));
    assert.equal(buttons.length, published.length);
    assert.equal(new Set(buttons).size, 1, 'Offering buttons should have matching heights');
    await cards.last().getByRole('link', { name: 'Explore the methodology' }).click();
    assert.equal(page.url(), richard);
    await fits();
    assert.equal(await page.locator('.offering-nav [aria-current="page"]').innerText(), published[3]);
    assert.equal(await page.locator('h1').innerText(), published[3]);
    assert.equal(await page.locator('main header em').innerText(),
      'The deliberate cultivation of unfamiliar perspectives in AI collaboration.');
    assert.deepEqual(await page.getByRole('tab').allInnerTexts(), richardTabs);
    await selected('unfamiliarity-is-a-resource');
    const section = page.getByRole('tabpanel', { name: richardTabs[0] });
    assert.deepEqual(await section.locator('.essay-copy > *').evaluateAll(items =>
      items.map(el => [el.localName, el.innerText.trim()])), richardBlocks);
    assert.equal(await section.locator('em').innerText(), richardSource.match(/_([^_]+)_/)[1]);
    assert.equal(await section.locator('p:has(em) br').count(), 2);
    await page.getByRole('tab', { name: richardTabs[0] }).press('ArrowRight');
    await selected('meet-richard');
    await fits();
    const comparison = page.getByRole('figure', { name: 'Two ways of knowing' });
    assert.ok(await comparison.evaluate(el => el.matches('h2 + p + figure')));
    assert.deepEqual(await comparison.locator('.richard-path > div').allInnerTexts(),
      ['The creator', 'Understanding the work', 'The work', 'Understanding the creator']);
    const [georges, mrRichard] = await comparison.getByRole('group').evaluateAll(items =>
      items.map(el => el.getBoundingClientRect().toJSON()));
    assert.equal(georges.top, mrRichard.top);
    assert.equal(georges.height, mrRichard.height);
    assert.ok(Math.abs(georges.width - mrRichard.width) < 1 && georges.right < mrRichard.left);
    assert.ok((await comparison.locator('.richard-correspondence').boundingBox()).y > georges.bottom);
    assert.equal(await page.locator('#meet-richard p:has(br)').count(), 1);
    assert.equal(await page.locator('#meet-richard p br').count(), 2);
    await page.getByRole('tab', { name: richardTabs[2] }).click();
    await selected('the-architecture-of-ignorance');
    await fits();
    for (const [name, labels, count] of [
      ['Four dimensions of unfamiliarity', ['The creator', 'The creation', 'The creative process', 'Other interpretations'], width > 640 ? 2 : 1],
      ['The order of discovery', ['Encounter first', 'Then history', 'Then encounter again'], width > 760 ? 3 : 1]
    ]) {
      const list = page.getByRole('list', { name });
      assert.deepEqual(await list.locator('strong').allInnerTexts(), labels);
      assert.equal(await list.locator('li > p').count(), labels.length);
      assert.equal(await list.locator('li > svg[aria-hidden="true"]').count(), labels.length);
      const lefts = await list.locator('li').evaluateAll(items => items.map(el => el.offsetLeft));
      assert.equal(new Set(lefts).size, count);
    }
    await page.goBack();
    await selected('meet-richard');
    await page.goto(richard + '#the-order-of-discovery');
    await selected('the-architecture-of-ignorance');
    assert.ok((await page.locator('#the-order-of-discovery').boundingBox()).y >= 0);
    await page.getByRole('tab', { name: richardTabs[3] }).click();
    await selected('what-unfamiliarity-can-produce');
    const studies = page.locator('.richard-case');
    const opened = page.locator('.richard-case[open]');
    const summaries = studies.locator('summary');
    assert.equal(await opened.count(), 0);
    assert.deepEqual(await summaries.locator('strong').allInnerTexts(),
      ["That's a boat!", 'Learning to communicate value', 'Coherence Tokens', 'The possibility of a ding']);
    assert.equal(await summaries.locator('em:visible').count(), 4);
    assert.equal(await summaries.locator('svg:visible').count(), 4);
    for (let i = 0; i < 4; i++) {
      await summaries.nth(i).press(i % 2 ? 'Space' : 'Enter');
      assert.equal(await opened.count(), i + 1);
      assert.ok(await studies.nth(i).locator('.richard-case-copy').isVisible());
    }
    assert.equal(await opened.locator('blockquote').count(), 4);
    assert.equal(await opened.locator('blockquote p').count(), 6);
    await fits();
    for (const summary of await summaries.all()) await summary.click();
    assert.equal(await opened.count(), 0);
    await page.getByRole('button', { name: 'Expand all' }).click();
    assert.equal(await opened.count(), 4);
    await page.getByRole('button', { name: 'Collapse all' }).press('Enter');
    assert.equal(await opened.count(), 0);
    await page.getByRole('tab', { name: richardTabs[3] }).press('ArrowRight');
    await selected('how-to-establish-your-own-richard');
    assert.deepEqual(await page.locator('.richard-practice h3').allInnerTexts(),
      ['The unfamiliar visitor', 'The independent acquaintance', 'The correspondent']);
    assert.equal(await page.locator('.richard-section h4:visible').count(), 5);
    assert.equal(await page.locator('.richard-closing em').innerText(), "A collection of futures I haven't agreed to inhabit.");
    await fits();
    const prompt = page.getByRole('article', { name: 'The independent acquaintance' }).locator('details');
    const start = prompt.locator('summary');
    assert.equal(await start.innerText(), 'Start your own Richard collaboration');
    assert.equal(await prompt.evaluate(el => el.open), false);
    await start.press('Enter');
    await fits();
    const copyPrompt = prompt.getByRole('button', { name: 'Copy prompt' });
    await page.evaluate(() => {
      navigator.clipboard.writeText = async text => { window.copied = text; };
    });
    await copyPrompt.press('Space');
    assert.equal(await page.evaluate(() => window.copied), richardPrompt);
    assert.equal(await prompt.getByRole('status').textContent(), 'Prompt copied.');
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => { throw new Error('Denied'); };
    });
    await prompt.getByRole('button').click();
    assert.equal(await page.evaluate(() => getSelection().toString().trim()), richardPrompt);
    assert.match(await prompt.getByRole('status').textContent(), /manually/);
    await start.click();
    await page.getByRole('tab', { name: richardTabs[5] }).click();
    await selected('limitations-and-considerations');
    assert.deepEqual(await page.getByRole('tabpanel').locator('h3').allInnerTexts(),
      ['The exercise of restraint', 'Technical isolation', 'What can I conclude from this experience?']);
    await fits();
    await page.goto(richard + '#coherence-tokens');
    await selected('what-unfamiliarity-can-produce');
    assert.equal(await opened.getAttribute('id'), 'coherence-tokens');
    await page.locator('.brand').click();
    const invitation = page.getByRole('link', { name: question, exact: true });
    const entry = await invitation.boundingBox();
    assert.ok(entry.y + entry.height < libraryCard.top);
    await invitation.click();
    assert.equal(page.url(), whyCare);
    await fits();
    assert.equal(await page.locator('h1').innerText(), question);
    assert.deepEqual(await page.locator('main h2').allInnerTexts(), [
      'What do you wish you could do with AI?', 'Arriving at the picnic with a basket', 'Have a look around'
    ]);
    const discovery = page.getByRole('region', { name: 'What do you wish you could do with AI?' });
    const choices = discovery.getByRole('link');
    assert.deepEqual(await choices.locator('h3').allInnerTexts(), [...stances, published[1], published[2]]);
    assert.deepEqual(await choices.evaluateAll(items => items.map(el => el.href)), destinations);
    assert.deepEqual(await choices.evaluateAll(items => items.map(el => el.querySelectorAll('.wish li').length)),
      [0, 0, 0, 0, 0, 0, 3, 3]);
    const rows = await choices.evaluateAll(items => items.map(el => el.offsetTop));
    const columns = width > 900 ? 3 : width > 700 ? 2 : 1;
    assert.equal(new Set(rows.slice(0, 6)).size, 6 / columns);
    assert.equal(rows[6] === rows[7], width > 700);
    assert.ok(rows[6] > rows[5]);
    assert.ok(await choices.evaluateAll(items => items.every(el => el.scrollWidth <= el.clientWidth)));
    for (const [i, url] of destinations.entries()) {
      const choice = choices.nth(i);
      if (width === 1440 || width === 390) {
        await choice.press('Enter');
      } else {
        // The blank padding must be clickable as well as the text.
        await choice.click({ position: { x: 15, y: 15 } });
      }
      await page.waitForURL(url, { timeout: 3000 });
      if (i < stances.length) {
        await selected('stances');
        const target = page.locator('.stance-card:target');
        assert.equal(await target.locator('h3').innerText(), stances[i]);
        const box = await target.locator('h3').boundingBox();
        const bar = await page.getByRole('tablist').boundingBox();
        assert.ok(box.y >= bar.y + bar.height && box.y + box.height < page.viewportSize().height);
      } else {
        await selected('introduction');
        assert.equal(await page.locator('h1').innerText(), published[i - stances.length + 1]);
      }
      await page.goBack();
      assert.equal(page.url(), whyCare);
    }
    assert.deepEqual(requests, [], 'Discovery links must not trigger counted downloads');
    await page.locator('.offering-nav').getByRole('link', { name: published[3] }).press('Enter');
    await page.waitForURL(richard);
    await page.locator('.brand').click();
    assert.equal(page.url(), home);
    await page.getByRole('link', { name: 'Explore the ecosystem' }).click();
    assert.equal(page.url(), ecosystem);
    await selected('introduction');
    await fits();
    assert.deepEqual(await page.getByRole('tab').allTextContents(), ecosystemTabs);
    assert.deepEqual(await page.locator('.offering-nav a').allInnerTexts(), navigation);
    assert.equal(await page.locator('.offering-nav [aria-current="page"]').innerText(), published[2]);
    await page.locator('#tab-introduction').press('ArrowRight');
    await selected('how-it-came-to-be');
    await fits();
    assert.equal(await page.locator('#how-it-came-to-be em').count(), 2);
    await page.locator('#tab-how-it-works').click();
    await selected('how-it-works');
    await fits();
    const topicLinks = page.getByRole('navigation', { name: 'How it works' }).getByRole('link');
    assert.deepEqual(await topicLinks.allInnerTexts(), topics);
    assert.deepEqual(await page.locator('#how-it-works h3').allInnerTexts(), topics);
    assert.equal(await page.locator('#how-it-works blockquote').count(), 3);
    const project = page.getByRole('figure', { name: 'A project moving through the ecosystem' });
    assert.deepEqual(await project.locator('ol > li > strong').allInnerTexts(), [
      'An ordinary morning', 'Gossip George — G74.1', 'Handoff facilitated by Fletcher',
      'The Lemonade Economy — G58', 'Five candidate concepts', 'Lemonade BS3 Record'
    ]);
    assert.deepEqual(await project.locator('.project-concepts li').allInnerTexts(), [
      'Constructed significance', 'Temporal discretion', 'Positive disengagement',
      'Initiated rewards', 'Intervention economy'
    ]);
    assert.equal(await project.locator('ol > li:last-child p').innerText(),
      'Preserved in Obsidian. Further investigation pending.');
    assert.ok(await project.evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.equal(await page.locator('#the-george-constitution ~ blockquote').count(), 2);
    for (const [index, topic] of topics.entries()) {
      await topicLinks.nth(index).press('Enter');
      const heading = page.getByRole('heading', { name: topic, exact: true });
      assert.equal(page.url(), ecosystem + '#' + await heading.getAttribute('id'));
      assert.ok(await heading.evaluate(el => el === document.activeElement));
      const box = await heading.boundingBox();
      const bar = await page.getByRole('tablist').boundingBox();
      assert.ok(box.y >= bar.y + bar.height - 1 && box.y + box.height < page.viewportSize().height, topic);
    }
    await page.goBack();
    await page.waitForURL(ecosystem + '#the-george-constitution');
    await page.reload();
    await selected('how-it-works');
    assert.ok((await page.locator('#the-george-constitution').boundingBox()).y < page.viewportSize().height);
    await page.goForward();
    await page.waitForURL(ecosystem + '#preserving-continuity');
    await selected('how-it-works');
    await page.locator('.brand').click();
    assert.equal(page.url(), home);
    await page.getByRole('link', { name: 'Explore The Frankenessay' }).click();
    assert.equal(page.url(), essay);
    await selected('introduction');
    await fits();
    assert.deepEqual(await page.getByRole('tab').allTextContents(), essayTabs);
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
    await page.locator('#tab-methodology').press('ArrowRight');
    await selected('how-it-came-to-be');
    await fits();
    assert.deepEqual(await page.locator('.essay-experiments time').allTextContents(),
      ['December 7, 2026', 'December 11, 2026', 'December 13, 2026']);
    assert.equal(await page.locator('.essay-experiments + h3').innerText(), 'One more refinement');
    assert.equal(await page.locator('.essay-history blockquote').count(), 3);
    await page.locator('#tab-how-it-came-to-be').press('ArrowRight');
    await selected(guideId);
    await fits();
    const nav = page.getByRole('navigation', { name: essayTabs[3] });
    const links = nav.getByRole('link');
    const copy = page.getByRole('button', { name: /^Copy instructions for/ });
    assert.equal(await links.count(), 4);
    assert.equal(await copy.count(), 3);
    // Capture the browser API call without overwriting the system clipboard.
    await page.evaluate(() => {
      navigator.clipboard.writeText = async text => { window.copied = text; };
    });
    for (const [i, id] of ['round-1', 'round-2', 'stage-3', 'stage-4'].entries()) {
      await links.nth(i).press('Enter');
      assert.equal(page.url(), essay + '#' + id);
      await selected(guideId);
      const heading = page.locator('#' + id);
      assert.ok(await heading.evaluate(el => el === document.activeElement), id);
      const box = await heading.boundingBox();
      const bar = await nav.boundingBox();
      if (width <= 960) assert.ok(box.y >= bar.y + bar.height - 1, id);
      assert.ok(box.y + box.height <= page.viewportSize().height, id);
      if (i === instructions.length) continue;
      const button = copy.nth(i);
      assert.equal(await button.getAttribute('aria-label'), 'Copy instructions for ' + ['Round 1', 'Round 2', 'Stage 3'][i]);
      if (i === 0) await button.press('Space');
      else await button.click();
      assert.equal(await page.evaluate(() => window.copied), instructions[i]);
      assert.equal(await button.innerText(), 'Copied');
      assert.equal(await page.getByRole('status').nth(i).textContent(), 'Instructions copied.');
      await fits();
      if (i === 0) {
        await page.goBack();
        await page.waitForURL(essay + '#' + guideId);
        await selected(guideId);
        assert.ok((await page.getByRole('tablist').boundingBox()).y >= -1, 'All rows of tabs should be visible');
        await page.goForward();
        await page.waitForURL(essay + '#' + id);
      }
    }
    await page.goBack();
    await page.waitForURL(essay + '#stage-3');
    await page.reload();
    await selected(guideId);
    assert.ok((await page.locator('#stage-3').boundingBox()).y < page.viewportSize().height);
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => { throw new Error('Denied'); };
    });
    await copy.last().click();
    assert.equal(await page.evaluate(() => getSelection().toString().trim()), instructions[2]);
    assert.match(await page.getByRole('status').last().innerText(), /manually/);
    await page.locator('#tab-' + guideId).press('End');
    await selected('in-practice');
    assert.equal(page.url(), essay + '#in-practice');
    await page.reload();
    await selected('in-practice');
    const practice = page.getByRole('tabpanel');
    assert.equal(await practice.getByRole('heading').innerText(), essayTabs[4]);
    assert.equal(await practice.locator('p').innerText(), 'These essays use the Frankenessay methodology.');
    const essays = [
      ['The Era of Showing Our Work', 'https://fletchergaleano.substack.com/p/the-era-of-showing-our-work'],
      ['Seventy-four days of making a thing', 'https://fletchergaleano.substack.com/p/seventy-four-days-of-making-a-thing']
    ];
    assert.deepEqual(await practice.getByRole('listitem').allInnerTexts(), essays.map(([title]) => title));
    assert.deepEqual(await practice.getByRole('link').evaluateAll(links => links.map(a => [a.innerText, a.href])), essays);
    await fits();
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

    await page.getByRole('banner').getByRole('link', { name: 'Get in touch' }).press('Enter');
    await page.waitForURL(contact);
    await fits();
    assert.equal(await page.locator('h1').innerText(), 'Get in touch');
    assert.equal(await page.locator('.offering-nav [aria-current="page"]').innerText(), 'Get in touch');
    const emails = page.locator('main a[href^="mailto:"]');
    assert.equal(await emails.count(), 2);
    for (const link of await emails.all()) {
      assert.equal(await link.getAttribute('href'), 'mailto:' + await link.innerText());
    }
  }
  console.log('PASS: contact page, eight discovery links, all four offerings, Richard prose, ecosystem topics, flow, history, stage links, exact copies and fallback, tabs, disclosures and keyboard at six widths.');

  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 700 } });
  await plain.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
  await plain.goto(whyCare);
  assert.deepEqual(await plain.locator('.discovery-card:visible').evaluateAll(items => items.map(el => el.href)), destinations);
  await plain.locator('.discovery-card').first().click();
  assert.equal(await plain.locator('.stance-card:target h3').innerText(), 'Archivist');
  await plain.goto(essay + '#round-2');
  assert.equal(await plain.locator('.frankenessay-section:visible').count(), essayTabs.length);
  assert.equal(await plain.locator('.guide-instructions button:visible').count(), 0);
  assert.deepEqual(await plain.locator('.guide-instructions blockquote').allInnerTexts(), instructions);
  await plain.goto(ecosystem + '#gossip-george');
  assert.equal(await plain.locator('.ecosystem-section:visible').count(), ecosystemTabs.length);
  assert.deepEqual(await plain.locator('#how-it-works h3:visible').allInnerTexts(), topics);
  assert.equal(await plain.locator('.project-flow ol > li:visible').count(), 6);
  await plain.locator('.offering-nav').getByRole('link', { name: published[3] }).click();
  assert.equal(plain.url(), richard);
  assert.ok(await plain.getByRole('heading', { name: 'Controlled bias' }).isVisible());
  assert.deepEqual(await plain.locator('.richard-section:visible h2').allInnerTexts(), richardTabs);
  await plain.getByRole('link', { name: richardTabs[1], exact: true }).click();
  assert.equal(plain.url(), richard + '#meet-richard');
  assert.ok(await plain.locator('.richard-comparison').isVisible());
  assert.equal(await plain.locator('.richard-case-controls button:visible').count(), 0);
  await plain.locator('.richard-case summary').first().press('Enter');
  assert.equal(await plain.locator('.richard-case[open]').count(), 1);
  await plain.locator('.richard-prompt summary').click();
  assert.equal(await plain.locator('.richard-prompt button:visible').count(), 0);
  assert.equal(await plain.locator('.richard-prompt-text').innerText(), richardPrompt);
  await plain.getByRole('contentinfo').getByRole('link', { name: 'Get in touch' }).click();
  assert.equal(plain.url(), contact);
  assert.equal(await plain.locator('main a:visible').count(), 4);
  await plain.close();
  console.log('PASS: all three editorial offerings and the contact links work without JavaScript.');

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
