#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),ctx=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','annual-report-data.js'])new vm.Script(fs.readFileSync(path.join(root,f),'utf8'),{filename:f}).runInContext(ctx,{timeout:5000});
const D=ctx.window.MRA_V2,r=ctx.window.MRA_ANNUAL_REPORT.build(D),date='3 December 2026';
assert.equal(r.date,date,'The December 3 edition must use the verified December 3 public snapshot');
const metric=(label,value,source)=>{const x=D.impactMetrics.find(a=>a.label===label);assert(x&&x.value===value&&x.source===source&&x.date===date,'Missing verified snapshot: '+label);return x;};
const score=metric('Research Interest Score',15.9,'ResearchGate');
const usage=metric('Usage',1269,'Mendeley Data'),downloads=metric('Downloads',884,'Mendeley Data'),views=metric('Views',385,'Mendeley Data');
assert.equal(usage.value,downloads.value+views.value);
assert.equal(r.metrics.find(([n])=>n==='Completed review assignments')[1],58);
r.snapshotSourceRevision='25a7e2be9a6f91ceeee811f9ec68508f3e7366ea';
r.scope='Year-to-date academic activity through 3 December 2026 based on documented public records. Year-specific activity and all-years totals are shown separately. This is not the final 2026 report.';
r.impactSnapshot={researchGate:score,dataset:{name:'PUST Cafeteria Food Image Dataset',usage,downloads,views,reportingSource:'PlumX Metrics, reporting Mendeley Data activity',doi:'10.17632/fn6yhzjz83.2'}};
r.groups.splice(1,0,{title:'Research impact snapshot',note:'Recorded 3 December 2026. ResearchGate’s interest score is not a citation count. Usage counts are dataset-level events, not unique readers.',rows:[
 {title:'ResearchGate Research Interest Score',detail:'15.9 as of 3 December 2026, up from 15.7 in the earlier December snapshot.',href:'https://beingrazuahmed.github.io/dashboard-live.html'},
 {title:'PUST Cafeteria Food Image Dataset',detail:'1,269 total usage: 884 downloads and 385 views. PlumX reports these figures from Mendeley Data.',href:'https://doi.org/10.17632/fn6yhzjz83.2'}
]});
r.groups.find(g=>g.title==='Research visibility & open science').rows.push({
 title:'Scientific figures and statistical demonstrations',detail:'The portfolio now provides a published-results chart with a data table and SVG/CSV downloads, plus an optional 3D statistics example with a 2D alternative.',href:'https://beingrazuahmed.github.io/scientific-figures/'
});
process.stdout.write(JSON.stringify(r));
