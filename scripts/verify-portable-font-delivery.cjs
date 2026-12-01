#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.PORTFOLIO_TEST_ORIGIN;
if(!base||new URL(base).hostname!=='127.0.0.1')throw Error('Local candidate origin required');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const route of ['index.html','publications.html','dashboard-live.html']){
   const context=await browser.newContext({viewport:{width:390,height:844}});
   const page=await context.newPage();
   let requests=0;
   await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='fonts.googleapis.com'){requests++;return r.fulfill({status:200,contentType:'text/css',body:'/* Font request audited */'});}
    return u.origin===new URL(base).origin?r.continue():r.abort();
   });
   await page.goto(new URL(route,base).href,{waitUntil:'load'});
   await page.waitForFunction(()=>!!window.__MRA_PAGE_RENDERED__,null,{timeout:20000});
   assert.equal(requests,0,route+' requested desktop font on phone');
   // Publications must request only the initially selected full stylesheet pair.
   if(route==='publications.html'){
    const inspect=()=>page.evaluate(()=>({
     mobile:[...document.querySelectorAll('link[data-mra-mobile-css]')].map(l=>({href:l.hasAttribute('href'),active:l.media==='all'&&!!l.sheet})),
     desktop:[...document.querySelectorAll('link[data-mra-full-css]')].map(l=>({href:l.hasAttribute('href'),active:l.media==='all'&&!!l.sheet}))
    }));
    await page.waitForFunction(()=>window.__MRA_FULL_STYLES_READY__===true,null,{timeout:20000});
    const initial=await inspect();
    assert.equal(initial.mobile.length,2);assert.equal(initial.desktop.length,2);
    assert(initial.mobile.every(l=>l.href&&l.active),route+' mobile pair inactive');
    assert(initial.desktop.every(l=>!l.href&&!l.active),route+' inactive desktop pair acquired href');
   }

   await page.setViewportSize({width:768,height:1024});
   await page.waitForTimeout(300);
   assert.equal(requests,0,route+' requested desktop font on tablet');
   await page.setViewportSize({width:1366,height:768});
   await page.waitForFunction(()=>{const l=document.getElementById('mra-desktop-font-sheet');return !!l?.sheet&&l.media==='(min-width: 1081px)'},null,{timeout:10000});
   assert.equal(await page.locator('link#mra-desktop-font-sheet').count(),1,route+' duplicate desktop stylesheet nodes');
   assert.equal(requests,1,route+' desktop font request count');
   await page.setViewportSize({width:390,height:844});
   await page.setViewportSize({width:1366,height:768});
   await page.waitForFunction(()=>!!document.getElementById('mra-desktop-font-sheet')?.sheet,null,{timeout:10000});
   await page.waitForTimeout(300);
   assert.equal(await page.locator('link#mra-desktop-font-sheet').count(),1,route+' duplicate desktop stylesheet nodes after resize');
   assert.equal(requests,1,route+' repeated font request on resize');
   await context.close();
   if(route==='publications.html'){
    for(const viewport of [{width:768,height:1024},{width:1366,height:768}]){
     const fresh=await browser.newContext({viewport});
     try{
      await fresh.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
      const p=await fresh.newPage();
      await p.goto(new URL(route,base).href,{waitUntil:'load'});
      await p.waitForFunction(()=>window.__MRA_FULL_STYLES_READY__===true,null,{timeout:20000});
      const actual=await p.evaluate(()=>({mobile:[...document.querySelectorAll('link[data-mra-mobile-css]')].map(l=>({href:l.hasAttribute('href'),active:l.media==='all'&&!!l.sheet})),desktop:[...document.querySelectorAll('link[data-mra-full-css]')].map(l=>({href:l.hasAttribute('href'),active:l.media==='all'&&!!l.sheet}))}));
      const active=viewport.width>1080?'desktop':'mobile',inactive=active==='desktop'?'mobile':'desktop';
      assert.equal(actual[active].length,2);assert.equal(actual[inactive].length,2);
      assert(actual[active].every(l=>l.href&&l.active),route+' selected full stylesheet pair inactive');
      assert(actual[inactive].every(l=>!l.href&&!l.active),route+' unused full stylesheet pair acquired href');
      await p.setViewportSize({width:viewport.width>1080?768:1366,height:viewport.height});
      await p.waitForFunction(()=>document.body&&getComputedStyle(document.body).margin==='0px',null,{timeout:10000});
      console.log('PASS: Publications exclusive stylesheet pair '+viewport.width+'px and responsive cascade');
     }finally{await fresh.close();}
    }
   }
   console.log('PASS: desktop-only font request and responsive activation: '+route);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
