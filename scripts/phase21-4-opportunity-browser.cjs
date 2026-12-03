'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const root='http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const [width,javaScriptEnabled] of [[320,false],[390,true],[1440,true]]){
   const p=await browser.newPage({viewport:{width,height:860},javaScriptEnabled,serviceWorkers:'block'});
   const requests=[];
   await p.route('**/*',r=>{
    requests.push(r.request().url());
    return r.request().url().startsWith(root)?r.continue():r.abort();
   });
   assert((await p.goto(root+'cv.html#academic-application-centre')).ok());
   await p.getByRole('link',{name:'Research opportunity review',exact:true}).press('Enter');
   await p.waitForURL(root+'opportunity-review.html');
   await p.waitForLoadState('load');
   assert.equal(await p.locator('main h1').innerText(),'Research Opportunity Review');
   assert.equal(await p.locator('section[aria-label="Official discovery sources"] a').count(),3);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(javaScriptEnabled){
    const n=requests.length;
    const storeState=()=>p.evaluate(()=>[Object.entries(localStorage).sort(),Object.entries(sessionStorage).sort()]);
    const beforeStore=await storeState();
    const result=p.getByRole('status');
    assert.match(await result.innerText(),/More evidence/);
    assert.equal(await p.locator('#fit-detail li').count(),6);
    const language=p.getByLabel('Language evidence');
    await language.selectOption('blocked');
    assert.match(await result.innerText(),/requirement is not met/);
    assert.match(await p.locator('#fit-detail').innerText(),/Not met: Language evidence/);
    for(const s of await p.locator('select').all()) await s.selectOption('verified');
    await p.getByRole('button',{name:'Review selections',exact:true}).press('Enter');
    assert.match(await result.innerText(),/not an eligibility decision/);
    await p.getByRole('button',{name:'Reset review',exact:true}).press('Enter');
    assert.equal(await p.locator('#fit-detail li').count(),6);
    assert.equal(await language.inputValue(),'unknown');
    assert.equal(requests.length,n);
    assert.deepEqual(await storeState(),beforeStore);
   }else{
    assert.equal(await p.locator('#fit-offline li').count(),6);
    assert(!(await p.locator('#opportunity-fit').isVisible()));
   }
   await p.close();
   console.log(`Phase 21.4: ${width}px JS=${javaScriptEnabled}; official source list, review states, and private fallback tested.`);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
