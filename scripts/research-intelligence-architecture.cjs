#!/usr/bin/env node
'use strict';
// Architecture inventory only; no public runtime, network, or canonical writes.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),arr=x=>Array.isArray(x)?x:[],clone=x=>JSON.parse(JSON.stringify(x));
const ctx=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','research-intelligence.js','collaboration-intelligence.js','scholarly-service-intelligence.js','annual-report-data.js'])new vm.Script(read(f),{filename:f}).runInContext(ctx,{timeout:5000});
const W=ctx.window;
function inventory(D,records,timeline,citations){
 const outputs=arr(D.outputs),byId=new Map(outputs.map(x=>[x.id,x])),r=D.research||{},methods=arr(r.methodExplorer),resources=arr(r.openResources),findings=[],checks={};
 const check=(code,ok,detail,level='error')=>{checks[code]=(checks[code]||0)+1;if(!ok)findings.push({code,detail,level});};
 function unique(rows,label){const seen=new Set();for(const x of rows){check(label,!!x.id&&!seen.has(x.id),String(x.id));seen.add(x.id);}}
 unique(outputs,'output-id');unique(methods,'method-id');unique(resources,'resource-id');
 const route=(href,ref)=>{const s=String(href||'');if(/^https:\/\//i.test(s))return;const file=s.split(/[?#]/)[0];const local=path.resolve(root,file);check('local-route',!!file&&local.startsWith(root+path.sep)&&fs.existsSync(local),ref);};
 for(const x of methods){check('method-output',byId.has(x.output),x.id);check('method-description',!!x.title&&!!x.group&&!!x.detail&&arr(x.tags).length>0,x.id);route(x.href,x.id);}
 for(const x of resources){if(x.output)check('resource-output',byId.has(x.output),x.id);else check('standalone-resource-kind',x.kind==='Demonstration',x.id,'review');check('resource-scope',!!x.scope&&!!x.kind&&arr(x.links).length>0,x.id);for(const l of arr(x.links))route(l.url,x.id);}
 const counts={outputs:outputs.length,methods:methods.length,methodFamilies:new Set(methods.map(x=>x.group)).size,openResources:resources.length,researchInterests:arr(r.methods).length,applicationInterests:arr(r.applications).length,declaredEvolutionStages:arr(r.evolution).length,ongoingProjects:arr(D.ongoing).length,indexRecords:records.length,timelineRecords:timeline.length,citationRecords:citations.length};
 const coverage=outputs.map(x=>{
  const m=methods.filter(y=>y.output===x.id),o=resources.filter(y=>y.output===x.id),href='publications.html#output-'+x.id;
  const indexed=records.filter(y=>y.type==='Research output'&&y.href===href);
  check('output-search-coverage',indexed.length===1,x.id);
  if(indexed.length===1)check('output-search-status',indexed[0].status===x.status,x.id);
  const inTimeline=timeline.filter(y=>y.category==='Research outputs'&&y.href===href);
  check('timeline-scope',inTimeline.length===((x.bucket==='published'||x.bucket==='accepted')?1:0),x.id);
  check('citation-scope',citations.some(y=>y.id===x.id)===(x.bucket==='published'&&!!x.citationAPA&&!!x.citationIEEE),x.id);
  return {id:x.id,title:x.title,bucket:x.bucket,status:x.status,tags:arr(x.tags),methodRecords:m.map(y=>y.id),openResourceRecords:o.map(y=>y.id),inTimeline:inTimeline.length>0,searchIndexed:indexed.length===1};
 });
 for(const x of methods){const hit=records.filter(y=>y.type==='Research method'&&y.title===x.title&&y.href===x.href);check('method-search-coverage',hit.length===1,x.id);if(hit.length===1&&byId.has(x.output))check('method-search-status',hit[0].status===byId.get(x.output).status,x.id);}
 const grouped={};for(const x of coverage){const g=grouped[x.bucket]??={outputs:0,methodLinked:0,resourceLinked:0};g.outputs++;if(x.methodRecords.length)g.methodLinked++;if(x.openResourceRecords.length)g.resourceLinked++;}
 return {counts,coverage,grouped,checks,checksExecuted:Object.values(checks).reduce((n,v)=>n+v,0),findings,errors:findings.filter(x=>x.level==='error').length,reviewItems:findings.filter(x=>x.level==='review').length,gaps:{withoutMethodRecord:coverage.filter(x=>!x.methodRecords.length).map(x=>x.id),withoutOpenResourceRecord:coverage.filter(x=>!x.openResourceRecords.length).map(x=>x.id),ongoingScope:'Preparation records are separate from formal outputs; no completed research is inferred.',interestsScope:'Declared interests are not evidence of demonstrated methods or measured expertise.'}};
}
const D=W.MRA_V2,I=W.MRA_INTELLIGENCE,records=I.records(),timeline=I.timeline(),citations=I.citations(),result=inventory(D,records,timeline,citations);
if(process.argv.includes('--self-test')){
 const a=clone(D);a.research.methodExplorer[0].output='isolated-missing-output';assert(inventory(a,records,timeline,citations).findings.some(x=>x.code==='method-output'));
 const b=clone(D);b.research.methodExplorer.push(clone(b.research.methodExplorer[0]));assert(inventory(b,records,timeline,citations).findings.some(x=>x.code==='method-id'));
 const c=clone(records),hit=c.find(x=>x.type==='Research output');hit.status='Isolated incorrect status';assert(inventory(D,c,timeline,citations).findings.some(x=>x.code==='output-search-status'));
 const editorial=D.outputs.find(x=>x.bucket==='under-review');assert(editorial);assert(inventory(D,records,timeline,[...citations,editorial]).findings.some(x=>x.code==='citation-scope'));
 // Normalize both reports to the JSON artifact's own realm before strict comparison.
 assert.deepEqual(clone(inventory(clone(D),clone(records),clone(timeline),clone(citations))),clone(result));console.log('PASS: orphan method, duplicate method, search status drift, editorial citation inclusion and deterministic inventory');
}
const report={revision:process.env.AUDIT_REVISION||null,scope:'Existing local research intelligence coverage; no external verification or inferred proficiency',...result};const dir=path.join(root,'quality-artifacts');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'research-intelligence-architecture.json'),JSON.stringify(report,null,2)+'\n');console.log('RESEARCH_ARCHITECTURE '+JSON.stringify(report));if(report.errors)process.exitCode=1;
