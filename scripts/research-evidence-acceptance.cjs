#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),zlib=require('node:zlib'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const baseline=process.env.EVIDENCE_BASELINE,revision=process.env.AUDIT_REVISION,root=path.resolve(__dirname,'..'),out=path.join(root,'quality-artifacts');
assert(/^[a-f0-9]{40}$/.test(baseline||'')&&/^[a-f0-9]{40}$/.test(revision||''));assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),revision);
const files=['research-evidence-explorer.js','research-evidence-explorer.css','research-taxonomy.json'];
const bytes=Object.fromEntries(files.map(f=>[f,zlib.gzipSync(fs.readFileSync(path.join(root,f))).length]));
const budget=16384,addedGzipBytes=Object.values(bytes).reduce((a,b)=>a+b,0);
const report={baseline,revision,scope:'Local Chromium controlled lab; not field Core Web Vitals, external verification or complete WCAG certification.',bytes,addedGzipBytes,budget,accessibility:[],pairedPerformance:[],routeIsolation:[],failures:[]};
const check=(ok,msg)=>{if(!ok)report.failures.push(msg);};
check(addedGzipBytes<=budget,'Research-only compressed asset budget exceeded');
const changed=execFileSync('git',['diff','--name-only',baseline,revision],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
check(changed.filter(f=>/\.(html|js|css|json)$/.test(f)&&!['research.html',...files].includes(f)).length===0,'Unexpected shared runtime changes');
const candidate='http://127.0.0.1:8765',base='http://127.0.0.1:8766',median=xs=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)];
const screens=[['desktop',1440,900,false],['laptop',1366,768,false],['notebook',1280,720,false],['tablet-landscape',1024,768,true],['tablet-portrait',768,1024,true],['mobile',390,844,true],['narrow-mobile',320,640,true]];
async function setup(b,origin,width,height,touch,scheme='light'){
 const context=await b.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,colorScheme:scheme,reducedMotion:'reduce'});
 await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 const page=await context.newPage();return {context,page};
}
async function access(b){
 for(const [name,width,height,touch] of screens)for(const mode of ['light','dark']){
  const {context,page:p}=await setup(b,candidate,width,height,touch,mode);
  try{
   await p.goto(candidate+'/research.html',{waitUntil:'domcontentloaded'});
   const s=p.locator('#research-evidence-explorer[data-ready="true"]');await s.waitFor();
   await p.evaluate(m=>document.documentElement.dataset.mode=m,mode);
   await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   const violations=await p.evaluate(async()=>{const r=await axe.run('#research-evidence-explorer',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}));});
   const geometry=await s.evaluate(e=>({sectionOverflow:Math.max(0,e.scrollWidth-e.clientWidth),controlWidths:[...e.querySelectorAll('select,input,button')].map(n=>({width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height})),heading:e.querySelector('h2').textContent,mode:document.documentElement.dataset.mode}));
   check(!violations.length,name+'/'+mode+' axe: '+JSON.stringify(violations));check(geometry.sectionOverflow<=2,name+'/'+mode+' overflow');check(geometry.controlWidths.every(x=>x.height>=44&&x.width>=44),name+'/'+mode+' target size');
   const ids=['evidence-domain','evidence-method','evidence-status','evidence-query'];
   await s.locator('#'+ids[0]).focus();for(const next of ids.slice(1)){await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),next);}
   await p.keyboard.type('no-matching-fixture');assert.equal(await s.locator('.evidence-card').count(),0);assert.match(await s.locator('[role="status"]').textContent(),/^0 of /);
   await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Clear filters');await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.id),'evidence-domain');assert(await s.locator('.evidence-card').count()>0);
   await s.screenshot({path:path.join(out,'acceptance-'+name+'-'+mode+'.png')});report.accessibility.push({name,width,height,mode,violations,geometry,keyboard:true});
  }catch(e){report.failures.push(name+'/'+mode+': '+e.message);}finally{await context.close();}
 }
}
async function sample(b,origin,width,height,touch,hasExplorer){
 const {context,page:p}=await setup(b,origin,width,height,touch);
 try{
  await p.addInitScript(()=>{window.__evidencePerf={lcp:0,cls:0};for(const type of ['largest-contentful-paint','layout-shift'])try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(type==='largest-contentful-paint')window.__evidencePerf.lcp=e.startTime;else if(!e.hadRecentInput)window.__evidencePerf.cls+=e.value;}).observe({type,buffered:true});}catch{}});
  await p.goto(origin+'/research.html',{waitUntil:'load'});
  if(hasExplorer)await p.locator('#research-evidence-explorer[data-ready="true"]').waitFor();
  await p.waitForTimeout(500);
  return await p.evaluate(()=>({lcp:window.__evidencePerf.lcp,cls:window.__evidencePerf.cls,domContentLoaded:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,resources:performance.getEntriesByType('resource').filter(x=>x.name.startsWith(location.origin)).map(x=>new URL(x.name).pathname).sort()}));
 }finally{await context.close();}
}
async function performance(b){
 for(const [name,width,height,touch] of screens.filter(x=>['desktop','tablet-portrait','mobile'].includes(x[0]))){
  const before=[],after=[];for(let n=0;n<3;n++){if(n%2===0){before.push(await sample(b,base,width,height,touch,false));after.push(await sample(b,candidate,width,height,touch,true));}else{after.push(await sample(b,candidate,width,height,touch,true));before.push(await sample(b,base,width,height,touch,false));}}
  const med=a=>({lcp:median(a.map(x=>x.lcp)),cls:median(a.map(x=>x.cls)),domContentLoaded:median(a.map(x=>x.domContentLoaded))}),a=med(before),c=med(after);
  const newResources=[...new Set(after.flatMap(x=>x.resources))].filter(x=>!before.some(y=>y.resources.includes(x)));
  check(newResources.every(x=>files.includes(x.slice(1))),name+' unexpected extra requests: '+newResources.join(','));
  check(a.lcp>0&&c.lcp>0,name+' missing LCP');check(c.lcp-a.lcp<=Math.max(250,a.lcp*.25),name+' median local LCP regression');
  check(c.cls-a.cls<=.05,name+' cumulative layout-shift regression');check(c.domContentLoaded-a.domContentLoaded<=Math.max(250,a.domContentLoaded*.25),name+' DCL regression');
  report.pairedPerformance.push({name,before,after,baselineMedian:a,candidateMedian:c,newResources});
 }
 for(const route of ['','publications.html','dashboard-live.html','network.html']){
  const {context,page:p}=await setup(b,candidate,390,844,true);
  try{const requests=[];p.on('request',r=>requests.push(new URL(r.url()).pathname));await p.goto(candidate+'/'+route,{waitUntil:'load'});check(!requests.some(x=>files.includes(x.slice(1))),'Research asset leaked onto '+route);report.routeIsolation.push({route:route||'home',passed:!requests.some(x=>files.includes(x.slice(1)))});}finally{await context.close();}
 }
}
(async()=>{const b=await chromium.launch();try{await access(b);await performance(b);}catch(e){report.failures.push(e.stack||e.message);}finally{await b.close();fs.writeFileSync(path.join(out,'research-evidence-acceptance.json'),JSON.stringify(report,null,2)+'\n');}console.log('RESEARCH_EVIDENCE_ACCEPTANCE '+JSON.stringify({revision,baseline,addedGzipBytes,budget,accessibilityProfiles:report.accessibility.length,pairedProfiles:report.pairedPerformance.map(x=>({name:x.name,baselineMedian:x.baselineMedian,candidateMedian:x.candidateMedian,newResources:x.newResources})),routeIsolation:report.routeIsolation,failures:report.failures}));if(report.failures.length)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1;});
