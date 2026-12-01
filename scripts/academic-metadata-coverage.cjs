#!/usr/bin/env node
'use strict';
// Read-only coverage inventory. Narrative candidates are not confirmed dates.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),arr=x=>Array.isArray(x)?x:[],clone=x=>JSON.parse(JSON.stringify(x));
const ctx=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js'])new vm.Script(fs.readFileSync(path.join(root,f),'utf8'),{filename:f}).runInContext(ctx,{timeout:5000});
const W=ctx.window;
const months='january february march april may june july august september october november december'.split(' ');
function iso(value){const s=String(value||'').trim(),a=s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/),b=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);let y,m,d;if(a){y=+a[3];d=+a[1];m=months.findIndex(x=>x===a[2].toLowerCase()||x.slice(0,3)===a[2].toLowerCase());}else if(b){y=+b[1];m=+b[2]-1;d=+b[3];}else return null;if(y<1000||m<0||m>11||d<1||d>31)return null;const t=new Date(Date.UTC(y,m,d));return t.getUTCFullYear()===y&&t.getUTCMonth()===m&&t.getUTCDate()===d?t.toISOString().slice(0,10):null;}
const datePattern='(\\d{1,2}\\s+[A-Za-z]+\\s+\\d{4})';
const patterns={submittedDate:new RegExp('\\bsubmitted(?: on)?\\s+'+datePattern,'gi'),acceptedDate:new RegExp('\\baccepted(?: for publication)?(?: on)?\\s+'+datePattern,'gi'),publishedDate:new RegExp('\\bpublished(?: online)?(?: on)?\\s+'+datePattern,'gi'),productionDate:new RegExp('\\b(?:submitted for print and production on|in production from)\\s+'+datePattern,'gi')};
function inventory(D){
 const items=[];
 for(const x of arr(D.outputs)){
  const sources=[];for(const field of ['citation','highlight','summary'])if(typeof x[field]==='string')sources.push({path:'output:'+x.id+'.'+field,text:x[field]});
  for(const [i,u] of arr(D.latestUpdates).entries()){if(!String(u.href||'').endsWith('#output-'+x.id))continue;for(const f of ['title','detail'])if(typeof u[f]==='string')sources.push({path:'latestUpdates['+i+'].'+f,text:u[f]});}
  const fields={};
  for(const field of ['submittedDate','acceptedDate','publishedDate','statusUpdated','productionDate']){
   const candidates=new Map(),structured=iso(x[field]);if(patterns[field])for(const s of sources){for(const match of s.text.matchAll(patterns[field])){const value=iso(match[1]);if(!value)continue;if(!candidates.has(value))candidates.set(value,[]);candidates.get(value).push(s.path);}}
   const proposed=[...candidates].map(([date,sources])=>({date,sources:[...new Set(sources)]}));
   const conflict=structured?proposed.some(p=>p.date!==structured):proposed.length>1;
   fields[field]={state:conflict?'conflicting-local-dates':structured?'structured':x[field]?'invalid-structured-date':proposed.length?'narrative-candidate':'not-recorded',structured:structured||null,candidates:proposed};
  }
  items.push({id:x.id,bucket:x.bucket,fields});
 }
 const counts={};for(const x of items)for(const [field,v] of Object.entries(x.fields)){counts[field]??={};counts[field][v.state]=(counts[field][v.state]||0)+1;}
 return {items,counts,records:items.length,conflicts:items.flatMap(x=>Object.entries(x.fields).filter(([,v])=>v.state==='conflicting-local-dates'||v.state==='invalid-structured-date').map(([field,v])=>({id:x.id,field,state:v.state})))};
}
const D=W.MRA_V2,result=inventory(D);
if(process.argv.includes('--self-test')){
 const fake={outputs:[{id:'fixture',bucket:'accepted',highlight:'Accepted 2 September 2026; submitted for print and production on 30 November 2026.'}],latestUpdates:[{href:'publications.html#output-other',detail:'Published 1 December 2026'}]};
 const a=inventory(fake).items[0].fields;assert.equal(a.acceptedDate.state,'narrative-candidate');assert.equal(a.productionDate.candidates[0].date,'2026-11-30');assert.equal(a.submittedDate.state,'not-recorded');assert.equal(a.publishedDate.state,'not-recorded');
 fake.outputs[0].acceptedDate='3 September 2026';assert.equal(inventory(fake).items[0].fields.acceptedDate.state,'conflicting-local-dates');
 fake.outputs[0].acceptedDate='31 February 2026';assert.equal(inventory(fake).items[0].fields.acceptedDate.state,'invalid-structured-date');
 assert.deepEqual(inventory(clone(D)),result);console.log('PASS: narrative candidates, production/submission distinction, unrelated record exclusion, conflict detection and deterministic inventory');
}
const report={revision:process.env.AUDIT_REVISION||null,scope:'Local metadata coverage only; candidate dates need human source review; no dates inferred from publication years or issue labels',...result};
const dir=path.join(root,'quality-artifacts');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'academic-metadata-coverage.json'),JSON.stringify(report,null,2)+'\n');console.log('METADATA_COVERAGE '+JSON.stringify(report));
