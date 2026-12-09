'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = 'http://127.0.0.1:8765/';
const legacy = 'Which studies used SHAP?';
const typed = '  How many peer re\u00ADviews？  ';
const oldText = 'phase175-legacy-fixture';
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 1366]) {
      const context = await browser.newContext({viewport:{width,height:850}});
      await context.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
      const page = await context.newPage();
      const errors = [];
      const requests = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', req => requests.push(req));
      const input = page.locator('#askInput'), answer = page.locator('#askAnswer'), button = page.locator('#askSend');
      await page.goto(base+'projects.html#ask-razu-ai-project');
      const demo = page.getByRole('link',{name:/Open this question in the live assistant/});
      assert.equal(await demo.getAttribute('href'),'ask-razu.html#topic=shap');
      await demo.click();
      await page.waitForURL('**/ask-razu.html#topic=shap');
      assert(await page.locator('[id="topic=shap"]').isVisible());
      await page.waitForFunction(q => document.querySelector('#askInput')?.value === q, legacy);
      assert.match(await answer.innerText(), /shap/i);
      const askRequest = requests.find(req => req.isNavigationRequest() && new URL(req.url()).pathname==='/ask-razu.html');
      assert.equal(new URL(askRequest.url()).search,'');
      assert.equal(await page.locator('meta[name="referrer"]').getAttribute('content'),'no-referrer');

      // A known old public link still works without leaving the query in the address bar.
      await page.goto(base+'ask-razu.html?ask='+encodeURIComponent(legacy));
      await page.waitForFunction(q => document.querySelector('#askInput')?.value === q && !location.search, legacy);
      assert.match(await answer.innerText(),/shap/i);
      // Any other incoming free text is discarded, not loaded into the answer or form.
      await page.goto(base+'ask-razu.html?ask='+oldText+'&source=example#other');
      await page.waitForFunction(() => document.querySelector('#askForm')?.dataset.ready === 'true');
      assert.equal(new URL(page.url()).search,'?source=example');
      assert.equal(new URL(page.url()).hash,'#other');
      assert.equal(await input.inputValue(),'');
      assert(!((await page.locator('main').innerText()).includes(oldText)));

      const readStorage = () => page.evaluate(() => ({
        local:Object.fromEntries(Object.entries(localStorage)), session:Object.fromEntries(Object.entries(sessionStorage))
      }));
      const before = await readStorage(), current = page.url(), first = requests.length;
      await input.fill(typed);
      assert.equal(await page.locator('#askForm').evaluate(form => [...new FormData(form)].length),0);
      await button.click();
      const expected=await page.evaluate(()=>(window.MRA_V2.service||[]).reduce((sum,row)=>sum+Number(row.reviews||0),0));
      assert(expected>0,'Missing recorded review total');
      await page.waitForFunction(n=>new RegExp('\\b'+n+'\\s+completed\\s+invited\\s+reviews','i').test(document.querySelector('#askAnswer')?.textContent||''),expected);
      assert.equal(page.url(),current);
      assert.deepEqual(await readStorage(),before);
      assert.equal(await input.inputValue(),typed);
      assert.deepEqual(requests.slice(first),[],'Submitting a question should make no requests');
      assert.deepEqual(errors,[]);
      await context.close();
      console.log('PASS '+width+': public demo links, legacy handling, local answer and no query persistence');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
