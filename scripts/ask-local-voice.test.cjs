'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright');
const base = 'http://127.0.0.1:8765/ask-razu.html';
const html = fs.readFileSync('ask-razu.html', 'utf8');
const hash = createHash('sha256').update(fs.readFileSync('ask-local-voice.js')).digest('hex').slice(0, 12);
assert(html.includes(`ask-local-voice.js?v=${hash}`));

async function main() {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 780 } });
      const blocked = [];
      await page.route('**/*', r => {
        if (!r.request().url().startsWith('http://127.0.0.1:8765/')) {
          blocked.push(r.request().url()); return r.abort();
        }
        return r.continue();
      });
      await page.addInitScript(() => {
        window.mock = { checks: [], starts: [], aborts: 0, reads: [], cancels: 0, voices: [
          { lang: 'en-US', localService: false },
        ], available: 'available' };
        class Recognizer {
          static async available(opts) { window.mock.checks.push(opts); return window.mock.available; }
          get processLocally() { return this.local; }
          set processLocally(value) { this.local = window.mock.allowLocal === false ? false : value; }
          start() {
            window.mock.starts.push({ local: this.processLocally, lang: this.lang });
            window.mock.recognition = this;
          }
          abort() { window.mock.aborts += 1; }
        }
        Object.defineProperties(window, {
          SpeechRecognition: { value: Recognizer, configurable: true },
          speechSynthesis: { value: {
            getVoices: () => window.mock.voices,
            speak: voice => { window.mock.reads.push({ lang: voice.lang, local: voice.voice.localService }); },
            cancel: () => { window.mock.cancels += 1; },
          }, configurable: true },
          SpeechSynthesisUtterance: { value: class { constructor(text) { this.text = text; } }, configurable: true },
        });
        window.recognized = (transcript, confidence = .99) => {
          const result = [{ transcript, confidence }]; result.isFinal = true;
          window.mock.recognition.onresult({ resultIndex: 0, results: [result] });
        };
      });
      await page.goto(base);
      const control = id => page.locator('#askVoice' + id);
      const click = id => control(id).click();
      const waitStatus = text => page.waitForFunction(t => document.getElementById('askVoiceStatus').textContent.includes(t), text);
      await page.getByRole('region', { name: 'Optional on-device voice' }).waitFor();
      assert(await control('Start').isHidden());
      assert(await control('Stop').isHidden());
      assert(await control('Match').isHidden());
      assert.equal(await page.evaluate(() => mock.starts.length + mock.reads.length), 0);
      assert.equal(await page.locator('input[type=file]').count(), 0);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

      await click('Read');
      await waitStatus('No matching on-device voice');
      assert.equal(await page.evaluate(() => mock.reads.length), 0);
      await page.evaluate(() => mock.voices.push({ lang: 'en-GB', localService: true }));
      await click('Read');
      assert.deepEqual(await page.evaluate(() => mock.reads), [{ lang: 'en-GB', local: true }]);
      await click('Stop');
      assert.equal(await page.evaluate(() => mock.cancels), 1);

      await page.evaluate(() => { mock.available = 'downloadable'; });
      await click('Check');
      await waitStatus('input is unavailable');
      assert(await control('Start').isHidden());
      assert.equal(await page.evaluate(() => mock.starts.length), 0);
      await page.evaluate(() => { mock.available = 'available'; mock.allowLocal = false; });
      await click('Check');
      await control('Start').waitFor();
      assert.equal(await page.evaluate(() => mock.starts.length), 0);
      await click('Start');
      await waitStatus('input is unavailable');
      assert.equal(await page.evaluate(() => mock.starts.length), 0);
      await page.evaluate(() => { mock.allowLocal = true; });
      await click('Start');
      assert.deepEqual(await page.evaluate(() => mock.starts), [{ local: true, lang: 'en-US' }]);
      await click('Stop');
      await page.evaluate(() => recognized('show datasets'));
      assert(await control('Match').isHidden());
      assert.equal(await page.evaluate(() => mock.aborts), 1);
      assert.equal(await control('Start').evaluate(n => n === document.activeElement), true);
      await click('Start');
      await page.evaluate(() => recognized('show datasets and send'));
      await waitStatus('couldn’t match');
      assert(await control('Match').isHidden());

      await control('Language').selectOption('bn-BD');
      assert(await control('Start').isHidden());
      await click('Check');
      await control('Start').waitFor();
      assert.deepEqual((await page.evaluate(() => mock.checks)).at(-1), { langs: ['bn-BD'], processLocally: true });
      await click('Start');
      await page.evaluate(() => recognized('প্রকাশনা দেখাও'));
      await control('Match').waitFor();
      assert.equal(await control('Match').getAttribute('href'), 'publications.html#published-articles');
      assert.equal(await control('Match').textContent(), 'Open publications');
      assert.equal(page.url(), base, 'voice never auto-navigates');
      assert.deepEqual(blocked, [], 'new UI must not request any external resource');
      await page.close();
    }

    const plain = await browser.newPage({ javaScriptEnabled: false });
    await plain.goto(base);
    assert(await plain.getByRole('link', { name: 'Research publications' }).isVisible());
    assert(await plain.getByRole('link', { name: 'Public datasets' }).isVisible());
    assert.equal(await plain.locator('#askLocalVoiceHeading').count(), 0);
    await plain.close();
  } finally { await browser.close(); }
  console.log('Ask Razu on-device voice passed mobile, desktop and no-JavaScript fallback checks.');
}
main().catch(e => { console.error(e); process.exitCode = 1; });
