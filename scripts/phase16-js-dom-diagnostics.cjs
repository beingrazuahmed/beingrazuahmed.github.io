#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const revision=process.env.GITHUB_SHA,baseline=process.env.PHASE16_BASELINE,suite=process.env.PHASE16_SUITE,origin='http://127.0.0.1:8766',out='quality-artifacts';
assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),revision);
function assertUnchangedRuntime(diff){assert.equal(diff.trim(),'','Audit must preserve runtime');}
assertUnchangedRuntime(execFileSync('git',['diff','--name-only',baseline,revision,'--','*.html','*.js','*.css'],{encoding:'utf8'}));
// Positive and negative fixtures guard the source-integrity assertion itself.
assert.doesNotThrow(()=>assertUnchangedRuntime(''));
assert.doesNotThrow(()=>assertUnchangedRuntime(' \n'));
assert.throws(()=>assertUnchangedRuntime('index.html\n'),{code:'ERR_ASSERTION'});
if(process.argv.includes('--check-guard')){console.log('PASS: exact revision, unchanged runtime, clean and modified diff fixtures');process.exit(0);}
const screens=[['desktop',1440,900,false],['laptop',1366,768,false],['notebook',1280,720,false],['tablet-landscape',1024,768,true],['tablet-portrait',768,1024,true],['mobile',390,844,true],['narrow',320,640,true]];
const core=['index.html','publications.html','dashboard-live.html'],routes=[...core,'network.html','search.html','cv.html','research.html','ask-razu.html'];
const styles=['/v2.benchmark.optimized.css','/v2-extra.benchmark.optimized.css'];
fs.mkdirSync(out,{recursive:true});
const median=a=>{const b=[...a].sort((x,y)=>x-y);return b[Math.floor(b.length/2)];};
const localPath=url=>{try{const u=new URL(url);return u.origin===origin?u.pathname:null;}catch{return null;}};
async function measure(browser,screen,route,scale,mode,diagnostic=false){
 const [profile,width,height,touch]=screen;
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:touch?2:1,isMobile:touch,hasTouch:touch,colorScheme:mode,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await context.addInitScript(s=>{try{localStorage.setItem('mra-text-scale',String(s));}catch{};const t=window.__phase16Trace={longTasks:[],lcp:[],paint:[]};for(const [type,key] of [['longtask','longTasks'],['largest-contentful-paint','lcp'],['paint','paint']]){if(!PerformanceObserver.supportedEntryTypes.includes(type))continue;new PerformanceObserver(l=>l.getEntries().forEach(e=>t[key].push({name:e.name,time:e.startTime,duration:e.duration}))).observe({type,buffered:true});}},scale);
  const p=await context.newPage(),errors=[],http=[],failed=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(localPath(r.url())&&r.status()>=400)http.push({path:localPath(r.url()),status:r.status()});});p.on('requestfailed',r=>{if(localPath(r.url()))failed.push({path:localPath(r.url()),error:r.failure()?.errorText});});
  const cdp=await context.newCDPSession(p);await cdp.send('Performance.enable');
  if(diagnostic){await p.coverage.startJSCoverage({resetOnNavigation:false,reportAnonymousScripts:false});await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1000});await cdp.send('Profiler.start');}
  const response=await p.goto(origin+'/'+route,{waitUntil:'load',timeout:30000});assert.equal(response.status(),200);
  await p.waitForFunction(()=>document.querySelector('main')?.innerText.trim().length>0&&(!document.querySelector('link[data-mra-full-css][data-mra-href]')||window.__MRA_FULL_STYLES_READY__===true)&&(!document.querySelector('#site-footer')||document.querySelector('#site-footer .footer')),null,{timeout:20000});
  if(route==='index.html')await p.waitForFunction(()=>{const e=document.querySelector('#homeHero .hero-impact');return e&&!e.hasAttribute('aria-hidden')&&e.children.length>0;},null,{timeout:15000});
  await p.waitForTimeout(500);
  const metrics=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
  const data=await p.evaluate(()=>{const root=document.documentElement,main=document.querySelector('main'),nav=performance.getEntriesByType('navigation')[0],trace=window.__phase16Trace;let maxDepth=0;const stack=[[document.body,1]];while(stack.length){const [e,d]=stack.pop();maxDepth=Math.max(maxDepth,d);for(const ch of e.children)stack.push([ch,d+1]);}
   return {heading:main.querySelector('h1')?.innerText.trim()||null,mainTextLength:main.innerText.trim().length,viewport:root.clientWidth,overflow:Math.max(0,root.scrollWidth-root.clientWidth),scale:root.dataset.textScale||null,mode:root.dataset.mode||null,domElements:document.querySelectorAll('*').length,mainElements:main.querySelectorAll('*').length,maxDepth,links:main.querySelectorAll('a[href]').length,scriptTags:document.scripts.length,nav:{dcl:nav.domContentLoadedEventEnd,load:nav.loadEventEnd},trace,styleReady:window.__MRA_FULL_STYLES_READY__===true,activeStyles:[...document.querySelectorAll('link[data-mra-full-css],link[data-mra-mobile-css]')].filter(l=>l.media==='all'&&l.dataset.loaded==='1').map(l=>new URL(l.href).pathname).sort(),resources:performance.getEntriesByType('resource').filter(e=>new URL(e.name).origin===location.origin).map(e=>({path:new URL(e.name).pathname,initiator:e.initiatorType,transfer:e.transferSize,encoded:e.encodedBodySize,decoded:e.decodedBodySize,start:e.startTime,duration:e.duration}))};});
  assert.deepEqual(errors,[],'Page errors');assert.deepEqual(http,[],'Local HTTP errors');assert.deepEqual(failed,[],'Local failed requests');
  const values=Object.fromEntries(['ScriptDuration','TaskDuration','LayoutDuration','RecalcStyleDuration','JSHeapUsedSize','Nodes','JSEventListeners','LayoutCount','RecalcStyleCount'].map(k=>[k,Number.isFinite(metrics[k])?metrics[k]:null]));assert(Number.isFinite(values.ScriptDuration)&&Number.isFinite(values.TaskDuration)&&data.mainTextLength>0,'Required measurements missing');
  const transfers=styles.map(path=>({path,entries:data.resources.filter(e=>e.path===path),positiveTransfers:data.resources.filter(e=>e.path===path&&e.transfer>0).length}));
  let profileData=null;
  if(diagnostic){const {profile:cpu}=await cdp.send('Profiler.stop');const coverage=await p.coverage.stopJSCoverage();const nodes=new Map(cpu.nodes.map(n=>[n.id,n])),byUrl={};let sampledMicros=0;for(let i=0;i<(cpu.samples||[]).length;i++){const n=nodes.get(cpu.samples[i]),time=cpu.timeDeltas?.[i]||0,key=localPath(n?.callFrame?.url)||'(browser/inline/other)';byUrl[key]=(byUrl[key]||0)+time;sampledMicros+=time;}
   profileData={scope:'Separate instrumented observation; self-time samples attributed by sampled frame URL, not exact parsing/evaluation timing. Coverage counts V8 ranges, not a byte-coverage estimate.',sampledMicros,byUrl:Object.entries(byUrl).sort((a,b)=>b[1]-a[1]),coverage:coverage.filter(x=>localPath(x.url)).map(x=>({path:localPath(x.url),sourceBytes:Buffer.byteLength(x.source||''),functions:x.functions.length,ranges:x.functions.reduce((n,f)=>n+f.ranges.length,0),executedRanges:x.functions.reduce((n,f)=>n+f.ranges.filter(r=>r.count>0).length,0)}))};}
  return {profile,route,scale,mode,diagnostic,metrics:values,...data,transfers,profileData};
 }finally{await context.close();}
}
(async()=>{const browser=await chromium.launch(),rows=[],failures=[],findings=[];try{
 if(suite==='resource'){
  for(const screen of screens)for(const route of core)for(const [scale,mode] of (screen[0]==='narrow'?[[100,'light'],[120,'light'],[120,'dark']]:[[100,'light']])){
   try{const row=await measure(browser,screen,route,scale,mode);rows.push(row);assert.equal(row.viewport,screen[1]);assert.equal(row.scale,String(scale));assert.equal(row.styleReady,true);assert.deepEqual(row.activeStyles,[...styles].sort());assert(row.overflow<=2,'Document overflow');for(const t of row.transfers)if(t.positiveTransfers>1)findings.push({profile:row.profile,route,scale,mode,transfer:t});}catch(e){failures.push({profile:screen[0],route,scale,mode,error:e.message});}
  }
 }else{
  const screen=screens.find(x=>x[0]===suite);assert(screen&&['desktop','tablet-landscape','mobile'].includes(suite));
  for(const route of routes)for(let rep=1;rep<=4;rep++)try{const row=await measure(browser,screen,route,100,'light',rep===4);rows.push({...row,rep});}catch(e){failures.push({profile:suite,route,rep,error:e.message});}
 }
 }finally{await browser.close();}
 const summary=suite==='resource'?{expected:27,measured:rows.length,duplicateFindings:findings,failures}:routes.map(route=>{const a=rows.filter(r=>r.route===route&&!r.diagnostic),d=rows.find(r=>r.route===route&&r.diagnostic);return {route,complete:a.length===3&&!!d,medianMetrics:Object.fromEntries(['ScriptDuration','TaskDuration','LayoutDuration','RecalcStyleDuration','JSHeapUsedSize','Nodes','JSEventListeners'].map(k=>[k,a.length===3&&a.every(r=>Number.isFinite(r.metrics[k]))?median(a.map(r=>r.metrics[k])):null])),medianDomElements:a.length===3?median(a.map(r=>r.domElements)):null,medianLongTaskMs:a.length===3?median(a.map(r=>r.trace.longTasks.reduce((n,e)=>n+e.duration,0))):null,scriptResources:a[0]?.resources.filter(r=>r.initiator==='script').sort((a,b)=>b.decoded-a.decoded)||[],instrumented:d?.profileData||null};});
 const report={revision,baseline,suite,scope:'Local gzip Chromium, fresh contexts, external requests blocked via Playwright routing (HTTP cache disabled), no CPU/network throttling; diagnostics not field metrics; separate instrumented observations not used in clean medians.',summary,rows,findings,failures};fs.writeFileSync(out+'/phase16-'+suite+'.json',JSON.stringify(report,null,2)+'\n');console.log('PHASE16_RECHECK_DIAGNOSTICS '+JSON.stringify({...report,rows:undefined}));if(failures.length||(suite==='resource'?(rows.length!==27||findings.length>0):(rows.length!==32||summary.some(s=>!s.complete))))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
