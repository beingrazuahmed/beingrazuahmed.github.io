'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.ASK_TEST_BASE||'http://127.0.0.1:8765/';
const expected=[
  ['datasets','/count datasets',/public datasets? listed in the portfolio/i,'publications.html#published-dataset'],
  ['bibtex','/cite bibtex',/BibTeX/i,'publications.html#citation-export'],
  ['dengue','/search dengue',/forecast|preparedness/i,'publications.html'],
];
(async()=>{
  const launch=process.env.ASK_CHROMIUM_PATH?{executablePath:process.env.ASK_CHROMIUM_PATH}:{};
  const browser=await chromium.launch(launch);
  try {
    for(const width of [320,393,1366]) {
      const ctx=await browser.newContext({viewport:{width,height:850}});
      await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
      const page=await ctx.newPage();
      const errors=[], requests=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>requests.push(r.url()));
      const open=async suffix=>{
        const response=await page.goto(base+suffix);assert(response?.ok(),suffix);
      };
      const ready=()=>page.waitForFunction(()=>document.querySelector('#askForm')?.dataset.ready==='true');
      const input=page.getByRole('searchbox',{name:'Your question'});
      const panel=page.getByRole('region',{name:'Portfolio answer'});
      const again=page.getByRole('button',{name:'Ask another question'});
      const source=page.locator('#askAnswerSource');
      const current=()=>page.evaluate(()=>document.activeElement.id);
      const noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
      await open('ask-razu.html');
      await ready();
      assert(await noOverflow(),'ask page at '+width);
      assert.equal(await input.getAttribute('aria-describedby'),'askInputHelp');
      assert.equal(await panel.getAttribute('aria-describedby'),'askAnswerBadge askAnswer');
      assert.equal(await again.isVisible(),false);
      const commands=page.getByRole('region',{name:'Quick commands'}).getByRole('button');
      assert.equal(await commands.count(),3);
      for(const button of await commands.all()) assert((await button.boundingBox()).height>=44);
      await input.focus();
      await page.keyboard.press('Tab');assert.equal(await current(),'askSend');
      await page.keyboard.press('Tab');assert.equal(await commands.first().evaluate(x=>x===document.activeElement),true);
      const before=requests.length;
      await page.keyboard.press('Enter');
      assert.equal(await current(),'askAnswerPanel');
      assert.match(await page.locator('#askAnswer').innerText(),expected[0][2]);
      await page.keyboard.press('Tab');assert.equal(await current(),'askAnswerSource');
      await page.keyboard.press('Escape');assert.equal(await current(),'askInput');
      await input.fill('  Which studies used SHAP?  ');
      await input.press('Enter');
      assert.equal(await current(),'askAnswerPanel');
      assert.equal(await input.inputValue(),'  Which studies used SHAP?  ');
      await again.click();assert.equal(await current(),'askInput');
      assert.equal(await input.inputValue(),'');
      assert.equal(await source.isVisible(),false);
      assert.equal(await page.locator('#askRetrievedSources').isVisible(),false);
      assert.equal(await again.isVisible(),false);
      await input.fill('   ');
      await input.press('Enter');
      assert.equal(await input.evaluate(el=>el.validity.customError),true);
      assert.equal(await current(),'askInput');
      await input.fill('/delete portfolio');
      await input.press('Enter');
      assert.match(await page.locator('#askAnswer').innerText(),/aren’t supported/i);
      await page.locator('[data-ask-query][lang="bn"]').press('Space');
      assert.equal(await current(),'askAnswerPanel');
      assert.equal(await page.locator('#askAnswer').getAttribute('lang'),'bn');
      assert.equal(await noOverflow(),true);
      assert.deepEqual(requests.slice(before),[],'Interactions must not send requests');
      const stores=await page.evaluate(()=>{const keys=s=>Object.keys(s);return [...keys(localStorage),...keys(sessionStorage)];});
      assert(!stores.some(k=>/ask|question|query|command/i.test(k)));
      for(const [hash,command,answer,href] of expected){
        await open('search.html');
        assert(await noOverflow(),'search page at '+width);
        const nav=page.getByRole('navigation',{name:'Ask Razu read-only commands'});
        const link=nav.locator('a[href="ask-razu.html#command='+hash+'"]');
        assert.equal(await link.count(),1);
        await link.focus();
        await page.keyboard.press('Enter');
        await page.waitForURL(base+'ask-razu.html#command='+hash);
        await ready();
        assert.equal(await input.inputValue(),command);
        assert.match(await page.locator('#askAnswer').innerText(),answer);
        const actual=await source.getAttribute('href');
        assert.equal(href.includes('#')?actual:actual.split('#')[0],href);
        assert.notEqual(await current(),'askAnswerPanel','Public links must not steal initial focus');
      }
      await open('ask-razu.html?ask=private-unapproved-test#command=unapproved');
      await ready();
      assert.equal(await input.inputValue(),'');
      assert(!page.url().includes('private-unapproved-test'));
      assert.equal(await source.isVisible(),false);
      assert.deepEqual(errors,[]);
      console.log('PASS phase 18.18 at width '+width+': keyboard, focus, commands, reset, Bangla, read-only and privacy.');
      await ctx.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
