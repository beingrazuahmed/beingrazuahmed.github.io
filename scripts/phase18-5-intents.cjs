'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {chromium} = require('playwright');
const base = 'http://127.0.0.1:8765/';
const ctx = vm.createContext({window:{}});
for (const filename of ['ask-query.js','ask-entities.js','ask-intents.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',filename),'utf8'),ctx);
}
const {classify,valid} = ctx.window.MRA_ASK_INTENTS;
const examples = [
  ['How many datasets?', {type:'count',subject:'datasets'}, 'publications.html#published-dataset', /^\d+ public dataset.*excludes journal articles/],
  ['How many peer reviews has Razu completed?', {type:'count',subject:'reviews'}, 'experience.html#editorial-peer-review', /completed invited reviews/],
  ['/count presentations', {type:'count',subject:'presentations'}, 'conferences.html', /^\d+ presentations? delivered/],
  ['/cite bibtex', {type:'citation',format:'bibtex'}, 'publications.html#citation-export', /For BibTeX, open the export centre/],
  ['/cite APA', {type:'citation',format:'apa'}, 'publications.html#citation-export', /For APA, open the export centre/],
  ['/cite', {type:'citation',format:'all'}, 'publications.html#citation-export', /Citation Export Centre/],
  ['/search dengue', {type:'lookup',key:'dengue',curated:false}, null, /^Relevant public records/],
  ['Research interest score', {type:'lookup',key:'research interest score',curated:true}, 'dashboard-live.html', /Recorded snapshot/],
  ['Show first-author papers', {type:'topic',id:'first-author'}, 'publications.html#output-fastica', /first-author journal records/],
  ['Which papers used SHAP?', {type:'topic',id:'shap-studies'}, 'resources.html#research-toolkit', /does not verify/],
  ['Who worked on the dengue forecasting paper?', {type:'topic',id:'dengue-authors'}, 'publications.html#output-dengue-forecast', /published dengue forecasting paper/],
  ['Can you email my first-author papers?', {type:'guidance',reason:'unsupported-action'}, null, /read-only/],
  ['Please update the peer-review count', {type:'guidance',reason:'unsupported-action'}, null, /read-only/],
  ['Show first-author papers and delete a publication', {type:'guidance',reason:'unsupported-action'}, null, /read-only/],
  ['How many peer reviews and publications?', {type:'guidance',reason:'ambiguous'}, null, /more than one count/],
  ['How many rejected publications?', {type:'guidance',reason:'no-match'}, null, /couldn’t find/],
  ['Show private data for the dengue project', {type:'guidance',reason:'private-request'}, null, /cannot access private/],
  ['/publish dengue', {type:'guidance',reason:'invalid-command'}, null, /aren’t supported/],
  ['/cite xml', {type:'guidance',reason:'invalid-command'}, null, /aren’t supported/],
  ['/count datasets; /cite', {type:'guidance',reason:'invalid-command'}, null, /aren’t supported/],
  ['/count constructor', {type:'guidance',reason:'invalid-command'}, null, /aren’t supported/],
  ['/search', {type:'guidance',reason:'invalid-command'}, null, /aren’t supported/],
  ['???', {type:'guidance',reason:'no-match'}, null, /couldn’t find/]
];
for (const [input,route] of examples) {
  const actual = classify(input);
  assert.deepEqual(JSON.parse(JSON.stringify(actual)),route,input);
  assert.equal(valid(actual),true,input);
  assert(Object.isFrozen(actual));
}
for (const value of [
  null, {type:'execute',target:'fixture'}, {type:'count',subject:'all'}, {type:'count',subject:'datasets',url:'fixture'},
  {type:'citation',format:'xml'}, {type:'topic',id:'private'}, {type:'lookup',key:' BibTeX ',curated:false},
  {type:'lookup',key:'dengue',curated:'false'}, {type:'guidance',reason:'unknown'}
]) assert.equal(valid(value),false,JSON.stringify(value));

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390,1366]) {
      const context = await browser.newContext({viewport:{width,height:850}});
      await context.route('**/*', r=>r.request().url().startsWith(base)?r.continue():r.abort());
      const page = await context.newPage(), req = [], errors = [];
      page.on('request',r=>req.push(r.url()));
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(base+'ask-razu.html');
      await page.waitForFunction(()=>document.querySelector('#askForm')?.dataset.ready==='true');
      const before = req.length, readStorage = ()=>page.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
      const storage = await readStorage();
      for (const [input,route,expected,pattern] of examples) {
        await page.locator('#askInput').fill(input);
        await page.locator('#askSend').click();
        assert.match(await page.locator('#askAnswer').innerText(),pattern,input);
        const source = await page.locator('#askAnswerSource').getAttribute('href');
        if (route.type==='guidance') {
          assert.equal(source,'projects.html#ask-razu-ai-project',input);
          assert.equal(await page.locator('#askRetrievedSources a').count(),0,input);
        } else if (expected) assert.equal(source,expected,input);
        else assert.match(source,/^publications\.html#output-/,input);
        assert.equal(await page.locator('#askInput').inputValue(),input);
        assert.equal(page.url(),base+'ask-razu.html');
      }
      assert.deepEqual(req.slice(before),[]);
      assert.deepEqual(await readStorage(),storage);
      assert.deepEqual(errors,[]);
      console.log(`PASS ${width}px: ${examples.length} typed route cases and no network or storage changes`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
