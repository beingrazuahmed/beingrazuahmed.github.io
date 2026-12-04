'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {chromium} = require('playwright');
const home = 'http://127.0.0.1:8765/';
const routes = [...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>https:\/\/beingrazuahmed\.github\.io\/([^<]*)<\/loc>/g)]
  .map(x=>x[1].replaceAll('&amp;','&'));
const details = routes.filter(x=>/^network-.+\.html$/.test(x));
const checkScope = [
  '', 'ask-razu.html','publications.html','dashboard-live.html','profile.html','research.html','network.html','contact.html',
  'academic.html','experience.html','conferences.html','workshops.html','recognition.html','gallery.html',
  'resources.html','projects.html','languages.html','latest-activity.html','blogs.html','notes.html',
  ...details,...routes.filter(x=>x.startsWith('reading.html?')),
];
assert.equal(details.length,16);
assert.equal(new Set(checkScope).size,checkScope.length);
async function visit(context, route, fallback) {
  const page = await context.newPage();
  try {
    assert((await page.goto(home+route,{waitUntil:'load'})).ok(),route);
    const visible = page.locator('main h1:visible');
    await visible.first().waitFor();
    assert.equal(await visible.count(),1,route+' visible main headings');
    if (route.startsWith('network-')) {
      const headline=(await visible.innerText()).trim();
      assert(headline && headline!=='Academic Network Profile',route+' must lead with the profile name');
      if (fallback) assert(await page.getByRole('link',{name:'Back to the academic network'}).isVisible(),route);
      else assert(await page.locator('.network-profile-breadcrumb').isVisible(),route);
    }
    if(route.startsWith('reading.html?'))assert.notEqual((await visible.innerText()).trim(),'Resource not found',route);
    if(route==='ask-razu.html')assert.equal((await visible.innerText()).trim(),'Ask Razu AI');
    await page.keyboard.press('Tab');
    const skip=page.getByRole('link',{name:'Skip to content',exact:true});
    assert(await skip.evaluate(a=>document.activeElement===a && a.getBoundingClientRect().top>=0),route+' first Tab');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'page-content',route+' skip target');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),route+' overflow');
  } finally {await page.close();}
}
(async()=>{
 const browser=await chromium.launch();
 try{
  const totals=await Promise.all([390,1440].map(async width=>{
   let tested=0;
   for(const fallback of [false,true]){
    const c=await browser.newContext({viewport:{width,height:850},javaScriptEnabled:!fallback,reducedMotion:'reduce'});
    try{
     await c.route('**/*',r=>r.request().url().startsWith(home)?r.continue():r.abort());
     for(const route of fallback?['ask-razu.html',...details]:checkScope){
      await visit(c,route,fallback);
      tested++;
     }
    }finally{await c.close();}
   }
   return {width,tested};
  }));
  console.log(JSON.stringify({scope:'Local Chromium; fresh page per case',totals,passed:totals.reduce((n,x)=>n+x.tested,0)}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
