'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
(async()=>{const browser=await chromium.launch();try{
 for(const [width,height] of [[320,640],[390,844],[768,1024],[1024,768],[1440,900]]){
  for(const mode of ['light','dark']){
   const page=await browser.newPage({viewport:{width,height},colorScheme:mode,reducedMotion:'reduce',hasTouch:width<=1024});
   await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await page.goto(base);
   const launch=page.locator('#floatingAskLaunch'),top=page.locator('#backToTop');
   await launch.waitFor({state:'visible'});
   assert.equal(await page.locator('.hero-impact .impact-chip').filter({hasText:'Research Interest Score'}).locator('strong').textContent(),'19.4');
   await page.waitForFunction(()=>window.__MRA_PAGE_RENDERED__==='home');
   assert.equal(await page.locator('body > .accessibility-dock').count(),1);
   assert.equal(await launch.count(),1);assert.equal(await top.count(),1);
   assert.equal(await page.locator('#textSizeTrigger').isEnabled(),true);
   const hit=async locator=>locator.evaluate(e=>{const r=e.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&!!hit&&(hit===e||e.contains(hit));});
   assert(await hit(launch),'Ask launcher must be fixed and clickable at '+width+' '+mode);
   await page.evaluate(()=>window.scrollTo(0,900));
   await top.waitFor({state:'visible'});
   assert(await hit(launch)&&await hit(top),'Both controls remain unobstructed after scroll '+width+' '+mode);
   await launch.click();await page.locator('#floatingAskPanel').waitFor({state:'visible'});
   await page.locator('#floatingAskClose').click();await top.click();
   await page.waitForFunction(()=>window.scrollY<5);
   await page.close();
   console.log('PASS '+width+'px '+mode+': 19.4, floating assistant and back-to-top');
  }
 }
 // Deliberately withhold the optimized renderer, proving the static controls do not rely on it.
 const page=await browser.newPage({viewport:{width:390,height:600},reducedMotion:'reduce'});
 await page.route('**/*',r=>!r.request().url().startsWith(base)||/v2-app\.home\.optimized\.js/.test(r.request().url())?r.abort():r.continue());
 await page.goto(base);
 await page.waitForFunction(()=>typeof document.getElementById('backToTop')?.__mraEarlyCleanup==='function');
 assert.equal(await page.locator('#floatingAskLaunch').isVisible(),true);
 assert.equal(await page.locator('.hero-impact .impact-chip').filter({hasText:'Research Interest Score'}).locator('strong').textContent(),'19.4');
 assert(await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight>240),'Static home must have scrollable content at this mobile viewport');
 await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
 await page.locator('#backToTop').waitFor({state:'visible'});await page.locator('#backToTop').click();
 await page.waitForFunction(()=>window.scrollY<5);
 await page.locator('#floatingAskLaunch').click();await page.locator('#floatingAskPanel').waitFor({state:'visible'});
 await page.close();
 console.log('PASS: floating controls work even when the optimized renderer is withheld');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
