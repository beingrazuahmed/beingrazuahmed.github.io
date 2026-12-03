'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {chromium,webkit}=require('playwright');
const repo=path.resolve(__dirname,'..'), origin='http://127.0.0.1:8765/';
const widths=[
  {name:'small phone',viewport:{width:320,height:740},isMobile:true,hasTouch:true},
  {name:'phone landscape',viewport:{width:667,height:375},isMobile:true,hasTouch:true},
  {name:'tablet',viewport:{width:820,height:1180},isMobile:true,hasTouch:true},
  {name:'wide desktop',viewport:{width:1440,height:900},isMobile:false,hasTouch:false},
];
const label='Browse public records';
const starter=fs.readFileSync(path.join(repo,'ask-razu.html'),'utf8');
const budget=350*1024;
const direct=[...new Set([...starter.matchAll(/(?:src|href)="([^"?]+)\?v=[^"]+"/g)].map(m=>m[1]))];
assert(direct.every(x=>/^[a-z0-9.-]+\.(?:js|css)$/.test(x)));
const bytes=zlib.gzipSync(starter).length+direct.reduce((n,f)=>n+zlib.gzipSync(fs.readFileSync(path.join(repo,f))).length,0);
assert(bytes<budget,'Gzipped bootstrap exceeded the budget: '+bytes);
assert(!/fonts\.googleapis|fonts\.gstatic/.test(starter),'Ask Razu boots with system fonts');
assert([...starter.matchAll(/<script\b[^>]+>/g)].every(m=>/\bdefer\b/.test(m[0])),'Scripts must not block rendering');
const engines={chromium,webkit};
const engine=process.env.ASK_BROWSER||'chromium';
assert(Object.hasOwn(engines,engine));
const ready=page=>page.waitForFunction(()=>document.querySelector('#askForm')?.dataset.ready==='true');
const noOverflow=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
async function context(browser,configuration){
  const ctx=await browser.newContext(configuration);
  await ctx.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  return ctx;
}

(async()=>{
  const browser=await engines[engine].launch();
  try {
    for (const {name,...configuration} of widths){
      const ctx=await context(browser,{...configuration,reducedMotion:'reduce'});
      const page=await ctx.newPage(), errors=[], requests=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>requests.push(r.url()));
      assert((await page.goto(origin+'ask-razu.html')).ok());
      await ready(page);
      assert.equal(await noOverflow(page),true,name);
      assert.equal(await page.locator('#askLiteIntro').count(),0,name);
      assert(requests.every(x=>x.startsWith(origin)),'No external bootstrap requests');
      const buttons=await page.getByRole('region',{name:'Quick commands'}).getByRole('button').all();
      assert.equal(buttons.length,3);
      for (const element of buttons) {
        const bounds=await element.boundingBox();
        assert(bounds && bounds.height>=44 && bounds.x>=0 && bounds.x+bounds.width<=configuration.viewport.width+1,name);
      }
      const networkBefore=requests.length;
      await ctx.setOffline(true);
      await buttons[0].press('Enter');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'askAnswerPanel');
      assert.match(await page.locator('#askAnswer').innerText(),/public datasets? listed/i);
      await page.getByRole('region',{name:'Portfolio answer'}).press('Escape');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'askInput');
      await page.getByRole('button',{name:'Ask another question'}).click();
      assert.equal(await page.locator('#askInput').inputValue(),'');
      assert.deepEqual(requests.slice(networkBefore),[],'No request made while answering offline after load');
      assert.deepEqual(errors,[]);
      console.log(engine,name,'passed offline-after-load, keyboard, reduced motion and sizing');
      await ctx.close();
    }

    const bypass=await context(browser,{javaScriptEnabled:false,
      viewport:{width:320,height:740},isMobile:true,hasTouch:true});
    const staticPage=await bypass.newPage();
    assert((await staticPage.goto(origin+'ask-razu.html')).ok());
    assert.equal(await staticPage.getByRole('heading',{name:'Ask Razu AI',exact:true}).count(),1);
    assert.equal(await staticPage.getByText(/These links do not need JavaScript/).count(),1);
    const browse=staticPage.getByRole('navigation',{name:label});
    assert.equal(await browse.getByRole('link').count(),4);
    await browse.getByRole('link',{name:'Public datasets',exact:true}).press('Enter');
    await staticPage.waitForURL(origin+'publications.html#published-dataset');
    assert.equal(await staticPage.locator('#published-dataset').count(),1);
    await bypass.close();

    const slow=await context(browser,{isMobile:true,hasTouch:true,viewport:{width:360,height:740}});
    const slowPage=await slow.newPage();
    if(engine==='chromium') {
      const cdp=await slow.newCDPSession(slowPage);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions',{
        offline:false,latency:250,downloadThroughput:90_000,uploadThroughput:28_000,
        connectionType:'cellular3g'});
    }
    let release;
    const blockedUntilFallback=new Promise(resolve=>{release=resolve;});
    await slowPage.route('**/v2-app.js?*',async route=>{
      await blockedUntilFallback;
      await route.continue();
    });
    try {
      assert((await slowPage.goto(origin+'ask-razu.html',{waitUntil:'commit'})).ok());
      const staticLinks=slowPage.getByRole('navigation',{name:label});
      await staticLinks.waitFor({state:'visible'});
      assert.equal(await staticLinks.getByRole('link').count(),4);
      assert.equal(await slowPage.locator('#askForm').count(),0,'Fallback appears before bootstrap');
      const fallbackLink=staticLinks.getByRole('link',{name:'Research publications',exact:true});
      // Keyboard-focus a fallback link without activating it.
      await fallbackLink.press('Shift');
      assert.equal(await fallbackLink.evaluate(el=>el===document.activeElement),true);
      release();
      await ready(slowPage);
      assert.equal(await slowPage.evaluate(()=>document.activeElement.id),'askInput','Do not lose keyboard focus during render');
      await slowPage.locator('#askInput').fill('/count datasets');
      await slowPage.locator('#askInput').press('Enter');
      assert.match(await slowPage.locator('#askAnswer').innerText(),/public datasets? listed/i);
      assert.equal(await noOverflow(slowPage),true);
    } finally {
      release();
      await slow.close();
    }
    console.log(engine,'passed static no-JS, delayed boot and focus preservation;',bytes,'gzip bytes of direct assets and HTML');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
