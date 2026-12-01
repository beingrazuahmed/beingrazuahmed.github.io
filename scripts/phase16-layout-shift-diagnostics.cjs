#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'quality-artifacts'),revision=process.env.AUDIT_REVISION,baseline=process.env.PERFORMANCE_BASELINE,sourceRevision=process.env.BASELINE_AUDIT_REVISION;
assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),revision);
assert.equal(execFileSync('git',['diff','--name-only',baseline,revision,'--','*.html','*.js','*.css','*.json'],{encoding:'utf8'}).trim(),'','Diagnostic candidate must preserve source runtime');
const prior=JSON.parse(fs.readFileSync(path.join(root,'baseline-input','phase16-performance-baseline.json'),'utf8'));
assert.equal(prior.revision,sourceRevision);assert.equal(prior.baseline,baseline);assert.equal(prior.rows.length,252);assert.equal(prior.failures.length,0);assert.equal(prior.summary.filter(s=>s.complete).length,84);
const median=xs=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)];
function cls(es){let max=0,sum=0,start=-Infinity,last=-Infinity;for(const e of [...es].sort((a,b)=>a.time-b.time)){if(e.time-last>=1000||e.time-start>=5000){start=e.time;sum=0;}sum+=e.value;last=e.time;max=Math.max(max,sum);}return max;}
const affected=prior.summary.filter(s=>s.complete&&s.metrics.cls>.1);
function groups(rows){
 const map=new Map();
 for(const r of rows)for(const [i,e] of r.shifts.entries()){
  for(const selector of new Set((e.sources||[]).map(s=>s.selector||'(unavailable)'))){
   const k=r.route+'|'+r.profile+'|'+selector;
   if(!map.has(k))map.set(k,{route:r.route,profile:r.profile,selector,events:0,associatedShiftSum:0,runs:new Set(),times:[]});
   const s=map.get(k);s.events++;s.associatedShiftSum+=e.value;s.runs.add(r.rep);s.times.push(e.time);
  }
 }
 return [...map.values()].map(s=>({...s,runs:s.runs.size,medianEventTimeMs:median(s.times),times:undefined})).sort((a,b)=>b.associatedShiftSum-a.associatedShiftSum);
}
const attribution=groups(prior.rows.filter(r=>affected.some(s=>s.route===r.route&&s.profile===r.profile)));
const origin='http://127.0.0.1:8765',profiles=[['desktop',1440,900,false],['laptop',1366,768,false],['notebook',1280,720,false],['tablet-landscape',1024,768,true],['tablet-portrait',768,1024,true]];
const conditions=[{name:'control',block:[]},{name:'without-new-context',block:['/network-evidence-context.js']},{name:'without-network-transform',block:['/network-evidence-context.js','/collaboration-intelligence.js']}];
function instrument(){
 const p=window.__shiftTrace={shifts:[],events:[],frames:[],unsupported:[]},limit=120;
 const sel=n=>{if(!n||n.nodeType!==1)return null;const a=[];while(n&&n.nodeType===1&&a.length<5){if(n.id){a.unshift('#'+CSS.escape(n.id));break;}a.unshift(n.localName+[...n.classList].slice(0,2).map(c=>'.'+CSS.escape(c)).join(''));n=n.parentElement;}return a.join(' > ');};
 const rect=r=>r?{x:r.x,y:r.y,width:r.width,height:r.height}:null;
 try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)p.shifts.push({time:e.startTime,value:e.value,sources:[...(e.sources||[])].map(s=>({selector:sel(s.node),previous:rect(s.previousRect),current:rect(s.currentRect)}))});}).observe({type:'layout-shift',buffered:true});}catch{p.unsupported.push('layout-shift');}
 const event=(type,detail)=>{if(p.events.length<limit)p.events.push({time:performance.now(),type,detail});};
 document.addEventListener('DOMContentLoaded',()=>event('DOMContentLoaded',''),{once:true});
 window.addEventListener('load',()=>event('load',''),{once:true});
 new MutationObserver(list=>{
  const interesting=list.filter(m=>{const n=m.target;return n.nodeType===1&&(n.matches('main,#page-content,.network-section,.network-group,.network-person-card,.network-person-body,.hero,.network-chapter-nav')||n.closest('.network-group-head,.network-editorial-hero,.network-primary-supervisor'));});
  if(interesting.length)event('mutation',{count:interesting.length,targets:[...new Set(interesting.map(m=>sel(m.target)))].slice(0,12),types:[...new Set(interesting.map(m=>m.type))]});
 }).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','id','width','height']});
 let previous='',count=0;
 function frame(){
  const nodes=['#site-header','main','.hero','.network-section','.network-group','.network-person-card','.network-chapter-nav','.network-primary-supervisor'].map(s=>{const n=document.querySelector(s);return n?{selector:s,rect:rect(n.getBoundingClientRect())}:null;}).filter(Boolean);
  const key=JSON.stringify(nodes);if(key!==previous&&p.frames.length<limit){p.frames.push({time:performance.now(),nodes});previous=key;}
  if(++count<180)requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
const rows=[],failures=[];
async function measure(b,screen,condition,rep){
 const [profile,width,height,touch]=screen,c=await b.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,reducedMotion:'reduce',colorScheme:'light',serviceWorkers:'block'}),blocked=[],errors=[],httpFailures=[];
 try{
  await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(condition.block.includes(u.pathname)){blocked.push(u.pathname);return r.abort();}return r.continue();});
  const p=await c.newPage();await p.addInitScript(instrument);p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)httpFailures.push({path:new URL(r.url()).pathname,status:r.status()});});
  const response=await p.goto(origin+'/network.html',{waitUntil:'load',timeout:25000});assert.equal(response.status(),200);
  await p.waitForFunction(()=>!document.querySelector('link[data-mra-full-css][data-mra-href]')||window.__MRA_FULL_STYLES_READY__===true,null,{timeout:15000});
  await p.waitForTimeout(1500);
  const data=await p.evaluate(()=>({trace:window.__shiftTrace,profileCount:document.querySelectorAll('.network-person-card').length,hasSupervisor:!!document.querySelector('.network-primary-supervisor'),hasChapterNav:!!document.querySelector('.network-chapter-nav'),contextReady:!!document.querySelector('.network-chapter-nav[data-context-ready="true"]'),textLength:document.querySelector('main')?.innerText.length||0,viewport:document.documentElement.clientWidth,resources:performance.getEntriesByType('resource').filter(e=>/collaboration-intelligence|network-evidence-context|v2-app|v2\.css|v2-extra/.test(e.name)).map(e=>({path:new URL(e.name).pathname,start:e.startTime,end:e.responseEnd}))}));
  assert.equal(data.viewport,width);assert(data.textLength>0&&data.profileCount>0,'Missing network profiles');assert.deepEqual(data.trace.unsupported,[]);assert.deepEqual(errors,[]);assert.deepEqual(httpFailures,[]);
  assert.deepEqual([...new Set(blocked)].sort(),[...condition.block].sort(),'Diagnostic interception mismatch');
  if(condition.name==='control')assert(data.contextReady&&data.hasSupervisor&&data.hasChapterNav,'Control did not fully render');
  if(condition.name==='without-new-context')assert(!data.contextReady&&data.hasSupervisor&&data.hasChapterNav,'Context isolation failed');
  if(condition.name==='without-network-transform')assert(!data.hasChapterNav&&!data.hasSupervisor,'Transformation isolation failed');
  const result={profile,condition:condition.name,rep,cls:cls(data.trace.shifts),summedShifts:data.trace.shifts.reduce((s,e)=>s+e.value,0),blocked,...data};return result;
 }finally{await c.close();}
}
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch();try{
 for(let rep=1;rep<=3;rep++)for(const screen of (rep%2?profiles:[...profiles].reverse()))for(const condition of [...conditions.slice((rep-1)%3),...conditions.slice(0,(rep-1)%3)])try{rows.push(await measure(b,screen,condition,rep));}catch(e){failures.push({profile:screen[0],condition:condition.name,rep,error:e.message});}
 }finally{await b.close();
 const summary=profiles.map(([profile])=>{const result={profile};for(const c of conditions){const r=rows.filter(s=>s.profile===profile&&s.condition===c.name);result[c.name]=r.length===3?{medianCLS:median(r.map(s=>s.cls)),values:r.map(s=>s.cls),profileCounts:r.map(s=>s.profileCount)}:null;}return result;});
 const report={revision,baseline,sourceRevision,sourceRun:46771176306,scope:'Observed shifted elements are not necessarily causal. Each event may be associated with several sources; associated sums are nonadditive. Blocking scripts is a diagnostic intervention that changes UI and is not a proposed production fix. Trace instrumentation can affect timing. Local cold-context tests, not field data.',affected,attribution,summary,expectedSamples:45,rows,failures};
 fs.writeFileSync(path.join(out,'phase16-layout-shift-diagnostics.json'),JSON.stringify(report,null,2)+'\n');
 console.log('PHASE16_LAYOUT_DIAGNOSTICS '+JSON.stringify({revision,baseline,sourceRevision,expectedSamples:45,validSamples:rows.length,topObservedSources:attribution.slice(0,20),summary,failures}));
 if(failures.length||rows.length!==45)process.exitCode=1;
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
