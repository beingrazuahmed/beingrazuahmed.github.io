'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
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
    assert.equal(await launch.getAttribute('aria-label'),'Open Ask Razu AI');
    assert.equal(await launch.locator('.mra-ask-orb').count(),1);
    assert.equal(await launch.locator('.mra-ask-launch-copy').isVisible(),false);
    assert.equal(await launch.locator('.mra-ask-launch-arrow').isVisible(),false);
    const box=await launch.boundingBox();
    const expectedSize=width<=480?48:52;
    assert(Math.abs(box.width-expectedSize)<=1&&Math.abs(box.height-expectedSize)<=1,'Icon-only circular launcher must be '+expectedSize+'px at '+width+'px: '+JSON.stringify(box));
    const launcherStyle=await launch.evaluate(el=>{
      const s=getComputedStyle(el),icon=el.querySelector('.mra-ask-orb');
      const rect=icon.getBoundingClientRect(),outer=el.getBoundingClientRect();
      return {radius:s.borderTopLeftRadius,visible:rect.width>0&&rect.height>0,
        centered:Math.abs((rect.left+rect.right-outer.left-outer.right)/2)<=1&&Math.abs((rect.top+rect.bottom-outer.top-outer.bottom)/2)<=1};
    });
    assert.equal(launcherStyle.radius,'50%','Launcher should remain circular');
    assert(launcherStyle.visible&&launcherStyle.centered,'Original AI orb must remain visible and centered');
    assert(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1);
    await launch.press('Enter');await panel.waitFor({state:'visible'});
    assert.equal(await launch.getAttribute('aria-expanded'),'true');
    assert(await close.evaluate(e=>e===document.activeElement));
    const bounds=await panel.boundingBox();
    assert(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width+1&&bounds.y+bounds.height<=height+1);
    assert.equal(await panel.locator('input,textarea,form,iframe').count(),0);
    assert.deepEqual(await panel.locator('a').evaluateAll(a=>a.map(x=>x.getAttribute('href'))),['ask-razu.html#topic=shap','ask-razu.html#command=datasets','ask-razu.html#command=dengue','ask-razu.html#command=bibtex','ask-razu.html']);
    const assertClosed=async()=>{
      await panel.waitFor({state:'hidden'});
      await p.waitForFunction(()=>{const a=document.getElementById('floatingAskLaunch');return a?.getAttribute('aria-expanded')==='false'&&document.activeElement===a;});
      assert.equal(await launch.getAttribute('aria-expanded'),'false');
      assert(await launch.evaluate(e=>e===document.activeElement));
    };
    await p.keyboard.press('Escape');await assertClosed();
    await launch.click();await close.click();await assertClosed();
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    // The homepage launcher must not obstruct the newly featured publication.
    if(route==='index.html'){
      const featured=p.locator('.selected-works-grid a[href="publications.html?status=published#output-ai-employment"]');
      await featured.waitFor({state:'visible'});
      await featured.click({trial:true});
    }
   }
   await p.close();
   console.log('PASS: five entry pages at '+width+'x'+height);
  }
  await fs.mkdir('quality-artifacts/phase23-1-preview',{recursive:true});
  for(const [width,height] of [[390,844],[1440,900]]){
    for(const mode of ['light','dark']){
      const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce',colorScheme:mode});
      await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
      await p.goto(base+'index.html');
      await p.evaluate(m=>{document.documentElement.dataset.mode=m;},mode);
      const launch=p.locator('#floatingAskLaunch');
      assert.equal(await launch.locator('.mra-ask-orb').count(),1);
      await launch.click();
      const panel=p.locator('#floatingAskPanel');
      await panel.waitFor({state:'visible'});
      assert.equal(await panel.locator('.mra-ask-topic-icon').count(),4);
      assert.equal(await panel.evaluate(e=>getComputedStyle(e).animationName),'none');
      assert(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      if(width<=480){
        const rect=await panel.boundingBox();
        assert(Math.abs(rect.x-(width-rect.x-rect.width))<=2,'mobile sheet must have equal side margins');
        assert(rect.x>=7&&rect.x<=9,'mobile sheet uses intended 8px inset');
      }
      await p.screenshot({path:'quality-artifacts/phase23-1-preview/'+width+'-'+mode+'.png'});
      await p.close();
    }
  }
  console.log('PASS: light/dark responsive visual snapshots and reduced-motion checks');
  const prompts=[['topic=shap','Which studies used SHAP?',/SHAP/i],['command=datasets','/count datasets',/public dataset/i],['command=dengue','/search dengue',/dengue/i],['command=bibtex','/cite bibtex',/For BibTeX, open the export centre/]];
  const deep=await b.newPage({viewport:{width:390,height:844}});
  await deep.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  for(const [fragment,prompt,answer] of prompts){
    await deep.goto(base+'index.html');
    await deep.locator('#floatingAskLaunch').click();
    const target='ask-razu.html#'+fragment;
    await deep.locator('#floatingAskPanel a[href="'+target+'"]').click();
    await deep.waitForURL(base+target);
    await deep.locator('#askAnswerPanel.has-answer').waitFor({state:'visible',timeout:12000});
    assert.equal(await deep.locator('#askInput').inputValue(),prompt);
    assert.match(await deep.locator('#askAnswer').innerText(),answer);
    assert.equal(await deep.locator('[id="'+fragment+'"]').count(),1);
  }
  await deep.close();
  console.log('PASS: four fixed prompts return expected public answers');
  const nojs=await b.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
  await nojs.goto(base+'index.html');
  await nojs.locator('#floatingAskLaunch').click();
  await nojs.waitForURL(base+'ask-razu.html');
  assert(await nojs.locator('#askLiteHeading').isVisible());
  await nojs.close();
  console.log('PASS: JavaScript-disabled fallback and 30 responsive launcher journeys');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
