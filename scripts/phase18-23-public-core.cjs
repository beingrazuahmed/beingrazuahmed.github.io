'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'), read=file=>fs.readFileSync(path.join(root,file),'utf8');
const policy=JSON.parse(read('docs/phase17-11-ask-source-policy.json'));
const release=JSON.parse(read('docs/phase18-23-public-core.json'));
assert.equal(release.mode,'browser-read-only');
assert.equal(release.entry,'ask-razu.html');
assert(/^[a-f0-9]{40}$/.test(release.lastKnownGoodCommit));
assert.deepEqual(release.disabled,['external-model','external-fetch','full-text-ingestion','private-research',
  'visitor-query-storage','automatic-sync','background-jobs','writes','billing']);
assert(Object.values(policy.active_capabilities).every(x=>x===false));
const askMarkup=read(release.entry);
assert(askMarkup.includes('ask-public-core.js?v='));
assert(askMarkup.indexOf('ask-public-core.js?v=')<askMarkup.indexOf('ask-razu-ui.js?v='));
const base='http://127.0.0.1:8765/';
const topics=[
  ['/count datasets',/public datasets? listed/i,'publications.html#published-dataset'],
  ['/cite bibtex',/BibTeX/i,'publications.html#citation-export'],
  ['রাজু কতটি পিয়ার রিভিউ করেছেন?',/পিয়ার রিভিউ/i,'experience.html#editorial-peer-review'],
  ['Ami publication dekhte chai',/portfolio/i,'publications.html'],
  ['Who collaborated on dengue?',/Mimosa Saha/i,'publications.html#output-dengue-forecast'],
];
const failureAssets=['ask-razu-ui.js','ask-public-core.js','ask-intents.js','ask-capabilities.js',
  'ask-languages.js','research-intelligence.js','data.js','v2-data.js','collaboration-intelligence.js','v2-app.js'];
(async()=>{
  const browser=await chromium.launch();
  try {
    for(const width of [320,1366]){
      const ctx=await browser.newContext({viewport:{width,height:835}});
      await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
      const page=await ctx.newPage(), observed=[], errors=[];
      page.on('request',r=>observed.push(r.url()));
      page.on('pageerror',e=>errors.push(e.message));
      assert((await page.goto(base+release.entry)).ok());
      await page.waitForFunction(()=>document.querySelector('#askForm')?.dataset.ready==='true');
      assert.equal(await page.locator('[data-ask-release]').getAttribute('data-ask-release'),release.release);
      assert(await page.getByText('Browser only · Read-only',{exact:true}).isVisible());
      assert(observed.every(url=>url.startsWith(base)));
      const before=observed.length;
      const state=()=>page.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
      const stored=await state();
      const input=page.locator('#askInput'), source=page.locator('#askAnswerSource');
      const submit=async q=>{await input.fill(q);await input.press('Enter');};
      for(const [q,answer,href] of topics){
        await submit(q);
        assert.match(await page.locator('#askAnswer').innerText(),answer,q);
        assert.equal(await source.getAttribute('href'),href,q);
      }
      for(const q of ['/delete records','Show private research files','Give advice on travel to Mars']) {
        await submit(q);
        assert.match(await page.locator('#askAnswerBadge').innerText(),/Topic guidance/);
        assert.equal(await page.locator('#askRetrievedSources a').count(),0);
      }
      await page.getByRole('button',{name:'Ask another question'}).click();
      assert.equal(await input.inputValue(),'');
      assert.deepEqual(observed.slice(before),[]);
      assert.deepEqual(await state(),stored);
      assert.deepEqual(errors,[]);
      console.log('PASS public core '+width+': language, public citations, limits, no network or query persistence');
      await ctx.close();
    }
    for(const failure of failureAssets){
      const ctx=await browser.newContext({viewport:{width:393,height:850}});
      await ctx.route('**/*',r=>{
        const url=r.request().url();
        return url.startsWith(base)&&!url.includes('/'+failure+'?')?r.continue():r.abort();
      });
      const page=await ctx.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      assert((await page.goto(base+release.entry)).ok());
      const nav=page.getByRole('navigation',{name:'Browse public records'});
      assert(await nav.isVisible(),failure);
      assert.equal(await nav.getByRole('link').count(),4,failure);
      if(failure!=='v2-app.js') assert.match(await page.locator('#askLiteStatus').innerText(),/unavailable right now/,failure);
      assert.equal(await page.locator('#askForm').count(),0,failure);
      await nav.getByRole('link',{name:'Public datasets'}).press('Enter');
      await page.waitForURL(base+'publications.html#published-dataset');
      assert.equal(await page.locator('#published-dataset').count(),1);
      assert.deepEqual(errors,[]);
      await ctx.close();
      console.log('PASS graceful degradation without '+failure);
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
