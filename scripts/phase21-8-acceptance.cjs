'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {compare}=require('./compare-visitor-benchmark.cjs');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f));
const json=f=>JSON.parse(read(f));
const sha=f=>createHash('sha256').update(read(f)).digest('hex');
const node=process.execPath;
const py=process.env.PHASE218_PYTHON||'python3';
const report='quality-artifacts/phase21-8-acceptance.json';
const baseline='quality-artifacts/phase21-1-visitor-baseline.json';
const benchmark='quality-artifacts/phase21-8-visitor-benchmark.json';
const input=process.argv[2];
assert(['--write','--check','--check-current'].includes(input));
const steps=[
  ['21.1','Visitor-task and layout benchmark',null],
  ['21.2','Research specialization and evidence links',[node,'scripts/phase21-2-research-focus.cjs','--check']],
  ['21.3','Evidence-linked academic CV and ATS résumé',[py,'-I','scripts/phase21-3-check-application.py']],
  ['21.4','Manual academic opportunity review',[node,'scripts/phase21-4-opportunities.cjs','--check']],
  ['21.5','Research methods and scientific computing evidence',[node,'scripts/phase21-5-methods.cjs','--check']],
  ['21.6','Research case studies and accessible figures',[node,'scripts/phase21-6-cases.cjs','--check']],
  ['21.7','English and Bangla reader guides and corrections',[node,'scripts/phase21-7-reader-guide.cjs','--check']],
];
const run=([cmd,...args])=>execFileSync(cmd,args,{cwd:root,stdio:'inherit',timeout:120000});
const data=compare(json(baseline),json(benchmark));
for(const mutate of [
  p=>{p.tested=0;},
  p=>{p.noH1+=2;},
  p=>{p.maxOverflow=999;},
  p=>{p.taskActions['find-cv']+=2;}
]){
  const negative=json(benchmark);
  mutate(negative.profiles[0]);
  assert.throws(()=>compare(json(baseline),negative),'benchmark regressions must fail');
}
const sitemap=read('sitemap.xml').toString();
const urls=[...sitemap.matchAll(/<loc>https:\/\/beingrazuahmed\.github\.io\/([^<]*)<\/loc>/g)].map(m=>m[1]);
const staticCount=urls.filter(x=>!x.includes('?')).length;
const readingCount=urls.length-staticCount;
assert.equal(new Set(urls).size,urls.length);
assert(json(benchmark).profiles.every(x=>x.tested===staticCount));
for(const [id,name,command] of steps){
  if(command)run(command);
  console.log('PASS '+id+' '+name);
}
run([node,'scripts/phase21-3-ats-page.cjs','--check']);
run([py,'-I','scripts/phase18-29-scientific-computing.py','--check']);
run([py,'-I','scripts/check-portfolio-reporting.py']);
run([node,'scripts/phase20-8-acceptance.cjs',input==='--check-current'?'--check-current':'--check']);
const appRoot='documents/application-2026-12-03/';
const files=[
  'ats-resume.html','cv.html','opportunity-review.html','opportunity-review.js',
  'research-focus.html','research-methods.css','research-methods.html','research-case-studies.css','research-case-studies.html',
  'portfolio-guide.css','portfolio-guide.html','portfolio-guide-bn.html','contact.html','terms.html','sitemap.xml',
  ...['academic-cv.docx','academic-cv.pdf','ats-resume.docx','ats-resume.pdf','manifest.json'].map(f=>appRoot+f),
];
const policy=json('docs/phase17-11-ask-source-policy.json');
assert.equal(policy.records.length,5);
assert(Object.values(policy.active_capabilities).every(v=>v===false));
const payload={
 schemaVersion:1,phase:'21.8',
 checkpoints:steps.map(([id,name])=>({id,name})),
 staticSitemapRoutes:staticCount,readingRoutes:readingCount,
 labBenchmark:{...data,initialLayouts:json(baseline).profiles.reduce((s,p)=>s+p.tested,0),source:benchmark},
 verifiedPublicFiles:Object.fromEntries(files.sort().map(f=>[f,sha(f)])),
 approvedAskReferences:policy.records.length,
 limits:[
   'Browser lab only: not a real-user study, screen-reader audit or WCAG certification.',
   'Legacy first-tab ordering on five routes, enhanced Ask Razu heading, and duplicate top-level Network profile headings remain follow-up work.',
   'No application submitted, no billing or scheduler changes, and no new model or data access.'
 ]
};
const desired=JSON.stringify(payload,null,2)+'\n';
if(input==='--write')fs.writeFileSync(path.join(root,report),desired);
else if(input==='--check')assert.equal(read(report).toString(),desired);
else {
 const historic=json(report);
 assert.deepEqual(historic.checkpoints,payload.checkpoints);
 assert.deepEqual(Object.keys(historic.verifiedPublicFiles),Object.keys(payload.verifiedPublicFiles));
 assert.equal(historic.approvedAskReferences,payload.approvedAskReferences);
}
console.log('Phase 21.8: reviewed seven checkpoints and fingerprinted '+files.length+' public deliverables.');
