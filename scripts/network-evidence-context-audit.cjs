#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),load=f=>JSON.parse(read('quality-artifacts/'+f)),clone=x=>JSON.parse(JSON.stringify(x));
const ctx=vm.createContext({window:{}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','collaboration-intelligence.js','network-evidence-context.js'])new vm.Script(read(f),{filename:f}).runInContext(ctx,{timeout:5000});
const {MRA_V2:D,MRA_COLLABORATION:C,MRA_NETWORK_CONTEXT:N}=ctx.window,T=JSON.parse(read('research-taxonomy.json')),m=clone(N.build(D,C,T)),timeline=load('collaboration-timeline.json'),institutions=load('institutional-relationship-map.json'),research=load('collaborative-research-intelligence.json');
for(const r of [timeline,institutions,research])assert.equal(r.revision,process.env.AUDIT_REVISION);
const sort=(xs)=>xs.map(x=>JSON.stringify(x)).sort();
assert.deepEqual(sort(m.milestones.map(e=>[e.id,e.dateLabel])),sort(timeline.milestones.map(e=>[e.id,e.dateLabel])));
assert.deepEqual(sort(m.affiliations.map(a=>[a.personId,a.workId,a.label,a.affiliationIndex])),sort(institutions.workRecords.map(a=>[a.personId,a.workId,a.label,a.affiliationIndex])));
for(const p of m.people){const r=research.people.find(x=>x.id===p.id),t=timeline.people.find(x=>x.id===p.id);assert(r&&t);assert.deepEqual([...p.workIds].sort(),r.links.map(e=>e.workId).sort());assert.deepEqual(p.milestones.map(e=>e.id).sort(),[...t.milestoneIds].sort());assert.deepEqual([...p.undatedWorkIds].sort(),[...t.undatedWorkIds].sort());}
assert.equal(m.people.length,research.summary.people);
const bad=clone(T);bad.records.pop();assert.throws(()=>N.build(D,C,bad),/coverage mismatch/);
const groups=[...new Set(D.people.filter(p=>p.id!=='rezwan-babu').map(p=>p.group))];assert(groups.every(g=>Object.hasOwn(N.chapters,g)),'missing chapter');
for(const f of fs.readdirSync(root).filter(f=>f.endsWith('.html')))assert.equal(read(f).includes('network-evidence-context.js'),f==='network.html');
console.log('PASS: runtime model parity, date and affiliation evidence, chapter coverage, fail-closed taxonomy, network-only assets');
