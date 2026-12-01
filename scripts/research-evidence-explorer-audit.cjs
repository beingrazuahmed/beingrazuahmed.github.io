#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),clone=x=>JSON.parse(JSON.stringify(x));
const ctx=vm.createContext({window:{}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','research-evidence-explorer.js'])new vm.Script(read(f),{filename:f}).runInContext(ctx,{timeout:5000});
const D=ctx.window.MRA_V2,T=JSON.parse(read('research-taxonomy.json')),api=ctx.window.MRA_RESEARCH_EVIDENCE,expected=JSON.parse(read('quality-artifacts/public-research-evidence.json'));
assert.equal(expected.revision,process.env.AUDIT_REVISION);
const rows=clone(api.model(D,T));assert.deepEqual(rows,expected.records,'Runtime model differs from verified public contract');
for(const g of expected.domains)assert.deepEqual(clone(api.filter(rows,{domain:g.id})).map(r=>r.id),g.outputIds);
for(const g of expected.methods)assert.deepEqual(clone(api.filter(rows,{method:g.id})).map(r=>r.id),g.outputIds);
for(const [k,v] of Object.entries(expected.totals))assert.equal(api.filter(rows,{status:k}).length,v);
assert.equal(api.filter(rows,{query:'no-matching-record-fixture'}).length,0);
assert.equal(api.filter(rows,{domain:'food-computing',status:'publishedDataset'}).length,1);
const broken=clone(T);broken.records.pop();assert.throws(()=>api.model(D,broken),/coverage mismatch/);
const bad=clone(T);bad.records[0].methods[0].evidence[0].term='nonexistent fixture';assert.throws(()=>api.model(D,bad),/method evidence/);
const html=read('research.html');for(const asset of ['research-evidence-explorer.js','research-evidence-explorer.css']){assert(html.includes(asset+'?v='));for(const file of fs.readdirSync(root).filter(f=>f.endsWith('.html')&&f!=='research.html'))assert(!read(file).includes(asset),'route isolation: '+file);}
console.log('PASS: exact public contract parity, domain/method/status/search/combined filters, missing/invalid taxonomy and research-only delivery');
