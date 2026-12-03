'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root='http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const [width,javaScriptEnabled] of [[320,false],[390,true],[768,true],[1440,false],[1440,true]]){
   const context=await browser.newContext({viewport:{width,height:880},javaScriptEnabled,reducedMotion:'reduce'});
   const outside=[];
   await context.route('**/*',r=>{
    if(r.request().url().startsWith(root))return r.continue();
    // Existing entry and evidence pages have external icons/fonts. Block them
    // too, but the no-third-party gate is for the new focus page.
    if(r.request().frame().url()===root+'research-focus.html')outside.push(r.request().url());
    return r.abort();
   });
   for(const source of ['research.html','profile.html']){
    const p=await context.newPage();
    assert((await p.goto(root+source)).ok());
    const entry=p.locator('main').getByRole('link',{name:'Research specializations',exact:true});
    await entry.waitFor();
    if(javaScriptEnabled)assert.equal(await entry.getAttribute('data-research-focus-entry'),'');
    assert.equal(await entry.count(),1,source);
    await entry.press('Enter');
    await p.waitForURL(root+'research-focus.html');
    const h=p.getByRole('heading',{name:'Applied statistics and interpretable machine learning',exact:true});
    assert(await h.isVisible());
    assert.equal(await p.locator('main h1').count(),1);
    assert.equal(await p.locator('.focus-area').count(),3);
    const proof=p.locator('.focus-area a[href^="publications.html#output-"]');
    assert.equal(await proof.count(),5);
    assert.equal(await p.getByRole('link',{name:'ORCID iD',exact:true}).getAttribute('href'),'https://orcid.org/0009-0001-8646-1881');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`overflow at ${width}`);
    if(source==='research.html'){
     const dests=await proof.evaluateAll(xs=>xs.map(x=>x.getAttribute('href')));
     for(const dest of dests){
      const url=new URL(dest,root);
      const before=new URL(p.url());
      const response=await p.goto(url.href);
      // Chromium returns no response for same-document fragment changes.
      if(response)assert(response.ok(),dest);
      else assert.equal(before.pathname,url.pathname,dest);
      assert.equal(p.url(),url.href);
      assert(await p.locator(url.hash).isVisible(),dest);
     }
    }
    await p.close();
   }
   assert.deepEqual(outside,[]);
   await context.close();
   console.log(`Phase 21.2: ${width}px JS=${javaScriptEnabled}; both public entry routes and all five evidence targets passed.`);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
