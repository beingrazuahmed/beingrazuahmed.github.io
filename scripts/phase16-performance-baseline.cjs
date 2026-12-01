#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'quality-artifacts'),revision=process.env.AUDIT_REVISION,baseline=process.env.PERFORMANCE_BASELINE;
assert(/^[a-f0-9]{40}$/.test(revision||'')&&/^[a-f0-9]{40}$/.test(baseline||''));assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),revision);
assert.equal(execFileSync('git',['diff','--name-only',baseline,revision,'--','*.html','*.js','*.css','*.json'],{encoding:'utf8'}).trim(),'','Baseline must preserve production runtime');
const origin='http://127.0.0.1:8765',screens=[['desktop',1440,900,false],['laptop',1366,768,false],['notebook',1280,720,false],['tablet-landscape',1024,768,true],['tablet-portrait',768,1024,true],['mobile',390,844,true],['narrow-mobile',320,640,true]];
const routes=['index.html','research.html','publications.html','network.html','network-shamim-reza.html','experience.html','dashboard-live.html','projects.html','ask-razu.html','search.html','cv.html','resources.html'];
const repeats=3,rows=[],failures=[],median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
fs.mkdirSync(out,{recursive:true});
function installObservers(){
 const p=window.__phase16={lcp:[],shifts:[],longTasks:[],paint:[],unsupported:[]};
 const selector=n=>{if(!n||n.nodeType!==1)return null;const parts=[];while(n&&n.nodeType===1&&parts.length<5){if(n.id){parts.unshift('#'+CSS.escape(n.id));break;}const cls=[...n.classList].slice(0,2).map(s=>'.'+CSS.escape(s)).join('');parts.unshift(n.localName+cls);n=n.parentElement;}return parts.join(' > ');};
 const rect=r=>r?{x:r.x,y:r.y,width:r.width,height:r.height}:null;
 const watch=(type,fn)=>{try{new PerformanceObserver(list=>list.getEntries().forEach(fn)).observe({type,buffered:true});}catch{p.unsupported.push(type);}};
 watch('largest-contentful-paint',e=>p.lcp.push({time:e.startTime,size:e.size,element:selector(e.element),url:e.url||null}));
 watch('layout-shift',e=>{if(!e.hadRecentInput)p.shifts.push({time:e.startTime,value:e.value,sources:[...(e.sources||[])].map(s=>({selector:selector(s.node),previous:rect(s.previousRect),current:rect(s.currentRect)}))});});
 watch('longtask',e=>p.longTasks.push({time:e.startTime,duration:e.duration,name:e.name}));
 watch('paint',e=>p.paint.push({name:e.name,time:e.startTime}));
}
function sessionCLS(shifts){
 let max=0,sum=0,start=-Infinity,last=-Infinity;
 for(const e of [...shifts].sort((a,b)=>a.time-b.time)){if(e.time-last>=1000||e.time-start>=5000){start=e.time;sum=0;}sum+=e.value;last=e.time;max=Math.max(max,sum);}
 return max;
}
assert.equal(sessionCLS([{time:0,value:.1},{time:200,value:.2},{time:1500,value:.4}]),.4);
assert.equal(sessionCLS(Array.from({length:7},(_,i)=>({time:i*900,value:1}))),6);
async function measure(b,route,screen,rep){
 const [profile,width,height,touch]=screen,c=await b.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block',colorScheme:'light'});
 const errors=[],failed=[],external=new Set();let requestCount=0;
 try{
  await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===origin)return r.continue();external.add(u.origin);return r.abort();});
  const p=await c.newPage();await p.addInitScript(installObservers);
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().startsWith(origin+'/'))requestCount++;});p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)failed.push({url:new URL(r.url()).pathname,status:r.status()});});
  const response=await p.goto(origin+'/'+route,{waitUntil:'load',timeout:25000});assert.equal(response.status(),200);
  await p.waitForFunction(()=>!document.querySelector('link[data-mra-full-css][data-mra-href]')||window.__MRA_FULL_STYLES_READY__===true,null,{timeout:15000});
  await p.waitForTimeout(1500);
  const data=await p.evaluate(()=>{
   const p=window.__phase16,n=performance.getEntriesByType('navigation')[0],resources=performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin+'/')).map(e=>({path:new URL(e.name).pathname,type:e.initiatorType,start:e.startTime,duration:e.duration,transfer:e.transferSize,encoded:e.encodedBodySize,decoded:e.decodedBodySize}));
   const root=document.documentElement;
   return{title:document.title,mainTextLength:document.querySelector('main')?.innerText.length||0,viewport:root.clientWidth,overflow:Math.max(0,root.scrollWidth-root.clientWidth),domNodes:document.querySelectorAll('*').length,images:document.images.length,navigation:{ttfb:n.responseStart-n.startTime,dcl:n.domContentLoadedEventEnd,load:n.loadEventEnd,transfer:n.transferSize},resources,...p};
  });
  assert(data.title&&data.mainTextLength>0,'missing rendered content');assert.equal(data.viewport,width,'viewport mismatch');assert(!data.unsupported.includes('largest-contentful-paint')&&!data.unsupported.includes('layout-shift'),'missing observer support');assert(data.lcp.length>0,'missing LCP sample');assert.deepEqual(errors,[],'page errors');
  const lcp=data.lcp.at(-1),fcp=data.paint.find(x=>x.name==='first-contentful-paint')?.time??null;
  assert(Number.isFinite(lcp.time)&&lcp.time>0&&Number.isFinite(fcp),'invalid paint sample');
  return{route,profile,width,height,rep,metrics:{lcp:lcp.time,fcp,cls:sessionCLS(data.shifts),summedShifts:data.shifts.reduce((s,e)=>s+e.value,0),dcl:data.navigation.dcl,load:data.navigation.load,ttfb:data.navigation.ttfb,longTaskCount:data.longTasks.length,longTaskDuration:data.longTasks.reduce((s,e)=>s+e.duration,0),domNodes:data.domNodes,overflow:data.overflow,requests:requestCount,transferBytes:data.navigation.transfer+data.resources.reduce((s,e)=>s+e.transfer,0)},lcpElement:lcp,shifts:data.shifts,longTasks:data.longTasks,resources:data.resources,blockedExternalOrigins:[...external].sort(),failedLocalResponses:failed,errors};
 }finally{await c.close();}
}
(async()=>{const b=await chromium.launch();try{
 // Rotate screen/route traversal between repetitions; no reuse of browser contexts.
 for(let rep=1;rep<=repeats;rep++){
  for(const screen of (rep%2?screens:[...screens].reverse())){
   for(const route of (rep%2?routes:[...routes].reverse())){
    try{rows.push(await measure(b,route,screen,rep));}catch(e){failures.push({route,profile:screen[0],rep,error:e.message});}
   }
  }
  console.log('Completed repetition '+rep+'; valid samples '+rows.length+', failures '+failures.length);
 }
 }finally{await b.close();
 const summary=[];for(const route of routes)for(const [profile] of screens){const samples=rows.filter(x=>x.route===route&&x.profile===profile);if(samples.length!==repeats){summary.push({route,profile,complete:false});continue;}
 const metrics=Object.fromEntries(Object.keys(samples[0].metrics).map(k=>[k,median(samples.map(s=>s.metrics[k]))]));summary.push({route,profile,complete:true,metrics,lcpElements:[...new Set(samples.map(s=>s.lcpElement.element))],maxCLS:Math.max(...samples.map(s=>s.metrics.cls)),failedLocalResponses:samples.flatMap(s=>s.failedLocalResponses)});
 }
 const complete=summary.filter(x=>x.complete),advisories={clsAbovePointOne:complete.filter(s=>s.metrics.cls>.1).map(s=>({route:s.route,profile:s.profile,value:s.metrics.cls})),overflow:complete.filter(s=>s.metrics.overflow>2).map(s=>({route:s.route,profile:s.profile,value:s.metrics.overflow})),localFailures:complete.filter(s=>s.failedLocalResponses.length).map(s=>({route:s.route,profile:s.profile,requests:s.failedLocalResponses}))};
 const report={revision,baseline,scope:'Unthrottled local Chromium; isolated cold contexts, light theme, external requests blocked, load plus 1500ms observation, no interaction. Session-window CLS is separate from summed shifts. No field CWV, INP or Lighthouse score inference. Long-task duration is diagnostic, not TBT.',routes,screens,repeats,expectedSamples:routes.length*screens.length*repeats,rows,summary,advisories,failures};
 fs.writeFileSync(path.join(out,'phase16-performance-baseline.json'),JSON.stringify(report,null,2)+'\n');
 console.log('PHASE16_BASELINE '+JSON.stringify({revision,baseline,routes:routes.length,screens:screens.length,repeats,expectedSamples:report.expectedSamples,validSamples:rows.length,completeProfiles:complete.length,advisories,failures}));
 if(failures.length||rows.length!==report.expectedSamples||complete.length!==routes.length*screens.length)process.exitCode=1;
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
