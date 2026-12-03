'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = 'http://127.0.0.1:8765/';
const pageUrl = base + 'ask-razu.html';

async function main() {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 1280]) {
      const context = await browser.newContext({ viewport: { width, height: 820 } });
      let mode = 'normal';
      const errors = [];
      const outside = [];
      await context.route('**/*', route => {
        const url = route.request().url();
        if (!url.startsWith(base)) {
          outside.push(url);
          return route.abort();
        }
        const name = new URL(url).pathname.split('/').pop();
        if ((mode === 'no-voice' && name === 'ask-local-voice.js') ||
            (mode === 'no-core' && name === 'ask-public-core.js')) return route.abort();
        return route.continue();
      });
      const p = await context.newPage();
      p.on('pageerror', e => errors.push(e.message));
      async function normal(voice) {
        await p.waitForFunction(() => document.querySelector('#askForm')?.dataset.ready === 'true');
        assert.equal(await p.locator('#askLocalVoiceHeading').isVisible(), voice);
        assert.equal(await p.locator('input[type=file]').count(), 0);
        await p.locator('#askInput').fill('/count datasets');
        await p.locator('#askSend').click();
        await p.waitForFunction(() => /public datasets? listed/i.test(document.querySelector('#askAnswer')?.textContent));
      }
      assert((await p.goto(pageUrl)).ok());
      await normal(true);
      mode = 'no-voice';
      assert((await p.reload()).ok());
      await normal(false);
      mode = 'no-core';
      assert((await p.reload()).ok());
      assert.equal(await p.locator('#askForm').count(), 0);
      const fallback = p.getByRole('navigation', { name: 'Browse public records' });
      assert(await fallback.isVisible());
      await fallback.getByRole('link', { name: 'Public datasets' }).press('Enter');
      await p.waitForURL(base + 'publications.html#published-dataset');
      assert.equal(await p.locator('#published-dataset').count(), 1);
      mode = 'normal';
      outside.length = 0; // Publication landing page is outside the Ask scope.
      assert((await p.goto(pageUrl)).ok());
      await normal(true);
      assert.deepEqual(errors, []);
      assert.deepEqual(outside, []);
      console.log(`PASS ${width}px: voice unavailable, core unavailable, restored Ask release.`);
      await context.close();
    }
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
