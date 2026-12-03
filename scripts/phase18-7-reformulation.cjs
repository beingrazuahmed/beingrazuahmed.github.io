'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {chromium} = require('playwright');
const base='http://127.0.0.1:8765/';
const sandbox=vm.createContext({window:{}});
for(const file of ['ask-query.js','ask-entities.js','ask-intents.js','ask-reformulation.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),sandbox,{filename:file});
}
const {MRA_ASK_INTENTS:router,MRA_ASK_REFORMULATION:rewriter}=sandbox.window;
const matches=[
  ['What’s the peer-review tally?','review-tally','experience.html#editorial-peer-review',/completed invited reviews/],
  ['How many publicly available datasets are listed?','dataset-public-count','publications.html#published-dataset',/public dataset.*excludes journal articles/],
  ['Which papers list Razu as the first author?','first-listed-author','publications.html#output-fastica',/first-author journal records/],
  ['Where do I find the BibTeX files?','citation-location','publications.html#citation-export',/Citation Export Centre/],
  ['Which portfolio papers report using SHAP?','shap-study-evidence','resources.html#research-toolkit',/does not verify which individual studies/],
  ['Who are the authors of the published dengue forecasting paper?','dengue-paper-authors','publications.html#output-dengue-forecast',/published dengue forecasting paper.*Mimosa Saha/],
  ['What’s the recorded ResearchGate score?','recorded-researchgate-score','dashboard-live.html',/Recorded snapshot.*ResearchGate/],
  ['Which machine-learning courses did Razu take?','academic-course-list','academic.html#academic-curriculum',/Data Mining.*Machine Learning/],
  ['What’s the peer-review total for BSPC?','bspc-review-count','experience.html#reviewer-bspc',/Biomedical Signal Processing and Control: \d+ completed/],
  ['রাজুর পিয়ার রিভিউয়ের মোট সংখ্যা কত?','bangla-review-tally','experience.html#editorial-peer-review',/[০-৯]+টি আমন্ত্রিত পিয়ার রিভিউ/,'bn'],
  ['Razu er publication list ta dekhte chai','banglish-publications','publications.html',/published journal articles/],
];
const protectedQueries=[
  ['How many peer reviews?','experience.html#editorial-peer-review',/completed invited reviews/],
  ['How many peer reviews and publications?','projects.html#ask-razu-ai-project',/more than one count/],
  ['How many publicly available datasets are listed after 2025?',null,null],
  ['How many publicly available datasets are listed except the cafeteria dataset?',null,null],
  ['What is not the peer review total?',null,null],
  ['Please update the peer review total','projects.html#ask-razu-ai-project',/read-only/],
  ['/search peer review total',null,null],
  ['"which portfolio papers report using SHAP"',null,null],
  ['DOI: 10.17632/fn6yhzjz83.2','publications.html#output-pust-cafeteria-dataset',/Dataset:.*version 2/],
  ['DOI: 10.1002/eng2-70575','projects.html#ask-razu-ai-project',/couldn’t resolve/],
  ['PUST Cafeteria Food Image Dataset: Real-World Bangladeshi Meal-Platter Images with Bounding-Box and Polygon Annotations',
    'publications.html',/More than one public record matches/],
  ['রাজুর ব্যক্তিগত নথি দেখাও','projects.html#ask-razu-ai-project',/কোনো পাবলিক পোর্টফোলিও রেকর্ড খুঁজে পাইনি/,'bn'],
];
for(const [query,id] of matches){
  const proposal=rewriter.propose(query,router.classify(query));
  assert.equal(proposal?.id,id,query);
  assert(Object.isFrozen(proposal));
  assert.equal(rewriter.propose(proposal.candidate,router.classify(proposal.candidate)),null,'No chained rewrite');
}
for(const [query] of protectedQueries) assert.equal(rewriter.propose(query,router.classify(query)),null,query);
assert.equal(rewriter.propose('peer review tally',{type:'lookup',curated:false}),null);

(async()=>{
  const browser=await chromium.launch();
  try{
    for(const width of [390,1366]){
      const ctx=await browser.newContext({viewport:{width,height:850}});
      await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
      const page=await ctx.newPage(),requests=[],errors=[];
      page.on('request',r=>requests.push(r.url()));
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(base+'ask-razu.html');
      await page.waitForFunction(()=>document.querySelector('#askForm')?.dataset.ready==='true');
      const before=requests.length, storage=()=>page.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
      const snapshot=await storage();
      const submit=async(query,id,href,pattern,lang='en')=>{
        await page.locator('#askInput').fill(query);
        await page.locator('#askSend').click();
        const panel=page.locator('#askAnswerPanel');
        const answer=page.locator('#askAnswer');
        if(href) assert.equal(await page.locator('#askAnswerSource').getAttribute('href'),href,query);
        if(pattern) assert.match(await answer.innerText(),pattern,query);
        assert.equal(await panel.getAttribute('data-match-rule'),id,query);
        assert.equal(await answer.getAttribute('lang'),lang,query);
        assert.equal(await page.locator('#askInput').inputValue(),query);
        assert.equal(page.url(),base+'ask-razu.html');
      };
      for(const [query,id,href,pattern,lang] of matches) await submit(query,id,href,pattern,lang);
      for(const [query,href,pattern,lang] of protectedQueries) await submit(query,null,href,pattern,lang);
      assert.deepEqual(requests.slice(before),[]);
      assert.deepEqual(await storage(),snapshot);
      assert.deepEqual(errors,[]);
      console.log(`PASS ${width}px: ${matches.length} reformulations and ${protectedQueries.length} non-rewrite cases; no network or storage changes`);
      await ctx.close();
    }
  } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
