#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'phase-11-16-artifacts');
const live='https://beingrazuahmed.github.io/',local='http://127.0.0.1:8765/';
const routes=[['index.html','home'],['publications.html','publications'],['dashboard-live.html','dashboard']];
const screens=[['phone',390,844],['tablet-portrait',768,1024],['tablet-landscape',1024,768]];
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
fs.mkdirSync(out,{recursive:true});
const manifest=JSON.parse(fs.readFileSync(path.join(root,'optimized-assets-manifest.json'),'utf8'));
const assets=[...manifest.entries.filter(e=>e.route),...manifest.routeStyles,manifest.homeData];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function verifyLive(){
 const results=[];
 for(const [file,expected] of [...routes.map(([p])=>[p,hash(fs.readFileSync(path.join(root,p)))]),...assets.map(a=>[a.output,a.sha256])]){
  let result;
  for(let attempt=1;attempt<=3;attempt++){
   try{
    const url=new URL(file,live);url.searchParams.set('v',expected.slice(0,12));
    const r=await fetch(url,{signal:AbortSignal.timeout(20000),headers:{'Cache-Control':'no-cache'}});
    const actual=hash(Buffer.from(await r.arrayBuffer()));
    result={file,expected,actual,status:r.status,match:r.ok&&actual===expected,attempt};
    if(result.match)break;
   }catch(e){result={file,expected,match:false,error:String(e.message),attempt};}
   if(attempt<3)await pause(1000);
  }
  results.push(result);console.log('LIVE',JSON.stringify(result));
 }
 return results;
}
async function measure(browser,route,profile,origin,mode,rep,{isolateExternal=false}={}){
 const [file,name]=route,[screen,width,height]=profile;
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 try{
  if(isolateExternal)await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  const page=await context.newPage(),errors=[],failed=[];
  page.on('pageerror',e=>errors.push(String(e.message)));
  page.on('requestfailed',r=>failed.push({url:r.url(),error:r.failure()?.errorText}));
  await page.addInitScript(()=>{
   const state=window.__phase16={lcp:[],paint:[],longTasks:[],shifts:[],marks:{}};
   for(const type of ['largest-contentful-paint','paint','longtask','layout-shift']){
    try{new PerformanceObserver(list=>{for(const e of list.getEntries()){
     if(type==='largest-contentful-paint')state.lcp.push({time:e.startTime,render:e.renderTime,load:e.loadTime,size:e.size,tag:e.element?.tagName||null,className:e.element?.getAttribute('class')||null,id:e.element?.id||null});
     else if(type==='paint')state.paint.push({name:e.name,time:e.startTime});
     else if(type==='longtask')state.longTasks.push({time:e.startTime,duration:e.duration});
     else if(!e.hadRecentInput)state.shifts.push({time:e.startTime,value:e.value});
    }}).observe({type,buffered:true});}catch(e){state.marks[type+'Unsupported']=true;}
   }
   for(const event of ['mra:fullstylesready','mra:page-rendered','DOMContentLoaded'])document.addEventListener(event,()=>{state.marks[event]=performance.now();},{once:true});
   window.addEventListener('load',()=>{state.marks.load=performance.now();},{once:true});
  });
  const client=await context.newCDPSession(page);
  await client.send('Network.enable');await client.send('Network.setCacheDisabled',{cacheDisabled:true});
  if(mode==='throttled'){
   await client.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});
   await client.send('Emulation.setCPUThrottlingRate',{rate:4});
  }
  const response=await page.goto(new URL(file,origin).href,{waitUntil:'domcontentloaded',timeout:60000});
  assert(response?.ok(),file+' response failed');
  await page.waitForFunction(name=>window.__MRA_PAGE_RENDERED__===name&&window.__MRA_FULL_STYLES_READY__===true,name,{timeout:45000});
  await page.waitForTimeout(2500);
  const timing=await page.evaluate(()=>{
   const nav=performance.getEntriesByType('navigation')[0],state=window.__phase16;
   const resources=performance.getEntriesByType('resource').map(r=>({name:r.name,initiator:r.initiatorType,start:r.startTime,request:r.requestStart,responseStart:r.responseStart,end:r.responseEnd,transfer:r.transferSize,decoded:r.decodedBodySize}));
   return {...state,nav:{responseStart:nav.responseStart,responseEnd:nav.responseEnd,domInteractive:nav.domInteractive,domContentLoaded:nav.domContentLoadedEventEnd,load:nav.loadEventEnd},resources,heading:document.querySelector('#page-content > .hero h1')?.textContent?.trim(),width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth};
  });
  assert(timing.heading&&timing.width>0,file+' visible heading missing');
  return {route:name,screen,mode,origin,rep,timing,errors,failed};
 }finally{await context.close();}
}
async function main(){
 const liveHashes=await verifyLive(),browser=await chromium.launch({headless:true}),rows=[],errors=[];
 try{
  // Cold-cache repeated local observations isolate network and CPU effects without changing production.
  for(const route of routes)for(const profile of screens)for(const mode of ['native','throttled'])for(let rep=1;rep<=2;rep++){
   try{const row=await measure(browser,route,profile,local,mode,rep);rows.push(row);console.log('TRACE',JSON.stringify({route:row.route,screen:row.screen,mode,rep,lcp:row.timing.lcp.at(-1)?.time??null,paint:row.timing.paint,marks:row.timing.marks}));}
   catch(e){errors.push({route:route[0],screen:profile[0],mode,rep,error:String(e.message)});}
  }
  // Live smoke observation is intentionally separate from the controlled local experiment.
  for(const route of routes){
   try{rows.push(await measure(browser,route,screens[0],live,'native',1));}
   catch(e){errors.push({route:route[0],origin:live,error:String(e.message)});}
  }
 }finally{await browser.close();}
 const report={schema:1,release:process.env.PHASE16_RELEASE||null,labOnly:true,liveHashes,rows,errors};
 fs.writeFileSync(path.join(out,'paint-and-resource-timeline.json'),JSON.stringify(report,null,2)+'\n');
 console.log('SUMMARY',JSON.stringify({hashMatches:liveHashes.filter(x=>x.match).length,hashChecks:liveHashes.length,observations:rows.length,errors}));
 if(liveHashes.some(x=>!x.match)||errors.length||rows.length!==39)process.exitCode=1;
}
module.exports={measure};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
