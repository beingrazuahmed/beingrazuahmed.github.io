'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const root='http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const width of [390,1440]) for(const javaScriptEnabled of [false,true]){
   const context=await browser.newContext({viewport:{width,height:840},javaScriptEnabled});
   await context.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
   for(const route of ['research-catalogue.html','research-evidence-graph.html','research-discovery.html','research-source-checks.html']){
    const page=await context.newPage();
    assert((await page.goto(root+route,{waitUntil:'load'})).ok());
    const skip=page.getByRole('link',{name:'Skip to research content'});
    assert(await skip.evaluate(a=>a.getBoundingClientRect().bottom<=0),route);
    await page.keyboard.press('Tab');
    assert(await skip.evaluate(a=>document.activeElement===a&&a.getBoundingClientRect().top>=0),route);
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'research-main',route);
    await page.keyboard.press('Tab');
    assert(await page.evaluate(()=>document.activeElement?.closest('main')?.id==='research-main'),route);
    await page.close();
   }
   await context.close();
  }
  console.log('Phase 20.8: 16 keyboard bypass cases passed across four public research routes.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
