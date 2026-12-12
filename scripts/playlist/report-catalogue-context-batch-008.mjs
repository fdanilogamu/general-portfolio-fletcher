
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {enrichWordWeb} from '../../assets/js/word-web-enrichment.mjs';
import {recommend} from '../../assets/js/word-web-ranking.mjs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')), d=n=>read('_data/'+n+'.json');
const folder='playlist-review/word-web-catalogue-batch-008/';
const base='scripts/playlist/contextual-knowledge/';
fs.mkdirSync(folder,{recursive:true});
const write=(name,value)=>fs.writeFileSync(folder+name,typeof value==='string'?value:JSON.stringify(value,null,2)+'\n');
const batches=Array.from({length:14},(_,i)=>read(base+'batch-'+String(i+1).padStart(3,'0')+'.json'));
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
assert.deepEqual([rows.length,live.size,records.length,earlier.size,reviewed.size,pending.length],[162,87,108,32,76,54]);

const excluded='spotify-2smY3CT7oKg1asWX4kh6y0';
const archival=read('playlist-review/word-web-catalogue-batch-004/excluded-picky-naby.json');
const singing=read('playlist-review/word-web-catalogue-batch-006/excluded-singing-playlists.json').records;
const priorExclusion=read('playlist-review/word-web-catalogue-batch-007/excluded-canceled-artists.json');
const newExclusion=read(folder+'excluded-music-we-dont-know.json');
const removed=new Set([newExclusion.record.id]);
assert.equal(removed.size,1);
for(const x of [...singing,priorExclusion,newExclusion]) register[x.record.id]={title:x.record.title,status:'excluded from exhibition',source:x.source};
const excludedIds=new Set([excluded,priorExclusion.record.id,...singing.map(x=>x.record.id),...removed]);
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
 '# Tropical reassessment','','All 162 eligible playlists have model affinities. The JSON includes every model value and excerpt, available editorial, first-pass and artist evidence, and contextual review and scope. Evidence leads remain open unless a curator decision already exists.','','- Reggaetón membership, Caribbean influence and electronic production are separate from the degree of Tropical musical character.',
 ...Object.entries(stats).map(([k,v])=>'- '+k+' · '+v),'',
 '| Playlist | Status | Production affinity | Evidence |','| --- | --- | ---: | --- |',
 ...tropical.map(r=>'| '+[r.title,r.status,r.production.affinity,r.reportedRejection?.reason??r.contextual.find(x=>x.rejection)?.rejection??r.contextual.flatMap(x=>x.relationships)[0]?.summary??r.editorial?.evidence??r.artistInference?.reason??r.firstPass?.reason??r.model.excerpt].map(x=>String(x??'').replaceAll('|','\\|').replace(/\s+/g,' ')).join(' | ')+' |'),''
].join('\n'));


const baseline='9f7a6aa0281b33673fa2b467c0f785a9509d1d47';
const oldData=name=>JSON.parse(execFileSync('git',['show',baseline+':_data/'+name+'.json'],{encoding:'utf8'}));

assert.equal(execFileSync('git',['diff','--name-only',baseline,'--','assets/js/word-web-ranking.mjs','assets/js/word-web-enrichment.mjs','assets/js/word-web-explanations.mjs','images','_includes','_layouts','_glossary','_data/glossary_memberships.json','0-music-and-mischief/spotify/spotify.html','_config.yml','_data/word_web_terms.json','_data/word_web_settings.json'],{encoding:'utf8'}),'');
const beforeRows=oldData('playlists');
assert.equal(beforeRows.length,163);
assert.deepEqual(rows,beforeRows.filter(r=>!removed.has(r.id)));
assert.deepEqual(newExclusion.record,beforeRows.find(r=>r.id===newExclusion.record.id));
assert.deepEqual(rows.find(r=>r.title==='Duets'),beforeRows.find(r=>r.title==='Duets'));
assert.equal(d('glossary_memberships').length,45);
assert.equal(new Set(d('glossary_memberships').map(m=>m.playlist_id)).size,42);
assert(d('glossary_memberships').every(m=>rows.some(r=>r.id===m.playlist_id)));
for(const [name,field] of Object.entries({semantic:'profiles',editorial:'associations',enrichment:'profiles',artist_enrichment:'profiles',explanations:null})){
 const old=oldData('word_web_'+name), layer=field?old[field]:old;
 for(const {record,productionEvidence} of [newExclusion]){
  assert.deepEqual(productionEvidence[name],layer[record.id]??null);
  delete layer[record.id];
 }
 if(name==='semantic')old.inputSha256['playlists.json']=model.inputSha256['playlists.json'];
 assert.deepEqual(d('word_web_'+name),old);
}
assert(!read('scripts/playlist/artwork-inventory.json').some(g=>g.playlists.some(r=>removed.has(r.id))));
assert(!Object.keys(d('playlist_artwork')).some(id=>removed.has(id)));
const baselineData=assemble(oldData);
const {comparisons}=read('playlist-review/word-web-candidate-context/results.json');
const observation=read('playlist-review/word-web-catalogue-batch-001/observation-i.json');
const replays=[...comparisons,{query:observation.query}];
const topTenChanges=[],topThreeChanges=[];
for(const {query} of replays){
 const before=recommend(baselineData,query,beforeRows.length), after=recommend(data,query,rows.length);
 assert.equal(before.length,163);assert.equal(after.length,162);
 assert.deepEqual(after,before.filter(r=>!removed.has(r.id)),query.join(' + '));
 const positions=before.flatMap((r,i)=>removed.has(r.id)?[{id:r.id,rank:i+1}]:[]);
 if(positions.some(r=>r.rank<=10))topTenChanges.push({query,excludedRanks:positions});
 if(positions.some(r=>r.rank<=3)){
  const compact=rs=>rs.slice(0,3).map(r=>({id:r.id,title:register[r.id].title,score:r.score}));
  topThreeChanges.push({query,before:compact(before),after:compact(after)});
 }
}
write('regression.json',{baseline,replays:replays.length,previousPopulation:163,eligiblePopulation:rows.length,removed:[...removed],retainedResultsIdentical:true,topTenChanges,topThreeChanges});
const oldMatrix=read('playlist-review/word-web-expanded-inventory/associations.json');
const matrix=oldMatrix.records.filter(x=>!excludedIds.has(x.id));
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

const oldBuoyant=read('playlist-review/word-web-catalogue-batch-007/buoyant-reassessment.json');
for(const id of removed)delete oldBuoyant.records[id];
const b=batches.at(-1);
const buoyantDecisions=[];
for(const [id,r] of Object.entries(b.records)){
 const note=r.observations.find(o=>o.field==='Buoyant');
 if(!note)continue;
 const decision=r.reconciliation.find(x=>x.term==='Buoyant');
 const status=decision?.decision==='rejected'?'explicit rejection under v2':decision?'validated v2':'earlier v1 evidence not renewed';
 const item={id,title:r.title,review:r.review,status,currentReviewDefinitionVersion:2,
  ...(decision?{definitionVersion:2}:{}),scope:r.coverage.Buoyant??'unspecified',
  priorScreen:matrix.find(x=>x.id===id).assessments.Buoyant,note:note.value,qualitativeEndorsement:decision?.qualitativeEndorsement,
  evidence:Object.values(r.trackEvidence).filter(g=>g.focus==='Buoyant'),
  relationships:r.relationships.filter(rel=>rel.terms.includes('Buoyant'))};
 buoyantDecisions.push(item);
 oldBuoyant.records[id]={...oldBuoyant.records[id],title:r.title,batch014:item};
}
assert.equal(buoyantDecisions.length,3);
write('buoyant-reassessment.json',{...oldBuoyant,currentEligibleRows:Object.keys(oldBuoyant.records).length,batch014:buoyantDecisions});
write('buoyant-reassessment.md',['# Buoyant reassessment — Batch 008','','The v2 definition is unchanged. The JSON preserves historical proposals and decisions, including Batch 007.','',...buoyantDecisions.map(x=>'- '+x.title+' — '+x.status),'','An unrenewed earlier lead or proposal carries no negative judgment.',''].join('\n'));
const sum=(items,f)=>items.reduce((n,x)=>n+f(x),0);
const per=Object.values(b.records).map(({title,review,associations:a,reconciliation:r})=>({
 title,review,accepted:r.filter(x=>x.decision!=='rejected').length,reaffirmed:a.reaffirmed.length,
 original:a.additional.filter(t=>live.has(t)).length,expanded:a.additional.filter(t=>!live.has(t)).length,
 confirmations:a.confirmedProposals.length,rejected:Object.keys(a.notAccepted).length
}));
assert.deepEqual(per.map(x=>[x.reaffirmed,x.original,x.expanded+x.confirmations,x.accepted]),[
 [5,25,2,32],[1,37,3,41],[8,20,2,30],[1,30,5,36],[12,18,2,32],[6,33,4,43],[6,22,6,34],[11,24,2,37],[7,23,4,34]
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

assert.deepEqual(['accepted','reaffirmed','original','expanded','confirmations','rejected'].map(key=>sum(per,r=>r[key])),[319,57,232,27,3,19]);
const endorsed=Object.values(batches[12].records).find(r=>r.review===100).reconciliation.find(r=>r.term==='Buoyant');
assert.equal(endorsed.qualitativeEndorsement.prominence,null);
assert(endorsementsPreserved());
function endorsementsPreserved(){return batches[11].records['playlist-317a6cc4956a9e2a'].reconciliation.some(r=>r.term==='Sad'&&r.qualification?.prominence===null);}
write('integration.md',[
 '# Catalogue-wide contextual review — Batch 008','','| Playlist | Review | Accepted | Reaffirmed | New original | New expanded | Confirmed expansion | Rejected |','| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
 ...per.map(r=>'| '+Object.values(r).join(' | ')+' |'),
 '| **Total** | | '+['accepted','reaffirmed','original','expanded','confirmations','rejected'].map(key=>sum(per,r=>r[key])).join(' | ')+' |','',
 'The batch records 19 explicit rejections. Bumpin’ Somethin’ is an explicit negative reference under Buoyant v2. Theatrical and Anthemic are deferred for retrospective reassessment. Music we don’t know was excluded without validating associations.','','All approved Glossary relationships, the canonical Español romanticoso identity and the Word Web search workstream are preserved.','',
 '## Cumulative inventory','',...Object.entries(cumulative).map(([k,v])=>'- '+k+' · '+v),'',
 '162 eligible, 108 contextual reviews, 76 full vocabulary reviews, 32 expanded reviews pending and 54 full reviews pending. The next ten dossiers are prepared in canonical order.','',
 '## Production regression','',replays.length+' queries reproduced every retained candidate’s score, facet evidence and relative order. '+topTenChanges.length+' top tens and '+topThreeChanges.length+' top threes changed solely through membership removal.',''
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



console.log(JSON.stringify({per,cumulative,stats,replays:replays.length,topTen:topTenChanges.length,topThree:topThreeChanges.length,next:next.map(x=>x.title)}));





