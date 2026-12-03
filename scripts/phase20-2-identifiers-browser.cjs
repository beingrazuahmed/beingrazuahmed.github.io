'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = 'http://127.0.0.1:8765';
const owner = 'https://orcid.org/0009-0001-8646-1881';
const code = 'https://doi.org/10.5281/zenodo.23928401';
(async()=>{
  const browser=await chromium.launch();
  try {
    for (const width of [390,1440]) for (const javaScriptEnabled of [false,true]) {
      const ctx=await browser.newContext({viewport:{width,height:900},javaScriptEnabled});
      await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
      const page=await ctx.newPage();
      await page.goto(base+'/contact.html#academic-profiles',{waitUntil:'domcontentloaded'});
      if (javaScriptEnabled) await page.waitForFunction(()=>window.__MRA_PAGE_RENDERED__==='contact');
      const identity=page.locator(`#academic-profiles a[href="${owner}"]`);
      assert.equal(await identity.count(),1);
      assert(await identity.isVisible());
      assert.match(await identity.innerText(),/ORCID/i);
      assert.equal(await page.locator('main h1').count(),1);
      const result=await page.goto(base+'/research-catalogue.html',{waitUntil:'domcontentloaded'});
      assert.equal(result.status(),200);
      const deposit=page.locator('article').filter({has:page.locator(`a[href="${code}"]`)});
      assert.equal(await deposit.count(),1);
      assert.match(await deposit.innerText(),/Version 1\.0\.0/);
      await ctx.close();
    }
    console.log('Phase 20.2: contact ORCID and exact catalogue version passed at phone and desktop widths, with and without JavaScript.');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
