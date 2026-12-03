'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765';
(async()=>{
  const b=await chromium.launch();
  try{
    for(const width of [390,1280]){
      const context=await b.newContext({viewport:{width,height:844},reducedMotion:'reduce',isMobile:width===390,hasTouch:width===390});
      // Simulate a deferred annual-report script arriving after the layout snapshot.
      await context.route('**/*',async r=>{
        const u=new URL(r.request().url());
        if(u.origin!==base) return r.abort();
        if(u.pathname==='/annual-report-ui.js') await new Promise(resolve=>setTimeout(resolve,450));
        return r.continue();
      });
      const p=await context.newPage();
      const response=await p.goto(base+'/dashboard-live.html#annual-academic-report',{waitUntil:'domcontentloaded'});
      assert.equal(response.status(),200);
      const region=p.locator('#annual-academic-report');
      await region.waitFor({state:'visible',timeout:12000});
      assert.equal(await region.count(),1);
      await region.getByRole('link',{name:'Download PDF',exact:false}).waitFor({state:'visible',timeout:12000});
      assert.equal(new URL(p.url()).hash,'#annual-academic-report');
      for(const href of await region.locator('#arFiles a').evaluateAll(as=>as.map(a=>a.href))){
        assert(new URL(href).pathname.startsWith('/documents/annual-report-2026-12-03/'));
        assert.equal((await context.request.get(href)).status(),200);
      }
      assert.equal(await region.locator('#arFiles a').count(),3);
      await context.close();
    }
  }finally{await b.close();}
  console.log('Phase 21.8: annual report hash, section and three download targets passed under delayed rendering on mobile and notebook.');
})().catch(e=>{console.error(e);process.exitCode=1;});
