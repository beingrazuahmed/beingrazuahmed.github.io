'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {verifySearchAskLinks}=require('./check-search-ask-links.cjs');
const base='http://127.0.0.1:8765';
(async()=>{
  const browser=await chromium.launch();
  try {
    for(const [width,javaScriptEnabled,colorScheme] of [[320,false,'light'],[390,true,'dark'],[768,false,'dark'],[1280,true,'light']]){
      const context=await browser.newContext({viewport:{width,height:860},javaScriptEnabled,colorScheme});
      const blocked=[];
      await context.route('**/*',r=>{
        if(new URL(r.request().url()).origin===base) return r.continue();
        blocked.push(r.request().url());
        return r.abort();
      });
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      const response=await page.goto(base+'/research-focus.html');
      assert.equal(response.status(),200);
      await page.getByRole('link',{name:'Research methods and computing evidence'}).click();
      assert.equal(new URL(page.url()).pathname,'/research-methods.html');
      assert.equal(await page.getByRole('heading',{level:1}).count(),1);
      assert.equal(await page.getByRole('article').count(),4);
      assert.equal(await page.locator('article .method-sources a').count(),9);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.equal(await page.evaluate(()=>matchMedia('(prefers-color-scheme: dark)').matches),colorScheme==='dark');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Skip to methods');
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'methods-main');
      for(const [name,id] of [['Prediction','ckd'],['Forecasting','dengue'],['Signals','fastica'],['Images','cafeteria'],['Software checks','computing-checks']]){
        const a=page.getByRole('navigation',{name:'Jump to a method'}).getByRole('link',{name,exact:true});
        assert.equal(await a.getAttribute('href'),'#'+id);
        await a.click();
        assert.equal(new URL(page.url()).hash,'#'+id);
        assert(await page.locator('#'+id).isVisible());
      }
      assert.match(await page.locator('#computing-checks').innerText(),/32 checks.*do not reproduce/s);
      for(const a of await page.locator('article a[href^="publications.html#"], #computing-checks a').all()){
        const url=new URL(await a.getAttribute('href'),base+'/research-methods.html');
        const destination=await context.request.get(url.href);
        assert.equal(destination.status(),200,url.href);
        if(url.hash) assert((await destination.text()).includes('id="'+url.hash.slice(1)+'"'));
      }
      if(process.env.METHODS_SCREENSHOTS && [390,1280].includes(width)){
        await page.goto(base+'/research-methods.html');
        await page.screenshot({path:process.env.METHODS_SCREENSHOTS+'/methods-'+width+'.png',fullPage:true});
      }
      assert.deepEqual(errors,[]);
      assert.deepEqual(blocked,[]);
      await context.close();
    }
    const search=await browser.newContext();
    await search.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
    assert.equal((await verifySearchAskLinks(await search.newPage(),base)).size,3);
    await search.close();
  } finally {await browser.close();}
  console.log('Phase 21.5: four responsive Chromium profiles, native keyboard navigation, no-JS reading and local destinations passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
