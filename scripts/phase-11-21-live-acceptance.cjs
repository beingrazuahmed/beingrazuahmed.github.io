#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'phase-11-21-artifacts'),live='https://beingrazuahmed.github.io/';
fs.mkdirSync(out,{recursive:true});
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),pause=ms=>new Promise(r=>setTimeout(r,ms));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'optimized-assets-manifest.json'),'utf8'));
const files=['index.html','publications.html','dashboard-live.html',...manifest.entries.filter(x=>x.route).map(x=>x.output),...manifest.routeStyles.map(x=>x.output),manifest.homeData.output,'v2-data.js'];
const routes=[['index.html','home'],['publications.html','publications'],['dashboard-live.html','dashboard']];
const screens=[['desktop',1440,900,false],['laptop',1366,768,false],['compact-notebook',1280,720,false],['tablet-landscape',1024,768,true],['tablet-portrait',768,1024,true],['mobile',390,844,true]];
async function checkHashes(){
 assert.equal(new Set(files).size,10);
 const history=[];let rows=[];
 for(let attempt=1;attempt<=16;attempt++){
  rows=await Promise.all(files.map(async file=>{
   const expected=hash(fs.readFileSync(path.join(root,file)));
   try{const url=new URL(file,live);url.searchParams.set('v',expected.slice(0,12));const response=await fetch(url,{headers:{'Accept-Encoding':'gzip','Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});const actual=hash(Buffer.from(await response.arrayBuffer()));return {file,expected,actual,status:response.status,encoding:response.headers.get('content-encoding'),cacheControl:response.headers.get('cache-control'),match:response.ok&&actual===expected};}
   catch(e){return {file,expected,match:false,error:String(e.message)};}
  }));
  history.push({attempt,matched:rows.filter(x=>x.match).length,rows});
  console.log('LIVE_HASH_ATTEMPT',JSON.stringify({attempt,matched:history.at(-1).matched,total:files.length}));
  if(rows.every(x=>x.match))break;
  if(attempt<16)await pause(15000);
 }
 fs.writeFileSync(path.join(out,'live-hashes.json'),JSON.stringify({release:process.env.PHASE21_RELEASE,history},null,2)+'\n');
 assert(rows.every(x=>x.match),'Published bytes did not converge to exact release within bounded deployment observation');
 return rows;
}
async function smoke(){
 const browser=await chromium.launch({headless:true}),rows=[],errors=[];
 try{for(const [screen,width,height,touch] of screens)for(const [file,route] of routes){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:touch?2:1,hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  try{
   await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(live).origin?r.continue():r.abort());
   const page=await context.newPage(),faults=[],failed=[];
   page.on('pageerror',e=>faults.push(String(e.message)));
   page.on('response',r=>{if(new URL(r.url()).origin===new URL(live).origin&&r.status()>=400)failed.push({url:r.url(),status:r.status()});});
   await page.addInitScript(()=>{window.__phase21={shifts:[],lcp:[]};for(const type of ['layout-shift','largest-contentful-paint'])try{new PerformanceObserver(list=>{for(const e of list.getEntries()){if(type==='layout-shift'&&!e.hadRecentInput)window.__phase21.shifts.push({time:e.startTime,value:e.value});else if(type==='largest-contentful-paint')window.__phase21.lcp.push({time:e.startTime,tag:e.element?.tagName||null});}}).observe({type,buffered:true});}catch{}});
   const response=await page.goto(new URL(file,live).href,{waitUntil:'domcontentloaded',timeout:45000});
   assert(response?.ok(),'Live response failed');
   await page.waitForFunction(name=>window.__MRA_PAGE_RENDERED__===name&&window.__MRA_FULL_STYLES_READY__===true,route,{timeout:30000});
   await page.locator('#page-content > .hero h1').waitFor({state:'visible',timeout:10000});
   await page.locator('#site-footer .footer').waitFor({state:'attached',timeout:10000});
   await page.waitForTimeout(500);
   const info=await page.evaluate(()=>({title:document.title,heading:document.querySelector('#page-content > .hero h1')?.textContent.trim(),width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,ready:window.__MRA_PAGE_RENDERED__,stylesReady:window.__MRA_FULL_STYLES_READY__,settings:!!document.querySelector('#settings'),constellation:!!document.querySelector('#mraResearchConstellation'),timing:window.__phase21}));
   assert(info.heading&&info.title&&info.settings&&info.constellation,'Incomplete live initialization');
   assert(info.scrollWidth-info.width<=8,'Horizontal page overflow: '+(info.scrollWidth-info.width));
   assert.equal(faults.length,0,'Live page exceptions: '+faults.join('; '));
   assert.equal(failed.length,0,'Live resource errors: '+JSON.stringify(failed));
   await page.screenshot({path:path.join(out,screen+'-'+route+'.png'),fullPage:false,timeout:15000});
   rows.push({screen,route,info,passed:true});console.log('SMOKE',JSON.stringify({screen,route,passed:true}));
  }catch(e){errors.push({screen,route,error:String(e.message)});console.log('SMOKE',JSON.stringify(errors.at(-1)));}
  finally{await context.close();}
 }}finally{await browser.close();}
 fs.writeFileSync(path.join(out,'live-browser.json'),JSON.stringify({release:process.env.PHASE21_RELEASE,labOnly:true,thirdPartyExcluded:true,rows,errors},null,2)+'\n');
 console.log('SUMMARY',JSON.stringify({liveBrowserPassed:rows.length,expected:18,errors}));
 if(errors.length||rows.length!==18)process.exitCode=1;
}
async function main(){await checkHashes();await smoke();}
main().catch(e=>{console.error(e);process.exitCode=1;});
