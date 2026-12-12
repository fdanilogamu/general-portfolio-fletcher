
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const playlists = require('../../_data/playlists.json');
const memberships = require('../../_data/glossary_memberships.json');
const artwork = require('../../_data/playlist_artwork.json');
const origin = process.argv[2];
const output = process.argv[3];
const root = '/0-things-i-do-for-fun/spotify/';
const glossary = root + 'glossary/';
const titles = ['Creatures','Despecho','Lime','Marshmallow','Pain','Picky','Romanticoso','Rush','Soda','Solle','Stifled','Tweaky'];
const compound = 'spotify-2pLOiIOM8yMdpOn45PMX9n';

async function verify() {
  assert.equal(memberships.length, 45);
  fs.mkdirSync(output,{recursive:true});
  const chrome=await chromium.launch({executablePath:process.env.PLAYLIST_CHROME});
  try {
    for(const [viewport,width,height] of [['desktop',1440,1000],['mobile',390,844]]){
      const page=await chrome.newPage({viewport:{width,height}});
      const open=async route=>{
        assert.equal((await page.goto(origin+route)).status(),200,route);
        await page.locator('main').waitFor();
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' overflow');
        const tabs=page.locator('.playlist-navigation a');
        assert.deepEqual(await tabs.allTextContents(),route===root+'spotify.html'?[]:['Playlist Journey','Browse by energy','Word Web','The Glossary']);
      };
      const shot=async name=>{
        await page.locator('main').evaluate(element=>element.scrollIntoView({block:'start'}));
        await page.screenshot({path:path.join(output,viewport+'-'+name+'.png')});
      };
      await open(root+'spotify.html');
      await page.getByRole('link',{name:'I want to understand this musical vocabulary.'}).click();
      assert.equal(new URL(page.url()).pathname,glossary);
      assert.deepEqual(await page.locator('[data-glossary-entry] h2').allTextContents(),titles);
      await shot('index');
      const search=page.getByRole('searchbox');
      await search.fill('pIcKy');
      assert.deepEqual(await page.locator('[data-glossary-entry]:visible h2').allTextContents(),['Picky']);
      await search.fill('impending escalation');
      assert.deepEqual(await page.locator('[data-glossary-entry]:visible h2').allTextContents(),['Stifled']);
      await search.fill('zzzzzz');
      assert.equal(await page.locator('[data-glossary-status]').textContent(),'No concepts match your search.');
      await page.getByRole('button',{name:'Clear search'}).click();
      assert(await search.evaluate(e=>e===document.activeElement));
      assert.equal(await page.locator('[data-glossary-entry]:visible').count(),12);
      await page.keyboard.press('Tab');
      assert(await page.evaluate(()=>document.activeElement.matches(':focus-visible')));
      await page.locator('[data-glossary-entry] a').first().click();
      assert.equal(new URL(page.url()).pathname,glossary+'creatures/');
      await page.goBack();
      assert.equal(new URL(page.url()).pathname,glossary);
      await page.goForward();
      assert.equal(new URL(page.url()).pathname,glossary+'creatures/');
      await page.reload();
      assert.equal(await page.locator('#concept-title').textContent(),'Creatures');
      for(const title of titles){
        const concept=title.toLowerCase();
        await open(glossary+concept+'/');
        assert.equal(await page.locator('#concept-title').textContent(),title);
        assert.equal(await page.locator('.glossary-definition p').count(),2);
        const expected=memberships.filter(r=>r.concept_id===concept);
        assert.equal(await page.locator('.glossary-members').evaluate(grid =>
          getComputedStyle(grid).gridTemplateColumns.split(' ').length), viewport==='desktop'?2:1);
        assert.deepEqual(await page.locator('[data-glossary-playlist]').evaluateAll(elements=>elements.map(e=>e.dataset.glossaryPlaylist)),expected.map(r=>r.playlist_id));
        assert.deepEqual(await page.locator('[data-glossary-manifestation]').allTextContents(),expected.map(r=>r.manifestation));
        const related=[...new Set(memberships.filter(r=>r.concept_id!==concept&&expected.some(x=>x.playlist_id===r.playlist_id)).map(r=>r.concept_id))].sort();
        assert.deepEqual(await page.getByRole('navigation',{name:'Related concepts'}).locator('a').evaluateAll(links=>links.map(x=>x.pathname)),related.map(id=>glossary+id+'/'));
        for(const member of expected){
          const record=playlists.find(r=>r.id===member.playlist_id);
          const card=page.locator('[data-glossary-playlist="'+record.id+'"]');
          const hero=card.getByRole('heading',{name:record.title,exact:true,level:3});
          assert.equal(await hero.count(),1);
          const size=await hero.boundingBox();
          assert(Math.abs(size.height-size.width*0.4)<2,record.title+' header ratio');
          const image=hero.locator('img');
          if(artwork[record.id]){
            assert.equal(await image.getAttribute('src'),artwork[record.id]);
            assert.equal(await hero.locator('span').count(),0);
            assert.deepEqual(await image.evaluate(async img=>{
              img.loading='eager';
              await img.decode();
              return [img.naturalWidth,img.naturalHeight];
            }),[1500,600]);
          }else{
            assert.equal(await image.count(),0);
            assert.equal(await hero.locator('span').textContent(),record.title);
            assert.deepEqual(await hero.evaluate(el=>[getComputedStyle(el).backgroundColor,getComputedStyle(el).color]),
              ['rgb(53, 72, 84)','rgb(255, 255, 255)']);
          }
          const link=card.getByRole('link',{name:'View '+record.title+' in the exhibition'});
          assert.equal(await link.getAttribute('href'),record.route+'#'+record.id);
        }
        if(['picky','solle','lime'].includes(concept))await shot(concept);
      }
      const routes=[...new Set(playlists.filter(r=>memberships.some(x=>x.playlist_id===r.id)).map(r=>r.route))];
      for(const route of routes){
        await open(route);
        for(const record of playlists.filter(r=>r.route===route)){
          const links=memberships.filter(r=>r.playlist_id===record.id).map(r=>glossary+r.concept_id+'/');
          const rendered=page.locator('[id="'+record.id+'"] [data-glossary-links] a');
          assert.deepEqual(await rendered.evaluateAll(elements=>elements.map(e=>e.pathname)),links,record.title);
        }
      }
      const record=playlists.find(r=>r.id===compound);
      await open(glossary+'picky/');
      await page.getByRole('link',{name:'View '+record.title+' in the exhibition'}).click();
      assert.equal(new URL(page.url()).hash,'#'+compound);
      await page.locator('[id="'+compound+'"] [data-glossary-links]').evaluate(e=>e.scrollIntoView({block:'center'}));
      await page.screenshot({path:path.join(output,viewport+'-reciprocal.png')});
      await page.locator('[id="'+compound+'"] [data-glossary-links]').getByRole('link',{name:'Solle'}).click();
      assert.equal(new URL(page.url()).pathname,glossary+'solle/');
      await open(root+'word-web.html');
      for(const r of playlists){
        const links=memberships.filter(x=>x.playlist_id===r.id).map(x=>glossary+x.concept_id+'/');
        const actual=await page.locator('template[id="word-web-'+r.id+'"]').evaluate(t=>[...t.content.querySelectorAll('[data-glossary-links] a')].map(a=>a.getAttribute('href')));
        assert.deepEqual(actual,links,r.title);
      }
      await open(glossary+'romanticoso/');
      await page.getByRole('link',{name:'View Español romanticoso in the exhibition'}).click();
      assert.equal(new URL(page.url()).hash,'#playlist-38e5006bf8723a09');
      await page.locator('[id="playlist-38e5006bf8723a09"]').getByRole('heading',{name:'Español romanticoso'}).waitFor();
      console.log(viewport+': search, history, 12 concepts, 45 links, artwork and reciprocal modules verified');
      await page.close();
    }
  }finally{await chrome.close();}
}
verify().catch(error=>{console.error(error);process.exitCode=1;});

