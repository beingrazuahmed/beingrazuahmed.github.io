'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const axe = require.resolve('axe-core/axe.min.js');
const root='http://127.0.0.1:8765/';
const scope=[[320,800,false],[390,844,true],[768,900,true],[1024,768,true],[1440,900,true],[1440,900,false]];
const anchors=['#profile-identity','#profile-strengths','#profile-communication','#leadership-innovation','#profile-engagement','#profile-interests'];
(async()=>{
 const b=await chromium.launch();
 try{
  for(const [width,height,javaScriptEnabled] of scope){
   const ctx=await b.newContext({viewport:{width,height},javaScriptEnabled,reducedMotion:'reduce'});
   const outside=[];
   await ctx.route('**/*',r=>{
    if(r.request().url().startsWith(root))return r.continue();
    if(r.request().frame().url().startsWith(root+'profile.html'))outside.push(r.request().url());
    return r.abort();
   });
   try{
    const p=await ctx.newPage();
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    assert((await p.goto(root+'profile.html',{waitUntil:'load'})).ok());
    assert.equal(await p.locator('main h1:visible').count(),1);
    assert.equal((await p.locator('main h1').innerText()).trim(),'Md. Razu Ahmed');
    assert.equal(await p.locator('main [data-profile-front]').count(),3);
    assert.equal(await p.locator('.profile-plates > .profile-plate').count(),4);
    const valueDates=await p.locator('.profile-mini-bars meter').evaluateAll(ms=>ms.map(x=>[x.value,x.min,x.max]));
    const gallery=await p.locator('.profile-plates a[href^="research-case-studies.html#"]').evaluateAll(xs=>xs.map(a=>a.getAttribute('href')));
    assert.deepEqual(gallery,['research-case-studies.html#ckd','research-case-studies.html#dengue','research-case-studies.html#fastica','research-case-studies.html#cafeteria']);
    if(width===1440&&javaScriptEnabled){
      const evidence=await ctx.newPage();
      assert((await evidence.goto(root+'research-case-studies.html')).ok());
      const bottomUp=evidence.locator('#dengue tbody tr').filter({hasText:'District-informed bottom-up LightGBM'});
      const direct=evidence.locator('#dengue tbody tr').filter({hasText:'Direct national LightGBM'});
      const read=async row=>row.locator('meter').evaluate(x=>[x.value,x.min,x.max]);
      assert.deepEqual(valueDates.slice(0,2),[await read(bottomUp),await read(direct)]);
      const training=evidence.locator('#cafeteria tbody tr').filter({hasText:'Training'});
      const origin=Number((await training.locator('td').first().innerText()).trim());
      assert.deepEqual(valueDates.slice(2),[[origin,0,1600],await read(training)]);
      await evidence.close();
    }

    assert(!await p.locator('main .dossier-opening').count());
    assert.equal(await p.getByRole('link',{name:'Research specializations',exact:true}).count(),1);
    assert.equal(await p.getByRole('link',{name:'Academic CV',exact:true}).getAttribute('href'),'cv.html#academic-application-centre');
    assert(await p.locator('.profile-portrait img').evaluate(async img=>{await img.decode();return img.naturalWidth===909;}));
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow at '+width);
    assert(await p.getByRole('link',{name:'Academic CV',exact:true}).evaluate(a=>a.getBoundingClientRect().bottom<innerHeight),'CV not in first screen '+width);
    assert(await p.getByRole('link',{name:'Research specializations',exact:true}).evaluate(a=>a.getBoundingClientRect().bottom<innerHeight),'research not in first screen '+width);
    await p.keyboard.press('Tab');
    assert(await p.getByRole('link',{name:'Skip to content',exact:true}).evaluate(a=>document.activeElement===a&&a.getBoundingClientRect().top>=0));
    await p.keyboard.press('Enter');
    assert.equal(await p.evaluate(()=>document.activeElement.id),'page-content');
    if(javaScriptEnabled){
     assert(await p.locator('main.profile-editorial-mounted').count()===1);
     for(const anchor of anchors)assert.equal(await p.locator(anchor).count(),1,anchor);
     if(width===390||width===1440){
      await p.addScriptTag({path:axe});
      for(const mode of ['light','dark']){
       await p.evaluate(mode=>document.documentElement.dataset.mode=mode,mode);
       const issues=await p.evaluate(async()=>(await axe.run('main')).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
       assert.deepEqual(issues,[],String(width)+' '+mode);
      }
     }
     assert(await p.locator('main details.dossier-language-details').count()===1);
     await p.locator('main .dossier-language-details summary').click();
     assert(await p.locator('main .dossier-language-details').evaluate(x=>x.open));
     const links=await p.locator('.profile-research-index a').evaluateAll(xs=>xs.map(a=>a.getAttribute('href')));
     assert.equal(links.length,4);
     for(const link of links){
      const u=new URL(link,root);
      const res=await p.goto(u.href);
      if(res)assert(res.ok(),link);
      assert(await p.locator(u.hash).isVisible(),link);
     }
    }else{
     assert.equal(await p.locator('[data-profile-leadership]').getAttribute('href'),'cv.html#cvLeadership');
    }
    assert.deepEqual(outside,[]);
    assert.deepEqual(errors,[]);
   } finally {await ctx.close();}
   console.log('Profile: '+width+'px JS='+javaScriptEnabled+' identity, links, keyboard and layout passed.');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
