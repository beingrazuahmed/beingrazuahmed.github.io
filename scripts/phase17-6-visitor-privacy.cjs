'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs/promises');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
(async () => {
 const b=await chromium.launch();
 try {
  for(const width of [390,1366]){
   const c=await b.newContext({viewport:{width,height:850},colorScheme:'light'});
   const requests=[];
   await c.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   const page=await c.newPage();
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>requests.push(r));
   await page.addInitScript(()=>{
    if(sessionStorage.getItem('fixture-ready'))return;
    localStorage.setItem('mra-theme','quantum');
    localStorage.setItem('mra-motion','reduced');
    localStorage.setItem('mra-text-scale','120');
    localStorage.setItem('mra-collection-view-projects','showcase');
    localStorage.setItem('mra-collection-view-unrelated','untouched');
    localStorage.setItem('unrelated','untouched');
    sessionStorage.setItem('fixture-ready','yes');
   });
   assert.equal((await page.goto(base+'privacy.html')).status(),200);
   await page.getByRole('heading',{name:'Privacy and visitor controls'}).waitFor();
   assert.equal(await page.locator('html').getAttribute('data-text-scale'),'120');
   const start=requests.length;
   const [download]=await Promise.all([
     page.waitForEvent('download',{predicate:d=>d.suggestedFilename()==='portfolio-display-preferences.json'}),
     page.getByRole('button',{name:'Download my display preferences'}).click()
   ]);
   assert.equal(await download.failure(),null);
   const payload=JSON.parse(await fs.readFile(await download.path(),'utf8'));
   assert.deepEqual(payload.preferences,{
      'mra-collection-view-projects':'showcase','mra-motion':'reduced','mra-text-scale':'120','mra-theme':'quantum',
   });
   const reset=page.getByRole('button',{name:'Reset my display preferences'});
   await reset.focus();
   await page.keyboard.press('Enter');
   assert.match(await page.locator('#privacy-device-result').innerText(),/were reset/);
   assert.equal(await page.locator('html').getAttribute('data-text-scale'),'100');
   const state=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
   assert.deepEqual(state,{'mra-collection-view-unrelated':'untouched',unrelated:'untouched'});
   assert(!requests.slice(start).some(r=>r.method()==='POST'));
   const requestLink=page.getByRole('link',{name:'Email the portfolio owner about privacy'});
   assert.match(await requestLink.getAttribute('href'),/^mailto:[^?]+\?subject=Portfolio%20privacy%20request$/);
   assert((await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth))<=2);
   await page.goto(base+'contact.html');
   await page.locator('#contact-delivery-notice').waitFor();
   const form=page.locator('#contactEnquiryForm');
   assert.equal(await form.getAttribute('aria-describedby'),'contact-delivery-notice');
   assert.equal(await form.locator(':scope > :first-child').getAttribute('id'),'contact-delivery-notice');
   assert.match(await form.locator('.contact-form-note').innerText(),/FormSubmit/);
   assert.equal(await form.locator('.contact-form-note a').getAttribute('href'),'privacy.html');
   assert.deepEqual(errors,[]);
   await c.close();
   console.log('PASS '+width+': settings export, scoped reset, no upload, and form disclosure');
  }
  const blocked=await b.newContext();
  await blocked.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError');}}));
  const p=await blocked.newPage();
  await p.goto(base+'privacy.html');
  await p.getByRole('button',{name:'Reset my display preferences'}).click();
  assert.match(await p.locator('#privacy-device-result').innerText(), /browser did not allow access/);
  await blocked.close();
  const noJS=await b.newContext({javaScriptEnabled:false});
  await noJS.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const n=await noJS.newPage();
  await n.goto(base+'privacy.html');
  assert(await n.getByText('If these buttons are unavailable',{exact:false}).isVisible());
  assert.equal(await n.getByRole('button',{name:'Reset my display preferences'}).count(),0);
  await noJS.close();
  console.log('PASS: blocked-storage and no-JavaScript fallbacks');
 } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
