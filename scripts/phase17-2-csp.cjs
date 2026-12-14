'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const origin = 'http://127.0.0.1:8765';
// Use source data rather than a historical count when verifying the public answer.
const reviewContext = {window:{}};
require('node:vm').runInNewContext(fs.readFileSync('data.js','utf8'),reviewContext,{filename:'data.js',timeout:5000});
const expectedReviews = reviewContext.window.PORTFOLIO_DATA.service.reduce((n,j)=>n+Number(j.reviews),0);
const basic = "base-uri 'none'; object-src 'none'; form-action 'self'";
const figure = "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'";
const pages = [
  ['dashboard-live.html', basic],
  ['ask-razu.html', basic + "; script-src 'self'; script-src-attr 'none'"],
  ['scientific-figures/index.html', figure],
  ['scientific-figures/density-surface/index.html', figure + "; script-src 'self'"],
];
const selector = 'meta[http-equiv="Content-Security-Policy"]';
for (const [file, policy] of pages) {
  const html = fs.readFileSync(file, 'utf8');
  const all = [...html.matchAll(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/g)];
  assert.equal(all.length, 1, file);
  assert.equal(all[0][1], policy, file);
  assert.match(html.slice(0, all[0].index), /<head>\s*<meta charset="utf-8">$/i, file);
}
if (process.argv.includes('--static')) {
  console.log('PASS: exact early metadata policies on four routes');
  process.exit(0);
}
const { chromium, firefox, webkit } = require('playwright');
(async () => {
  const engine = process.env.PHASE172_ENGINE || 'chromium';
  const gpu = engine === 'chromium';
  const browser = await {chromium, firefox, webkit}[engine].launch({
    args: gpu ? ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] : [],
  });
  try {
    for (const width of [390, 1366]) {
      const context = await browser.newContext({viewport: {width,height:850}});
      await context.route('https://static.cloudflareinsights.com/beacon.min.js', r => r.fulfill({
        contentType:'application/javascript',
        headers:{'access-control-allow-origin':'*'},
        body:'export {};'
      }));
      const page = await context.newPage();
      await page.addInitScript(() => {
        window.cspFailures = [];
        window.addEventListener('securitypolicyviolation', e => window.cspFailures.push(e.effectiveDirective));
      });
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      async function open(i, path=pages[i][0]) {
        const response = await page.goto(origin+'/'+path);
        assert.equal(response.status(),200,path);
        assert.equal(await page.locator(selector).getAttribute('content'), pages[i][1]);
      }
      async function noViolations() {
        assert.deepEqual(await page.evaluate(() => window.cspFailures),[]);
        assert.deepEqual(pageErrors,[]);
      }
      await open(0, 'dashboard-live.html#annual-academic-report');
      await page.waitForFunction(() => document.querySelector('#arAvailability')?.textContent?.includes('3 December 2026'));
      await page.waitForFunction(() => window.__MRA_FULL_STYLES_READY__ === true);
      const pdf = await page.getByRole('link',{name:/Download PDF/}).getAttribute('href');
      assert.equal((await context.request.get(origin+'/'+pdf)).status(),200);
      assert(await page.getByRole('link',{name:/30 November PDF/}).isVisible());
      await noViolations();

      await open(1);
      const input = page.locator('#askInput');
      await input.fill('How many peer reviews has Razu completed?');
      await page.locator('#askForm').evaluate(form => form.requestSubmit());
      await page.waitForFunction(count => (document.querySelector('#askAnswer')?.textContent || '').includes(count+' completed invited reviews'),expectedReviews);
      await noViolations();

      await open(2,'scientific-figures/');
      assert.equal(await page.getByRole('row').count(),5);
      await page.waitForFunction(() => document.querySelector('figure img')?.naturalWidth > 0);
      const download = await page.getByRole('link',{name:/Download data/}).getAttribute('href');
      const csv = await context.request.get(new URL(download,page.url()).href);
      assert.equal(csv.status(),200);
      assert.match(await csv.text(),/12\.10/);
      await noViolations();

      await open(3,'scientific-figures/density-surface/'+(gpu&&width>1000?'':'?mode=2d'));
      assert(await page.getByRole('table',{name:'Selected density values'}).isVisible());
      if (gpu && width>1000) {
        const button = page.getByRole('button',{name:'Open 3D view'});
        await button.focus();
        await page.keyboard.press('Enter');
        await page.locator('#surface-panel').waitFor({state:'visible'});
        await page.getByRole('button',{name:'Rotate right'}).click();
        assert.equal(await page.locator('#density-canvas').getAttribute('data-angle'),'50');
      } else {
        assert.equal(await page.getByRole('button',{name:'Open 3D view'}).count(),0);
      }
      await noViolations();
      await context.close();
      console.log('PASS '+engine+' '+width+': reports, Ask Razu, chart downloads, density view and CSP');
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode=1; });
