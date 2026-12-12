
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {comparisons} = require('../../playlist-review/word-web-candidate-context/results.json');
const observation = require('../../playlist-review/word-web-catalogue-batch-001/observation-i.json');
const prefix = '/0-things-i-do-for-fun/spotify/';
const replayQueries = [...comparisons, observation];

async function verify() {
  const {recommend} = await import('../../assets/js/word-web-ranking.mjs');
  const {enrichWordWeb} = await import('../../assets/js/word-web-enrichment.mjs');
  const browser = await chromium.launch({executablePath: process.env.PLAYLIST_CHROME});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:1000}});
    const base = process.argv[2];
    await page.goto(base + prefix + 'word-web.html');
    const data = enrichWordWeb(await (await page.request.get(base + prefix + 'word-web-data.json')).json());
    assert.equal(data.terms.length, 107);
    assert(data.terms.some(term => term.label === 'Buoyant' &&
      term.meaning === 'Music that conveys a sense of effortless flotation, gently carried by its rhythmic or melodic movement.'));
    const results = page.locator('[data-word-web-matches] article');
    for (const {query} of replayQueries) {
      const ids = recommend(data, query).map(row=>row.id);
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
    }
    console.log(replayQueries.length+' saved queries produced identical ordered results from both selection controls.');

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

