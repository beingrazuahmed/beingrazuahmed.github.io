#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const revision=process.env.AUDIT_REVISION,baseline=process.env.NETWORK_BASELINE;
assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),revision);
assert.deepEqual(execFileSync('git',['diff','--name-only',baseline,revision,'--','*.html','*.js','*.css','*.json'],{encoding:'utf8'}).trim().split('\n'),['network.html']);
const old='http://127.0.0.1:8766',next='http://127.0.0.1:8765',screens=[['desktop',1440,900,false],['laptop',1366,768,false],['notebook',1280,720,false],['tablet-landscape',1024,768,true],['tablet-portrait',768,1024,true],['mobile',390,844,true],['narrow-mobile',320,640,true]],rows=[],failures=[],median=xs=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)];
function cls(es){let max=0,sum=0,start=-Infinity,last=-Infinity;for(const e of [...es].sort((a,b)=>a.time-b.time)){if(e.time-last>=1000||e.time-start>=5000){start=e.time;sum=0;}sum+=e.value;last=e.time;max=Math.max(max,sum);}return max;}
async function sample(b,origin,screen,rep,variant){
 const [profile,width,height,touch]=screen,c=await b.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,reducedMotion:'reduce',colorScheme:'light',serviceWorkers:'block'});
 try{
  const p=await c.newPage(),errors=[],requests=[];await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(new URL(r.url()).pathname));
  await p.addInitScript(()=>{const t=window.__stability={shifts:[],lcp:[],paints:[]};for(const [type,fn] of [['layout-shift',e=>{if(!e.hadRecentInput)t.shifts.push({time:e.startTime,value:e.value});}],['largest-contentful-paint',e=>t.lcp.push(e.startTime)],['paint',e=>t.paints.push({name:e.name,time:e.startTime})]])new PerformanceObserver(l=>l.getEntries().forEach(fn)).observe({type,buffered:true});});
  const response=await p.goto(origin+'/network.html',{waitUntil:'load',timeout:25000});assert.equal(response.status(),200);
  const nav=p.locator('.network-chapter-nav[data-context-ready="true"]');await nav.waitFor();await p.waitForTimeout(1500);
  const data=await p.evaluate(()=>({trace:window.__stability,dcl:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,profiles:[...document.querySelectorAll('.network-person-card')].map(e=>({id:e.id,text:e.innerText,links:[...e.querySelectorAll('a')].map(a=>a.getAttribute('href'))})),chapters:[...document.querySelectorAll('.network-chapter-nav a')].map(e=>({text:e.innerText,href:e.getAttribute('href')})),hero:document.querySelector('.network-editorial-hero')?.innerText,supervisor:document.querySelector('.network-primary-supervisor')?.id,viewport:document.documentElement.clientWidth,overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth)}));
  assert.equal(data.viewport,width);assert.equal(data.profiles.length,16);assert.equal(data.chapters.length,5);assert.equal(data.supervisor,'academic-person-shamim-reza');assert(data.hero);assert.equal(await p.locator('.ci-disclosure').getAttribute('open'),null);assert(!requests.includes('/research-taxonomy.json'));assert.deepEqual(errors,[]);
  const fcp=data.trace.paints.find(e=>e.name==='first-contentful-paint')?.time,lcp=data.trace.lcp.at(-1);assert(Number.isFinite(fcp)&&Number.isFinite(lcp)&&lcp>0);
  const metrics={cls:cls(data.trace.shifts),lcp,fcp,dcl:data.dcl,overflow:data.overflow};
  return{profile,variant,rep,metrics,content:{profiles:data.profiles,chapters:data.chapters,hero:data.hero,supervisor:data.supervisor}};
 }finally{await c.close();}
}
(async()=>{fs.mkdirSync('quality-artifacts',{recursive:true});const b=await chromium.launch();try{
 for(let rep=1;rep<=3;rep++)for(const screen of (rep%2?screens:[...screens].reverse())){
  const order=rep%2?[[old,'baseline'],[next,'candidate']]:[[next,'candidate'],[old,'baseline']];const pair=[];
  for(const [origin,variant] of order)try{const r=await sample(b,origin,screen,rep,variant);rows.push(r);pair.push(r);}catch(e){failures.push({profile:screen[0],variant,rep,error:e.message});}
  if(pair.length===2)try{assert.deepEqual(pair[0].content,pair[1].content,'Final visible content or link parity mismatch');}catch(e){failures.push({profile:screen[0],rep,error:e.message.slice(0,2000)});}
 }
 }finally{await b.close();
 const summary=screens.map(([profile])=>{const a=rows.filter(r=>r.profile===profile&&r.variant==='baseline'),b=rows.filter(r=>r.profile===profile&&r.variant==='candidate');if(a.length!==3||b.length!==3)return{profile,complete:false};const med=xs=>Object.fromEntries(Object.keys(xs[0].metrics).map(k=>[k,median(xs.map(r=>r.metrics[k]))]));const before=med(a),after=med(b);const gates={absoluteCLS:after.cls<=.1,maxCLS:Math.max(...b.map(r=>r.metrics.cls))<=.1,clsRegression:after.cls-before.cls<=.02,lcp:after.lcp-before.lcp<=Math.max(250,before.lcp*.25),fcp:after.fcp-before.fcp<=Math.max(250,before.fcp*.25),dcl:after.dcl-before.dcl<=Math.max(250,before.dcl*.25),overflow:after.overflow<=Math.max(2,before.overflow)};if(Object.values(gates).some(x=>!x))failures.push({profile,gates,before,after});return{profile,complete:true,before,after,gates};});
 const report={revision,baseline,scope:'Paired unthrottled Chromium lab; three cold contexts each, blocked external resources, 1500ms observation; not field CWV. Final profile text, links, chapter labels and supervisor must match.',summary,expectedSamples:42,validSamples:rows.length,rows:rows.map(({content,...r})=>r),failures};fs.writeFileSync('quality-artifacts/phase16-network-stability.json',JSON.stringify(report,null,2)+'\n');console.log('PHASE16_NETWORK_STABILITY '+JSON.stringify({...report,rows:undefined}));if(failures.length||rows.length!==42)process.exitCode=1;
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
