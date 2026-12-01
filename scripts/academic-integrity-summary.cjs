#!/usr/bin/env node
'use strict';
// Consolidate exact-revision academic audit artifacts for maintainers, not the public runtime.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'quality-artifacts');
const revision=process.env.AUDIT_REVISION;
assert(/^[a-f0-9]{40}$/.test(revision||''),'AUDIT_REVISION must identify the exact audited commit');
const inputs=['academic-data-audit.json','academic-provenance-audit.json','academic-metadata-coverage.json'];
function consolidate(a,p,m,expected){
 for(const [name,r] of [['consistency',a],['provenance',p],['coverage',m]])assert.equal(r.revision,expected,name+' report revision mismatch');
 for(const r of [a,p]){
  assert(Number.isSafeInteger(r.checksExecuted)&&r.checksExecuted>=0&&Array.isArray(r.findings),'invalid audit report');
  assert.equal(Object.values(r.checks).reduce((n,v)=>n+v,0),r.checksExecuted,'check count mismatch');
  assert.equal(r.errors,r.findings.filter(x=>x.level==='error').length,'error count mismatch');
  assert.equal(r.reviewItems,r.findings.filter(x=>x.level==='review').length,'review count mismatch');
  assert.equal(r.errors+r.reviewItems,r.findings.length,'unknown finding level');
 }
 assert(Array.isArray(m.items)&&Array.isArray(m.conflicts)&&m.records===m.items.length,'invalid metadata coverage');
 const ids=new Set();let fields=0,structured=0,narrative=0,missing=0,conflicts=0,invalid=0;const attention=[];
 for(const x of m.items){assert(x.id&&!ids.has(x.id),'duplicate metadata coverage record');ids.add(x.id);for(const [field,v] of Object.entries(x.fields)){fields++;switch(v.state){case 'structured':structured++;break;case 'narrative-candidate':narrative++;break;case 'not-recorded':missing++;break;case 'conflicting-local-dates':conflicts++;break;case 'invalid-structured-date':invalid++;break;default:throw Error('Unknown metadata state');}if(!['structured','not-recorded'].includes(v.state))attention.push({record:x.id,field,state:v.state,structured:v.structured,candidates:v.candidates});}}
 assert.equal(m.conflicts.length,conflicts+invalid,'coverage conflict count mismatch');
 const errors=a.errors+p.errors,reviewItems=a.reviewItems+p.reviewItems;
 return {revision:expected,scope:'Internal consistency and local evidence coverage; not independent external verification',status:errors?'failed':reviewItems||conflicts||invalid?'review-required':'passed',checks:{consistency:a.checksExecuted,provenance:p.checksExecuted,total:a.checksExecuted+p.checksExecuted,errors,reviewItems},academicCounts:a.counts,relatedResearchObjects:a.relatedResearchObjects||[],evidenceCoverage:p.coverage.evidenceLinks,metadata:{records:m.records,fields,structured,narrative,missing,conflicts,invalid,attention},findings:[...a.findings.map(x=>({audit:'consistency',...x})),...p.findings.map(x=>({audit:'provenance',...x}))]};
}
const raw=inputs.map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))),report=consolidate(...raw,revision);
if(process.argv.includes('--self-test')){
 const copy=x=>JSON.parse(JSON.stringify(x));
 const stale=copy(raw[0]);stale.revision='0'.repeat(40);assert.throws(()=>consolidate(stale,raw[1],raw[2],revision),/revision mismatch/);
 const bad=copy(raw[1]);bad.checksExecuted++;assert.throws(()=>consolidate(raw[0],bad,raw[2],revision),/check count mismatch/);
 const broken=copy(raw[2]);broken.conflicts.push({id:'fixture'});assert.throws(()=>consolidate(raw[0],raw[1],broken,revision),/conflict count mismatch/);
 const review=copy(raw[0]);review.findings.push({level:'review',code:'fixture'});review.reviewItems++;assert.equal(consolidate(review,raw[1],raw[2],revision).status,'review-required');
 assert.deepEqual(consolidate(...raw.map(copy),revision),report);
 console.log('PASS: stale revision, inconsistent counts, inconsistent coverage, advisory review and deterministic summary fixtures');
}
const q=x=>String(x??'').replace(/[\r\n|]/g,' ').replace(/[<>]/g,'');
const lines=['# Academic integrity report','','Revision: `'+revision+'`','', 'Status: **'+report.status+'**','',report.scope,'','| Check | Result |','|---|---:|',...Object.entries(report.checks).map(([k,v])=>'| '+q(k)+' | '+q(v)+' |'),'','## Academic counts','','| Indicator | Count |','|---|---:|',...Object.entries(report.academicCounts).map(([k,v])=>'| '+q(k)+' | '+q(v)+' |'),'','## Evidence links','','| Category | Explicit links | Records |','|---|---:|---:|',...Object.entries(report.evidenceCoverage).map(([k,v])=>'| '+q(k)+' | '+q(v.explicitLinks)+' | '+q(v.records)+' |'),'','## Lifecycle metadata coverage','','| Indicator | Count |','|---|---:|',...Object.entries(report.metadata).filter(([k])=>k!=='attention').map(([k,v])=>'| '+q(k)+' | '+q(v)+' |'),'','Missing lifecycle fields are coverage gaps, not evidence of inaccurate claims. Dates are not fabricated.','','## Findings','',...(report.findings.length?report.findings.map(x=>'- '+q(x.audit)+' / '+q(x.code)+': '+q(x.detail||x.ref)):['No consistency or provenance findings.']),'','## Metadata review queue','',...(report.metadata.attention.length?report.metadata.attention.map(x=>'- '+q(x.record)+' / '+q(x.field)+': '+q(x.state)):['No narrative candidates or conflicting dates requiring review.']),''];
fs.writeFileSync(path.join(dir,'academic-integrity-summary.json'),JSON.stringify(report,null,2)+'\n');
fs.writeFileSync(path.join(dir,'academic-integrity-summary.md'),lines.join('\n'));
console.log('ACADEMIC_INTEGRITY_SUMMARY '+JSON.stringify(report));if(report.checks.errors)process.exitCode=1;
