'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),{chromium,firefox,webkit}=require('playwright');
const engines={chromium,firefox,webkit},engine=process.env.PHASE1618_ENGINE,profile=process.env.PHASE1618_PROFILE;
const compact=profile==='touch'||profile==='slow-touch',slow=profile==='slow-touch',forced=profile==='forced-keyboard';
assert(Object.hasOwn(engines,engine)&&['desktop-keyboard','touch','slow-touch','forced-keyboard'].includes(profile));
const origin='http://127.0.0.1:8765/',out='quality-artifacts';
const routes=[
 {url:'index.html',id:'home',render:'home'},
 {url:'publications.html',id:'publications',render:'publications'},
 {url:'dashboard-live.html',id:'dashboard',render:'dashboard'},
 {url:'network.html',id:'network'},
 {url:'scientific-figures/',id:'figure'},
 {url:'scientific-figures/density-surface/?mode=2d',id:'density'}
];
const report={engine,profile,delay:slow?'220ms on local documents, scripts, styles and images':null,delayed:0,routes:[],tasks:[],limits:'Browser emulation, not participant-based HCI or accessibility certification. Timing samples are diagnostic only.'};
async function settle(page,entry){
 if(entry.render)await page.waitForFunction(x=>window.__MRA_PAGE_RENDERED__===x,entry.render,{timeout:25000});
 if(entry.id==='network')await page.locator('.network-chapter-nav[data-context-ready="true"]').waitFor({timeout:20000});
 await page.waitForFunction(()=>!document.querySelector('link[data-mra-full-css][data-mra-href]')||window.__MRA_FULL_STYLES_READY__===true,null,{timeout:20000});
 await page.getByRole('heading',{level:1}).first().waitFor({state:'visible'});
}
async function input(page,locator){
 if(compact){await locator.tap();return;}
 await locator.focus();assert(await locator.evaluate(e=>e===document.activeElement),'Keyboard focus did not reach the intended control');await page.keyboard.press('Enter');
}
async function task(name,fn){const start=Date.now();try{await fn();report.tasks.push({name,passed:true,elapsedMs:Date.now()-start});}catch(e){report.tasks.push({name,passed:false,elapsedMs:Date.now()-start,error:String(e.message).slice(0,2500)});}}
(async()=>{
 await fs.mkdir(out,{recursive:true});const b=await engines[engine].launch();
 try{
  const c=await b.newContext({viewport:compact?{width:390,height:844}:{width:1440,height:900},hasTouch:compact,reducedMotion:'reduce',forcedColors:forced?'active':'none',acceptDownloads:true,serviceWorkers:'block'});
  await c.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin!==new URL(origin).origin)return r.abort();
   if(slow&&['document','script','stylesheet','image'].includes(r.request().resourceType())){
    report.delayed++;await new Promise(resolve=>setTimeout(resolve,220));
   }
   return r.continue();
  });
  for(const entry of routes){
   const p=await c.newPage(),errors=[],http=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(new URL(r.url()).origin===new URL(origin).origin&&r.status()>=400)http.push({status:r.status(),path:new URL(r.url()).pathname});});
   const result={id:entry.id,errors,http};
   try{
    // Test-runner instrumentation before navigation; leave the page CSP intact.
    await p.addInitScript({path:require.resolve('axe-core/axe.min.js')});
    const response=await p.goto(new URL(entry.url,origin).href,{waitUntil:'load',timeout:45000});assert.equal(response.status(),200);
    await settle(p,entry);
    result.geometry=await p.evaluate(()=>({width:document.documentElement.clientWidth,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,forced:matchMedia('(forced-colors: active)').matches}));
    assert(result.geometry.overflow<=2,'Unexpected horizontal overflow: '+JSON.stringify(result.geometry));
    assert.equal(result.geometry.forced,forced);
    result.axe=await p.evaluate(async()=>{const result=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});const map=v=>({id:v.id,impact:v.impact,nodes:v.nodes.slice(0,8).map(n=>n.target)});return{violations:result.violations.map(map),manual:result.incomplete.map(map)};});
    await p.screenshot({path:out+'/'+entry.id+'.png',scale:'css',fullPage:false,timeout:20000});
    assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
    result.passed=true;
   }catch(e){result.passed=false;result.error=String(e.message).slice(0,2500);}
   finally{report.routes.push(result);await p.close();}
  }
  const p=await c.newPage();
  try{
   await task('Find publications from the homepage',async()=>{
    await p.goto(origin);await settle(p,routes[0]);
    if(compact)await input(p,p.locator('#menuBtn'));
    const root=p.locator(compact?'#mobilePanel':'#primaryNav');
    await input(p,root.locator('a[href="publications.html"]').first());
    await p.waitForURL('**/publications.html');await settle(p,routes[1]);
   });
   await task('Increase reading size and restore it',async()=>{
    await p.goto(origin);await settle(p,routes[0]);
    const trigger=p.locator('#textSizeTrigger');await input(p,trigger);
    await p.locator('#textSizePanel').waitFor({state:'visible'});assert.equal(await trigger.getAttribute('aria-expanded'),'true');
    for(const n of ['120','100']){
     const opt=p.locator('.text-size-option[data-text-scale="'+n+'"]');await input(p,opt);
     await p.waitForFunction(s=>document.documentElement.dataset.textScale===s,n);
     assert.equal(await opt.getAttribute('aria-pressed'),'true');
    }
    await input(p,p.locator('#textSizeClose'));assert.equal(await trigger.getAttribute('aria-expanded'),'false');
   });
   await task('Read the scientific table and export its data',async()=>{
    await p.goto(new URL(routes[4].url,origin).href);await settle(p,routes[4]);
    const table=p.getByRole('table',{name:'Reported national forecast errors'});
    assert.equal(await table.getByRole('rowheader').count(),4);
    const [download]=await Promise.all([p.waitForEvent('download',{timeout:15000}),input(p,p.getByRole('link',{name:'Download data (CSV)'}))]);
    assert.equal(download.suggestedFilename(),'dengue-wmape.csv');
    assert.deepEqual(await fs.readFile(await download.path()),await fs.readFile('scientific-figures/dengue-wmape.csv'));
   });
   await task('Read a scientific result without enabling 3D',async()=>{
    await p.goto(new URL(routes[5].url,origin).href);await settle(p,routes[5]);
    assert(await p.getByRole('table',{name:'Selected density values'}).isVisible());
    assert.equal(await p.locator('#surface-panel').isVisible(),false);
   });
  }finally{await p.close();}
 }finally{
  await b.close();
  await fs.writeFile(out+'/phase1618-regression.json',JSON.stringify(report,null,2)+'\n');
 }
 const bad=report.routes.filter(x=>!x.passed||x.axe?.violations.some(v=>['critical','serious'].includes(v.impact))).map(x=>({id:x.id,error:x.error,violations:x.axe?.violations}));
 assert.equal(report.routes.length,routes.length);assert.deepEqual(bad,[],'Route or serious accessibility issues: '+JSON.stringify(bad));
 assert.equal(report.tasks.length,4);assert.deepEqual(report.tasks.filter(x=>!x.passed),[],'Failed user tasks: '+JSON.stringify(report.tasks.filter(x=>!x.passed)));
 if(slow)assert(report.delayed>0,'No delayed requests were exercised');
 console.log(JSON.stringify({engine,profile,routes:report.routes.length,tasks:report.tasks.length,delayed:report.delayed,advisories:report.routes.flatMap(x=>x.axe?.violations??[]).length}));
})().catch(e=>{console.error(e);process.exitCode=1;});
