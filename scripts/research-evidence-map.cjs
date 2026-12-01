#!/usr/bin/env node
'use strict';
// Evidence map assembled from independently validated, exact-revision local reports.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'quality-artifacts'),read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')),clone=x=>JSON.parse(JSON.stringify(x));
const revision=process.env.AUDIT_REVISION;
assert(/^[a-f0-9]{40}$/.test(revision||''),'Exact audit revision required');
function build(t,a,i,expected){
 for(const [name,r] of [['taxonomy',t],['architecture',a],['integrity',i]])assert.equal(r.revision,expected,name+' revision mismatch');
 assert.equal(t.errors,0);assert.equal(a.errors,0);assert.equal(i.checks.errors,0);
 const rows=new Map(),coverage=new Map();
 for(const r of a.coverage){assert(!coverage.has(r.id),'duplicate architecture ID');coverage.set(r.id,r);}
 const categories=['publishedArticle','publishedDataset','acceptedArticle','editorialRecord'];
 const category=r=>r.kind==='dataset'&&r.bucket==='published'?'publishedDataset':r.kind==='article'&&r.bucket==='published'?'publishedArticle':r.kind==='article'&&r.bucket==='accepted'?'acceptedArticle':r.kind==='article'&&r.bucket==='under-review'?'editorialRecord':null;
 for(const r of t.rows){
  assert(!rows.has(r.id),'duplicate taxonomy ID');const c=coverage.get(r.id);assert(c,'missing architecture output');assert.equal(c.status,r.status,'status mismatch');assert.equal(c.bucket,r.bucket,'bucket mismatch');assert.equal(c.title,r.title,'title mismatch');assert(c.searchIndexed,'unindexed research output');assert(category(r),'unsupported status/type');
  assert.equal(new Set(r.methods.map(m=>m.family)).size,r.methods.length,'duplicate method assignment');
  assert.deepEqual([...r.methodExplorerRecords].sort(),[...c.methodRecords].sort(),'method link mismatch');
  rows.set(r.id,{id:r.id,title:r.title,kind:r.kind,bucket:r.bucket,status:r.status,category:category(r),domain:r.domain,domainLabel:r.domainLabel,methods:r.methods,href:r.href,methodRecords:c.methodRecords,openResourceRecords:c.openResourceRecords,companionResources:[]});
 }
 assert.equal(rows.size,coverage.size,'incomplete output coverage');
 for(const rel of i.relatedResearchObjects||[]){
  const members=rel.records.map(r=>r.id);assert.equal(new Set(members).size,members.length,'duplicate companion member');
  for(const id of members)assert(rows.has(id),'unknown companion record');
  for(const id of members){const r=rows.get(id);for(const other of members.filter(x=>x!==id)){const c=rows.get(other);for(const resource of c.openResourceRecords)if(!r.openResourceRecords.includes(resource))r.companionResources.push({resource,via:other,relationship:rel.relationship});}}
 }
 const records=[...rows.values()];
 function group(key,label,select){
  const groups=new Map();for(const r of records)for(const entry of select(r)){
   const id=key(entry),name=label(entry);if(!groups.has(id))groups.set(id,{id,label:name,records:[],counts:Object.fromEntries(categories.map(c=>[c,0]))});
   const g=groups.get(id);assert.equal(g.label,name,'inconsistent group label');assert(!g.records.includes(r.id),'duplicate group membership');g.records.push(r.id);g.counts[r.category]++;
  }
  return [...groups.values()].sort((a,b)=>a.label.localeCompare(b.label));
 }
 const domains=group(r=>r.domain,r=>r.domainLabel,r=>[r]),methods=group(m=>m.family,m=>m.label,r=>r.methods);
 const totals=Object.fromEntries(categories.map(c=>[c,records.filter(r=>r.category===c).length]));
 assert.equal(totals.publishedArticle,i.academicCounts.published);assert.equal(totals.publishedDataset,i.academicCounts.datasets);assert.equal(totals.acceptedArticle,i.academicCounts.accepted);assert.equal(totals.editorialRecord,i.academicCounts.editorial);
 const metrics={formalOutputs:records.length,domains:domains.length,methodFamilies:methods.length,methodAssignments:methods.reduce((n,x)=>n+x.records.length,0),directMethods:records.filter(r=>r.methodRecords.length).length,directOpenResources:records.filter(r=>r.openResourceRecords.length).length,relatedOpenResources:records.filter(r=>!r.openResourceRecords.length&&r.companionResources.length).length,withAnyOpenResource:records.filter(r=>r.openResourceRecords.length||r.companionResources.length).length};
 assert.equal(metrics.domains,t.summary.domains);assert.equal(metrics.methodFamilies,t.summary.methodFamilies);assert.equal(metrics.methodAssignments,t.summary.methodAssignments);assert.equal(domains.reduce((n,g)=>n+g.records.length,0),records.length,'domain membership mismatch');
 return {revision:expected,scope:'Documented research evidence, not proficiency, research quality or external validation. Editorial records are not peer-reviewed publications. A related resource is not a direct resource.',metrics,totals,domains,methods,records,declaredInterests:{methodInterests:a.counts.researchInterests,applicationInterests:a.counts.applicationInterests,scope:'Self-described interests, separate from formal output evidence.'},ongoing:{count:a.counts.ongoingProjects,scope:'In preparation; excluded from formal evidence counts.'}};
}
const raw=['research-taxonomy-audit.json','research-intelligence-architecture.json','academic-integrity-summary.json'].map(read),report=build(...raw,revision);
if(process.argv.includes('--self-test')){
 const test=(index,mutate,pattern)=>{const r=clone(raw);mutate(r[index]);assert.throws(()=>build(...r,revision),pattern);};
 test(0,r=>r.revision='0'.repeat(40),/revision mismatch/);
 test(0,r=>r.rows[0].status='isolated drift',/status mismatch/);
 test(0,r=>r.rows[0].methods.push(clone(r.rows[0].methods[0])),/duplicate method assignment/);
 test(0,r=>r.rows.pop(),/incomplete output coverage/);
 test(2,r=>r.relatedResearchObjects[0].records[0].id='isolated missing',/unknown companion record/);
 const article=report.records.find(r=>r.id==='dib');assert(article&&!article.openResourceRecords.length&&article.companionResources.some(r=>r.via==='pust-cafeteria-dataset'&&r.resource==='food-data'),'expected documented companion resource');
 assert.deepEqual(build(...clone(raw),revision),report);
 console.log('PASS: stale revision, status drift, duplicate assignment, incomplete coverage, orphan companion, companion resource distinction and deterministic evidence mapping');
}
fs.writeFileSync(path.join(dir,'research-evidence-map.json'),JSON.stringify(report,null,2)+'\n');console.log('RESEARCH_EVIDENCE_MAP '+JSON.stringify(report));
