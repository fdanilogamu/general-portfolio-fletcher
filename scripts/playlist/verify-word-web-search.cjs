
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright');
const {comparisons} = require('../../playlist-review/word-web-candidate-context/results.json');
const observation = require('../../playlist-review/word-web-catalogue-batch-001/observation-i.json');
const prefix = '/0-things-i-do-for-fun/spotify/';
const example = ['Nostalgic', 'Shimmering', 'Unhurried', 'Wistful'];
const baselineQueries = [...comparisons, observation];
const energyQueries = [['Melancholy', 'Hype'], ['Groovy', 'Medium'], ['Acoustic', 'Chill']];
const replayQueries = [...baselineQueries, {query: example}, ...energyQueries.map(query => ({query}))];

async function verify() {
  const {recommend} = await import('../../assets/js/word-web-ranking.mjs');
  const {enrichWordWeb} = await import('../../assets/js/word-web-enrichment.mjs');
  const browser = await chromium.launch({executablePath: process.env.PLAYLIST_CHROME});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:1000}});
    const base = process.argv[2];
    await page.goto(base + prefix + 'word-web.html');
    const data = enrichWordWeb(await (await page.request.get(base + prefix + 'word-web-data.json')).json());
    assert.equal(data.terms.length, 110);
    const baselineSource = execFileSync('git', [
      'show', '7fd1e02d8cb6ffef1215de035a32b5a877b553df:assets/js/word-web-ranking.mjs',
    ]);
    const { recommend: baselineRecommend } = await import('data:text/javascript;base64,' + baselineSource.toString('base64'));
    const baselineData = { ...data, terms: data.terms.filter(term => !term.energyBranch) };
    const catalogueSize = Object.keys(data.catalog).length;
    assert.equal(baselineQueries.length, 84);
    for (const {query} of baselineQueries) {
      assert.deepEqual(recommend(data, query, catalogueSize), baselineRecommend(baselineData, query, catalogueSize));
    }
    console.log('Exact pre-expansion ranking, score and facet parity across all 84 saved queries.');
    assert(data.terms.some(term => term.label === 'Buoyant' &&
      term.meaning === 'Music that conveys a sense of effortless flotation, gently carried by its rhythmic or melodic movement.'));
    const results = page.locator('[data-word-web-matches] article');
    const evaluate = query => {
      const ranked = recommend(data, query, Object.keys(data.catalog).length);
      const qualified = ranked.filter(row =>
        row.facets.reduce((count, facet) => count + Number(facet.affinity >= data.settings.evidenceFloor), 0) >= 2
      );
      const expected = query.length > 1 && qualified.length > 3 ? qualified.slice(0, 5) : ranked.slice(0, 3);
      return { qualified, expected };
    };
    const fourCase = replayQueries.find(({query}) => evaluate(query).qualified.length === 4);
    if (!fourCase) {
      const labels = data.terms.map(term => term.label);
      let query;
      outer: for (let i = 0; i < labels.length; i++) {
        for (const right of labels.slice(i + 1)) {
          const pair = [labels[i], right];
          if (evaluate(pair).qualified.length === 4) {
            query = pair;
            break outer;
          }
        }
      }
      assert(query, 'Expected a four-qualifier test case in the live catalogue');
      replayQueries.push({query});
    }
    const distribution = {};
    for (const {query} of replayQueries) {
      const {qualified, expected} = evaluate(query);
      const ids = expected.map(row=>row.id);
      distribution[ids.length] = (distribution[ids.length] ?? 0) + 1;
      for (const mode of ['visual','search']) {
        await page.evaluate(({query,mode})=>{
          document.querySelector('.word-web-clear').click();
          const words = [...document.querySelectorAll('.word-web-word')];
          const search = document.querySelector('#word-web-search');
          for (const label of query) {
            const word = words.find(button=>button.textContent.trim()===label);
            if (!word) throw new Error('Missing word '+label);
            if (mode==='visual') {
              word.click();
            } else {
              search.value = label.toUpperCase();
              search.dispatchEvent(new Event('input',{bubbles:true}));
              document.querySelectorAll('#word-web-search-matches button').forEach(button=>{
                if (button.dataset.word===label) button.click();
              });
              if (search.value) throw new Error('Search did not clear for '+label);
            }
          }
          document.querySelector('[data-word-web] button[type=submit]').focus();
          document.querySelector('[data-word-web]').requestSubmit();
        },{query,mode});
        await page.locator('#word-web-results-title:focus').waitFor();
        assert.deepEqual(await results.evaluateAll(cards=>cards.map(card=>card.id)),ids,query.join(' + ')+' '+mode);
      }
      if (energyQueries.includes(query)) {
        const labels = expected.filter(row => row.facets.some(facet => facet.source === 'catalogue' && facet.affinity === 1))
          .map(() => query[1]);
        assert.deepEqual(await results.getByRole('list', {name:'Catalogue energy classification'}).locator('li').allTextContents(), labels);
      }
      if (query === example || energyQueries.includes(query) || ids.length === 4) {
        const titles = ids.map(id => data.recordMetadata[id][0]);
        console.log(`${query.join(' + ')}: ${qualified.length} qualifying playlists. Displayed: ${JSON.stringify(titles)}.`);
      }
    }
    assert(distribution[3] && distribution[4] && distribution[5]);
    console.log(`${replayQueries.length} queries (84 saved plus targeted checks) matched via both selection controls. Display counts: ${JSON.stringify(distribution)}.`);

    const mobile = await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    await mobile.goto(base + prefix + 'word-web.html');
    const search = mobile.getByRole('searchbox',{name:'Search the vocabulary'});
    const resultList = mobile.getByRole('list',{name:'Matching words'});
    await search.fill('gRoOv');
    assert.equal(await resultList.getByRole('button',{name:'Groovy',exact:true}).count(),1);
    await search.press('ArrowDown');
    await mobile.keyboard.press('Enter');
    assert.equal(await search.inputValue(),'');
    assert(await search.evaluate(input=>input===document.activeElement));
    const groovy = mobile.locator('.word-web-field').getByRole('button',{name:'Groovy',exact:true});
    assert.equal(await groovy.getAttribute('aria-pressed'),'true');
    await search.fill('groov');
    const alreadySelected = resultList.getByRole('button',{name:'Groovy (selected)',exact:true});
    assert.equal(await alreadySelected.getAttribute('aria-disabled'),'true');
    await search.press('Enter');
    assert.equal(await mobile.locator('[data-word-web-status]').textContent(),'1 selected');
    await groovy.evaluate(button=>button.click());
    assert.equal(await resultList.getByRole('button',{name:'Groovy',exact:true}).getAttribute('aria-disabled'),'false');
    await resultList.getByRole('button',{name:'Groovy',exact:true}).tap();
    assert.equal(await search.inputValue(),'');
    await search.fill('zzzxxy');
    assert.equal(await mobile.locator('[data-word-search-status]').textContent(),'No matching words.');
    assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await search.press('Escape');
    assert.equal(await search.inputValue(),'');
    await search.fill('float');
    assert.equal(await mobile.locator('[data-word-search-status]').textContent(),'No matching words.');
    await search.fill('bUoY');
    await resultList.getByRole('button',{name:'Buoyant',exact:true}).tap();
    assert.equal(await mobile.locator('.word-web-field').getByRole('button',{name:'Buoyant',exact:true}).getAttribute('aria-pressed'),'true');
    await search.fill('groov');
    await mobile.getByRole('button',{name:'Clear selection'}).click();
    assert.equal(await resultList.getByRole('button',{name:'Groovy',exact:true}).getAttribute('aria-disabled'),'false');
    assert.equal(await mobile.locator('.word-web-results:visible').count(),0);
    console.log('Mobile search, keyboard selection, duplicate prevention, two-way synchronization and no-results verified.');
  } finally {
    await browser.close();
  }
}
verify().catch(error=>{console.error(error);process.exitCode=1;});

