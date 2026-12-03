'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765';
const axeUrl=base+'/__portfolio-test-only__/axe.min.js';
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const [width,javaScriptEnabled,colorScheme] of [[320,false,'light'],[390,true,'dark'],[768,false,'dark'],[1280,true,'light']]){
      const c=await browser.newContext({viewport:{width,height:900},javaScriptEnabled,colorScheme});
      const external=[],errors=[];
      await c.route('**/*',r=>{
        if(r.request().url()===axeUrl) return r.fulfill({path:require.resolve('axe-core/axe.min.js'),contentType:'application/javascript'});
        if(new URL(r.request().url()).origin===base) return r.continue();
        external.push(r.request().url());
        return r.abort();
      });
      const p=await c.newPage();
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(base+'/research-methods.html');
      await p.getByRole('link',{name:'Read the research case studies'}).click();
      assert.equal(new URL(p.url()).pathname,'/research-case-studies.html');
      assert.equal(await p.getByRole('heading',{level:1}).count(),1);
      assert.equal(await p.getByRole('article').count(),4);
      assert.equal(await p.locator('figure figcaption').count(),4);
      assert.equal(await p.locator('.case-steps > li').count(),8);
      assert.equal(await p.getByRole('table').count(),2);
      assert.equal(await p.getByRole('columnheader').count(),5);
      assert.equal(await p.getByRole('rowheader').count(),7);
      assert.deepEqual(await p.locator('#dengue meter').evaluateAll(xs=>xs.map(x=>[x.getAttribute('value'),x.max,x.getAttribute('aria-hidden')])),[['12.10',20,'true'],['14.85',20,'true'],['15.65',20,'true'],['18.67',20,'true']]);
      assert.deepEqual(await p.locator('#cafeteria tbody tr').evaluateAll(rs=>rs.map(r=>[...r.cells].map(x=>x.innerText.trim()))),[['Training','504','1512'],['Validation','108','108'],['Test','108','108']]);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.deepEqual(await p.locator('#cafeteria th').evaluateAll(cells=>cells.map(cell=>{const r=document.createRange();r.selectNodeContents(cell);return r.getClientRects().length;})),[1,1,1,1,1,1]);
      await p.keyboard.press('Tab');
      assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Skip to case studies');
      await p.keyboard.press('Enter');
      assert.equal(await p.evaluate(()=>document.activeElement.id),'case-main');
      for(const href of ['#ckd','#dengue','#fastica','#cafeteria']){
        const a=p.locator('.case-nav a[href="'+href+'"]');
        await a.press('Enter');
        await p.waitForURL(url=>url.hash===href,{timeout:8000});
        assert.equal(new URL(p.url()).hash,href);
        assert(await p.locator(href).isVisible());
      }
      for(const a of await p.locator('.research-case a[href^="publications.html#"], .research-case a[href$=".csv"]').all()){
        const target=new URL(await a.getAttribute('href'),p.url());
        const r=await c.request.get(target.href);
        assert.equal(r.status(),200,target.href);
        if(target.hash) assert((await r.text()).includes('id="'+target.hash.slice(1)+'"'));
      }
      if(javaScriptEnabled){
        await p.addScriptTag({url:axeUrl});
        const violations=await p.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
        assert.deepEqual(violations,[]);
      }
      if(process.env.CASE_SCREENSHOTS && [390,1280].includes(width)){
        await p.goto(base+'/research-case-studies.html');
        await p.screenshot({path:process.env.CASE_SCREENSHOTS+'/cases-'+width+'.png',fullPage:true});
      }
      assert.deepEqual(errors,[]);
      assert.deepEqual(external,[]);
      await c.close();
    }
  }finally{await browser.close();}
  console.log('Phase 21.6: four layouts, keyboard navigation, exact chart values, readable no-JS tables and accessibility rules passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
