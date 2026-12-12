
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {enrichWordWeb} from '../../assets/js/word-web-enrichment.mjs';
import {recommend} from '../../assets/js/word-web-ranking.mjs';

const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const data=name=>read('_data/'+name+'.json');
const rows=data('playlists');
const members=data('glossary_memberships');
const report='playlist-review/glossary-implementation/';
const rename=read(report+'reconciliation.json');
const concepts=fs.readdirSync('_glossary').filter(name=>name.endsWith('.md')).map(name=>name.slice(0,-3));
const counts={creatures:3,despecho:3,lime:1,marshmallow:1,pain:3,picky:13,romanticoso:4,rush:3,soda:4,solle:8,stifled:1,tweaky:1};
assert.deepEqual(concepts.sort(),Object.keys(counts));
assert.equal(rows.length,163);
assert.equal(members.length,45);
assert.equal(new Set(members.map(r=>r.concept_id+'/'+r.playlist_id)).size,45);
const reverse=new Map();
for(const r of members){
 assert(concepts.includes(r.concept_id) && rows.some(row=>row.id===r.playlist_id));
 assert(r.manifestation.trim());
 const links=reverse.get(r.playlist_id)??[];
 links.push(r.concept_id);
 reverse.set(r.playlist_id,links);
}
assert.equal(reverse.size,42);
assert.deepEqual(Object.fromEntries([...reverse].filter(([,links])=>links.length>1).map(([id,links])=>[id,links.sort()])),{
 'spotify-2pLOiIOM8yMdpOn45PMX9n':['picky','solle'],'playlist-5c8182c0f3267dd9':['pain','picky'],'playlist-b3d8af4b3bb0a070':['picky','romanticoso']
});
for(const [id,size] of Object.entries(counts))assert.equal(members.filter(r=>r.concept_id===id).length,size,id);
for(const {playlistId,conceptId,status} of rename.decisions)assert.equal(reverse.get(playlistId)?.includes(conceptId)??false,status==='accepted');
assert.deepEqual(rows.find(r=>r.id===rename.id),{...rename.previousRecord,title:rename.canonicalTitle});
assert.deepEqual(reverse.get(rename.id),['romanticoso']);
assert.equal(data('word_web_terms').length,87);
assert.equal(read('playlist-review/word-web-expanded-inventory/vocabulary-107-v2.json').terms.length,107);
assert.equal(data('word_web_semantic').inputSha256['playlists.json'],createHash('sha256').update(fs.readFileSync('_data/playlists.json','utf8').replace(/\r\n/g,'\n')).digest('hex'));

function assemble(before){
 const records=rows.map(r=>before&&r.id===rename.id?rename.previousRecord:r);
 const enrichment=data('word_web_enrichment'),artistEnrichment=data('word_web_artist_enrichment');
 if(before){
  enrichment.profiles[rename.id]=rename.priorEnrichment;
  artistEnrichment.profiles[rename.id]=rename.priorArtist;
 }
 return enrichWordWeb({
  terms:data('word_web_terms'),model:data('word_web_semantic'),editorial:data('word_web_editorial'),
  settings:data('word_web_settings'),explanations:data('word_web_explanations'),enrichment,artistEnrichment,
  catalog:Object.fromEntries(records.map(r=>[r.id,r.vibe])),
  recordMetadata:Object.fromEntries(records.map(r=>[r.id,[r.title,r.artists??null,r.language??null,r.songs??null,r.hours??null,r.link??null]]))
 });
}
const before=assemble(true),after=assemble(false);
assert.deepEqual(after.activeEnrichment,before.activeEnrichment, 'Enrichment activation changed');
const suites=read('playlist-review/word-web-candidate-context/results.json').comparisons;
const observation=read('playlist-review/word-web-catalogue-batch-001/observation-i.json');
for(const {query} of [...suites,observation]){
 const results=recommend(after,query,rows.length);
 assert.equal(results.length,163);
 assert.deepEqual(results,recommend(before,query,rows.length),query.join(' + '));
}
fs.writeFileSync(report+'verification.json',JSON.stringify({concepts:concepts.length,relationships:members.length,playlists:reverse.size,counts,replays:suites.length+1,matchingCompleteRankings:true},null,2)+'\n');
console.log('Verified 12 concepts, 45 relationships, 42 associated playlists and 84 unchanged complete rankings.');

