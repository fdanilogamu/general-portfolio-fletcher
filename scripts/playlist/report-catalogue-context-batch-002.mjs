import assert from 'node:assert/strict';
import fs from 'node:fs';
import {enrichWordWeb} from '../../assets/js/word-web-enrichment.mjs';
import {recommend} from '../../assets/js/word-web-ranking.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')), d=n=>read('_data/'+n+'.json');
const folder='playlist-review/word-web-catalogue-batch-002/';
fs.mkdirSync(folder,{recursive:true});
const write=(name,value)=>fs.writeFileSync(folder+name, typeof value==='string'?value:JSON.stringify(value,null,2)+'\n');
const batches=Array.from({length:8},(_,i)=>read('scripts/playlist/contextual-knowledge/batch-00'+(i+1)+'.json'));
const primary=new Set(batches.slice(0,6).flatMap(b=>Object.keys(b.records)));
const batch=batches.at(-1), rows=d('playlists'), live=new Set(d('word_web_terms').map(t=>t.label));
const reviewed=new Set(batches.slice(6).flatMap(b=>Object.keys(b.records)));
const register=Object.fromEntries(rows.map(r=>[r.id,{title:r.title,status:reviewed.has(r.id)?'full 107-word review complete':primary.has(r.id)?'earlier enrichment; expanded review pending':'full review pending'}]));
write('register.json',register);
const next=rows.filter(r=>register[r.id].status==='full review pending').slice(0,10);
assert.equal(rows.length,167);
assert.equal(primary.size,32);
assert.equal(reviewed.size,20);
assert.equal(Object.values(register).filter(r=>r.status==='full review pending').length,115);
const corp='spotify-4Ekp4K1RQdsXONOxAgMxba';
const fromHead=n=>read('C:/Users/Fletch/AppData/Local/Temp/word-web-catalogue-batch-002-before/'+n+'.json');
const archiveFile=folder+'ultra-queer-archived-evidence.json';
const archived=fs.existsSync(archiveFile)?read(archiveFile):Object.fromEntries(['playlists','word_web_semantic','word_web_enrichment','word_web_artist_enrichment'].map(n=>{
 const old=fromHead(n), now=d(n);
 if(n==='playlists')assert.deepEqual(now.filter(r=>r.id!==corp),old.filter(r=>r.id!==corp));
 else {
  const without=(o)=>Object.fromEntries(Object.entries(o.profiles).filter(([id])=>id!==corp));
  assert.deepEqual(without(now),without(old),n+' altered another playlist');
 }
 return [n,n==='playlists'?old.find(r=>r.id===corp):old.profiles[corp]];
}));
assert.match(archived.playlists.vibe,/death drops/);
write('ultra-queer-archived-evidence.json',archived);
function assemble(old){
 const docs=rows.map(r=>old&&r.id===corp?archived.playlists:r);
 const withProfile=n=>old?{...d(n),profiles:{...d(n).profiles,[corp]:archived[n]}}:d(n);
 return enrichWordWeb({terms:d('word_web_terms'),model:withProfile('word_web_semantic'),editorial:d('word_web_editorial'),settings:d('word_web_settings'),explanations:d('word_web_explanations'),enrichment:withProfile('word_web_enrichment'),artistEnrichment:withProfile('word_web_artist_enrichment'),catalog:Object.fromEntries(docs.map(r=>[r.id,r.vibe])),recordMetadata:Object.fromEntries(docs.map(r=>[r.id,[r.title,r.artists??null,r.language??null,r.songs??null,r.hours??null,r.link??null]]))});
}
const before=assemble(true), after=assemble(false);
const observation={case:'I',query:['Communal','Gritty','Hip-hop'],attribution:'Fletcher’s natural-use report; George 82 found the first result understandable. Fletcher supplied no expected result list or individual endorsement.',overall:'Fletcher reacted negatively to the overall results.',results:[
 {title:'Block Party',displayed:'Communal and Hip-hop established; Gritty unsupported.'},
 {title:'Sexy Rock Solle',displayed:'Gritty established; Communal and Hip-hop unsupported.'},
 {title:'Picky Folk',displayed:'Possible Communal; Gritty and Hip-hop unsupported.'}
]};
assert.deepEqual(observation,read('playlist-review/word-web-catalogue-batch-001/observation-i.json'));
const {comparisons}=read('playlist-review/word-web-candidate-context/results.json');
const label=x=>({id:x.id,title:register[x.id].title,score:x.score});
const changed=[], rankChanged=[];
const identicalTopTen=(a,b)=>JSON.stringify(a.slice(0,10).map(label))===JSON.stringify(b.slice(0,10).map(label));
for(const {query,topTen} of [...comparisons,{query:observation.query}]){
 const a=recommend(before,query,167),b=recommend(after,query,167);
 if(topTen)assert.deepEqual(a.slice(0,10).map(label),topTen.production);
 assert.deepEqual(a.filter(x=>x.id!==corp),b.filter(x=>x.id!==corp));
 const ca=a.findIndex(x=>x.id===corp), cb=b.findIndex(x=>x.id===corp);
 if(ca!==cb)rankChanged.push({query,before:ca+1,after:cb+1});
 if(!identicalTopTen(a,b))changed.push({query,ultraQueerBefore:ca+1,ultraQueerAfter:cb+1,before:a.slice(0,10).map(label),after:b.slice(0,10).map(label)});
}
const topThreeChanged=changed.filter(x=>x.before.slice(0,3).map(y=>y.id).join()!==x.after.slice(0,3).map(y=>y.id).join());
const replay=recommend(after,observation.query).map(label);
write('regression.json',{queries:comparisons.length+1,rankChanged,changedTopTen:changed,changedTopThree:topThreeChanged,observed:observation,replay});
const termStats=(values)=>[values.filter(t=>live.has(t)).length,values.filter(t=>!live.has(t)).length];
const header=['| Playlist | New original / expanded | Reaffirmed original / expanded | Confirmed proposals | Rejected |','| --- | ---: | ---: | ---: | ---: |'];
const totals=[0,0,0,0,0,0];
for(const r of Object.values(batch.records)){
 const a=r.associations;
 const nums=[...termStats(a.additional),...termStats(a.reaffirmed),a.confirmedProposals.length,Object.keys(a.notAccepted||{}).length];
 nums.forEach((n,i)=>totals[i]+=n);
 header.push('| '+[r.title,nums.slice(0,2).join(' / '),nums.slice(2,4).join(' / '),...nums.slice(4)].join(' | ')+' |');
}
header.push('| Total | '+[totals.slice(0,2).join(' / '),totals.slice(2,4).join(' / '),...totals.slice(4)].join(' | ')+' |');
const records=Object.values(batch.records);
const net=records.reduce((s,r)=>s+r.associations.additional.length,0);
const rollup={
 playlists:batches.reduce((s,b)=>s+Object.keys(b.records).length,0),
 additional:batches.flatMap(b=>Object.values(b.records)).reduce((s,r)=>s+r.associations.additional.length,0),
 confirmedProposals:batches.flatMap(b=>Object.values(b.records)).reduce((s,r)=>s+(r.associations.confirmedProposals?.length||0),0),
 reaffirmed:batches.flatMap(b=>Object.values(b.records)).reduce((s,r)=>s+r.associations.reaffirmed.length,0),
 relationships:batches.flatMap(b=>Object.values(b.records)).reduce((s,r)=>s+r.relationships.length,0),
 comparisons:batches.reduce((s,b)=>s+(b.comparisons||[]).length,0),
 descriptors:batches.flatMap(b=>Object.values(b.records)).reduce((s,r)=>s+(r.descriptors?.length||0),0),
 evidenceGroups:batches.flatMap(b=>Object.values(b.records)).reduce((s,r)=>s+Object.keys(r.trackEvidence).length,0)
};
const expected=[45,6,32,4,43,4,39,4,43,7,50,9,62,9,24,6,43,10,32,3];
assert.deepEqual(records.flatMap(r=>termStats(Object.values(r.associations).filter(Array.isArray).flat())),expected);
assert.equal(net+totals[2]+totals[3]+totals[4],475);
write('integration.md',[
'# Catalogue-wide contextual review — Batch 002','',
'Reviews 043–052 preserve all 475 accepted decisions, including independent review of the 20 expanded terms. Explicit handoff reaffirmations and qualifying positive production evidence are counted as reaffirmations. A prior unscored expansion proposal is a distinct confirmation when its definition is still applicable. An unresolved expansion lead becomes new when validated. Rejections are review history and do not alter production scoring.','',
...header,'',
'Net-new associations total '+net+'. A further '+totals[4]+' expanded links were proposed earlier and now carry curator support. All entries remain unscored in the contextual layer.',
'',
'## Production and metadata checks','',
'Only Ultra queer’s canonical description changed. Its previous text and all generated evidence profiles are preserved in the archival sidecar. Other playlists’ canonical and generated profiles match the baseline. All non-Ultra queer candidates had identical scores, facets, and mutual ordering for every replay. Ultra queer’s movement can shift relative display positions.','',
rankChanged.length+' replays changed its rank. '+changed.length+' had any top-ten score or ordering difference. '+topThreeChanged.length+' changed the ordered top three. See regression.json for the exact differences. Observation I remains an attributed natural-use report and has no inferred expected order.','',
'Pending metadata: 80s pop hype 19 observed / 15 recorded; The Rave 16 / 15; Unhinged Hype 29 / 25; Picky Hype at least 129 visible / 124 recorded; Ultra queer 48 complete and part of 49 / 54 recorded. Prior metadata history remains intact.','',
'## Cumulative inventory','',
...Object.entries(rollup).map(([k,v])=>'- '+k+' · '+v),'',
'The completion register records 32 previously enriched playlists with expanded review pending, 20 completed full reviews, and 115 remaining full reviews.',''
].join('\n'));
const matrix=read('playlist-review/word-web-expanded-inventory/associations.json');
const docs=['# Next ten full catalogue reviews','',
'Canonical descriptions appear verbatim. Production evidence and old expansion proposals are reference material. The new review supplies direct screenshot-based interpretation and curator validation.',''];
for(const [i,row] of next.entries()){
 const {id,title}=row;
 const facet=recommend(after,after.terms.map(t=>t.label),167).find(x=>x.id===id).facets;
 const strong=facet.filter(f=>f.affinity>=after.settings.evidenceFloor || (f.source==='editorial'&&f.affinity>0));
 const entries=matrix.records.find(x=>x.id===id).assessments;
 docs.push('## '+(i+1)+'. '+title,'','\x60'+id+'\x60 · '+row.branch+' / '+row.group,'','> '+row.vibe,'',
 '**Metadata.** '+[row.artists??'Artist roster unavailable',row.language??'Language unavailable',row.songs==null?'Track count unavailable':row.songs+' tracks',row.hours==null?'Duration unavailable':row.hours+' hours',row.link??'Direct link unavailable'].join(' · ')+'.','',
 '### Existing positive or qualifying evidence','',
 ...strong.map(f=>'- **'+f.label+'** · '+f.affinity+' · '+f.source+(f.review?' ('+f.review+')':'')+'. '+(after.activeEnrichment[id]?.[f.label]?.reason || after.artistEvidence[id]?.[f.label]?.reason || f.evidence || '')),
 ...facet.filter(f=>f.source==='editorial'&&f.affinity<=0).map(f=>'- **'+f.label+'** · '+f.affinity+' · existing editorial rule. '+f.evidence),
 ...(strong.length?[]:['No qualifying positive production facet.']),'',
 '### Expanded vocabulary','',
 ...Object.entries(entries).filter(([,v])=>v.evidence).map(([term,v])=>'- **'+term+'** · '+v.status+(term==='Buoyant'?' (v1, reassessment pending)':'')+' · '+(v.rationale||v.evidence.map(e=>e.quote).filter(Boolean).join(' / '))),
 '', 'The other expanded terms have no discriminating evidence in the current screen. Screenshot examples can establish collection, recurring or track-specific scope.','');
}
write('next-ten.md',docs.join('\n'));
console.log(JSON.stringify({totals,rollup,topTen:changed.length,topThree:topThreeChanged.map(x=>({query:x.query,before:x.before.slice(0,3).map(y=>y.title),after:x.after.slice(0,3).map(y=>y.title)})),ultraQueerRanks:rankChanged.length,observation:replay.map(x=>x.title),next:next.map(x=>x.title)}));
