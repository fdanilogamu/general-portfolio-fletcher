
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {enrichWordWeb} from '../../assets/js/word-web-enrichment.mjs';
import {recommend} from '../../assets/js/word-web-ranking.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')), d=n=>read('_data/'+n+'.json');
const folder='playlist-review/word-web-catalogue-batch-003/';
const base='scripts/playlist/contextual-knowledge/';
fs.mkdirSync(folder,{recursive:true});
const write=(name,value)=>fs.writeFileSync(folder+name,typeof value==='string'?value:JSON.stringify(value,null,2)+'\n');
const batches=Array.from({length:9},(_,i)=>read(base+'batch-00'+(i+1)+'.json'));
const records=batches.flatMap(b=>Object.values(b.records));
const reviewed=new Set(batches.slice(6).flatMap(b=>Object.keys(b.records)));
const earlier=new Set(batches.slice(0,6).flatMap(b=>Object.keys(b.records)));
const rows=d('playlists'), terms=d('word_web_terms'), model=d('word_web_semantic'), editorial=d('word_web_editorial');
const first=d('word_web_enrichment'), artist=d('word_web_artist_enrichment');
function assemble(readData) {
 const catalogue=readData('playlists');
 return enrichWordWeb({
  terms:readData('word_web_terms'),model:readData('word_web_semantic'),
  editorial:readData('word_web_editorial'),settings:readData('word_web_settings'),
  explanations:readData('word_web_explanations'),enrichment:readData('word_web_enrichment'),
  artistEnrichment:readData('word_web_artist_enrichment'),
  catalog:Object.fromEntries(catalogue.map(r=>[r.id,r.vibe])),
  recordMetadata:Object.fromEntries(catalogue.map(r=>[r.id,[r.title,r.artists??null,r.language??null,r.songs??null,r.hours??null,r.link??null]]))
 });
}
const data=assemble(d);
const live=new Set(terms.map(t=>t.label));
const register=Object.fromEntries(rows.map(r=>[r.id,{title:r.title,status:reviewed.has(r.id)?'full 107-word review complete':earlier.has(r.id)?'earlier enrichment; expanded review pending':'full review pending'}]));
const pending=rows.filter(r=>register[r.id].status==='full review pending');
assert.deepEqual([rows.length,live.size,records.length,earlier.size,reviewed.size,pending.length],[167,87,62,32,30,105]);
write('register.json',register);
const next=pending.slice(0,10), after=data;
const facets=new Map(recommend(data,terms.map(t=>t.label),167).map(r=>[r.id,r.facets]));
const nomination=read(base+'catalogue-calibration-batch-003.json');
const development=read(base+'catalogue-development-register.json');
assert.equal(development.relativeProminenceExamples.length,6);
assert(development.deferredNominations.some(r=>r.term==='Ridiculous'));
for(const {id,title,term,source,previousProduction,productionOverride} of nomination.additionalRejections){
 assert.equal(register[id]?.title,title);
 assert(live.has(term) && source);
 assert.deepEqual(previousProduction,facets.get(id).find(f=>f.label===term));
 assert.equal(productionOverride,false);
}
const tropical=rows.map(row=>{
 const {id,title,vibe,artists}=row;
 const modelProfile=model.profiles[id], idx=model.labels.indexOf('Tropical');
 const contextual=batches.flatMap(b=>{
  const r=b.records[id];if(!r)return [];
  const a=r.associations;
  const decision=['reaffirmed','additional','confirmedProposals'].find(k=>a[k]?.includes('Tropical')) ??
    (a.notAccepted?.Tropical?'explicit rejection':a.retainedNegative?.Tropical?'retained negative':null);
  const observations=r.observations?.filter(o=>JSON.stringify(o.value).includes('Tropical'))??[];
  const relationships=r.relationships.filter(rel=>rel.terms.includes('Tropical')||/tropical/i.test(rel.summary));
  const evidence=Object.values(r.trackEvidence).filter(e=>/tropical/i.test(e.focus));
  const rejection=a.notAccepted?.Tropical??a.retainedNegative?.Tropical??null;
  return decision||observations.length||relationships.length||evidence.length?[{batch:b.batch,review:r.review,provenance:b.provenance,decision,scope:r.coverage?.Tropical??'unspecified',rejection,evidence,relationships,observations}]:[];
 });
 const production=facets.get(id).find(x=>x.label==='Tropical');
 const reportedRejection=nomination.additionalRejections.find(r=>r.id===id)??null;
 const sourceEditorial=editorial.associations[id]?.Tropical??null;
 const firstPass=first.profiles[id]?.associations?.Tropical??null;
 const artistInference=artist.profiles[id]?.associations?.Tropical??null;
 const prominence=development.relativeProminenceExamples.find(p=>p.id===id&&p.term==='Tropical')??null;
 const supported=contextual.some(c=>['reaffirmed','additional','confirmedProposals'].includes(c.decision));
 const rejected=reportedRejection||contextual.some(c=>['explicit rejection','retained negative'].includes(c.decision));
 const status=rejected?'curator rejection':supported?'curator supported':production.affinity>=data.settings.evidenceFloor||sourceEditorial||firstPass||artistInference?'unresolved evidence lead':'model affinity only; unvalidated';
 return {id,title,status,canonicalEvidence:{description:vibe,artists:artists??null},production,model:{affinity:modelProfile.affinity[idx]/1000,excerpt:modelProfile.excerpts[modelProfile.passage[idx]],scope:'unspecified',status:'machine derived'},editorial:sourceEditorial,firstPass,artistInference,contextual,reportedRejection,prominence};
});
const stats=Object.fromEntries([...new Set(tropical.map(r=>r.status))].map(s=>[s,tropical.filter(x=>x.status===s).length]));
write('tropical-reassessment.json',{term:terms.find(t=>t.label==='Tropical'),status:'Open reassessment. No replacement definition or production overrides.',evidenceFloor:data.settings.evidenceFloor,stats,records:tropical});
write('tropical-reassessment.md',[
 '# Tropical reassessment','','All 167 playlists have model affinities. The JSON includes every model value and excerpt, available editorial, first-pass and artist evidence, and contextual review and scope. Evidence leads remain open unless a curator decision already exists.','','- Reggaetón membership, Caribbean influence and electronic production are separate from the degree of Tropical musical character.',
 ...Object.entries(stats).map(([k,v])=>'- '+k+' · '+v),'',
 '| Playlist | Status | Production affinity | Evidence |','| --- | --- | ---: | --- |',
 ...tropical.map(r=>'| '+[r.title,r.status,r.production.affinity,r.reportedRejection?.reason??r.contextual.find(x=>x.rejection)?.rejection??r.contextual.flatMap(x=>x.relationships)[0]?.summary??r.editorial?.evidence??r.artistInference?.reason??r.firstPass?.reason??r.model.excerpt].map(x=>String(x??'').replaceAll('|','\\|').replace(/\s+/g,' ')).join(' | ')+' |'),''
].join('\n'));
const protectedPaths=['_data','assets','0-things-i-do-for-fun','images','_includes','_layouts','_config.yml'];
const baseline=process.argv[2]??'97773534f5331b98c1b9f13168b681fbe48061cf';
assert.equal(execFileSync('git',['diff','--name-only',baseline,'--',...protectedPaths],{encoding:'utf8'}),'');
assert.equal(execFileSync('git',['ls-files','--other','--exclude-standard','--',...protectedPaths],{encoding:'utf8'}),'');
const {comparisons}=read('playlist-review/word-web-candidate-context/results.json');
const observation=read('playlist-review/word-web-catalogue-batch-001/observation-i.json');
const old=read('playlist-review/word-web-catalogue-batch-002/regression.json');
const baselineData=assemble(name=>JSON.parse(execFileSync('git',['show',baseline+':_data/'+name+'.json'],{encoding:'utf8'})));
let replays=0;
for(const {query,topTen} of [...comparisons,{query:observation.query}]) {
 const current=recommend(data,query,167);
 assert.equal(current.length,167);
 assert.deepEqual(current,recommend(baselineData,query,167),query.join(' + '));
 const compact=current.slice(0,10).map(x=>({id:x.id,title:register[x.id].title,score:x.score}));
 const changed=old.changedTopTen.find(r=>JSON.stringify(r.query)===JSON.stringify(query));
 assert.deepEqual(changed?.after??topTen?.production??old.replay,topTen?compact:compact.slice(0,3));
 replays++;
}
write('regression.json',{baseline:execFileSync('git',['rev-parse',baseline],{encoding:'utf8'}).trim(),replays,playlistsPerQuery:167,fullResultsIdentical:true,topTenChanges:0,topThreeChanges:0,protectedInputsUnchanged:true});
const summ=(rs,f)=>rs.reduce((s,r)=>s+f(r),0);
const reconciliation=Object.values(batches.at(-1).records).map(({title,associations:a,reconciliation:r})=>({
 title,accepted:r.filter(x=>x.decision!=='rejected').length,reaffirmed:a.reaffirmed.length,
 newOriginal:a.additional.filter(t=>live.has(t)).length,newExpanded:a.additional.filter(t=>!live.has(t)).length,
 confirmed:a.confirmedProposals.length,rejected:Object.keys(a.notAccepted).length
}));
assert.deepEqual(reconciliation.map(r=>[r.reaffirmed,r.newOriginal,r.newExpanded+r.confirmed,r.accepted]),[
 [6,35,8,49],[3,28,5,36],[6,25,11,42],[9,33,10,52],[7,33,2,42],
 [11,25,3,39],[6,21,3,30],[4,36,4,44],[11,26,3,40],[5,26,3,34]
]);
assert.deepEqual([summ(reconciliation,r=>r.accepted),summ(reconciliation,r=>r.reaffirmed),summ(reconciliation,r=>r.newOriginal),summ(reconciliation,r=>r.newExpanded),summ(reconciliation,r=>r.confirmed),summ(reconciliation,r=>r.rejected)],[408,68,288,46,6,29]);
const cumulative={
 playlists:records.length,netNew:summ(records,r=>r.associations.additional.length),confirmed:summ(records,r=>r.associations.confirmedProposals?.length??0),
 reaffirmed:summ(records,r=>r.associations.reaffirmed.length),rejections:summ(records,r=>Object.keys(r.associations.notAccepted??{}).length),
 retainedNegatives:summ(records,r=>Object.keys(r.associations.retainedNegative??{}).length),
 relationships:summ(records,r=>r.relationships.length),comparisons:summ(batches,b=>b.comparisons?.length??0),
 descriptors:summ(records,r=>r.descriptors?.length??0),trackEvidenceGroups:summ(records,r=>Object.keys(r.trackEvidence).length)
};
write('integration.md',[
 '# Catalogue-wide contextual review — Batch 003','','| Playlist | Accepted | Reaffirmed | New original | New expanded | Confirmed expansion | Rejected |','| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
 ...reconciliation.map(r=>'| '+Object.values(r).join(' | ')+' |'),
 '| **Total** | **408** | **68** | **288** | **46** | **6** | **29** |','',
 'Of 340 additional candidates, 334 are new and six confirm earlier expanded-vocabulary proposals. The 29 rejections in the ten reviews exclude Fletcher’s separate Twenty tens rejection. The contextual records are unscored. Unproposed terms and unresolved leads stay open where applicable.','',
 '## Cumulative inventory','',...Object.entries(cumulative).map(([k,v])=>'- '+k+' · '+v),'',
 'Thirty complete 107-word reviews, 32 earlier records awaiting expanded review, and 105 full reviews pending.','',
 '## Observations and follow-up','',
 '- Fast hype: 20 observed / 21 recorded, pending confirmation.',
 '- Block Party: screenshots reach position 65 / 62 recorded, with position 50 missing.',
 '- Beep Boops: 15 observed / 13 recorded.',
 '- Strawberry Hype: 22 observed / 19 recorded.',
 '- Don’t stop the paaaaarty: 31 numbered positions. Get the Party Started appeared greyed out.',
 '- Bad B***h Jams: incomplete through position 89, with 25–41 omitted.',
 '- Español X: incomplete through position 194 / 203 recorded.',
 '',
 'Canonical metadata and earlier observations remain intact. Natural-use case I gains validated Gritty evidence for Block Party alongside Communal and Hip-hop. Its original outcome remains recorded without assigning a fixed expected ranking.',
 '',
 '## Regression','',replays+' saved queries reproduced the prior production results. All 167 candidates participated in each replay. Protected runtime inputs and routes match the baseline.',''
].join('\n'));
const matrix=read('playlist-review/word-web-expanded-inventory/associations.json');
const docs=['# Next ten full catalogue reviews','',
'Canonical descriptions appear verbatim. Production evidence and old expansion proposals are reference material. The new review supplies direct screenshot-based interpretation and curator validation.',''];
for(const [i,row] of next.entries()){
 const {id,title}=row;
 const facet=facets.get(id);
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

console.log(JSON.stringify({reconciliation,cumulative,stats,replays,next:next.map(x=>x.title)}));

