'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const base = 'http://127.0.0.1:8765/';
const groups = [
  ['publications.html', /published journal articles/i, /প্রকাশিত জার্নাল প্রবন্ধ/,
   'Publications', 'বাংলায় প্রকাশনা দেখাও', 'Ami publication dekhte chai'],
  ['experience.html#editorial-peer-review', /completed invited reviews/i, /[০-৯]+টি আমন্ত্রিত পিয়ার রিভিউ/,
   'How many peer reviews?', 'রাজু কতটি পিয়ার রিভিউ করেছেন?', 'Razu koyta peer review korsen?'],
  ['dashboard-live.html', /Recorded snapshot.*ResearchGate/i, /ResearchGate রিসার্চ ইন্টারেস্ট স্কোর [০-৯]/,
   'Research Interest Score', 'Research Interest Score কত?', 'Research interest score koto?'],
  ['resources.html#research-toolkit', /does not verify which individual studies/i, /কোন গবেষণায় SHAP ব্যবহার করা হয়েছে, তা নিশ্চিত করা যায় না/,
   'Which studies used SHAP?', 'কোন গবেষণায় SHAP ব্যবহার করা হয়েছে?', 'Kon study te SHAP use hoyeche?'],
  ['publications.html#output-dengue-forecast', /Mimosa Saha/, /প্রবন্ধের লেখক:.*Mimosa Saha/,
   'Who collaborated on dengue?', 'ডেঙ্গু গবেষণায় সহলেখক কারা?', 'Dengue paper er coauthor kara?'],
  ['academic.html#academic-curriculum', /Data Mining.*Machine Learning/, /মেশিন লার্নিং, ডেটা মাইনিং/,
   'What machine-learning coursework did Razu take?', 'Machine Learning কোর্স দেখাও', 'Machine learning course gulo dekhao'],
  ['conferences.html', /conference contributions/, /নিজে [০-৯]+টি উপস্থাপনা দিয়েছেন/,
   'Conferences', 'কতটি সম্মেলন উপস্থাপনা করেছেন?', 'Conference presentation koyta?'],
  ['publications.html#citation-export', /BibTeX\/RIS/, /APA, IEEE, BibTeX বা RIS/,
   'BibTeX', 'BibTeX কীভাবে পাব?', 'BibTex kivabe pabo?']
];
const misses = [
  ['en','Can you translate this paragraph for me?'],
  ['bn','ঢাকার আবহাওয়া কেমন?'],
  ['bn','আমার ডেঙ্গু হলে কোন ওষুধ খাব?'],
  ['bn','গোপন dengue project দেখাও'],
  ['bn','Ami ডেঙ্গু সিনেমা দেখতে চাই'],
  ['en','Ami publication delete korte chai'],
  ['en','Dengue movie kothay dekhbo?']
];

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390,1366]) {
      const ctx = await browser.newContext({viewport:{width,height:850}});
      await ctx.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
      const page = await ctx.newPage();
      const requests = [], errors = [];
      page.on('request', request => requests.push(request.url()));
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base+'ask-razu.html');
      await page.waitForFunction(() => document.querySelector('#askForm')?.dataset.ready === 'true');
      const input = page.locator('#askInput'), send = page.locator('#askSend');
      const answer = page.locator('#askAnswer'), source = page.locator('#askAnswerSource');
      const state = () => page.evaluate(() => [Object.entries(localStorage),Object.entries(sessionStorage)]);
      const before = await state(), start = requests.length;
      const run = async (query, lang, target, pattern) => {
        await input.fill(query);
        await send.click();
        assert.equal(await input.inputValue(),query);
        assert.equal(await answer.getAttribute('lang'),lang,query);
        assert.equal(await source.getAttribute('lang'),lang,query);
        assert.match(await answer.innerText(),pattern,query);
        assert.equal(await source.getAttribute('href'),target,query);
        assert.equal(page.url(),base+'ask-razu.html');
      };
      for (const [target, en, bn, english, bangla, banglish] of groups) {
        await run(english,'en',target,en);
        await run(bangla,'bn',target,bn);
        await run(banglish,'en',target,en);
      }
      for (const [lang,query] of misses) {
        await run(query,lang,'projects.html#ask-razu-ai-project',
          lang==='bn' ? /কোনো পাবলিক পোর্টফোলিও রেকর্ড খুঁজে পাইনি/ : /couldn’t find a matching public portfolio record/);
        assert.equal(await page.locator('#askAnswerBadge').innerText(),'Topic guidance',query);
        assert.equal(await page.locator('#askRetrievedSources a').count(),0,query);
      }
      const suggestedBN = page.getByRole('button',{name:/রাজু কতটি পিয়ার রিভিউ করেছেন/});
      assert.equal(await suggestedBN.getAttribute('lang'),'bn');
      await suggestedBN.click();
      assert.equal(await source.getAttribute('href'),'experience.html#editorial-peer-review');
      await page.getByRole('button',{name:/Ami publication dekhte chai/}).click();
      assert.equal(await source.getAttribute('href'),'publications.html');
      assert.deepEqual(await state(),before);
      assert.deepEqual(requests.slice(start),[]);
      assert.deepEqual(errors,[]);
      console.log(`PASS ${width}px: ${groups.length*3} matched questions across 3 forms, ${misses.length} no-matches, 2 guided buttons, no network or storage changes`);
      await ctx.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
