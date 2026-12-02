#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const origin='http://127.0.0.1:8765',screens=[['desktop',1440,900],['laptop',1366,768],['notebook',1280,720],['tablet-landscape',1024,768],['tablet-portrait',768,1024],['mobile',390,844],['narrow',320,640]],routes=['index.html','publications.html','dashboard-live.html'],results=[],failures=[];
(async()=>{const browser=await chromium.launch({args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});try{
 for(const [profile,width,height] of screens)for(const route of routes)for(const disabled of [false,true]){
 const context=await browser.newContext({viewport:{width,height},isMobile:width<=1080,hasTouch:width<=1080,deviceScaleFactor:width<=1080?2:1,reducedMotion:'reduce',serviceWorkers:'block'});
 try{const p=await context.newPage(),cdp=await context.newCDPSession(p),errors=[],http=[];
 await cdp.send('Network.enable');await cdp.send('Network.setBlockedURLs',{urls:['https://*']});await cdp.send('Network.setCacheDisabled',{cacheDisabled:disabled});
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)http.push(r.url());});
 await p.goto(origin+'/'+route,{waitUntil:'load',timeout:30000});
 const expected=route==='index.html'?'home':route==='publications.html'?'publications':'dashboard';
 await p.waitForFunction(page=>window.__MRA_PAGE_RENDERED__===page,expected,{timeout:20000});
 const c=p.locator('main .ci-shortcut'),s=p.locator('main #ssi-shortcut');
 await c.waitFor({state:'attached'});assert.equal(await c.count(),1);assert.equal(await c.locator('a').getAttribute('href'),'network.html#collaboration-intelligence');
 if(expected!=='publications'){await s.waitFor({state:'attached'});assert.equal(await s.count(),1);assert.equal(await s.locator('a').getAttribute('href'),'experience.html#scholarly-service-intelligence');assert.match(await s.innerText(),/58 completed reviews/);}
 else assert.equal(await s.count(),0);
 const before=await p.locator('main').evaluate(e=>({links:[...e.querySelectorAll('a[href]')].map(a=>[a.getAttribute('href'),a.innerText]),heading:e.querySelector('h1')?.innerText}));
 // Repeated lifecycle events are deliberately injected; no duplicate shortcuts or links.
 await p.evaluate(page=>{for(let i=0;i<3;i++)document.dispatchEvent(new CustomEvent('mra:page-rendered',{detail:{page}}));},expected);
 await p.waitForTimeout(150);
 const after=await p.locator('main').evaluate(e=>({links:[...e.querySelectorAll('a[href]')].map(a=>[a.getAttribute('href'),a.innerText]),heading:e.querySelector('h1')?.innerText}));
 assert.deepEqual(after,before,'Repeated event altered links or heading');assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth<=2),'Unexpected horizontal overflow');
 results.push({profile,route,cacheDisabled:disabled,collaboration:await c.count(),service:await s.count(),passed:true});
 }catch(e){failures.push({profile,route,cacheDisabled:disabled,error:e.message.slice(0,1000)});}finally{await context.close();}
 }
 }finally{await browser.close();}
 const report={expected:42,passed:results.length,results,failures};fs.mkdirSync('quality-artifacts',{recursive:true});fs.writeFileSync('quality-artifacts/lifecycle.json',JSON.stringify(report,null,2)+'\n');console.log('PHASE16_LIFECYCLE '+JSON.stringify(report));if(failures.length||results.length!==42)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
