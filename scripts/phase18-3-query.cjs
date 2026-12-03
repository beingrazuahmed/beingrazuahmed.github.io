'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {chromium} = require('playwright');

const base = 'http://127.0.0.1:8765/';
const context = {window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../ask-query.js'), 'utf8'), context);
const {prepare, maxInputUnits} = context.window.MRA_ASK_QUERY;
const fixtures = [
  [' ＷＨＯ　ＣＯＬＬＡＢＯＲＡＴＥＤ on DENGUE？ ', 'who collaborated on dengue'],
  ['Which studies used SH\u00ADAP?', 'which studies used shap'],
  ['Show first–author papers', 'show first author papers'],
  ['BiB\u2066TEX\u2069', 'bibtex'],
  ['  How\u200Bmany\u00A0peer—reviews?  ', 'how many peer reviews'],
  ['RE\u0301SEARCH\u00A0statement', 'research statement'],
  ['বাংলায় প্রকাশনা দেখাও', 'বাংলায় প্রকাশনা দেখাও'.normalize('NFC')],
  ['বা\u200Dংলা ১২', 'বা\u200Dংলা ১২'],
  ['What shape is the moon?', 'what shape is the moon'],
  ['? ✨ \u200B', ''],
  ['\uD800', ''],
  [null, ''],
  ['a'.repeat(239) + '📚drop', 'a'.repeat(239)],
];
for (const [input, expected] of fixtures) {
  const result = prepare(input);
  assert.equal(result.key, expected);
  assert.equal(result.tokens.join(' '), expected);
  if (expected.length <= maxInputUnits) assert.equal(prepare(expected).key, expected);
}
assert.equal(maxInputUnits, 240);

const behavior = [
  [fixtures[0][0], /published dengue forecasting paper/, 'publications.html#output-dengue-forecast'],
  [fixtures[1][0], /does not verify which individual studies/, 'resources.html#research-toolkit'],
  [fixtures[2][0], /first-author journal records/, 'publications.html#output-fastica'],
  [fixtures[3][0], /Citation Export Centre/, 'publications.html#citation-export'],
  [fixtures[4][0], /\d+ completed invited reviews/, 'experience.html#editorial-peer-review'],
  [fixtures[5][0], /Research statement:/, 'research.html#research-statement'],
  ['What machine-learning co\u0308ursework did Razu take?', /Data Mining.*Machine Learning/, 'academic.html#academic-curriculum'],
  [fixtures[6][0], /প্রকাশিত জার্নাল প্রবন্ধ/, 'publications.html'],
  ...[fixtures[8][0], fixtures[9][0], '     '].map(q =>
    [q, /couldn’t find a matching public portfolio record/, 'projects.html#ask-razu-ai-project']),
];

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 1366]) {
      const context = await browser.newContext({viewport:{width,height:850}});
      await context.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
      const page = await context.newPage();
      const requests = [], errors = [];
      page.on('request', request => requests.push(request.url()));
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base+'ask-razu.html');
      await page.waitForFunction(() => document.querySelector('#askForm')?.dataset.ready === 'true');
      const input = page.locator('#askInput'), send = page.locator('#askSend');
      assert.equal(Number(await input.getAttribute('maxlength')),maxInputUnits);
      const before = requests.length;
      const storage = () => page.evaluate(() => [Object.entries(localStorage),Object.entries(sessionStorage)]);
      const snapshot = await storage();
      for (const [question, pattern, href] of behavior) {
        await input.fill(question);
        await send.click();
        assert.match(await page.locator('#askAnswer').innerText(),pattern,question);
        assert.equal(await page.locator('#askAnswerSource').getAttribute('href'),href,question);
        assert.equal(await input.inputValue(),question,'Preserve original UI text');
        assert.equal(page.url(),base+'ask-razu.html');
      }
      assert.deepEqual(await storage(),snapshot);
      assert.deepEqual(requests.slice(before),[]);
      assert.deepEqual(errors,[]);
      console.log('PASS '+width+'px: '+behavior.length+' browser inputs with original text and no network/storage changes');
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode=1;});
