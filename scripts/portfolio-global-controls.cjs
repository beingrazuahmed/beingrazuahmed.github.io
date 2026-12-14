'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
(async()=>{const browser=await chromium.launch();try{
 const pages=fs.readdirSync('.').filter(p=>p.endsWith('.html')).sort();
 for(const [width,height,mode] of [[390,844,'light'],[1440,900,'dark']]){
  const page=await browser.newPage({viewport:{width,height},colorScheme:mode,reducedMotion:'reduce'});
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  for(const route of pages){
   console.log('CHECK '+width+' '+route);
   const faults=[];const onError=e=>faults.push(e.message);page.on('pageerror',onError);
   await page.goto(base+route,{waitUntil:'domcontentloaded'});
   if(route==='dashboard.html')await page.waitForURL('**/dashboard-live.html*');
   const launch=page.locator('#floatingAskLaunch'),top=page.locator('#backToTop');
   await launch.waitFor({state:'visible',timeout:15000});await top.waitFor({state:'attached',timeout:15000});
   try{await page.waitForFunction(()=>{const e=document.querySelector('#floatingAskLaunch');return e?.dataset.mraAskBound==='true'&&e.getAttribute('aria-expanded')==='false'&&getComputedStyle(e).position==='fixed'&&!!document.querySelector('link[href*="portfolio-controls.css"]')?.sheet;},null,{timeout:15000});}catch(error){console.error('CONTROL DIAGNOSTICS',route,await page.evaluate(()=>{const e=document.getElementById('floatingAskLaunch');return {url:location.href,loaded:window.__MRA_GLOBAL_CONTROLS__,bound:e?.dataset.mraAskBound,expanded:e?.getAttribute('aria-expanded'),position:e&&getComputedStyle(e).position,styles:[...document.querySelectorAll('link[href*="portfolio-controls"]')].map(x=>({url:x.href,loaded:!!x.sheet})),scripts:[...document.scripts].map(x=>x.src).filter(x=>/floating-ask|portfolio-controls|owner-emphasis/.test(x))};}));throw error;}
   assert.equal(await launch.count(),1,route+' launcher');assert.equal(await top.count(),1,route+' scroll button');
   const hit=el=>el.evaluate(e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width>=44&&r.height>=44&&r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&!!h&&(h===e||e.contains(h));});
   assert(await hit(launch),route+' visible hit target');
   await launch.click();await page.locator('#floatingAskPanel').waitFor({state:'visible'});await page.locator('#floatingAskClose').click();
   await page.waitForFunction(()=>{const full=document.querySelector('link[data-mra-full-css][data-mra-href]');return !full||window.__MRA_PAGE_RENDERED__===document.body.dataset.page;},null,{timeout:15000});
   if(await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight>Math.min(360,innerHeight*.4)+10)){
    await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
    await top.waitFor({state:'visible'});assert(await hit(top),route+' scroll control hit target');
    await top.click();await page.waitForFunction(()=>scrollY<5);
   }
   if(['index.html','profile.html'].includes(route)){
    const canvas=page.locator('#mraResearchConstellation');await canvas.waitFor({state:'visible'});
    assert(await canvas.evaluate(el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect();return s.position==='fixed'&&s.maskImage==='none'&&+s.opacity>=.6&&r.width>=document.documentElement.clientWidth-1&&r.width<=document.documentElement.clientWidth+1&&r.height>=document.documentElement.clientHeight-1&&el.getContext('2d').getImageData(0,0,el.width,el.height).data.some((v,i)=>i%4===3&&v>0);}),route+' full viewport painted network');
    fs.mkdirSync('quality-artifacts/global-controls',{recursive:true});
    await page.screenshot({path:'quality-artifacts/global-controls/'+route.replace('.html','')+'-'+width+'-'+mode+'.png'});
   }
   assert.deepEqual(faults,[],route+' unexpected browser errors');page.off('pageerror',onError);
   assert.equal(await page.locator('body > .accessibility-dock').getAttribute('role'),'group');
   console.log('PASS '+width+' '+route);
  }
  await page.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
