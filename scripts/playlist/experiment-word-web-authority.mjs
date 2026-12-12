
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { enrichWordWeb } from '../../assets/js/word-web-enrichment.mjs';
import { recommend } from '../../assets/js/word-web-ranking.mjs';
import { recommendForDisplay } from '../../assets/js/word-web-display.mjs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const d = name => read('_data/' + name + '.json');
const out = 'playlist-review/word-web-evidence-authority/';
const inputs = ['playlists', 'word_web_active_terms', 'word_web_active_semantic', 'word_web_contextual',
  'word_web_editorial', 'word_web_settings', 'word_web_enrichment', 'word_web_artist_enrichment', 'word_web_explanations'];
const rows = d('playlists');
const register = read('playlist-review/word-web-operational-checkpoint/register.json');
const data = enrichWordWeb({
  terms: d('word_web_active_terms'), model: d('word_web_active_semantic'), contextual: d('word_web_contextual'),
  editorial: d('word_web_editorial'), settings: d('word_web_settings'), enrichment: d('word_web_enrichment'),
  artistEnrichment: d('word_web_artist_enrichment'), explanations: d('word_web_explanations'),
  catalog: Object.fromEntries(rows.map(r => [r.id, r.vibe])),
  recordMetadata: Object.fromEntries(rows.map(r => [r.id, [r.title, r.artists ?? null, r.language ?? null, r.songs ?? null, r.hours ?? null, r.link ?? null]]))
});
const cohort = id => {
  const status = register[id]?.status;
  assert(status, 'Missing review status for ' + id);
  if (status === 'full 107-word review complete') return 'full';
  if (status === 'earlier enrichment; expanded review pending') return 'earlier';
  assert.equal(status, 'full review pending');
  return 'unreviewed';
};
const configurations = {
  A: 'Operational baseline',
  B: 'Add 0.10 to each positive curator-validated descriptive facet, capped at 1',
  C: 'Multiply nonvalidated model-only affinities by 0.75 when the same candidate has a qualifying curator-validated descriptive match'
};
const validated = (id, facet) => {
  const recorded = data.contextual.profiles[id]?.terms[facet.label];
  if (facet.source === 'suppressed' || facet.affinity <= 0 || facet.source === 'qualified') return false;
  return Boolean(recorded && recorded.kind !== 'qualified')
    || (facet.source === 'editorial' && ['reviewed', 'corrected'].includes(facet.review));
};
const floor = data.settings.evidenceFloor;
const qualifies = facet => facet.affinity >= floor;
function score(facets) {
  const weight = facets.reduce((sum, f) => sum + f.weight, 0);
  const mean = facets.reduce((sum, f) => sum + f.affinity * f.weight, 0) / weight;
  const penalty = data.settings.coverageWeight *
    Math.sqrt(facets.reduce((sum, f) => sum + Math.max(0, floor - f.affinity) ** 2 * f.weight, 0) / weight);
  return { mean, penalty, score: mean - penalty };
}
function experiment(baseline, variant) {
  return baseline.map(candidate => {
    const activator = candidate.facets.some(f => qualifies(f) && validated(candidate.id, f));
    const facets = candidate.facets.map(facet => {
      const curatorValidated = validated(candidate.id, facet);
      let affinity = facet.affinity;
      let treatment = null;
      if (variant === 'B' && curatorValidated) {
        affinity = Math.min(1, affinity + .10);
        treatment = 'validated descriptive lift';
      } else if (variant === 'C' && activator && !curatorValidated && facet.source === 'model' && affinity > 0) {
        affinity *= .75;
        treatment = 'conditional model reduction';
      }
      return { ...facet, affinity, baselineAffinity: facet.affinity, curatorValidated, treatment,
        editorialOrigin: facet.source === 'editorial'
          ? data.activeEnrichment[candidate.id]?.[facet.label]?.kind ?? facet.review ?? 'editorial'
          : undefined };
    });
    const value = score(facets);
    if (variant === 'A' || !facets.some(f => f.affinity !== f.baselineAffinity)) {
      assert(Math.abs(value.score - candidate.score) < 1e-12);
      value.score = candidate.score;
    }
    return { id: candidate.id, title: data.recordMetadata[candidate.id][0], cohort: cohort(candidate.id),
      ...value, facets, qualifying: facets.filter(qualifies).length,
      validatedQualifying: facets.filter(f => qualifies(f) && f.curatorValidated).length };
  }).sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1))
    .map((r, i) => ({ rank: i+1, ...r }));
}
const ids = candidates => candidates.map(r => r.id);
function assess(query) {
  const baseline = recommend(data, query, rows.length);
  const results = {};
  for (const variant of Object.keys(configurations)) {
    const rank = experiment(baseline, variant);
    const eligible = rank.filter(r => r.qualifying >= 2);
    const display = new Set(query).size > 1 && eligible.length > 3 ? eligible.slice(0, 5) : rank.slice(0, 3);
    results[variant] = { rank, topFive: rank.slice(0, 5), qualifyingCandidates: eligible.length, display };
  }
  assert.deepEqual(ids(results.A.rank), ids(baseline));
  assert.deepEqual(ids(results.A.display), ids(recommendForDisplay(data, query)));
  for (let i=0; i<baseline.length; i++) assert.equal(results.A.rank[i].score, baseline[i].score);
  for (const r of results.C.rank) if (r.cohort === 'unreviewed' && !r.facets.some(f => f.curatorValidated)) {
    assert.equal(r.score, baseline.find(a => a.id === r.id).score);
  }
  return results;
}

const {comparisons, observations} = read('playlist-review/word-web-candidate-context/results.json');
const observationI = read('playlist-review/word-web-catalogue-batch-001/observation-i.json');
const suite = [...comparisons, observationI].map(({query})=>query);
assert.equal(suite.length,84);
const natural = [
  ...observations.map(([label,query,feedback])=>({label,query,feedback})),
  {label:'I',query:observationI.query,feedback:observationI},
  {label:'J',query:['Empowering','Fast','Playful']},
  {label:'K',query:['Nostalgic','Shimmering','Unhurried','Wistful']},
  {label:'L',query:['Ceremonial','Eerie','Immersive','Texturally rich'],
    feedback:{approved:['Forest Party','The Rave'],poorRecommendation:['acousticky guitarry jams']}}
];
const metric = () => ({ changedTopFiveOrder:0, changedTopFiveMembership:0, changedDisplayOrder:0,
  changedDisplayCount:0, changedScores:0, topFiveQualifying:0, topFiveValidated:0,
  displayedQualifying:0, displayedValidated:0, displayedTotal:0,
  topFiveCohort:{full:0,earlier:0,unreviewed:0}, displayedCohort:{full:0,earlier:0,unreviewed:0},
  topFiveDistinctUnreviewed:new Set(), displayedDistinctUnreviewed:new Set(),
  loweredUnreviewedScores:0, sumRanks:{full:0,earlier:0,unreviewed:0} });
const metrics=Object.fromEntries(Object.keys(configurations).map(v=>[v,metric()]));
const suiteResults=[];
for(const query of suite){
  const result=assess(query);
  const before=new Map(result.A.rank.map(r=>[r.id,r]));
  for(const [variant,x] of Object.entries(result)){
    const m=metrics[variant];
    m.changedTopFiveOrder += Number(JSON.stringify(ids(x.topFive))!==JSON.stringify(ids(result.A.topFive)));
    m.changedTopFiveMembership += Number(JSON.stringify(ids(x.topFive).sort())!==JSON.stringify(ids(result.A.topFive).sort()));
    m.changedDisplayOrder += Number(JSON.stringify(ids(x.display))!==JSON.stringify(ids(result.A.display)));
    m.changedDisplayCount += Number(x.display.length!==result.A.display.length);
    for(const r of x.rank){
      m.changedScores+=Number(r.score!==before.get(r.id).score);
      m.loweredUnreviewedScores+=Number(r.cohort==='unreviewed'&&r.score<before.get(r.id).score);
      m.sumRanks[r.cohort]+=r.rank;
    }
    for(const r of x.topFive){
      m.topFiveCohort[r.cohort]++;
      m.topFiveQualifying+=r.qualifying;
      m.topFiveValidated+=r.validatedQualifying;
      if(r.cohort==='unreviewed')m.topFiveDistinctUnreviewed.add(r.id);
    }
    for(const r of x.display){
      m.displayedTotal++;
      m.displayedQualifying+=r.qualifying;
      m.displayedValidated+=r.validatedQualifying;
      m.displayedCohort[r.cohort]++;
      if(r.cohort==='unreviewed')m.displayedDistinctUnreviewed.add(r.id);
    }
  }
  suiteResults.push({query,variants:Object.fromEntries(Object.entries(result).map(([v,x])=>[v,{
    qualifyingCandidates:x.qualifyingCandidates,topFive:x.topFive,display:ids(x.display)
  }]))});
}
const sizes = {full:0,earlier:0,unreviewed:0};
for (const r of rows) sizes[cohort(r.id)]++;
const summary=Object.fromEntries(Object.entries(metrics).map(([v,m])=>[v,{
 ...m,topFiveDistinctUnreviewed:m.topFiveDistinctUnreviewed.size,
 displayedDistinctUnreviewed:m.displayedDistinctUnreviewed.size,
 meanRank:Object.fromEntries(Object.entries(m.sumRanks).map(([c,n])=>[c,n/(sizes[c]*suite.length)]))
}]));
const naturalResults=natural.map(entry=>{
 const result=assess(entry.query);
 return {...entry,variants:Object.fromEntries(Object.entries(result).map(([v,x])=>[v,{
  qualifyingCandidates:x.qualifyingCandidates,topFive:x.topFive,display:x.display.map(({id,title,rank})=>({id,title,rank})),
  highestValidatedCoverage:x.rank.reduce((n,r)=>Math.max(n,r.validatedQualifying),0)
 }]))};
});
fs.mkdirSync(out,{recursive:true});
const write=(name,o)=>fs.writeFileSync(out+name,typeof o==='string'?o:JSON.stringify(o,null,2)+'\n');
write('results.json',{baseline:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
 fingerprints:Object.fromEntries(inputs.map(n=>[n,createHash('sha256').update(fs.readFileSync('_data/'+n+'.json','utf8').replace(/\r\n/g,'\n')).digest('hex')])),
 configurations,cohortSizes:sizes,summary,suite:suiteResults,natural:naturalResults});
const fmt=n=>n.toFixed(5);
const md=['# Word Web evidence authority experiment','','The tables show the five highest **raw ranks** from each configuration. Adaptive display is listed separately and applies the same two-dimension evidence floor and three-to-five card policy. The rating floor is '+floor+'.','',
'## 84-query aggregate','','| Metric | A | B | C |','| --- | ---: | ---: | ---: |'];
for(const [title,key] of Object.entries({'Top-five order changes':'changedTopFiveOrder','Top-five membership changes':'changedTopFiveMembership',
 'Adaptive display order changes':'changedDisplayOrder','Adaptive display count changes':'changedDisplayCount',
 'Candidate scores changed':'changedScores','Top-five qualifying dimensions':'topFiveQualifying','Top-five validated qualifying dimensions':'topFiveValidated',
 'Adaptive displayed cards':'displayedTotal','Adaptive displayed qualifying dimensions':'displayedQualifying','Adaptive displayed validated dimensions':'displayedValidated',
 'Distinct unreviewed playlists in top five':'topFiveDistinctUnreviewed','Distinct unreviewed in display':'displayedDistinctUnreviewed','Unreviewed scores lowered':'loweredUnreviewedScores'})) {
 md.push('| '+[title,...Object.values(summary).map(x=>x[key])].join(' | ')+' |');
}
for(const [key,label] of [['full','Completed full review'],['earlier','Earlier review awaiting expansion'],['unreviewed','Unreviewed']]){
 md.push('| '+[label+' top-five slots',...Object.values(summary).map(x=>x.topFiveCohort[key])].join(' | ')+' |');
 md.push('| '+[label+' adaptive display slots',...Object.values(summary).map(x=>x.displayedCohort[key])].join(' | ')+' |');
 md.push('| '+[label+' mean rank',...Object.values(summary).map(x=>x.meanRank[key].toFixed(2))].join(' | ')+' |');
}
md.push('','## Natural-use queries','','Facet cells give the effective affinity and provenance. **V** marks curator-validated contextual scoring. **V/M** and **V/E** mark curator-validated dimensions whose underlying affinity comes from the model or editorial layer. **Q** marks qualified discovery evidence. **E** marks editorial or enrichment input, with its origin or review status in parentheses. **M** marks model-only evidence. **S** marks a suppression. **U** marks unknown evidence.','');
function show(f){
 const source=f.source==='contextual'?'V':f.source==='qualified'?'Q':f.source==='editorial'?'E ('+f.editorialOrigin+')':f.source==='model'?'M':f.source==='suppressed'?'S':'U';
 const provenance=f.curatorValidated&&f.source!=='contextual'?'V/'+source:source;
 return fmt(f.affinity)+' '+provenance;
}
for(const r of naturalResults){
 md.push('### '+r.label+' — '+r.query.join(' + '),'');
 for(const [v,x] of Object.entries(r.variants)){
  md.push('**'+v+'** · '+x.qualifyingCandidates+' candidates qualify on two or more dimensions. Displayed '+x.display.map(r=>r.title).join(' → ')+'.','',
   '| Rank | Playlist | Score | '+r.query.join(' | ')+' | Qualifying | Validated qualifying |',
   '| ---: | --- | ---: | '+r.query.map(()=> '---:').join(' | ')+' | ---: | ---: |');
  for(const p of x.topFive)md.push('| '+[p.rank,p.title,fmt(p.score),...r.query.map(label=>show(p.facets.find(f=>f.label===label))),p.qualifying,p.validatedQualifying].join(' | ')+' |');
  md.push('');
 }
}
write('report.md',md.join('\n')+'\n');
console.log(JSON.stringify({sizes,summary,natural:naturalResults.map(r=>({label:r.label,variants:Object.fromEntries(Object.entries(r.variants).map(([v,x])=>[v,{top:x.topFive.map(p=>p.title),qualifying:x.qualifyingCandidates}]))}))}));

