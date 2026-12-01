#!/usr/bin/env node
'use strict';
// Explicit, minimal public presentation contract; build artifact only, never a runtime import.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'../quality-artifacts'),revision=process.env.AUDIT_REVISION,clone=x=>JSON.parse(JSON.stringify(x));
assert(/^[a-f0-9]{40}$/.test(revision||''),'Exact audit revision required');
const source=JSON.parse(fs.readFileSync(path.join(dir,'research-evidence-map.json'),'utf8'));
const categories=['publishedArticle','publishedDataset','acceptedArticle'],all=[...categories,'editorialRecord'];
const counts=(rows,keys=categories)=>Object.fromEntries(keys.map(k=>[k,rows.filter(x=>x.category===k).length]));
const category=x=>x.kind==='dataset'&&x.bucket==='published'?'publishedDataset':x.kind==='article'&&x.bucket==='published'?'publishedArticle':x.kind==='article'&&x.bucket==='accepted'?'acceptedArticle':x.kind==='article'&&x.bucket==='under-review'?'editorialRecord':null;
const id=x=>typeof x==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x);
const unique=a=>new Set(a).size===a.length;
function build(map,expected){
 assert.equal(map.revision,expected,'revision mismatch');
 assert.equal(map.metrics.formalOutputs,map.records.length,'formal output count mismatch');
 assert.deepEqual(counts(map.records,all),map.totals,'source totals mismatch');
 const byId=new Map();
 for(const r of map.records){
  assert(id(r.id)&&!byId.has(r.id),'invalid or duplicate output ID');byId.set(r.id,r);
  assert(category(r)&&category(r)===r.category,'lifecycle/type mismatch');
  assert.equal(r.href,'publications.html#output-'+r.id,'unsafe output link');
  assert(typeof r.title==='string'&&r.title.trim()&&typeof r.status==='string'&&r.status.trim(),'missing display fields');
  assert(id(r.domain)&&typeof r.domainLabel==='string'&&r.domainLabel.trim(),'invalid domain');
  assert(r.methods.length&&unique(r.methods.map(x=>x.family)),'invalid method memberships');
  for(const m of r.methods)assert(id(m.family)&&typeof m.label==='string'&&m.label.trim()&&['investigated-method','data-method'].includes(m.role),'invalid method classification');
  for(const a of [r.methodRecords,r.openResourceRecords])assert(a.every(id)&&unique(a),'invalid resource/method IDs');
 }
 function validateGroups(groups,entries){
  assert(unique(groups.map(g=>g.id)),'duplicate group');
  const expectedGroups=new Map();
  for(const r of map.records)for(const [key,label] of entries(r)){
   const g=expectedGroups.get(key)||{label,rows:[]};assert.equal(g.label,label,'group label mismatch');g.rows.push(r);expectedGroups.set(key,g);
  }
  assert.equal(groups.length,expectedGroups.size,'group coverage mismatch');
  for(const g of groups){const e=expectedGroups.get(g.id);assert(e,'unknown group');assert.equal(g.label,e.label,'group label mismatch');assert.deepEqual([...g.records].sort(),e.rows.map(r=>r.id).sort(),'group membership mismatch');assert.deepEqual(g.counts,counts(e.rows,all),'group totals mismatch');}
 }
 validateGroups(map.domains,r=>[[r.domain,r.domainLabel]]);
 validateGroups(map.methods,r=>r.methods.map(m=>[m.family,m.label]));
 const eligible=map.records.filter(r=>categories.includes(r.category)),publicIds=new Set(eligible.map(r=>r.id));
 const records=eligible.map(r=>{
  const related=[];
  for(const c of r.companionResources){
   const via=byId.get(c.via);assert(via&&via.id!==r.id&&via.openResourceRecords.includes(c.resource)&&!r.openResourceRecords.includes(c.resource),'invalid companion resource');
   assert(typeof c.relationship==='string'&&c.relationship.trim(),'missing companion relationship');
   if(publicIds.has(c.via))related.push({resourceId:c.resource,viaOutputId:c.via,relationship:c.relationship});
  }
  return {id:r.id,title:r.title,kind:r.kind,category:r.category,status:r.status,href:r.href,domain:{id:r.domain,label:r.domainLabel},methods:r.methods.map(m=>({id:m.family,label:m.label,role:m.role})),methodRecordIds:[...r.methodRecords],directResourceIds:[...r.openResourceRecords],relatedResources:related};
 });
 function project(groups){
  return groups.map(g=>{const members=records.filter(r=>g.records.includes(r.id));return {id:g.id,label:g.label,outputIds:members.map(r=>r.id),counts:counts(members)};}).filter(g=>g.outputIds.length);
 }
 const domains=project(map.domains),methods=project(map.methods),totals=counts(records);
 assert.equal(domains.reduce((n,g)=>n+g.outputIds.length,0),records.length,'public domain coverage mismatch');
 assert.equal(methods.reduce((n,g)=>n+g.outputIds.length,0),records.reduce((n,r)=>n+r.methods.length,0),'public method coverage mismatch');
 return {schemaVersion:1,revision:expected,scope:{title:'Research evidence',description:'Published articles and datasets, plus accepted articles separately labelled. Editorial-stage manuscripts, preparation records and declared interests are outside this evidence view. This is not a proficiency ranking or independent external verification.',methodRoles:{'investigated-method':'Method investigated in the research','data-method':'Data collection or annotation method'},resources:'Direct resources and related companion resources are distinct; a related resource is not direct evidence for the linked article.'},totals,metrics:{outputs:records.length,domains:domains.length,methodFamilies:methods.length,methodAssignments:records.reduce((n,r)=>n+r.methods.length,0)},domains,methods,records};
}
const report=build(source,revision);
if(process.argv.includes('--self-test')){
 const test=(mutate,pattern)=>{const x=clone(source);mutate(x);assert.throws(()=>build(x,revision),pattern);};
 test(x=>x.revision='0'.repeat(40),/revision mismatch/);
 test(x=>x.records[0].href='javascript:alert(1)',/unsafe output link/);
 test(x=>x.records[0].category='editorialRecord',/source totals mismatch/);
 test(x=>{x.records[1].id=x.records[0].id;},/duplicate output ID/);
 test(x=>x.domains[0].records=[],/group membership mismatch/);
 test(x=>x.totals.publishedArticle++,/source totals mismatch/);
 test(x=>x.records.find(r=>r.id==='dib').companionResources[0].via='missing',/invalid companion resource/);
 const excluded=new Set(source.records.filter(r=>r.category==='editorialRecord').map(r=>r.id));
 assert(report.records.every(r=>!excluded.has(r.id))&&[...report.domains,...report.methods].every(g=>g.outputIds.every(x=>!excluded.has(x))));
 assert(report.records.every(r=>r.relatedResources.every(c=>!excluded.has(c.viaOutputId))));
 assert.equal(report.totals.acceptedArticle,source.totals.acceptedArticle);
 assert(report.records.find(r=>r.id==='dib').relatedResources.some(c=>c.resourceId==='food-data'&&c.viaOutputId==='pust-cafeteria-dataset'));
 assert.deepEqual(build(clone(source),revision),report);
 console.log('PASS: revision, unsafe links, lifecycle drift, duplicate IDs, group coverage, totals, invalid companion, editorial exclusion, accepted separation, related resources, determinism');
}
fs.writeFileSync(path.join(dir,'public-research-evidence.json'),JSON.stringify(report,null,2)+'\n');
console.log('PUBLIC_RESEARCH_EVIDENCE '+JSON.stringify({revision:report.revision,schemaVersion:report.schemaVersion,totals:report.totals,metrics:report.metrics}));
