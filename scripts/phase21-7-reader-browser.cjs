'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765';
const axePath=base+'/__portfolio-test-only__/axe.min.js';
const editions=['/portfolio-guide.html','/portfolio-guide-bn.html'];
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const [width,javaScriptEnabled,colorScheme] of [[320,false,'light'],[390,true,'dark'],[768,false,'dark'],[1280,true,'light']]){
      const c=await browser.newContext({viewport:{width,height:890},colorScheme,javaScriptEnabled});
      const requests=[],exceptions=[];
      await c.route('**/*',r=>{
        const request=r.request(),url=new URL(request.url());
        if(url.href===axePath) return r.fulfill({path:require.resolve('axe-core/axe.min.js'),contentType:'application/javascript'});
        if(url.origin!==base||request.method()!=='GET'){
          requests.push([request.method(),url.href]);
          return r.abort();
        }
        return r.continue();
      });
      const p=await c.newPage();
      p.on('pageerror',e=>exceptions.push(e.message));
      await p.goto(base+'/research-focus.html');
      await p.getByRole('link',{name:'Portfolio reader guide',exact:true}).click();
      for(const [i,language] of ['en','bn'].entries()){
        assert.equal(new URL(p.url()).pathname,editions[i]);
        assert.equal(await p.locator('html').getAttribute('lang'),language);
        assert.equal(await p.locator('.guide-languages [aria-current="page"]').getAttribute('lang'),language);
        assert.equal(await p.getByRole('heading',{level:1}).count(),1);
        assert.equal(await p.getByRole('article').count(),4);
        assert.equal(await p.locator('#corrections li').count(),3);
        assert.equal(await p.locator('form, input, textarea, iframe').count(),0);
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
        await p.keyboard.press('Tab');
        assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('href')),'#guide-main');
        await p.keyboard.press('Enter');
        assert.equal(await p.evaluate(()=>document.activeElement.id),'guide-main');
        if(javaScriptEnabled){
          await p.addScriptTag({url:axePath});
          const findings=await p.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
          assert.deepEqual(findings,[]);
        }
        if(process.env.GUIDE_SCREENSHOTS && (width===390||width===1280)) {
          await p.screenshot({path:process.env.GUIDE_SCREENSHOTS+'/guide-'+language+'-'+width+'.png',fullPage:true});
        }
        await p.locator('.guide-languages a:not([aria-current])').click();
      }
      assert.equal(new URL(p.url()).pathname,editions[0]);
      assert.deepEqual(exceptions,[]);
      assert.deepEqual(requests,[],'the two guide pages should not call outside services');
      for(const [href,heading] of [
        ['research-case-studies.html','Research case studies'],
        ['publications.html','Research Outputs'],
        ['open-reproducibility.html','Open Research & Reproducibility'],
        ['cv.html#academic-application-centre','Academic Application Centre'],
        ['opportunity-review.html','Research Opportunity Review'],
        ['contact.html','Contact & Research Collaboration|Advancing research through collaboration']
      ]){
        await p.goto(base+editions[0]);
        await p.locator('main a[href="'+href+'"]').click();
        assert.equal(p.url(),new URL(href,base).href);
        if(heading)assert.match(await p.locator('main').innerText(),new RegExp(heading,'i'));
      }
      assert.equal(await p.getByRole('link',{name:'Portfolio reader guide',exact:true}).count(),1);
      await p.getByRole('link',{name:'Report a portfolio correction',exact:true}).click();
      assert.equal(new URL(p.url()).hash,'#academic-corrections');
      assert.equal(await p.getByRole('link',{name:'Email a portfolio correction',exact:true}).getAttribute('href'),'mailto:razuahmed038@gmail.com?subject=Portfolio%20correction');
      await p.locator('a[href="portfolio-guide-bn.html#corrections"]').click();
      assert.equal(new URL(p.url()).pathname,editions[1]);
      assert.equal(new URL(p.url()).hash,'#corrections');
      assert(await p.locator('#guide-corrections').isVisible());
      await c.close();
    }
  }finally{await browser.close();}
  console.log('Phase 21.7: both languages, four browser profiles, accessibility rules, six reader journeys and the correction crosslinks passed. No email was sent.');
})().catch(e=>{console.error(e);process.exitCode=1;});
