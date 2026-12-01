#!/usr/bin/env node
'use strict';
// Validate curated, source-linked classification; no runtime dependency or network.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),arr=x=>Array.isArray(x)?x:[],clone=x=>JSON.parse(JSON.stringify(x)),norm=x=>String(x||'').normalize('NFKC').trim().toLowerCase();
const ctx=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js'])new vm.Script(read(f),{filename:f}).runInContext(ctx,{timeout:5000});
const D=ctx.window.MRA_V2,T=JSON.parse(read('research-taxonomy.json'));
function classify(D,T){
 const checks={},findings=[],rows=[],seen=new Set(),outputs=arr(D.outputs),byId=new Map(outputs.map(x=>[x.id,x]));
 const check=(code,ok,ref)=>{checks[code]=(checks[code]||0)+1;if(!ok)findings.push({code,ref});};
 const supported=(x,e)=>!!e&&['title','tags','summary','highlight','annotationFormats'].includes(e.field)&&!!norm(e.term)&&(Array.isArray(x[e.field])?x[e.field].some(v=>norm(v)===norm(e.term)):norm(x[e.field]).includes(norm(e.term)));
 for(const r of arr(T.records)){
  check('unique-classification',!!r.id&&!seen.has(r.id),r.id);seen.add(r.id);
  const x=byId.get(r.id);check('canonical-output',!!x,r.id);if(!x)continue;
  check('known-domain',Object.hasOwn(T.domains,r.domain),r.id);check('domain-evidence',supported(x,r.domainEvidence),r.id);
  check('method-coverage',arr(r.methods).length>0,r.id);const methodIds=new Set(),isDataset=x.outputKind==='dataset'||x.type==='Dataset';
  for(const m of arr(r.methods)){
   check('known-method-family',Object.hasOwn(T.families,m.family),r.id+'/'+m.family);
   check('unique-method-family',!methodIds.has(m.family),r.id+'/'+m.family);methodIds.add(m.family);
   check('method-role',['investigated-method','data-method'].includes(m.role)&&(!isDataset||m.role==='data-method'),r.id+'/'+m.family);
   check('method-evidence-present',arr(m.evidence).length>0,r.id+'/'+m.family);
   for(const e of arr(m.evidence))check('method-evidence',supported(x,e),r.id+'/'+m.family+'/'+e.term);
  }
  const kind=isDataset?'dataset':'article';
  rows.push({id:x.id,title:x.title,kind,bucket:x.bucket,status:x.status,domain:r.domain,domainLabel:T.domains[r.domain],methods:r.methods.map(m=>({...m,label:T.families[m.family]})),domainEvidence:r.domainEvidence,href:'publications.html#output-'+x.id,methodExplorerRecords:arr(D.research?.methodExplorer).filter(m=>m.output===x.id).map(m=>m.id)});
 }
 for(const x of outputs)check('output-classified',seen.has(x.id),x.id);
 const buckets={};for(const r of rows){const b=r.kind==='dataset'?'dataset':r.bucket;const g=buckets[b]??={};g[r.domain]=(g[r.domain]||0)+1;}
 const summary={outputs:outputs.length,classified:rows.length,domains:new Set(rows.map(x=>x.domain)).size,methodFamilies:new Set(rows.flatMap(x=>x.methods.map(m=>m.family))).size,methodAssignments:rows.reduce((n,x)=>n+x.methods.length,0),byStatusAndDomain:buckets};
 return {summary,rows,checks,checksExecuted:Object.values(checks).reduce((n,v)=>n+v,0),findings,errors:findings.length};
}
const result=classify(D,T);
if(process.argv.includes('--self-test')){
 const test=(mutate,code)=>{const t=clone(T);mutate(t);assert(classify(D,t).findings.some(x=>x.code===code),code);};
 test(t=>t.records[0].id='missing-fixture','canonical-output');
 test(t=>t.records.pop(),'output-classified');
 test(t=>t.records.push(clone(t.records[0])),'unique-classification');
 test(t=>t.records[0].methods[0].evidence[0].term='unsupported-fixture','method-evidence');
 test(t=>t.records[0].domain='unknown-fixture','known-domain');
 test(t=>t.records[0].methods[0].family='unknown-fixture','known-method-family');
 test(t=>t.records.find(r=>r.id==='pust-cafeteria-dataset').methods[0].role='investigated-method','method-role');
 assert.deepEqual(clone(classify(clone(D),clone(T))),clone(result));
 console.log('PASS: orphan, missing, duplicate, unsupported evidence, unknown domain/family, dataset role and deterministic classification fixtures');
}
const report={revision:process.env.AUDIT_REVISION||null,scope:T.scope,...result};const dir=path.join(root,'quality-artifacts');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'research-taxonomy-audit.json'),JSON.stringify(report,null,2)+'\n');console.log('RESEARCH_TAXONOMY '+JSON.stringify(report));if(report.errors)process.exitCode=1;
