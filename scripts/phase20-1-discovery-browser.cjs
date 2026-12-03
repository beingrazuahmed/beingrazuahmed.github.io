'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');

const base = 'http://127.0.0.1:8765/';
const sitemap = fs.readFileSync('sitemap.xml', 'utf8');
const readingUrls = [...sitemap.matchAll(/<loc>https:\/\/beingrazuahmed\.github\.io\/(reading\.html\?[^<]+)<\/loc>/g)]
  .map(match => match[1].replaceAll('&amp;', '&'));
const pages = {
  'research.html': 'Research',
  'projects.html': 'Projects & Prototypes',
  'blogs.html': 'Research Blog',
  'notes.html': 'Academic Notes',
  'resources.html': 'Resources',
};

async function visit(page, route) {
  assert.equal((await page.goto(new URL(route, base).href, { waitUntil: 'domcontentloaded' })).status(), 200, route);
}

async function main() {
  const executablePath = process.env.PHASE201_CHROMIUM;
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  try {
    const desktopNavExceptions = [];
    for (const [width, height] of [[390, 844], [1440, 900]]) {
      for (const javaScriptEnabled of [false, true]) {
        const context = await browser.newContext({
          viewport: { width, height }, javaScriptEnabled,
          reducedMotion: 'reduce', serviceWorkers: 'block',
        });
        await context.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
        for (const [route, fallbackTitle] of Object.entries(pages)) {
          const page = await context.newPage();
          await visit(page, route);
          if (javaScriptEnabled) {
            await page.waitForFunction(() => window.__MRA_PAGE_RENDERED__ === document.body.dataset.page);
            assert.equal(await page.getByText('The full interactive view uses JavaScript.', { exact: true }).count(), 0, route);
          } else {
            assert.equal(await page.locator('main h1').innerText(), fallbackTitle, route);
            assert((await page.locator('main a[href]').count()) >= 3, route);
          }
          assert.equal(await page.locator('main h1').count(), 1, route);
          const skip = page.locator('a.skip');
          const focused = () => skip.evaluate(a => document.activeElement === a);
          assert.equal(await skip.evaluate(a => document.links[0] === a), true, route);
          await page.keyboard.press('Tab');
          if (!(await focused()) && width === 1440 && javaScriptEnabled) {
            // On desktop the shared nav auto-centers its active link via scrollIntoView.
            // Chromium can start Tab there instead; check that the skip link still works,
            // and report the remaining first-Tab gap rather than certifying it as fixed.
            desktopNavExceptions.push(route);
            for (let previous = 0; previous < 24 && !(await focused()); previous++) {
              await page.keyboard.press('Shift+Tab');
            }
          }
          assert.equal(await focused(), true, route + ': skip link not reachable');
          assert((await page.locator('a.skip').boundingBox()).y >= 0, route);
          await page.keyboard.press('Enter');
          assert.equal(await page.evaluate(() => document.activeElement.id), 'page-content', route);
          if (!javaScriptEnabled) {
            await page.keyboard.press('Tab');
            assert(await page.evaluate(() => document.activeElement.matches('main a[href]')), route);
            const target = await page.evaluate(() => document.activeElement.href);
            await visit(page, target);
          }
          await page.close();
        }
        if (!javaScriptEnabled) {
          const page = await context.newPage();
          await visit(page, 'resources.html#open-science');
          for (const name of ['Research catalogue', 'Citation downloads', 'Reproducibility guide',
                              'Research relationships', 'Research impact trends']) {
            const link = page.locator('#open-science').getByRole('link', { name, exact: true });
            const target = await link.getAttribute('href');
            await visit(page, target);
            const hash = new URL(target, base).hash;
            assert(hash ? await page.locator(hash).isVisible() : await page.locator('main h1').isVisible(), target);
            await visit(page, 'resources.html#open-science');
          }
        }
        await context.close();
      }
    }
    console.log('Desktop JavaScript first-Tab exceptions: ' + (desktopNavExceptions.join(', ') || 'none'));
    const context = await browser.newContext({ serviceWorkers: 'block' });
    await context.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
    const page = await context.newPage();
    const titles = new Set(), descriptions = new Set();
    assert(readingUrls.length > 0, 'reading URL coverage');
    for (const route of readingUrls) {
      await visit(page, route);
      await page.waitForFunction(() => window.__MRA_PAGE_RENDERED__ === 'reading');
      const title = await page.title();
      const description = await page.locator('meta[name=description]').getAttribute('content');
      const canonical = await page.locator('link[rel=canonical]').getAttribute('href');
      assert.equal(canonical, new URL(route, "https://beingrazuahmed.github.io/").href, route);
      assert(title && !title.startsWith('Resource not found') && !titles.has(title), route);
      assert(description && !descriptions.has(description), route);
      assert.equal(await page.locator('main h1').count(), 1, route);
      titles.add(title);
      descriptions.add(description);
    }
    console.log(`Phase 20.1: 20 keyboard/render combinations, 10 static evidence-link checks and ${readingUrls.length} rendered reading URLs passed.`);
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
