
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {enrichWordWeb} from '../../assets/js/word-web-enrichment.mjs';
import {recommend} from '../../assets/js/word-web-ranking.mjs';

const baseline='cd0bd84d877bfb7252c4e1d17183570839945f06';
const dir='playlist-review/word-web-operational-checkpoint/';
const source='scripts/playlist/contextual-knowledge/';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const saved=p=>execFileSync('git',['show',baseline+':'+p],{encoding:'utf8'});
const d=n=>read('_data/'+n+'.json');
const prior=n=>JSON.parse(saved('_data/'+n+'.json'));
fs.mkdirSync(dir,{recursive:true});
const write=(name,value)=>fs.writeFileSync(dir+name,typeof value==='string'?value:JSON.stringify(value,null,2)+'\n');
const rows=d('playlists');
assert.deepEqual(rows,prior('playlists'));
for(const name of ['playlist_artwork','playlist_headers','glossary_memberships','word_web_editorial','word_web_terms','word_web_semantic','word_web_enrichment','word_web_artist_enrichment','word_web_settings'])assert.deepEqual(d(name),prior(name),name);
assert.equal(rows.length,162);
assert.equal(d('glossary_memberships').length,45);
assert.equal(new Set(d('glossary_memberships').map(item=>item.playlist_id)).size,42);
const roster=new Map(rows.map(r=>[r.id,r]));
const approved=read('playlist-review/word-web-expanded-inventory/vocabulary-107-v2.json').terms;
const terms=d('word_web_active_terms'), ctx=d('word_web_contextual');
assert.deepEqual(terms,approved.map(({label,meaning,family})=>({label,meaning,...(family?{family}:{})})));
assert.equal(terms.length,107);
const legacyTerms=d('word_web_terms');
assert.deepEqual(terms.slice(0,87),legacyTerms);
const model=d('word_web_active_semantic'), beforeModel=d('word_web_semantic');
assert.deepEqual(model.labels,terms.map(t=>t.label));
for(const [file,hash] of Object.entries(model.inputSha256)){
 const text=fs.readFileSync('_data/'+file,'utf8').replace(/\r\n/g,'\n');
 assert.equal(createHash('sha256').update(text).digest('hex'),hash);
}
for(const {id} of rows){
 const entry=model.profiles[id];
 assert.equal(entry.affinity.length,107);
 assert.equal(entry.passage.length,107);
 assert.deepEqual(entry.affinity.slice(0,87),beforeModel.profiles[id].affinity);
 assert.deepEqual(entry.passage.slice(0,87),beforeModel.profiles[id].passage);
}
const batches=Array.from({length:15},(_,i)=>read(source+'batch-'+String(i+1).padStart(3,'0')+'.json'));
const all=batches.flatMap(b=>Object.entries(b.records)), reviewed=new Set(all.map(([id])=>id));
assert.equal(reviewed.size,118);
assert.equal(Object.keys(ctx.profiles).length,118);
const earlier=new Set(batches.slice(0,6).flatMap(b=>Object.keys(b.records)));
const reviewOrder=Object.fromEntries(all.map(([id,r])=>[id,r.review??null]));
const previousRegister=read('playlist-review/word-web-catalogue-batch-008/register.json');
const register=Object.fromEntries(rows.map(r=>[r.id,{title:r.title,status:earlier.has(r.id)?'earlier enrichment; expanded review pending':reviewed.has(r.id)?'full 107-word review complete':'full review pending',review:reviewOrder[r.id]??null}]));
for(const [id,item] of Object.entries(previousRegister))if(item.status==='excluded from exhibition')register[id]=item;
const pending=rows.filter(r=>!reviewed.has(r.id)), expanded=rows.filter(r=>earlier.has(r.id));
assert.deepEqual([reviewed.size-earlier.size,expanded.length,pending.length],[86,32,44]);
write('register.json',register);
write('outstanding-queues.json',{status:'intentionally paused',fullCatalogueReview:pending.map(({id,title})=>({id,title})),expandedVocabularyReview:expanded.map(({id,title})=>({id,title})),outstanding:['Buoyant v2 reassessment','Tropical reassessment','Angular calibration','Theatrical reassessment','Anthemic reassessment','Deferred Ridiculous sweep'],screeningRule:'A proposed characteristic should meaningfully represent approximately one-third or more of the repertoire. Sample estimates and exhaustive assessments remain distinct. Representative examples alone do not establish prevalence. No weighting or retroactive invalidation.'});

function assemble(readData, active){
 return enrichWordWeb({
  terms:readData(active?'word_web_active_terms':'word_web_terms'),
  model:readData(active?'word_web_active_semantic':'word_web_semantic'),
  contextual:active?readData('word_web_contextual'):undefined,
  editorial:readData('word_web_editorial'),settings:readData('word_web_settings'),
  explanations:readData('word_web_explanations'),enrichment:readData('word_web_enrichment'),
  artistEnrichment:readData('word_web_artist_enrichment'),
  catalog:Object.fromEntries(rows.map(r=>[r.id,r.vibe])),
  recordMetadata:Object.fromEntries(rows.map(r=>[r.id,[r.title,r.artists??null,r.language??null,r.songs??null,r.hours??null,r.link??null]]))
 });
}
const {recommend:oldRecommend}=await import('data:text/javascript;base64,'+Buffer.from(saved('assets/js/word-web-ranking.mjs')).toString('base64'));
const before=assemble(prior,false),after=assemble(d,true);

const positives = recommend(after,terms.map(t=>t.label),162);
const byId=new Map(positives.map(r=>[r.id,new Map(r.facets.map(f=>[f.label,f]))]));
for(const [id,labels] of Object.entries(ctx.suppressions))for(const [label,kind] of Object.entries(labels)){
 const facet=byId.get(id).get(label);
 assert(facet.affinity<=0,id+' '+label);
 assert(!ctx.profiles[id]?.terms[label],id+' '+label);
 if(kind==='rejected')assert.equal(facet.source,'suppressed');
}
for(const [id,label] of [['playlist-317a6cc4956a9e2a','Sad'],['playlist-11ba65852271cd24','Reggaetón']]){
 const facet=byId.get(id).get(label);
 assert.equal(facet.source,'qualified');assert.equal(facet.affinity,ctx.affinities.qualified);
}
const counts={};
for(const item of positives)for(const facet of item.facets)counts[facet.source]=(counts[facet.source]??0)+1;
assert(counts.contextual>0);
assert(positives.some(r=>!reviewed.has(r.id)&&r.facets.some(f=>f.affinity>0)));
for(const [id,profile] of Object.entries(ctx.profiles)){
 assert(roster.has(id));
 assert.deepEqual(Object.keys(profile).sort(),['batch','descriptors','related','terms']);
 assert(profile.related.every(group=>group.every(term=>profile.terms[term])));
}
const {comparisons,observations}=read('playlist-review/word-web-candidate-context/results.json');
const caseI=read('playlist-review/word-web-catalogue-batch-001/observation-i.json');
const suites=[...comparisons,caseI];
const compact=rank=>rank.map(r=>({id:r.id,title:roster.get(r.id).title,score:r.score}));
const top=(rank,n)=>rank.slice(0,n).map(r=>r.id);
function replay(query){
 const old=oldRecommend(before,query,162), current=recommend(after,query,162);
 assert.equal(old.length,162);assert.equal(current.length,162);
 assert.deepEqual(recommend(before,query,162),old,'Compatibility mode diverged');
 const positions=new Map(old.map((r,i)=>[r.id,{rank:i+1,score:r.score}]));
 const deltas=current.map((r,i)=>({id:r.id,baselineRank:positions.get(r.id).rank,rank:i+1,baselineScore:positions.get(r.id).score,score:r.score}));
 const changed=(n,ordered)=>JSON.stringify(ordered?top(old,n):top(old,n).sort())!==JSON.stringify(ordered?top(current,n):top(current,n).sort());
 return {query,baselineTopTen:compact(old.slice(0,10)),currentTopTen:compact(current.slice(0,10)),
  top3OrderChanged:changed(3,true),top3MembershipChanged:changed(3,false),top10OrderChanged:changed(10,true),top10MembershipChanged:changed(10,false),
  scoreChanges:deltas.filter(r=>r.baselineScore!==r.score).length,rankChanges:deltas.filter(r=>r.baselineRank!==r.rank).length,
  maxAbsoluteScoreChange:Math.max(...deltas.map(r=>Math.abs(r.score-r.baselineScore))),deltas};
}
const replayed=suites.map(({query})=>replay(query));
assert.equal(replayed.length,84);
const cases=[...observations.map(([label,query,feedback])=>({label,feedback,...replay(query)})),{label:'I',feedback:caseI,...replay(caseI.query)}];
const summary=Object.fromEntries(['top3OrderChanged','top3MembershipChanged','top10OrderChanged','top10MembershipChanged'].map(k=>[k,replayed.filter(r=>r[k]).length]));
summary.queriesWithScoreChanges=replayed.filter(r=>r.scoreChanges).length;
summary.queriesWithRankChanges=replayed.filter(r=>r.rankChanges).length;
summary.candidateScoreChanges=replayed.reduce((n,r)=>n+r.scoreChanges,0);
summary.maxAbsoluteScoreChange=Math.max(...replayed.map(r=>r.maxAbsoluteScoreChange));
summary.unreviewedInTopThree=new Set(replayed.flatMap(r=>r.currentTopTen.slice(0,3)).filter(r=>!reviewed.has(r.id)).map(r=>r.id)).size;
summary.unreviewedInTopTen=new Set(replayed.flatMap(r=>r.currentTopTen).filter(r=>!reviewed.has(r.id)).map(r=>r.id)).size;
write('regression.json',{baseline,queries:84,candidates:162,summary,sourceCounts:counts,replayed});
write('natural-use.json',cases);
write('natural-use.md',['# Natural-use queries','','| Case | Query | Previous top three | Updated top three |','| --- | --- | --- | --- |',...cases.map(r=>'| '+[r.label,r.query.join(' + '),r.baselineTopTen.slice(0,3).map(p=>p.title).join(' → '),r.currentTopTen.slice(0,3).map(p=>p.title).join(' → ')].join(' | ')+' |'),'','The JSON includes exact scores, ranks and attributed prior feedback. These changes await curator review.',''].join('\n'));

const count=(items,key)=>items.reduce((n,r)=>n+Object.keys(r.associations[key]??{}).length,0);
const batch=Object.values(batches.at(-1).records);
const per=batch.map(r=>({
 title:r.title,reaffirmed:r.associations.reaffirmed.length,additional:r.associations.additional.length,confirmed:r.associations.confirmedProposals.length,
 rejected:Object.keys(r.associations.notAccepted).length,
 originalCandidates:r.reconciliation.filter(x=>x.submittedAs==='original').length,
 expandedCandidates:r.reconciliation.filter(x=>x.submittedAs==='expanded').length
}));
const total=Object.fromEntries(Object.keys(per[0]).filter(k=>k!=='title').map(k=>[k,per.reduce((n,r)=>n+r[k],0)]));
assert.deepEqual([total.reaffirmed,total.additional+total.confirmed,total.rejected,total.originalCandidates,total.expandedCandidates],[68,184,21,173,11]);
const cumulative=Object.fromEntries(['additional','confirmedProposals','reaffirmed','notAccepted','retainedNegative'].map(k=>[k,count(all.map(([,r])=>r),k)]));
write('integration.md',[
 '# Batch 009 operational checkpoint','','| Playlist | Reaffirmed | Net-new | Confirmed | Rejected | Original candidates | Expanded candidates |','| --- | ---: | ---: | ---: | ---: | ---: | ---: |',...per.map(r=>'| '+Object.values(r).join(' | ')+' |'),'| **Total** | '+Object.values(total).join(' | ')+' |','',
 '## Cumulative review','',...Object.entries(cumulative).map(([k,v])=>'- '+k+' · '+v),'',
 '- 162 eligible, 118 reviewed, 86 full reviews complete, 32 earlier reviews awaiting expansion and 44 remaining full reviews.','',
 '## Regression','',...Object.entries(summary).map(([k,v])=>'- '+k+' · '+v),''
].join('\n'));

const facets=new Map(recommend(before,legacyTerms.map(t=>t.label),162).map(r=>[r.id,r.facets]));
const matrix=new Map(read('playlist-review/word-web-expanded-inventory/associations.json').records.map(r=>[r.id,r.assessments]));
const docs=['# Next ten full catalogue reviews','','The queue is paused. Canonical descriptions and existing evidence are reference material for the next collaborative review.'];
for(const [i,row] of pending.slice(0,10).entries()){
 const strong=facets.get(row.id).filter(f=>f.affinity>=before.settings.evidenceFloor||(f.source==='editorial'&&f.affinity!==0));
 docs.push('','## '+(i+1)+'. '+row.title,'','`'+row.id+'` · '+row.branch+' / '+row.group,'','> '+row.vibe,'',
 '**Metadata.** '+[row.artists??'Artist roster unavailable',row.language??'Language unavailable',row.songs==null?'Track count unavailable':row.songs+' tracks',row.hours==null?'Duration unavailable':row.hours+' hours',row.link??'Direct link unavailable'].join(' · ')+'.','',
 '### Existing positive or qualifying evidence','',
 ...(strong.length?strong.map(f=>'- **'+f.label+'** · '+f.affinity+' · '+f.source+(f.review?' ('+f.review+')':'')+'. '+(before.activeEnrichment[row.id]?.[f.label]?.reason||before.artistEvidence[row.id]?.[f.label]?.reason||f.evidence||'')):['No qualifying positive production facet.']),
 '','### Expanded vocabulary','',...Object.entries(matrix.get(row.id)).filter(([,v])=>v.evidence).map(([term,v])=>'- **'+term+'** · '+v.status+(term==='Buoyant'?' (v1, reassessment pending)':'')+' · '+(v.rationale||v.evidence.map(e=>e.quote).filter(Boolean).join(' / '))),
 '','Unlisted expansion terms had no discriminating evidence in the earlier screen. Screening leads remain unvalidated.');
}
write('next-ten.md',docs.join('\n')+'\n');
const paths=['_data/word_web_active_terms.json','_data/word_web_active_semantic.json','_data/word_web_contextual.json','assets/js/word-web-ranking.mjs','assets/js/word-web-enrichment.mjs','assets/js/word-web-explanations.mjs','_data/playlists.json','_data/word_web_editorial.json','_data/word_web_enrichment.json','_data/word_web_artist_enrichment.json','_data/word_web_settings.json'];
write('reproducibility.json',{previousCommit:baseline,previousVocabulary:'_data/word_web_terms.json',previousProfiles:'_data/word_web_semantic.json',activeSha256:Object.fromEntries(paths.map(p=>[p,createHash('sha256').update(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')).digest('hex')]))});
console.log(JSON.stringify({total,cumulative,summary,sourceCounts:counts,next:pending.slice(0,10).map(r=>r.title)}));

