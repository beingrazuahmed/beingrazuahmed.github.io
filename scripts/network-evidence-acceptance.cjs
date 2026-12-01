#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),zlib=require('node:zlib'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const revision=process.env.AUDIT_REVISION,baseline=process.env.NETWORK_BASELINE,root=path.resolve(__dirname,'..'),out=path.join(root,'quality-artifacts');
assert(/^[a-f0-9]{40}$/.test(revision||'')&&/^[a-f0-9]{40}$/.test(baseline||''));assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),revision);
const files=['network-evidence-context.js','network-evidence-context.css'],lazy='research-taxonomy.json',all=[...files,lazy],bytes=Object.fromEntries(all.map(f=>[f,zlib.gzipSync(fs.readFileSync(path.join(root,f))).length]));
const initialBytes=files.reduce((n,f)=>n+bytes[f],0),totalBytes=initialBytes+bytes[lazy],budget=16384;
const report={revision,baseline,scope:'Scoped new network chapter and context accessibility, controlled local Chromium lab comparison. Not complete WCAG certification, field Core Web Vitals or external academic verification.',bytes,initialBytes,totalBytes,budget,accessibility:[],performance:[],routeIsolation:[],lazy:[],failures:[]};
const check=(ok,msg)=>{if(!ok)report.failures.push(msg);};
check(totalBytes<=budget,'Compressed network context payload exceeds budget');
const changed=execFileSync('git',['diff','--name-only',baseline,revision],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
check(!changed.some(f=>/\.(html|js|css|json)$/.test(f)&&!['network.html',...files].includes(f)),'Unexpected shared runtime or academic data change');
const candidate='http://127.0.0.1:8765',base='http://127.0.0.1:8766';
const screens=[['desktop',1440,900,false],['laptop',1366,768,false],['notebook',1280,720,false],['tablet-landscape',1024,768,true],['tablet-portrait',768,1024,true],['mobile',390,844,true],['narrow-mobile',320,640,true]];
const median=xs=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)];
async function setup(b,origin,width,height,touch,mode='light'){
 const c=await b.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,colorScheme:mode,reducedMotion:'reduce'});
 await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const p=await c.newPage();return{c,p};
}
async function access(b){
 const profiles=screens.flatMap(s=>['light','dark'].map(mode=>[...s,mode,'scientific']));
 for(const theme of ['executive','quantum','mono'])for(const mode of ['light','dark'])profiles.push([...screens[0],mode,theme]);
 for(const [name,width,height,touch,mode,theme] of profiles){
  const {c,p}=await setup(b,candidate,width,height,touch,mode),key=name+'/'+theme+'/'+mode,errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(new URL(r.url()).pathname));
  try{
   await p.goto(candidate+'/network.html',{waitUntil:'domcontentloaded'});
   const nav=p.locator('.network-chapter-nav[data-context-ready="true"]');await nav.waitFor();await p.evaluate(({mode,theme})=>{document.documentElement.dataset.mode=mode;document.documentElement.dataset.theme=theme;},{mode,theme});
   assert.equal(await p.locator('.network-primary-supervisor').count(),1);assert.equal(await nav.locator('a').count(),5);
   assert.equal(await p.locator('.ci-disclosure').getAttribute('open'),null);assert(!requests.includes('/'+lazy),'taxonomy loaded before opt-in');
   const summary=p.locator('.ci-disclosure > summary');await summary.focus();await p.keyboard.press('Enter');
   const box=p.locator('.network-research-context');await p.waitForFunction(()=>document.querySelector('.network-research-context .network-context-section'));
   assert.equal(requests.filter(x=>x==='/'+lazy).length,1,'taxonomy request count');
   const toggle=box.locator('summary');await toggle.focus();await p.keyboard.press('Enter');assert.equal(await box.evaluate(e=>e.open),true);assert.equal(await toggle.evaluate(e=>document.activeElement===e),true);
   await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   const violations=await p.evaluate(async()=>{const result=[];for(const scope of ['.network-chapter-nav','.network-research-context']){const r=await axe.run(scope,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});result.push(...r.violations.map(v=>({scope,id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)})));}return result;});
   const geometry=await p.evaluate(()=>{const nav=document.querySelector('.network-chapter-nav'),box=document.querySelector('.network-research-context');return{navOverflow:Math.max(0,nav.scrollWidth-nav.clientWidth),contextOverflow:Math.max(0,box.scrollWidth-box.clientWidth),targets:[...nav.querySelectorAll('a'),box.querySelector('summary')].map(e=>{const b=e.getBoundingClientRect();return{w:b.width,h:b.height};})};});
   check(!violations.length,key+' axe '+JSON.stringify(violations));check(geometry.navOverflow<=2&&geometry.contextOverflow<=2,key+' overflow');check(geometry.targets.every(x=>x.w>=44&&x.h>=44),key+' target size');
   await p.keyboard.press('Space');assert.equal(await box.evaluate(e=>e.open),false);await p.keyboard.press('Enter');assert.equal(await box.evaluate(e=>e.open),true);
   await p.locator('#ciSearch').fill('Ashad Alam');await p.waitForFunction(()=>document.querySelector('.network-research-context')?.dataset.person==='md-ashad-alam');await box.locator('summary').focus();await p.keyboard.press('Enter');assert.match(await box.innerText(),/No explicitly dated linked milestones/);
   await p.locator('#ciReset').click();await p.waitForFunction(()=>document.querySelector('.network-research-context')?.dataset.person==='md-shamim-reza');assert.equal(await box.count(),1);assert.equal(requests.filter(x=>x==='/'+lazy).length,1);
   await box.locator('summary').focus();await p.keyboard.press('Enter');assert(await box.locator('[data-milestone]').count()>0);assert.deepEqual(errors,[]);
   await nav.screenshot({path:path.join(out,'network-chapters-'+name+'-'+theme+'-'+mode+'.png')});await box.screenshot({path:path.join(out,'network-acceptance-'+name+'-'+theme+'-'+mode+'.png')});
   report.accessibility.push({name,width,height,theme,mode,violations,geometry,keyboard:true});
  }catch(e){report.failures.push(key+': '+e.message);}finally{await c.close();}
 }
}
async function loadingFocus(b){
 const {c,p}=await setup(b,candidate,390,844,true);
 try{
  let resume;const hold=new Promise(r=>resume=r);await p.route('**/research-taxonomy.json',async r=>{await hold;await r.continue();});
  await p.goto(candidate+'/network.html?person=md-shamim-reza#ciDetail',{waitUntil:'domcontentloaded'});
  const box=p.locator('.network-research-context');await box.waitFor();await box.locator('summary').focus();await p.keyboard.press('Enter');assert.equal(await box.evaluate(e=>e.open),true);
  resume();await p.waitForFunction(()=>document.querySelector('.network-research-context .network-context-section'));
  assert.equal(await box.evaluate(e=>e.open),true);assert.equal(await box.locator('summary').evaluate(e=>document.activeElement===e),true);report.lazy.push({test:'loading focus and open state',passed:true});
 }finally{await c.close();}
}
async function sample(b,origin,width,height,touch,enhanced){
 const {c,p}=await setup(b,origin,width,height,touch);
 try{
  await p.addInitScript(()=>{window.__networkPerf={lcp:0,cls:0};for(const type of ['largest-contentful-paint','layout-shift'])try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(type==='largest-contentful-paint')window.__networkPerf.lcp=e.startTime;else if(!e.hadRecentInput)window.__networkPerf.cls+=e.value;}).observe({type,buffered:true});}catch{}});
  await p.goto(origin+'/network.html',{waitUntil:'load'});await p.locator('.network-primary-supervisor').waitFor();if(enhanced)await p.locator('.network-chapter-nav[data-context-ready="true"]').waitFor();
  await p.waitForTimeout(500);
  return await p.evaluate(()=>({lcp:window.__networkPerf.lcp,cls:window.__networkPerf.cls,dcl:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,resources:performance.getEntriesByType('resource').filter(x=>x.name.startsWith(location.origin)).map(x=>new URL(x.name).pathname)}));
 }finally{await c.close();}
}
async function performance(b){
 for(const [name,width,height,touch] of screens.filter(s=>['desktop','tablet-portrait','mobile'].includes(s[0]))){
  const before=[],after=[];for(let i=0;i<3;i++){if(i%2){after.push(await sample(b,candidate,width,height,touch,true));before.push(await sample(b,base,width,height,touch,false));}else{before.push(await sample(b,base,width,height,touch,false));after.push(await sample(b,candidate,width,height,touch,true));}}
  const med=xs=>Object.fromEntries(['lcp','cls','dcl'].map(k=>[k,median(xs.map(x=>x[k]))])),a=med(before),v=med(after);
  const newResources=[...new Set(after.flatMap(x=>x.resources))].filter(x=>!before.some(y=>y.resources.includes(x)));
  const newCode=newResources.filter(x=>/\.(js|css|json)$/.test(x));
  check(newCode.every(x=>files.includes(x.slice(1))),name+' unexpected initial code/data requests: '+newCode.join(','));
  check(after.every(x=>!x.resources.includes('/'+lazy)),name+' taxonomy fetched on closed hub');check(a.lcp>0&&v.lcp>0,name+' missing LCP');
  check(v.lcp-a.lcp<=Math.max(250,a.lcp*.25),name+' local median LCP regression');check(v.cls-a.cls<=.05,name+' layout shift regression');check(v.dcl-a.dcl<=Math.max(250,a.dcl*.25),name+' DCL regression');
  report.performance.push({name,before,after,baselineMedian:a,candidateMedian:v,newResources});
 }
 for(const route of ['','publications.html','research.html','dashboard-live.html','network-shamim-reza.html']){
  const {c,p}=await setup(b,candidate,390,844,true);
  try{const requests=[];p.on('request',r=>requests.push(new URL(r.url()).pathname));await p.goto(candidate+'/'+route,{waitUntil:'load'});const passed=!requests.some(x=>files.includes(x.slice(1)));check(passed,'Network context leaked onto '+route);report.routeIsolation.push({route:route||'home',passed});}finally{await c.close();}
 }
}
(async()=>{const b=await chromium.launch();try{await access(b);await loadingFocus(b);await performance(b);}catch(e){report.failures.push(e.stack||e.message);}finally{await b.close();fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'network-evidence-acceptance.json'),JSON.stringify(report,null,2)+'\n');}console.log('NETWORK_EVIDENCE_ACCEPTANCE '+JSON.stringify({revision,baseline,initialBytes,totalBytes,budget,accessibilityProfiles:report.accessibility.length,performance:report.performance.map(x=>({name:x.name,baselineMedian:x.baselineMedian,candidateMedian:x.candidateMedian,newResources:x.newResources})),lazy:report.lazy,routeIsolation:report.routeIsolation,failures:report.failures}));if(report.failures.length)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1;});
