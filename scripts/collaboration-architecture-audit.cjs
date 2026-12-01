#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),arr=x=>Array.isArray(x)?x:[],clone=x=>JSON.parse(JSON.stringify(x));
const ctx=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','collaboration-intelligence.js'])new vm.Script(read(f),{filename:f}).runInContext(ctx,{timeout:5000});
const D=ctx.window.MRA_V2,C=ctx.window.MRA_COLLABORATION,owner=C.key('Md. Razu Ahmed'),revision=process.env.AUDIT_REVISION;
assert.equal(revision,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());
function inspect(D,M){
 const findings=[],checks={},check=(code,ok,ref,level='error')=>{checks[code]=(checks[code]||0)+1;if(!ok)findings.push({code,ref,level});};
 const profiles=arr(D.people).filter(p=>p.id!=='rezwan-babu'&&C.key(p.name)!=='rezwan-babu'),people=new Map(M.people.map(p=>[p.id,p])),works=new Map(M.works.map(w=>[w.id,w]));
 const outputs=new Map(arr(D.outputs).map(x=>[x.id,x])),categories=Object.keys(M.labels),byCategory={},sourceCounts={},ownerAbsent=[],unlinkedProfiles=[],authorOnlyProfiles=[];
 const route=(s,ref)=>{const f=String(s||'').split(/[?#]/)[0],p=path.resolve(root,f);check('local-route',!!f&&p.startsWith(root+path.sep)&&fs.existsSync(p),ref);};
 check('unique-person-id',people.size===M.people.length,'people');check('unique-work-id',works.size===M.works.length,'works');check('owner-excluded',!people.has(owner),'portfolio owner');
 check('unique-profile-keys',new Set(profiles.map(p=>C.key(p.name))).size===profiles.length,'canonical profiles');
 for(const p of profiles){const m=people.get(C.key(p.name));check('profile-coverage',!!m,p.id);if(m){check('profile-identity',m.name===p.name&&m.profilePage===(p.profilePage||'')&&m.affiliation===(p.affiliation||''),p.id);if(m.profilePage)route(m.profilePage,p.id);}}
 for(const p of M.people){
  check('person-key',p.id===C.key(p.name),p.id);check('unique-person-works',new Set(p.works).size===p.works.length,p.id);
  for(const id of p.works)check('reverse-edge',works.get(id)?.participants.some(e=>e.id===p.id),p.id+'/'+id);
  if(p.profilePage&&!p.works.length)unlinkedProfiles.push(p.id);
  if(!p.profilePage)authorOnlyProfiles.push(p.id);
 }
 for(const w of M.works){
  check('category',categories.includes(w.category),w.id);route(w.href,w.id);byCategory[w.category]??={records:0,namedAuthorLists:0,edges:0,authorEdges:0,publicProfileEdges:0,innovationEdges:0};const g=byCategory[w.category];g.records++;if(w.complete)g.namedAuthorLists++;
  check('author-list-flag',w.complete===(w.authors.length>0),w.id);
  check('unique-edges',new Set(w.participants.map(e=>e.id)).size===w.participants.length,w.id);
  if(w.authors.length&&!w.authors.some(a=>C.key(a.name)===owner)){ownerAbsent.push(w.id);check('owner-author-list',false,w.id,'review');}
  for(const [i,a] of w.authors.entries()){
   check('author-order',a.position===i+1,w.id+'/'+a.name);
   if(C.key(a.name)!==owner)check('author-edge',w.participants.some(e=>e.id===C.key(a.name)&&e.source==='Author list'&&e.position===a.position),w.id+'/'+a.name);
  }
  for(const e of w.participants){
   g.edges++;sourceCounts[e.source]=(sourceCounts[e.source]||0)+1;
   check('forward-edge',people.get(e.id)?.works.includes(w.id),w.id+'/'+e.id);
   if(e.source==='Author list'){g.authorEdges++;const a=w.authors[e.position-1];check('edge-author-provenance',!!a&&C.key(a.name)===e.id&&a.corresponding===e.corresponding,w.id+'/'+e.id);}
   else if(e.source==='Public shared-work profile'){g.publicProfileEdges++;const p=profiles.find(x=>C.key(x.name)===e.id);check('profile-edge-provenance',w.category==='editorial'&&!w.complete&&e.position===null&&arr(p?.sharedEditorial).some(s=>C.key(s.title)===C.key(w.title)),w.id+'/'+e.id);}
   else if(e.source==='Documented co-development'){g.innovationEdges++;check('innovation-edge-provenance',w.category==='innovation'&&e.position===null&&w.id==='bazarbondhu-ai'&&e.id===C.key('Muhammad Ziaul Haque')&&arr(D.leadership).some(x=>x.id==='socionova'),w.id+'/'+e.id);}
   else check('known-edge-source',false,w.id+'/'+e.id);
  }
  if(outputs.has(w.id)){const x=outputs.get(w.id),cat=x.outputKind==='dataset'||x.type==='Dataset'?'dataset':x.bucket==='published'?'published':x.bucket==='accepted'?'accepted':'editorial';check('output-status',w.category===cat&&w.status===x.status&&w.title===x.title,w.id);}
 }
 for(const x of outputs.values())check('canonical-output-coverage',works.has(x.id),x.id);
 const coauthors=M.people.filter(p=>M.works.some(w=>['published','accepted','dataset','editorial','conference','upcoming'].includes(w.category)&&w.participants.some(e=>e.id===p.id&&e.source==='Author list'))).length;
 for(const [k,v] of Object.entries({people:M.people.length,works:M.works.length,profiles:M.people.filter(p=>p.profilePage).length,coauthors}))check('summary-count',M.summary[k]===v,k);
 const declaredAffiliations=new Set(M.people.flatMap(p=>p.affiliation?[p.affiliation]:[])),publicationAffiliations=new Set(M.people.flatMap(p=>p.publicationAffiliations));
 return {revision,scope:'Local evidence inventory, not a measure of contribution, expertise, personal closeness or institutional partnership. Named lists may be incomplete; absence is not evidence of no relationship.',summary:M.summary,byCategory,sourceCounts,affiliationCoverage:{profileLabels:declaredAffiliations.size,publicationLabels:publicationAffiliations.size},gaps:{ownerAbsent,unlinkedProfiles,authorOnlyProfiles},checks,checksExecuted:Object.values(checks).reduce((a,b)=>a+b,0),findings,errors:findings.filter(x=>x.level==='error').length,reviewItems:findings.filter(x=>x.level==='review').length};
}
const M=C.build(D),report=inspect(D,M);
if(process.argv.includes('--self-test')){
 const test=(mutate,code)=>{const m=clone(M);mutate(m);assert(inspect(D,m).findings.some(x=>x.code===code),code);};
 test(m=>m.people.push(clone(m.people[0])),'unique-person-id');
 test(m=>m.works.push(clone(m.works[0])),'unique-work-id');
 test(m=>m.works.find(w=>w.participants.length).participants[0].id='missing-fixture','forward-edge');
 test(m=>{const e=m.works.flatMap(w=>w.participants).find(e=>e.source==='Author list');e.position=999;},'edge-author-provenance');
 test(m=>m.works.find(w=>w.id===D.outputs[0].id).status='isolated drift','output-status');
 test(m=>m.summary.works++,'summary-count');
 assert.deepEqual(clone(inspect(clone(D),clone(M))),clone(report));console.log('PASS: duplicate identities, orphan edge, author position, lifecycle drift, summary drift and deterministic report');
}
const out=path.join(root,'quality-artifacts');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'collaboration-architecture.json'),JSON.stringify(report,null,2)+'\n');console.log('COLLABORATION_ARCHITECTURE '+JSON.stringify(report));if(report.errors)process.exitCode=1;
