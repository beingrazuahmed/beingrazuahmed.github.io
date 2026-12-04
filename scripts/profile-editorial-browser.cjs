'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const axe = require.resolve('axe-core/axe.min.js');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const sample='assets/academic/projects/pust-food-dataset/fig05-detection-segmentation-annotations.webp';
const provenance=JSON.parse(fs.readFileSync('documents/research-file-provenance-2026-12-03.json'));
assert.equal(provenance.files.find(x=>x.path===sample).sha256,createHash('sha256').update(fs.readFileSync(sample)).digest('hex'));
assert.equal(provenance.sources.cafeteria_article_figures.article_license_url,'https://creativecommons.org/licenses/by/4.0/');

const root='http://127.0.0.1:8765/';
const scope=[[320,800,false],[390,844,true],[768,900,true],[1024,768,true],[1440,900,true],[1440,900,false]];
const anchors=['#profile-identity','#profile-strengths','#profile-communication','#leadership-innovation','#profile-engagement','#profile-interests'];
async function checkSharedThemes(browser){
 const themeNames=['scientific','executive','quantum','mono'];
 for(const theme of themeNames)for(const mode of ['light','dark']){
  const c=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
  await c.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
  await c.addInitScript(({theme,mode})=>{
    localStorage.setItem('mra-theme',theme);
    localStorage.setItem('mra-mode',mode);
  },{theme,mode});
  try{
   const p=await c.newPage();
   const colors=async route=>{
    assert((await p.goto(root+route,{waitUntil:'load'})).ok());
    return p.evaluate(()=>{
     const body=getComputedStyle(document.body), main=getComputedStyle(document.querySelector('main'));
     return {theme:document.documentElement.dataset.theme,mode:document.documentElement.dataset.mode,
      image:body.backgroundImage,color:body.backgroundColor,
      mainColor:main.backgroundColor,accent:main.getPropertyValue('--accent-2').trim()};
    });
   };
   const profile=await colors('profile.html');
   const other=await colors('experience.html');
   assert.equal(profile.theme,theme);
   assert.equal(profile.mode,mode);
   assert.equal(profile.image,other.image,theme+' '+mode+' backdrop');
   assert.equal(profile.color,other.color,theme+' '+mode+' color');
   assert.equal(profile.accent,other.accent,theme+' '+mode+' accent');
   assert.equal(profile.mainColor,'rgba(0, 0, 0, 0)');
  }finally{await c.close();}
 }
 console.log('Profile: all four shared site themes match in light and dark.');
}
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
    assert.deepEqual(await p.locator('.profile-role-list > li').allTextContents(),[
      'Statistician','Researcher','Data Scientist','Peer Reviewer','Mentor'
    ]);
    assert.match(await p.locator('.profile-deck').first().innerText(),/I build models, then ask what the evidence lets me claim/);
    assert.equal(await p.getByRole('navigation',{name:'On this profile',exact:true}).count(),1);
    for(const route of ['#profile-academic-record','#profile-selected-work','#profile-practice']){
     assert.equal(await p.locator('.profile-outline a[href="'+route+'"]').count(),1);
     assert.equal(await p.locator(route).count(),1);
    }
    const canvas=await p.evaluate(()=>{
      const main=document.querySelector('.profile-flow');
      const chapters=[...main.querySelectorAll(':scope > section')];
      const x=chapters.map(section=>section.firstElementChild.getBoundingClientRect().left);
      return {
        background:getComputedStyle(main).backgroundColor,
        colored:chapters.filter(section=>getComputedStyle(section).backgroundColor!=='rgba(0, 0, 0, 0)'||getComputedStyle(section).backgroundImage!=='none').map(x=>x.id),
        alignment:Math.max(...x)-Math.min(...x)
      };
    });
    assert.equal(canvas.background,'rgba(0, 0, 0, 0)','must inherit the global body backdrop');
    assert.deepEqual(canvas.colored,[],width+' disconnected color bands');
    assert(canvas.alignment<=1,width+' chapters do not share a left edge');

    assert.equal((await p.locator('main h1').innerText()).trim(),'Md. Razu Ahmed');
    assert.deepEqual(await p.locator('[data-profile-front]').evaluateAll(xs=>xs.map(x=>x.id)),
      ['profile-top','profile-selected-work','profile-practice','profile-academic-record']);
    assert.equal(await p.locator('.profile-plates > .profile-plate').count(),3);
    assert.match(await p.locator('#profile-ckd h3').innerText(), /CKD benchmark/);
    assert.equal(await p.locator('#profile-selected-work .profile-margin').count(),3);
    assert.equal(await p.locator('#profile-practice a[href="network-mimosa-saha.html"]').count(),1);
    const featured=p.locator('.profile-feature');
    assert.equal(await featured.count(),1);
    assert.equal(await featured.getByRole('link',{name:'Open dataset V2',exact:true}).getAttribute('href'),'https://data.mendeley.com/datasets/fn6yhzjz83/2');
    assert.equal(await featured.getByRole('link',{name:'Read the paper',exact:true}).getAttribute('href'),'https://doi.org/10.1016/j.dib.2026.113262');
    const valueDates=await p.locator('.profile-mini-bars meter').evaluateAll(ms=>ms.map(x=>[x.value,x.min,x.max]));
    const gallery=await p.locator('.profile-plates a[href^="research-case-studies.html#"]').evaluateAll(xs=>xs.map(a=>a.getAttribute('href')));
    assert.deepEqual(gallery,['research-case-studies.html#ckd','research-case-studies.html#dengue','research-case-studies.html#fastica']);
    if(width===1440&&javaScriptEnabled){
      const evidence=await ctx.newPage();
      assert((await evidence.goto(root+'research-case-studies.html')).ok());
      const bottomUp=evidence.locator('#dengue tbody tr').filter({hasText:'District-informed bottom-up LightGBM'});
      const direct=evidence.locator('#dengue tbody tr').filter({hasText:'Direct national LightGBM'});
      const read=async row=>row.locator('meter').evaluate(x=>[x.value,x.min,x.max]);
      assert.deepEqual(valueDates.slice(0,2),[await read(bottomUp),await read(direct)]);
      assert.match(await featured.locator('.profile-feature-facts').innerText(),/720[\s\S]+16|16[\s\S]+720/);
      await evidence.close();
    }

    assert(!await p.locator('main .dossier-opening').count());
    assert.equal(await p.getByRole('link',{name:'Research specializations',exact:true}).count(),1);
    assert.equal(await p.getByRole('link',{name:'Academic CV',exact:true}).getAttribute('href'),'cv.html#academic-application-centre');
    const portrait=await p.locator('.profile-portrait img').evaluate(async img=>{
     await img.decode();
     return {source:[img.naturalWidth,img.naturalHeight],display:img.getBoundingClientRect().width};
    });
    assert.deepEqual(portrait.source,[909,1146]);
    if(width===390)assert(portrait.display>=150,'the phone portrait must be visibly larger');
    if(width===1440)assert(portrait.display>=360,'the desktop portrait must be visibly larger');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow at '+width);
    assert(await p.getByRole('link',{name:'Academic CV',exact:true}).evaluate(a=>a.getBoundingClientRect().bottom<innerHeight),'CV not in first screen '+width);
    assert(await p.getByRole('link',{name:'Research specializations',exact:true}).evaluate(a=>a.getBoundingClientRect().bottom<innerHeight),'research not in first screen '+width);
    await p.keyboard.press('Tab');
    assert(await p.getByRole('link',{name:'Skip to content',exact:true}).evaluate(a=>document.activeElement===a&&a.getBoundingClientRect().top>=0));
    await p.keyboard.press('Enter');
    assert.equal(await p.evaluate(()=>document.activeElement.id),'page-content');
    assert(await featured.locator('img').evaluate(async i=>{i.scrollIntoView();await i.decode();return i.naturalWidth===1599&&i.naturalHeight===680;}));
    await p.evaluate(()=>scrollTo(0,0));
    if(javaScriptEnabled){
     assert(await p.locator('main.profile-editorial-mounted').count()===1);
     for(const anchor of anchors)assert.equal(await p.locator(anchor).count(),1,anchor);
     assert.equal(await p.locator('main .dossier-section-nav').count(),0);
     const more=p.locator('.profile-outline-more');
     await more.locator('summary').click();
     assert.deepEqual(await more.locator('a').evaluateAll(xs=>xs.map(a=>a.getAttribute('href'))), [...anchors,'recognition.html#recognition-training']);
     await more.locator('summary').click();
     if(width===390||width===1440){
      await p.addScriptTag({path:axe});
      for(const mode of ['light','dark']){
       await p.evaluate(mode=>document.documentElement.dataset.mode=mode,mode);
       const issues=await p.evaluate(async()=>(await axe.run('main')).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
       assert.deepEqual(issues,[],String(width)+' '+mode);
      }
     }
     assert.equal(await p.locator('.profile-record-group').count(),3);
     assert.equal(await p.locator('.profile-record-group[open]').count(),0);
     const length=await p.evaluate(()=>document.documentElement.scrollHeight/innerHeight);
     assert(length<6.5,'default profile '+length.toFixed(2)+' screens is over the 6.5-screen limit at '+width+' px');
     await p.locator('[data-profile-leadership]').click();
     assert(await p.locator('#leadership-innovation').isVisible());
     assert.equal(await p.locator('.profile-record-group[open]').count(),1);
     const deep=await ctx.newPage();
     await deep.goto(root+'profile.html#profile-communication');
     assert(await deep.locator('#profile-communication').isVisible());
     await deep.close();
     await p.locator('.profile-record-group').filter({has:p.locator('#profile-communication')}).locator(':scope > summary').click();
     assert(await p.locator('main details.dossier-language-details').count()===1);
     await p.locator('main .dossier-language-details summary').click();
     assert(await p.locator('main .dossier-language-details').evaluate(x=>x.open));
     const links=await p.locator('#profile-selected-work a[href^="research-case-studies.html#"]').evaluateAll(xs=>xs.map(a=>a.getAttribute('href')));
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
  await checkSharedThemes(b);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
