'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
const pages=["index.html","profile.html","publications.html","conferences.html","dashboard-live.html"];
const sizes=[[390,844],[768,1024],[1024,768],[1280,720],[1366,768],[1440,900]];
(async()=>{
 const b=await chromium.launch();
 try{
  for(const [width,height] of sizes){
   const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});
   await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   for(const route of pages){
    assert((await p.goto(base+route)).ok(),route);
    const launch=p.locator('#floatingAskLaunch'),panel=p.locator('#floatingAskPanel'),close=p.locator('#floatingAskClose');
    await launch.waitFor({state:'visible'});
    assert.equal(await launch.count(),1);assert.equal(await panel.count(),1);
    assert.equal(await launch.getAttribute('href'),'ask-razu.html');
    assert.equal(await panel.isVisible(),false);
    const box=await launch.boundingBox();
    assert(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1);
    await launch.press('Enter');await panel.waitFor({state:'visible'});
    assert.equal(await launch.getAttribute('aria-expanded'),'true');
    assert(await close.evaluate(e=>e===document.activeElement));
    const bounds=await panel.boundingBox();
    assert(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width+1&&bounds.y+bounds.height<=height+1);
    assert.equal(await panel.locator('input,textarea,form,iframe').count(),0);
    assert.deepEqual(await panel.locator('a').evaluateAll(a=>a.map(x=>x.getAttribute('href'))),['ask-razu.html#topic=shap','ask-razu.html#command=datasets','ask-razu.html#command=dengue','ask-razu.html#command=bibtex','ask-razu.html']);
    await p.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
    assert.equal(await launch.getAttribute('aria-expanded'),'false');
    assert(await launch.evaluate(e=>e===document.activeElement));
    await launch.click();await close.click();await panel.waitFor({state:'hidden'});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   }
   await p.close();
   console.log('PASS: five entry pages at '+width+'x'+height);
  }
  const nojs=await b.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
  await nojs.goto(base+'index.html');
  await nojs.locator('#floatingAskLaunch').click();
  await nojs.waitForURL(base+'ask-razu.html');
  assert(await nojs.locator('#askLiteHeading').isVisible());
  await nojs.close();
  console.log('PASS: JavaScript-disabled fallback and 30 responsive launcher journeys');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
