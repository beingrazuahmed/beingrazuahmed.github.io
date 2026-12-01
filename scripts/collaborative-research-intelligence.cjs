#!/usr/bin/env node
'use strict';
// Exact-revision collaboration evidence views. Maintainer artifact, not a runtime asset.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'quality-artifacts'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),load=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')),clone=x=>JSON.parse(JSON.stringify(x)),revision=process.env.AUDIT_REVISION;
assert.equal(revision,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());
const ctx=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','collaboration-intelligence.js'])new vm.Script(read(f),{filename:f}).runInContext(ctx,{timeout:5000});
const M=clone(ctx.window.MRA_COLLABORATION.build(ctx.window.MRA_V2));
const categories=['published','dataset','accepted','editorial','conference','upcoming','innovation'],formalCategories={published:'publishedArticle',dataset:'publishedDataset',accepted:'acceptedArticle',editorial:'editorialRecord'},types=['named-author','shared-editorial-reference','co-development'],sourceMap={'Author list':'named-author','Public shared-work profile':'shared-editorial-reference','Documented co-development':'co-development'};
const count=(xs,keys,fn)=>Object.fromEntries(keys.map(k=>[k,xs.filter(x=>fn(x)===k).length]));
const index=(xs,label)=>{const m=new Map(xs.map(x=>[x.id,x]));assert.equal(m.size,xs.length,'duplicate '+label);return m;};
function build(M,A,C,R,I,expected){
 for(const [name,x] of [['architecture',A],['classification',C],['research',R],['integrity',I]])assert.equal(x.revision,expected,name+' revision mismatch');
 assert.equal(A.errors,0,'architecture errors');assert.equal(I.checks.errors,0,'integrity errors');
 const people=index(M.people,'person'),works=index(M.works,'work'),classified=index(C.records,'classified person'),research=index(R.records,'research output');
 assert.equal(people.size,classified.size,'person coverage mismatch');assert.equal(people.size,A.summary.people,'inventory people mismatch');assert.equal(works.size,A.summary.works,'inventory works mismatch');
 assert.equal(C.summary.edges,Object.values(A.sourceCounts).reduce((a,b)=>a+b,0),'classification edge total mismatch');
 const normalizedWorks=[];
 for(const w of M.works){
  assert(categories.includes(w.category),'unknown category');assert.equal(w.participants.length,new Set(w.participants.map(e=>e.id)).size,'duplicate work participant');
  const r=research.get(w.id);
  if(Object.hasOwn(formalCategories,w.category)){
   assert(r&&r.category===formalCategories[w.category]&&r.title===w.title&&r.status===w.status&&r.href===w.href,'formal work research mismatch: '+w.id);
  }else assert(!r,'nonformal work in formal research map');
  normalizedWorks.push({id:w.id,title:w.title,category:w.category,status:w.status,href:w.href,venue:w.venue,year:w.year,recordedAuthorCount:w.authors.length,domain:r?{id:r.domain,label:r.domainLabel}:null,methods:r?r.methods.map(m=>({id:m.family,label:m.label,role:m.role})):[],directResourceIds:r?[...r.openResourceRecords]:[],relatedOutputIds:[]});
 }
 const normalized=index(normalizedWorks,'normalized work');assert.equal(research.size,normalizedWorks.filter(w=>Object.hasOwn(formalCategories,w.category)).length,'formal output coverage mismatch');
 const relations=[];
 for(const rel of I.relatedResearchObjects||[]){
  const ids=rel.records.map(r=>r.id);assert.equal(ids.length,new Set(ids).size,'duplicate companion member');assert(ids.length>=2,'invalid companion group');
  for(const id of ids){const w=normalized.get(id);assert(w&&['published','dataset'].includes(w.category),'invalid related research object');w.relatedOutputIds.push(...ids.filter(x=>x!==id));}
  relations.push({relationship:rel.relationship,outputIds:ids});
 }
 const rows=[],edges=[];
 for(const p of M.people){
  const c=classified.get(p.id);assert(c&&c.name===p.name&&c.profilePage===(p.profilePage||null),'classified identity mismatch');
  const links=[];
  for(const e of c.evidence){
   const w=works.get(e.workId),r=normalized.get(e.workId);assert(w&&r,'unknown linked work');
   const edge=w.participants.find(x=>x.id===p.id);assert(edge&&e.personId===p.id&&e.category===w.category&&e.source===edge.source&&e.type===sourceMap[edge.source],'work edge mismatch');
   assert.equal(e.authorPosition,e.type==='named-author'?edge.position:null,'author position drift');
   assert.equal(e.corresponding,e.type==='named-author'?edge.corresponding:null,'corresponding status drift');
   links.push({workId:r.id,category:r.category,evidenceType:e.type,authorPosition:e.authorPosition,corresponding:e.corresponding});edges.push(e);
  }
  assert.deepEqual(links.map(x=>x.workId).sort(),[...p.works].sort(),'person work coverage mismatch');
  const counts=count(links,categories,x=>x.category),evidenceCounts=count(links,types,x=>x.evidenceType),linkedIds=new Set(links.map(x=>x.workId));
  const companionGroups=relations.filter(r=>r.outputIds.filter(id=>linkedIds.has(id)).length>=2).map(r=>({relationship:r.relationship,outputIds:r.outputIds.filter(id=>linkedIds.has(id))}));
  const publicLinks=links.filter(e=>['published','dataset','accepted'].includes(e.category)&&e.evidenceType==='named-author');
  const publicIds=new Set(publicLinks.map(x=>x.workId));
  rows.push({id:p.id,name:p.name,profilePage:p.profilePage||null,relationshipGroup:c.relationshipGroup,counts,evidenceCounts,links,publicScholarlyOutputIds:[...publicIds],relatedResearchObjects:companionGroups,coverage:links.length?'linked-work':'no-linked-work'});
 }
 for(const w of M.works)for(const e of w.participants)assert(people.has(e.id)&&rows.find(p=>p.id===e.id)?.links.some(x=>x.workId===w.id),'unrepresented work edge');
 assert.equal(edges.length,C.summary.edges,'edge total mismatch');assert.deepEqual(count(edges,Object.keys(A.sourceCounts),e=>e.source),A.sourceCounts,'source totals mismatch');
 const categoryTotals=count(normalizedWorks,categories,w=>w.category),edgeTotals=count(edges,categories,e=>e.category);
 for(const k of categories){assert.equal(categoryTotals[k],A.byCategory[k]?.records||0,'work category total mismatch');assert.equal(edgeTotals[k],A.byCategory[k]?.edges||0,'edge category total mismatch');}
 assert.equal(rows.filter(r=>r.coverage==='no-linked-work'&&r.profilePage).length,C.summary.withoutLinkedWork,'unlinked profile mismatch');
 return {schemaVersion:1,revision:expected,scope:'Source-linked collaboration records, not contribution scores, complete author-list verification, personal closeness, or institutional partnerships. Published articles, datasets, accepted articles, editorial records, conferences and innovation remain distinct. Related objects remain separate records, not additional journal articles. Preparation and declared interests excluded from work evidence.',summary:{people:rows.length,works:normalizedWorks.length,edges:edges.length,peopleWithLinkedWork:rows.filter(r=>r.links.length).length,peopleWithPublicScholarlyOutputs:rows.filter(r=>r.publicScholarlyOutputIds.length).length,relatedObjectGroups:relations.length},categoryTotals,edgeTotals,relatedResearchObjects:relations,works:normalizedWorks,people:rows};
}
const raw=[M,load('collaboration-architecture.json'),load('collaboration-relationship-classification.json'),load('research-evidence-map.json'),load('academic-integrity-summary.json')],report=build(...raw,revision);
if(process.argv.includes('--self-test')){
 const test=(i,mutate,pattern)=>{const x=clone(raw);mutate(x[i]);assert.throws(()=>build(...x,revision),pattern);};
 test(2,x=>x.revision='0'.repeat(40),/classification revision mismatch/);
 test(3,x=>x.records[0].status='isolated status drift',/formal work research mismatch/);
 test(0,x=>x.works.push(clone(x.works[0])),/duplicate work/);
 test(2,x=>x.records.find(p=>p.evidence.length).evidence[0].workId='isolated-missing',/unknown linked work/);
 test(2,x=>x.records.find(p=>p.evidence.some(e=>e.type==='named-author')).evidence.find(e=>e.type==='named-author').authorPosition=999,/author position drift/);
 test(4,x=>x.relatedResearchObjects[0].records[0].id='isolated-missing',/invalid related research object/);
 test(1,x=>x.byCategory.published.records++,/work category total mismatch/);
 assert(report.people.every(p=>p.publicScholarlyOutputIds.every(id=>p.links.some(e=>e.workId===id&&['published','dataset','accepted'].includes(e.category)&&e.evidenceType==='named-author'))));
 assert(report.people.filter(p=>p.coverage==='no-linked-work').every(p=>!p.links.length&&!p.publicScholarlyOutputIds.length));
 assert(report.relatedResearchObjects.some(r=>r.outputIds.includes('dib')&&r.outputIds.includes('pust-cafeteria-dataset')));
 assert.equal(report.works.find(w=>w.id==='dib').category,'published');assert.equal(report.works.find(w=>w.id==='pust-cafeteria-dataset').category,'dataset');
 assert.deepEqual(build(...clone(raw),revision),report);
 console.log('PASS: revision, status drift, duplicate work, orphan work, author position, companion provenance, category totals, public scope, empty evidence, distinct companion objects and determinism');
}
fs.writeFileSync(path.join(dir,'collaborative-research-intelligence.json'),JSON.stringify(report,null,2)+'\n');
console.log('COLLABORATIVE_RESEARCH_INTELLIGENCE '+JSON.stringify({revision,summary:report.summary,categoryTotals:report.categoryTotals,edgeTotals:report.edgeTotals,relatedResearchObjects:report.relatedResearchObjects}));
