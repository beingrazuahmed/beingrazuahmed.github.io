#!/usr/bin/env node
'use strict';
// Maintainer-only classification. Profile relationships are declarations, not authorship evidence.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),arr=x=>Array.isArray(x)?x:[],clone=x=>JSON.parse(JSON.stringify(x)),revision=process.env.AUDIT_REVISION;
assert.equal(revision,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());
const ctx=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','collaboration-intelligence.js'])new vm.Script(read(f),{filename:f}).runInContext(ctx,{timeout:5000});
const D=ctx.window.MRA_V2,C=ctx.window.MRA_COLLABORATION,M=clone(C.build(D)),inventory=JSON.parse(read('quality-artifacts/collaboration-architecture.json'));
const groupMap={
 'Academic Guidance & Advisors':{id:'academic-guidance',label:'Academic guidance and advisors'},
 'International Research Collaborators':{id:'international-collaboration',label:'International research collaborators'},
 'Departmental Seniors & Senior Collaborators':{id:'senior-collaboration',label:'Departmental seniors and senior collaborators'},
 'Peer & Batchmate Research Collaborators':{id:'peer-collaboration',label:'Peer and batchmate research collaborators'},
 'Junior Collaborators & Mentees':{id:'junior-collaboration',label:'Junior collaborators and mentees'}
};
const unprofiled={id:'author-list-only',label:'Named contributor without a detailed profile'};
const evidenceMap={'Author list':'named-author','Public shared-work profile':'shared-editorial-reference','Documented co-development':'co-development'};
const categories=['published','dataset','accepted','editorial','conference','upcoming','innovation'];
function build(D,M,A,expected){
 assert.equal(A.revision,expected,'inventory revision mismatch');assert.equal(A.errors,0,'architecture audit errors');
 const profiles=arr(D.people).filter(p=>p.id!=='rezwan-babu'&&C.key(p.name)!=='rezwan-babu'),profileMap=new Map(profiles.map(p=>[C.key(p.name),p]));
 const people=new Map(M.people.map(p=>[p.id,p])),works=new Map(M.works.map(w=>[w.id,w]));
 assert.equal(profileMap.size,profiles.length,'duplicate profile key');assert.equal(people.size,M.people.length,'duplicate person');assert.equal(works.size,M.works.length,'duplicate work');
 const records=[],allEdges=[],sourceCounts={},groups=new Map(),byWorkCategory={};
 for(const p of M.people){
  const profile=profileMap.get(p.id),group=profile?groupMap[profile.group]:unprofiled;
  assert(group,'unknown canonical relationship group: '+p.id);assert.equal(p.profilePage,profile?.profilePage||'','profile route mismatch');
  assert(!profile||p.group===profile.group,'profile group mismatch');assert(!profile||p.name===profile.name,'profile name mismatch');
  const declared=profile?{group:profile.group,title:profile.relationship?.title||null,detail:profile.relationship?.detail||null,roles:arr(profile.roles),source:'Canonical academic profile'}:null;
  const evidence=[];
  for(const w of M.works){
   const found=w.participants.filter(e=>e.id===p.id);assert(found.length<=1,'duplicate evidence edge');
   for(const e of found){
    const type=evidenceMap[e.source];assert(type,'unknown evidence source');assert(categories.includes(w.category),'unknown work category');
    const base={personId:p.id,workId:w.id,category:w.category,source:e.source,type,authorPosition:null,corresponding:null};
    if(type==='named-author'){
     const a=w.authors[e.position-1];assert(w.category!=='innovation'&&a&&a.position===e.position&&C.key(a.name)===p.id&&a.corresponding===e.corresponding,'invalid named-author evidence');
     base.authorPosition=e.position;base.corresponding=e.corresponding;
    }else if(type==='shared-editorial-reference'){
     assert(w.category==='editorial'&&!w.complete&&e.position===null&&profile&&arr(profile.sharedEditorial).some(s=>C.key(s.title)===C.key(w.title)),'invalid editorial profile evidence');
    }else{
     assert(w.category==='innovation'&&e.position===null&&w.id==='bazarbondhu-ai'&&p.id===C.key('Muhammad Ziaul Haque')&&arr(D.leadership).some(x=>x.id==='socionova'),'invalid co-development evidence');
    }
    evidence.push(base);allEdges.push(base);sourceCounts[e.source]=(sourceCounts[e.source]||0)+1;
    const g=byWorkCategory[w.category]??={edges:0,namedAuthor:0,sharedEditorial:0,coDevelopment:0};g.edges++;g[type==='named-author'?'namedAuthor':type==='shared-editorial-reference'?'sharedEditorial':'coDevelopment']++;
   }
  }
  assert.deepEqual(evidence.map(e=>e.workId).sort(),[...p.works].sort(),'reciprocal evidence mismatch');
  const counts=Object.fromEntries(Object.values(evidenceMap).map(t=>[t,evidence.filter(e=>e.type===t).length]));
  records.push({id:p.id,name:p.name,profileId:profile?.id||null,profilePage:p.profilePage||null,relationshipGroup:group.id,declaredRelationship:declared,evidence,counts,hasLinkedWork:evidence.length>0});
  const g=groups.get(group.id)||{...group,people:[],withLinkedWork:0};g.people.push(p.id);if(evidence.length)g.withLinkedWork++;groups.set(group.id,g);
 }
 assert(profileMap.size===records.filter(r=>r.profileId).length,'incomplete profile coverage');
 for(const w of M.works)for(const e of w.participants)assert(people.has(e.id),'unknown evidence participant');
 assert.deepEqual(sourceCounts,A.sourceCounts,'source count mismatch');assert.equal(records.length,A.summary.people,'person total mismatch');assert.equal(works.size,A.summary.works,'work total mismatch');
 for(const [category,g] of Object.entries(A.byCategory)){
  const e=byWorkCategory[category]||{edges:0,namedAuthor:0,sharedEditorial:0,coDevelopment:0};
  assert.deepEqual(e,{edges:g.edges,namedAuthor:g.authorEdges,sharedEditorial:g.publicProfileEdges,coDevelopment:g.innovationEdges},'category evidence totals mismatch: '+category);
 }
 const without=records.filter(r=>!r.hasLinkedWork&&r.profilePage).map(r=>r.id);
 assert.deepEqual(without,A.gaps.unlinkedProfiles,'unlinked profile coverage mismatch');
 return {schemaVersion:1,revision:expected,scope:'Profile-declared relationships and documented work links are independent. No inferred author position, personal closeness, individual contribution, institutional partnership or expertise rating. Editorial references are not published scholarship.',groups:[...groups.values()],records,sourceCounts,byWorkCategory,summary:{people:records.length,profiles:records.filter(r=>r.profileId).length,edges:allEdges.length,relationshipGroups:groups.size,withoutLinkedWork:without.length,authorListOnly:records.filter(r=>!r.profileId).length}};
}
const report=build(D,M,inventory,revision);
if(process.argv.includes('--self-test')){
 const test=(which,mutate,pattern)=>{const inputs=[clone(D),clone(M),clone(inventory)];mutate(inputs[which]);assert.throws(()=>build(...inputs,revision),pattern);};
 test(2,a=>a.revision='0'.repeat(40),/inventory revision mismatch/);
 test(0,d=>d.people.find(p=>p.id==='shamim-reza').group='unknown-fixture',/unknown canonical relationship group/);
 test(1,m=>m.works.find(w=>w.participants.some(e=>e.source==='Author list')).participants.find(e=>e.source==='Author list').position=999,/invalid named-author evidence/);
 test(1,m=>{const w=m.works.find(w=>w.participants.some(e=>e.source==='Public shared-work profile'));w.category='published';},/invalid editorial profile evidence/);
 test(1,m=>{const w=m.works.find(w=>w.category==='innovation');w.participants[0].position=1;},/invalid co-development evidence/);
 test(1,m=>m.people.find(p=>p.works.length).works.pop(),/reciprocal evidence mismatch/);
 test(2,a=>a.sourceCounts['Author list']++,/source count mismatch/);
 assert(report.records.find(r=>r.profileId==='ashad-alam')?.relationshipGroup==='international-collaboration','international relationship group coverage');
 assert(report.records.filter(r=>!r.profileId).every(r=>r.declaredRelationship===null&&r.relationshipGroup==='author-list-only'));
 assert(report.records.filter(r=>!r.hasLinkedWork).every(r=>r.evidence.length===0));
 assert(report.records.flatMap(r=>r.evidence).filter(e=>e.type!=='named-author').every(e=>e.authorPosition===null&&e.corresponding===null));
 assert.deepEqual(clone(build(clone(D),clone(M),clone(inventory),revision)),clone(report));
 console.log('PASS: revision, unknown group, author position, editorial lifecycle, innovation position, reciprocal evidence, source totals, international group coverage, author-only scope, unlinked scope, non-author positions and determinism');
}
fs.writeFileSync(path.join(root,'quality-artifacts/collaboration-relationship-classification.json'),JSON.stringify(report,null,2)+'\n');
console.log('COLLABORATION_CLASSIFICATION '+JSON.stringify({revision,summary:report.summary,groups:report.groups.map(g=>({id:g.id,people:g.people.length,withLinkedWork:g.withLinkedWork})),sourceCounts:report.sourceCounts,byWorkCategory:report.byWorkCategory}));
