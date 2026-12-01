#!/usr/bin/env node
'use strict';
// Local recorded affiliation evidence, not institutional partnerships or verified employment.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'quality-artifacts'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),load=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')),arr=x=>Array.isArray(x)?x:[],clone=x=>JSON.parse(JSON.stringify(x)),revision=process.env.AUDIT_REVISION;
assert.equal(revision,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());
const ctx=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','collaboration-intelligence.js'])new vm.Script(read(f),{filename:f}).runInContext(ctx,{timeout:5000});
const D=clone(ctx.window.MRA_V2),C=ctx.window.MRA_COLLABORATION,M=clone(C.build(ctx.window.MRA_V2)),owner=C.key('Md. Razu Ahmed');
// Controlled literal organization names, only assigned where a source label explicitly contains the name.
// No affiliation inference from a person's degree, address, domain, nationality or another person's record.
const names=[
 ['pust','Pabna University of Science and Technology'],['rajshahi','University of Rajshahi'],
 ['khulna','Khulna University'],['metropolitan','Metropolitan University'],['sunway','Sunway University'],
 ['xula','Xavier University of Louisiana'],['islami-bank','Islami Bank PLC'],
 ['king-faisal','King Faisal University'],['florida-polytechnic','Florida Polytechnic University'],['kabul','Kabul University']
];
const norm=x=>String(x||'').normalize('NFKC').toLowerCase();
function organization(label){
 const matches=names.filter(([,name])=>norm(label).includes(norm(name)));
 return matches.length===1?{id:matches[0][0],label:matches[0][1]}:null;
}
function build(D,M,A,R,expected){
 assert.equal(A.revision,expected,'architecture revision mismatch');assert.equal(R.revision,expected,'research intelligence revision mismatch');assert.equal(A.errors,0,'architecture errors');
 const people=new Map(M.people.map(p=>[p.id,p])),works=new Map(R.works.map(w=>[w.id,w])),profiles=new Map(arr(D.people).map(p=>[C.key(p.name),p]));
 assert.equal(people.size,M.people.length,'duplicate person');assert.equal(works.size,R.works.length,'duplicate work');
 assert.equal(people.size,A.summary.people,'people coverage mismatch');assert.equal(works.size,A.summary.works,'work coverage mismatch');
 const profileRecords=[],workRecords=[],invalidReferences=[],unassignedLabels=[],groups=new Map(),rawLabels=new Map();
 function record(target,x){
  const org=organization(x.label),r={...x,organizationId:org?.id||null};
  target.push(r);
  const labelKey=x.source+'|'+x.label;const l=rawLabels.get(labelKey)||{source:x.source,label:x.label,organizationId:r.organizationId,people:new Set(),works:new Set()};
  l.people.add(x.personId);if(x.workId)l.works.add(x.workId);rawLabels.set(labelKey,l);
  if(!org){unassignedLabels.push({source:x.source,label:x.label,personId:x.personId,workId:x.workId||null});return;}
  const g=groups.get(org.id)||{...org,profilePeople:new Set(),workPeople:new Set(),workIds:new Set(),profileLabels:new Set(),workLabels:new Set(),categories:new Set()};
  if(x.source==='profile-affiliation'){g.profilePeople.add(x.personId);g.profileLabels.add(x.label);}
  else{g.workPeople.add(x.personId);g.workIds.add(x.workId);g.workLabels.add(x.label);g.categories.add(x.category);}
  groups.set(org.id,g);
 }
 for(const p of M.people){
  const profile=profiles.get(p.id);
  assert.equal(p.affiliation,profile?.affiliation||'','profile affiliation drift: '+p.id);
  if(p.affiliation){assert(typeof p.affiliation==='string'&&p.affiliation.trim(),'invalid profile label');record(profileRecords,{personId:p.id,profileId:profile.id,profilePage:p.profilePage,label:p.affiliation,source:'profile-affiliation'});}
 }
 const outputIds=new Set();
 for(const x of arr(D.outputs)){
  assert(!outputIds.has(x.id),'duplicate canonical output');outputIds.add(x.id);
  const work=works.get(x.id);assert(work,'unknown work affiliation source');
  const raw=x.publicationAuthors||x.authors,affiliations=arr(x.authorAffiliations);
  if(!Array.isArray(raw))continue; // A textual author list cannot establish indexed affiliations.
  for(const [i,a] of raw.entries()){
   if(typeof a==='string'||!a?.name)continue;
   const personId=C.key(a.name);if(personId===owner)continue;
   assert(people.has(personId),'unknown affiliation person');
   const p=R.people.find(v=>v.id===personId);
   assert(p?.links.some(e=>e.workId===x.id&&e.evidenceType==='named-author'),'affiliation without named-author evidence');
   for(const idx of new Set([a.affiliation,...arr(a.otherAffiliations)])){
    if(idx===undefined||idx===null||idx==='')continue;
    if(!Number.isInteger(idx)||idx<1||typeof affiliations[idx-1]!=='string'||!affiliations[idx-1].trim()){invalidReferences.push({workId:x.id,personId,index:idx});continue;}
    record(workRecords,{personId,workId:x.id,category:work.category,status:work.status,year:work.year,href:work.href,authorPosition:i+1,affiliationIndex:idx,label:affiliations[idx-1],source:'work-record-affiliation'});
   }
  }
 }
 for(const p of M.people){
  const labels=[...new Set(workRecords.filter(r=>r.personId===p.id).map(r=>r.label))].sort();
  assert.deepEqual(labels,[...p.publicationAffiliations].sort(),'work affiliation parity: '+p.id);
 }
 const profileLabels=new Set(profileRecords.map(r=>r.label)),workLabels=new Set(workRecords.map(r=>r.label));
 assert.equal(profileLabels.size,A.affiliationCoverage.profileLabels,'profile label total mismatch');assert.equal(workLabels.size,A.affiliationCoverage.publicationLabels,'work label total mismatch');
 assert.equal(new Set(workRecords.map(r=>[r.personId,r.workId,r.affiliationIndex].join('|'))).size,workRecords.length,'duplicate affiliation evidence');
 const institutions=[...groups.values()].map(g=>({...g,...Object.fromEntries(['profilePeople','workPeople','workIds','profileLabels','workLabels','categories'].map(k=>[k,[...g[k]].sort()]))})).sort((a,b)=>a.label.localeCompare(b.label));
 const labels=[...rawLabels.values()].map(l=>({...l,people:[...l.people].sort(),works:[...l.works].sort()})).sort((a,b)=>a.source.localeCompare(b.source)||a.label.localeCompare(b.label));
 return {schemaVersion:1,revision:expected,scope:'Recorded profile affiliations and indexed work-record affiliations are separate. Organization grouping uses only explicit names in source labels. Neither establishes institutional partnerships, current employment, geographic coverage or independent external verification. Unassigned labels and invalid indices are reported without inventing facts. Owner excluded from collaboration directory.',summary:{people:people.size,profileLabels:profileLabels.size,workLabels:workLabels.size,profileLinks:profileRecords.length,workLinks:workRecords.length,organizations:institutions.length,peopleWithProfileAffiliation:new Set(profileRecords.map(r=>r.personId)).size,peopleWithWorkAffiliation:new Set(workRecords.map(r=>r.personId)).size,worksWithIndexedAffiliation:new Set(workRecords.map(r=>r.workId)).size,unassignedLabels:new Set(unassignedLabels.map(r=>r.label)).size,invalidReferences:invalidReferences.length},institutions,labels,profileRecords,workRecords,unassignedLabels,invalidReferences};
}
const raw=[D,M,load('collaboration-architecture.json'),load('collaborative-research-intelligence.json')],report=build(...raw,revision);
if(process.argv.includes('--self-test')){
 const test=(i,mutate,pattern)=>{const x=clone(raw);mutate(x[i]);assert.throws(()=>build(...x,revision),pattern);};
 test(2,x=>x.revision='0'.repeat(40),/architecture revision mismatch/);
 test(3,x=>x.revision='0'.repeat(40),/research intelligence revision mismatch/);
 test(1,x=>x.people.find(p=>p.affiliation).affiliation='isolated drift',/profile affiliation drift/);
 test(1,x=>x.people.find(p=>p.publicationAffiliations.length).publicationAffiliations.pop(),/work affiliation parity/);
 test(2,x=>x.affiliationCoverage.profileLabels++,/profile label total mismatch/);
 test(3,x=>{const r=report.workRecords[0];assert(r,'expected indexed affiliation');const e=x.people.find(p=>p.id===r.personId).links.find(e=>e.workId===r.workId);e.evidenceType='shared-editorial-reference';},/affiliation without named-author evidence/);
 assert.equal(organization('isolated unknown label'),null);
 assert.equal(organization('Pabna University of Science and Technology and Sunway University'),null);
 assert.equal(organization('Department of Statistics, Pabna University of Science and Technology').id,'pust');
 assert(report.workRecords.every(r=>r.workId&&r.source==='work-record-affiliation'&&r.authorPosition>=1));
 assert(report.profileRecords.every(r=>!Object.hasOwn(r,'workId')&&r.source==='profile-affiliation'));
 assert.deepEqual(build(...clone(raw),revision),report);
 console.log('PASS: two revision checks, profile drift, indexed-label drift, aggregate mismatch, authorship scope, unknown and ambiguous organization, explicit name, record-source separation and determinism');
}
fs.writeFileSync(path.join(dir,'institutional-relationship-map.json'),JSON.stringify(report,null,2)+'\n');
console.log('INSTITUTIONAL_RELATIONSHIP_MAP '+JSON.stringify({revision,summary:report.summary,institutions:report.institutions.map(g=>({id:g.id,label:g.label,profilePeople:g.profilePeople.length,workPeople:g.workPeople.length,works:g.workIds.length})),unassignedLabels:report.unassignedLabels,invalidReferences:report.invalidReferences}));
