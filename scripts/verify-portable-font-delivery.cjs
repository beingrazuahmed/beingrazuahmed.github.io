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
   console.log('PASS: desktop-only font request and responsive activation: '+route);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
