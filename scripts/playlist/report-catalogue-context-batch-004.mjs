
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {enrichWordWeb} from '../../assets/js/word-web-enrichment.mjs';
import {recommend} from '../../assets/js/word-web-ranking.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')), d=n=>read('_data/'+n+'.json');
const folder='playlist-review/word-web-catalogue-batch-004/';
const base='scripts/playlist/contextual-knowledge/';
fs.mkdirSync(folder,{recursive:true});
const write=(name,value)=>fs.writeFileSync(folder+name,typeof value==='string'?value:JSON.stringify(value,null,2)+'\n');
const batches=Array.from({length:10},(_,i)=>read(base+'batch-'+String(i+1).padStart(3,'0')+'.json'));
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
assert.deepEqual([rows.length,live.size,records.length,earlier.size,reviewed.size,pending.length],[166,87,71,32,39,95]);

const excluded='spotify-2smY3CT7oKg1asWX4kh6y0';
const archival=read(folder+'excluded-picky-naby.json');
register[excluded]={title:archival.record.title,status:'excluded from exhibition',decision:70};
write('register.json',register);
const next=pending.slice(0,10), after=data;
const facets=new Map(recommend(data,terms.map(t=>t.label),rows.length).map(r=>[r.id,r.facets]));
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
 '# Tropical reassessment','','All 166 eligible playlists have model affinities. The JSON includes every model value and excerpt, available editorial, first-pass and artist evidence, and contextual review and scope. Evidence leads remain open unless a curator decision already exists.','','- Reggaetón membership, Caribbean influence and electronic production are separate from the degree of Tropical musical character.',
 ...Object.entries(stats).map(([k,v])=>'- '+k+' · '+v),'',
 '| Playlist | Status | Production affinity | Evidence |','| --- | --- | ---: | --- |',
 ...tropical.map(r=>'| '+[r.title,r.status,r.production.affinity,r.reportedRejection?.reason??r.contextual.find(x=>x.rejection)?.rejection??r.contextual.flatMap(x=>x.relationships)[0]?.summary??r.editorial?.evidence??r.artistInference?.reason??r.firstPass?.reason??r.model.excerpt].map(x=>String(x??'').replaceAll('|','\\|').replace(/\s+/g,' ')).join(' | ')+' |'),''
].join('\n'));

const baseline='6110419b382c369077b74dac3931bd666bb22d5c';
const oldData=name=>JSON.parse(execFileSync('git',['show',baseline+':_data/'+name+'.json'],{encoding:'utf8'}));
const priorRows=oldData('playlists');
assert.deepEqual(priorRows.find(r=>r.id===excluded),archival.record);
assert.deepEqual(rows,priorRows.filter(r=>r.id!==excluded));
for(const [name,field] of Object.entries({semantic:'profiles',editorial:'associations',enrichment:'profiles',artist_enrichment:'profiles',explanations:null})){
 const old=oldData('word_web_'+name), previous=field?old[field]:old;
 assert.deepEqual(archival.productionEvidence[name],previous[excluded]??null);
 delete previous[excluded];
 if(name==='semantic')old.inputSha256['playlists.json']=model.inputSha256['playlists.json'];
 assert.deepEqual(d('word_web_'+name),old);
}
assert.equal(execFileSync('git',['diff','--name-only',baseline,'--','assets','images','_includes','_layouts','0-music-and-mischief','_config.yml','_data/word_web_terms.json','_data/word_web_settings.json'],{encoding:'utf8'}),'');
assert(!read('scripts/playlist/artwork-inventory.json').some(g=>g.playlists.some(p=>p.id===excluded)));
assert(!Object.hasOwn(d('playlist_artwork'),excluded));
const baselineData=assemble(oldData);
const {comparisons}=read('playlist-review/word-web-candidate-context/results.json');
const observation=read('playlist-review/word-web-catalogue-batch-001/observation-i.json');
const compareRow=x=>({id:x.id,title:register[x.id].title,score:x.score});
const changes=[], topTenChanges=[];
for(const {query} of [...comparisons,{query:observation.query}]){
 const before=recommend(baselineData,query,167), after=recommend(data,query,166);
 assert.equal(before.length,167); assert.equal(after.length,166);
 assert.deepEqual(after,before.filter(x=>x.id!==excluded),query.join(' + '));
 const removedRank=before.findIndex(x=>x.id===excluded)+1;
 if(removedRank<=10)topTenChanges.push({query,removedRank});
 if(removedRank<=3)changes.push({query,removedRank,before:before.slice(0,3).map(compareRow),after:after.slice(0,3).map(compareRow)});
}
write('regression.json',{baseline,replays:comparisons.length+1,previousPopulation:167,eligiblePopulation:166,excluded,retainedResultsIdentical:true,topTenChanges,topThreeChanges:changes});
const oldMatrix=read('playlist-review/word-web-expanded-inventory/associations.json');
const matrix=oldMatrix.records.filter(x=>x.id!==excluded);
assert.deepEqual(matrix.map(x=>x.id).sort(),rows.map(x=>x.id).sort());
const currentReviews=new Map(batches.slice(6).flatMap(batch=>Object.entries(batch.records)));
const eligibleScreen=matrix.map(row=>{
 const review=currentReviews.get(row.id);
 if(!review)return row;
 const accepted=new Set([...review.associations.additional,...review.associations.reaffirmed,...(review.associations.confirmedProposals??[])]);
 const assessments=Object.fromEntries(Object.entries(row.assessments).map(([term,previousAssessment])=>{
  const decision=review.reconciliation.find(r=>r.term===term);
  const note=review.observations?.find(o=>o.field===term);
  if(!decision&&!note)return [term,previousAssessment];
  return [term,{status:accepted.has(term)?'curator supported':decision?.decision==='rejected'?'curator rejection':'review note',
   scope:review.coverage?.[term]??'unspecified',review:review.review,definitionVersion:decision?.definitionVersion,
   source:decision?.source??note?.source,note:note?.value,previousAssessment}];
 }));
 return {...row,assessments};
});
write('eligible-expansion-screen.json',{source:'Eligible v1 screening evidence with attributed catalogue review decisions. See the separate v2 Buoyant reassessment for definition history.',playlists:matrix.length,cells:matrix.length*20,records:eligibleScreen});
const oldBuoyant=read('playlist-review/word-web-catalogue-batch-002/buoyant-reassessment.json');
const oldExcluded=oldBuoyant.records[excluded];
delete oldBuoyant.records[excluded];
const b=batches.at(-1);
const buoyantDecisions=[];
for(const [id,r] of Object.entries(b.records)){
 const decisions=r.observations.filter(o=>o.field==='Buoyant');
 if(!decisions.length)continue;
 const priorScreen=matrix.find(x=>x.id===id).assessments.Buoyant;
 const supported=r.associations.additional.includes('Buoyant');
 const item={id,title:r.title,review:r.review,status:supported?'validated v2':'v1 proposal not renewed',definitionVersion:supported?2:1,currentReviewDefinitionVersion:2,scope:r.coverage.Buoyant??'unspecified',priorScreen,notes:decisions.map(x=>x.value),evidence:Object.values(r.trackEvidence).filter(g=>g.focus==='Buoyant'),relationships:r.relationships.filter(rel=>rel.terms.includes('Buoyant'))};
 buoyantDecisions.push(item);
 oldBuoyant.records[id]={...oldBuoyant.records[id],title:r.title,batch010:item};
}
write('buoyant-reassessment.json',{definition:'Music that conveys a sense of effortless flotation, gently carried by its rhythmic or melodic movement.',historicalCounts:oldBuoyant.counts,currentEligibleRows:Object.keys(oldBuoyant.records).length,batch010:buoyantDecisions,records:oldBuoyant.records});
write('buoyant-reassessment.md',['# Buoyant reassessment — Batch 004','','The v2 definition is unchanged. The historical v1 evidence and prior review decisions remain available in the JSON. The active reassessment excludes Picky Naby.','',...buoyantDecisions.map(x=>'- '+x.title+' — '+x.status),'','An unrenewed proposal does not constitute a rejection.',''].join('\n'));
const sum=(items,f)=>items.reduce((n,x)=>n+f(x),0);
const per=Object.values(b.records).map(({title,review,associations:a,reconciliation:r})=>({
 title,review,accepted:r.filter(x=>x.decision!=='rejected').length,reaffirmed:a.reaffirmed.length,
 original:a.additional.filter(t=>live.has(t)).length,expanded:a.additional.filter(t=>!live.has(t)).length,
 confirmations:a.confirmedProposals.length,rejected:Object.keys(a.notAccepted).length
}));
assert.deepEqual(per.map(x=>[x.reaffirmed,x.original,x.expanded+x.confirmations,x.accepted]),[
 [4,25,8,37],[5,25,3,33],[6,19,4,29],[6,38,8,52],[1,35,3,39],[8,28,3,39],[6,36,6,48],[0,29,5,34],[8,29,5,42]
]);
const cumulative={
 records:records.length,netNew:sum(records,r=>r.associations.additional.length),
 confirmed:sum(records,r=>r.associations.confirmedProposals?.length??0),reaffirmed:sum(records,r=>r.associations.reaffirmed.length),
 rejected:sum(records,r=>Object.keys(r.associations.notAccepted??{}).length),
 retainedNegatives:sum(records,r=>Object.keys(r.associations.retainedNegative??{}).length),
 relationships:sum(records,r=>r.relationships.length),comparisons:sum(batches,b=>b.comparisons?.length??0),
 descriptors:sum(records,r=>r.descriptors?.length??0),trackEvidenceGroups:sum(records,r=>Object.keys(r.trackEvidence).length),
 separateRejections:nomination.additionalRejections.length
};
write('integration.md',[
 '# Catalogue-wide contextual review — Batch 004','','| Playlist | Review | Accepted | Reaffirmed | New original | New expanded | Confirmed expansion | Rejected |','| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
 ...per.map(r=>'| '+Object.values(r).join(' | ')+' |'),
 '| **Total** | | '+['accepted','reaffirmed','original','expanded','confirmations','rejected'].map(key=>sum(per,r=>r[key])).join(' | ')+' |','',
 'Decision 070 excludes Picky Naby. The archived record preserves its prior placement, catalogue data and evidence. The importer applies the exclusion to future workbook imports. Retained playlist order and canonical data are identical.','',
 'All recorded associations are supported and unscored. The administrative metadata register holds screenshot observations for a later convenient refresh.','',
 '## Cumulative inventory','',...Object.entries(cumulative).map(([k,v])=>'- '+k+' · '+v),'',
 '166 eligible (57 Hype, 91 Medium, 18 Chill), 71 contextual reviews, 39 full vocabulary reviews, 32 expanded reviews pending and 95 full reviews pending. These always slap now has 15 playlists.','',
 '## Regression','',`All ${comparisons.length+1} saved queries retain identical scores, facet evidence and relative order for every eligible candidate. ${topTenChanges.length} top-ten and ${changes.length} top-three changes are attributable solely to removing Picky Naby.`,''
].join('\n'));
const docs=['# Next ten full catalogue reviews','',
'Canonical descriptions appear verbatim. Production evidence and old expansion proposals are reference material. The new review supplies direct screenshot-based interpretation and curator validation.',''];
for(const [i,row] of next.entries()){
 const {id,title}=row;
 const facet=facets.get(id);
 const strong=facet.filter(f=>f.affinity>=after.settings.evidenceFloor || (f.source==='editorial'&&f.affinity>0));
 const entries=matrix.find(x=>x.id===id).assessments;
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


console.log(JSON.stringify({per,cumulative,stats,topTenChanges,changes,next:next.map(x=>x.title),buoyantRows:Object.keys(oldBuoyant.records).length,archivedBuoyant:Boolean(oldExcluded)}));

