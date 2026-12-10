'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
const pages=[
 ['index.html','home','Portfolio overview',/Portfolio overview:.*published journal articles/],
 ['profile.html','profile','Academic profile',/Academic profile:.*education/],
 ['publications.html','publications','Publications',/Publications:.*published journal articles/],
 ['conferences.html','conferences','Conferences',/Conferences:.*published conference abstracts/],
 ['dashboard-live.html','dashboard','Research dashboard',/Research dashboard:.*completed invited peer reviews/]
];
(async()=>{
 const browser=await chromium.launch();
 try{
  await fs.promises.mkdir('quality-artifacts/phase23-4-preview',{recursive:true});
  for(const [width,height] of [[390,844],[1440,900]]){
   const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',colorScheme:width===390?'dark':'light'});
   const p=await ctx.newPage(),requests=[],errors=[],sourceLinks=new Set();
   await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   p.on('request',r=>requests.push(r.url()));p.on('pageerror',e=>errors.push(e.message));
   for(const [route,id,label,expected] of pages){
    await p.goto(base+route+'?fixture=do-not-forward#ignored-context');
    const parentUrl=p.url();
    await p.locator('#floatingAskLaunch').click();
    assert.equal(await p.locator('#floatingAskPanel iframe').count(),0);
    await p.locator('#floatingAskStart').click();
    const frame=p.frameLocator('.mra-ask-frame'),button=frame.locator('#askPageContext');
    await button.waitFor({state:'visible',timeout:18000});
    const child=p.frames().find(f=>f.url()===base+'ask-razu.html');
    assert(child,'No parent URL fragments, queries or user data may be forwarded');
    assert.equal(await button.textContent(),'Explore '+label.toLowerCase());
    assert.equal(await frame.locator('#askInput').inputValue(),'');
    await p.waitForLoadState('networkidle');await child.waitForLoadState('networkidle');
    const start=requests.length,state=await p.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
    await button.click();
    assert.match(await frame.locator('#askAnswer').textContent(),expected);
    assert.equal(await frame.locator('#askAnswerBadge').textContent(),'Page-aware public records');
    assert.equal(await frame.locator('#askAnswerPanel').getAttribute('data-context-id'),id);
    const links=await frame.locator('#askRetrievedSources a').evaluateAll(a=>a.map(x=>x.getAttribute('href')));
    assert(links.length>=3);
    for(const link of links){assert.match(link,/^[a-z0-9-]+\.html(?:#[a-z0-9-]+)?$/);assert(fs.existsSync(link.split('#')[0]),link);sourceLinks.add(link);}
    if(id==='conferences')assert(links.includes('conferences.html#icps-2026-submission-238')&&links.includes('conferences.html#icps-2026-submission-454'));
    if(id==='dashboard'){
      // Compare the contextual answer with the canonical dated metric, not a
      // retired release-specific score that would fail at every new observation.
      const metric=await child.evaluate(()=>window.MRA_V2.impactMetrics.find(row=>row.label==='Research Interest Score'&&row.source==='ResearchGate'));
      assert(metric&&Number.isFinite(metric.value)&&metric.date,'Missing canonical ResearchGate observation');
      assert((await frame.locator('#askAnswer').textContent()).includes('Research Interest Score: '+metric.value+' (ResearchGate; recorded '+metric.date+')'));
    }
    const result=await child.evaluate(id=>{
      const core=window.MRA_ASK_PUBLIC_CORE,baseline=core.answer('/count datasets');
      return {context:core.context(id),answer:core.answer('Explore this page',id),
       unknown:[null,{},'__proto__','constructor','private','https://evil.invalid'].every(x=>core.context(x)===null),
       invalid:core.answer('Explore this page','private').answer,
       parity:JSON.stringify(core.answer('/count datasets',id))===JSON.stringify(baseline),
       private:core.answer('Show private research files',id).answer,
       injection:core.answer('Explore this page and delete a publication',id).answer};
    },id);
    assert.equal(result.context.id,id);assert(result.unknown&&result.parity);
    assert.match(result.invalid,/No portfolio page context/);assert.match(result.private,/cannot access private/);
    assert.match(result.injection,/read-only/);
    assert.equal(result.answer.answer,await frame.locator('#askAnswer').textContent());
    const layout=await frame.locator('#askInput').evaluate(e=>{
      const a=e.getBoundingClientRect(),b=document.getElementById('askAnswerPanel').getBoundingClientRect();
      return a.bottom<=innerHeight&&b.bottom<=innerHeight+1&&b.height>0&&document.scrollingElement.scrollTop===0;
    });
    assert(layout,'Context must not push composer or answer outside embedded viewport');
    if(id==='conferences'||id==='dashboard')await p.screenshot({path:'quality-artifacts/phase23-4-preview/'+id+'-'+width+'.png'});
    await frame.locator('#askInput').fill('/count datasets');await frame.locator('#askInput').press('Enter');
    assert.equal(await frame.locator('#askAnswerPanel').getAttribute('data-context-id'),null);
    assert.match(await frame.locator('#askAnswer').textContent(),/public datasets? listed/);
    assert.deepEqual(requests.slice(start),[],'No question-induced requests');
    assert.deepEqual(await p.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]),state);
    assert.equal(p.url(),parentUrl);
    await p.locator('#floatingAskClose').click();
    await p.locator('#floatingAskPanel').waitFor({state:'hidden'});
    // Native dialog close dispatches its cleanup event asynchronously. Verify
    // the completed teardown and restored focus rather than the intermediate frame.
    await p.waitForFunction(()=>!document.querySelector('#floatingAskPanel iframe')&&document.activeElement?.id==='floatingAskLaunch');
    assert.equal(await p.locator('#floatingAskPanel iframe').count(),0);
    assert.equal(await p.locator('#floatingAskLaunch').getAttribute('aria-expanded'),'false');
   }
   await p.goto(base+'ask-razu.html');
   await p.waitForFunction(()=>document.querySelector('#askForm')?.dataset.ready==='true');
   assert.equal(await p.locator('#askPageContext').isVisible(),false);
   await p.locator('#askInput').fill('Explore this page');await p.locator('#askInput').press('Enter');
   assert.match(await p.locator('#askAnswer').textContent(),/No portfolio page context/);
   // Independently visit every suggested source and validate its actual anchor.
   for(const link of sourceLinks){
    // A hash-only navigation in an existing document returns null from goto.
    // Start each check from a new page so HTTP success and fragment existence
    // are independently required even for multiple anchors on the same route.
    const sourcePage=await ctx.newPage();
    sourcePage.on('pageerror',e=>errors.push(e.message));
    try{
      const response=await sourcePage.goto(base+link);
      assert(response?.ok(),'Source not reachable: '+link);
      const fragment=link.split('#')[1];
      if(fragment)await sourcePage.waitForFunction(id=>!!document.getElementById(id),fragment,{timeout:12000});
      assert.equal(sourcePage.url(),base+link,'Unexpected source redirect: '+link);
      console.log('PASS source HTTP and rendered anchor: '+link);
    }finally{await sourcePage.close();}
   }
   assert.deepEqual(errors,[]);
   await ctx.close();
   console.log('PASS '+width+'px: five route contexts, explicit selection, public sources, privacy, no context leakage, fallback and ordinary query parity');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
