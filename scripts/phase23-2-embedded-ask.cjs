'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch();
 try{
  await fs.mkdir('quality-artifacts/phase23-2-preview',{recursive:true});
  for(const [width,height] of [[320,740],[390,844],[768,1024],[1440,900]]){
   const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',colorScheme:width===390?'dark':'light'});
   await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   const p=await ctx.newPage(),req=[],errors=[];
   p.on('request',r=>req.push(r.url()));p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base+'index.html');
   const launch=p.locator('#floatingAskLaunch'),panel=p.locator('#floatingAskPanel'),start=p.locator('#floatingAskStart');
   await launch.click();assert.equal(await panel.locator('iframe').count(),0);
   assert(!req.some(u=>new URL(u).pathname==='/ask-razu.html'));
   await start.click();
   const frame=p.frameLocator('.mra-ask-frame'),input=frame.locator('#askInput');
   await input.waitFor({state:'visible',timeout:16000});
   await p.locator('.mra-ask-frame').waitFor({state:'visible'});
   assert.equal(await frame.locator('html').getAttribute('data-ask-embedded'),'true');
   assert.equal(await frame.locator('#site-header').isVisible(),false);
   assert.equal(await p.locator('.mra-ask-frame').getAttribute('sandbox'),'allow-scripts allow-same-origin');
   await p.screenshot({path:'quality-artifacts/phase23-2-preview/'+width+'-ready.png'});
   const before=req.length,stores=await p.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
   for(const [q,answer] of [['/count datasets',/public datasets? listed/i],['/cite bibtex',/For BibTeX/i],['রাজু কতটি পিয়ার রিভিউ করেছেন?',/পিয়ার রিভিউ/i],['Show private research files',/cannot access private/i]]){
    await input.fill(q);
    if(q==='/cite bibtex')await frame.locator('#askSend').click();else await input.press('Enter');
    assert.match(await frame.locator('#askAnswer').innerText(),answer,q);
    assert.equal(p.url(),base+'index.html');
    const layout=await input.evaluate(e=>{
      const box=e.getBoundingClientRect(),answer=document.getElementById('askAnswerPanel'),ab=answer.getBoundingClientRect();
      return {composerVisible:box.top>=0&&box.bottom<=innerHeight&&box.left>=0&&box.right<=innerWidth,
        answerContained:ab.top>=box.bottom&&ab.bottom<=innerHeight+1&&ab.height>0,documentScroll:document.scrollingElement.scrollTop};
    });
    assert(layout.composerVisible&&layout.answerContained,'Composer and answer must remain in the embedded viewport at '+width+': '+JSON.stringify(layout));
    assert.equal(layout.documentScroll,0,'Only the answer region may scroll');
   }
   assert.deepEqual(req.slice(before),[],'Queries must not initiate network requests');
   assert.deepEqual(await p.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]),stores);
   assert.equal(await frame.locator('html').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
   await input.fill('/count datasets');await input.press('Enter');
   await p.screenshot({path:'quality-artifacts/phase23-2-preview/'+width+'.png'});
   await input.press('Escape');
   await panel.waitFor({state:'hidden'});
   await p.waitForFunction(()=>!document.querySelector('.mra-ask-frame')&&document.activeElement?.id==='floatingAskLaunch');
   await launch.click();await start.click();
   await p.locator('.mra-ask-frame').waitFor({state:'visible'});
   assert.equal(await p.frameLocator('.mra-ask-frame').locator('#askInput').inputValue(),'');
   await p.locator('#floatingAskBack').click();
   assert.equal(await panel.locator('iframe').count(),0);
   assert.deepEqual(errors,[]);
   await ctx.close();console.log('PASS embedded conversation, privacy, reset and Escape at '+width);
  }
  const ctx=await browser.newContext({viewport:{width:390,height:844}});
  await ctx.route('**/ask-razu-ui.js?*',r=>r.abort());
  const p=await ctx.newPage();
  await p.goto(base+'index.html');await p.locator('#floatingAskLaunch').click();await p.locator('#floatingAskStart').click();
  await p.getByRole('status').filter({hasText:'embedded assistant is unavailable'}).waitFor({state:'visible',timeout:18000});
  assert.equal(await p.locator('#floatingAskPanel iframe').count(),0);
  assert(await p.locator('#floatingAskPanel .mra-floating-ask-primary').isVisible());
  await ctx.close();console.log('PASS unavailable engine fallback');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
