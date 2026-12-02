#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium,firefox,webkit}=require('playwright');
const base=process.env.PORTFOLIO_TEST_ORIGIN||'http://127.0.0.1:8765/',engines={chromium,firefox,webkit},engine=process.env.PHASE16_ENGINE||'chromium';
const profiles={'tablet-landscape':[1024,768],'tablet-portrait':[768,1024],mobile:[390,844],narrow:[320,640]};
const chosen=process.env.PHASE16_PROFILE?[process.env.PHASE16_PROFILE]:Object.keys(profiles);
const routes=['index.html','publications.html','dashboard-live.html'];
(async()=>{const b=await engines[engine].launch(),rows=[];try{
 for(const profile of chosen){if(!profiles[profile])continue;const [width,height]=profiles[profile];
  for(const route of routes){const c=await b.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:engine!=='firefox',hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
   let release;const gate=new Promise(r=>{release=r});let held=0;
   try{await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==new URL(base).origin)return r.abort();if(r.request().resourceType()==='fetch'&&/\/v2(?:-extra)?\.(?:home|publications|dashboard)\.benchmark\.optimized\.css$/.test(u.pathname)){held++;await gate;}return r.continue();});
    const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    const response=await p.goto(new URL(route,base).href,{waitUntil:'domcontentloaded',timeout:20000});assert.equal(response.status(),200);
    await p.waitForFunction(()=>typeof window.__mraSetMobileMenu==='function'&&!window.__MRA_FULL_STYLES_READY__,null,{timeout:4000});
    const menu=p.locator('#menuBtn'),panel=p.locator('#mobilePanel'),link=panel.locator('a[href="publications.html"]').first();
    const activate=async el=>engine==='firefox'?el.click({timeout:2000}):el.tap({timeout:2000});
    assert(await menu.isVisible());assert(!await panel.isVisible());
    await activate(menu);await panel.waitFor({state:'visible',timeout:2000});assert.equal(await menu.getAttribute('aria-expanded'),'true');assert(await link.isVisible());
    assert.equal(await p.evaluate(()=>!!window.__MRA_FULL_STYLES_READY__),false,'Early menu test must not wait for full styles');
    assert(await panel.evaluate(e=>e.getBoundingClientRect().height>0&&getComputedStyle(e).display!=='none'));
    await activate(menu);await panel.waitFor({state:'hidden',timeout:2000});assert.equal(await menu.getAttribute('aria-expanded'),'false');
    await activate(menu);await panel.waitFor({state:'visible',timeout:2000});
    assert.equal(await p.evaluate(()=>!!window.__MRA_FULL_STYLES_READY__),false);assert(held>=1,'Expected pending full CSS request');
    release();await p.waitForFunction(()=>window.__MRA_FULL_STYLES_READY__===true,null,{timeout:15000});
    await panel.waitFor({state:'visible',timeout:2000});assert.equal(await menu.getAttribute('aria-expanded'),'true');assert(await link.isVisible());
    const destination=panel.locator('a[href="contact.html"]').first();
    await destination.scrollIntoViewIfNeeded({timeout:4000});
    await destination.waitFor({state:'visible',timeout:2000});
    // Separate input dispatch from navigation completion; the former 2s timeout included
    // WebKit navigation waiting. Still require a genuine user action and destination URL.
    const navigation=p.waitForURL('**/contact.html',{waitUntil:'domcontentloaded',timeout:12000});
    try{await Promise.all([navigation,engine==='firefox'?destination.click({timeout:12000,noWaitAfter:true}):destination.tap({timeout:12000,noWaitAfter:true})]);}
    catch(error){console.error('EARLY_NAVIGATION_FAILURE '+JSON.stringify({engine,profile,route,url:p.url(),held,error:String(error)}));throw error;}
    assert.deepEqual(errors,[]);rows.push({engine,profile,route,held,earlyOpen:true,earlyClose:true,retainedOpen:true,navigation:true});
   }finally{release();await c.close();}
  }
 }
}finally{await b.close();}assert.equal(rows.length,chosen.filter(x=>profiles[x]).length*routes.length);fs.mkdirSync('quality-artifacts',{recursive:true});fs.writeFileSync('quality-artifacts/phase16-early-navigation-'+engine+'-'+(process.env.PHASE16_PROFILE||'all')+'.json',JSON.stringify({revision:process.env.GITHUB_SHA||null,rows},null,2)+'\n');console.log('PHASE16_EARLY_NAVIGATION '+JSON.stringify({engine,passed:rows.length,rows}));})().catch(e=>{console.error(e);process.exitCode=1;});
