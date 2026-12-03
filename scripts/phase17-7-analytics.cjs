'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base='http://127.0.0.1:8765/', url='https://static.cloudflareinsights.com/beacon.min.js', key='mra-analytics-consent';
const root=path.resolve(__dirname,'..');
const excluded=['404.html','ask-razu.html','contact.html','reading.html','search.html'];
function walk(dir){
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
  if(e.name.startsWith('.')||['node_modules','quality-artifacts'].includes(e.name))return [];
  const f=path.join(dir,e.name);
  return e.isDirectory()?walk(f):e.isFile()&&e.name.endsWith('.html')?[f]:[];
 });
}
const eligible=[];
for(const file of walk(root)){
 const html=fs.readFileSync(file,'utf8');
 assert(!/<script\b[^>]*\ssrc\s*=\s*["']https:\/\/static\.cloudflareinsights\.com/i.test(html),file+': direct analytics request');
 assert(!/data-cf-beacon/i.test(html),file+': ungated analytics configuration');
 if(html.includes('data-analytics-src=')) eligible.push(path.relative(root,file));
}
assert.equal(eligible.length,36);
for(const f of [...excluded,'privacy.html'])assert(!eligible.includes(f),f);
assert(eligible.includes('index.html')&&eligible.includes('dashboard-live.html'));
if(process.argv.includes('--static')){console.log('PASS: 36 opt-in routes, six exclusions, no direct beacons');process.exit(0);}
const {chromium}=require('playwright');
(async ()=>{
 const browser=await chromium.launch();
 try{
  async function setup(width,init){
   const c=await browser.newContext({viewport:{width,height:850}});
   const tracked=[];
   await c.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await c.route(url,r=>{
      tracked.push(r.request().url());
      return r.fulfill({contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:'export {};'});
   });
   if(init)await c.addInitScript(init);
   return {c,p:await c.newPage(),tracked};
  }
  for(const width of [390,1366]){
   const {c,p,tracked}=await setup(width);
   await p.goto(base);
   assert.equal(tracked.length,0);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
   await p.goto(base+'privacy.html#analytics-choices');
   await p.getByRole('button',{name:'Allow optional analytics'}).click();
   assert.match(await p.locator('#analytics-status').innerText(),/analytics is allowed/i);
   assert.equal(tracked.length,0,'The preference page must stay unmeasured');
   await p.getByRole('button',{name:'Reset my display preferences'}).click();
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'allow-v1','Separate controls');
   await Promise.all([p.waitForResponse(url),p.goto(base)]);
   assert.equal(tracked.length,1);
   const beacons=p.locator('script[data-cf-beacon]');
   assert.equal(await beacons.count(),1);
   assert.equal(JSON.parse(await beacons.getAttribute('data-cf-beacon')).spa,false);
   assert.equal(await beacons.getAttribute('referrerpolicy'),'no-referrer');
   for(const page of [...excluded,'privacy.html','index.html?fixture=not-for-analytics','index.html#fixture']){
    await p.goto(base+page);
    assert.equal(tracked.length,1,page);
   }
   // Navigate normally from a referrer containing a query string.
   await p.goto(base+'projects.html?fixture=referrer-only');
   await p.locator('a[href="index.html"]').first().click();
   await p.waitForURL('**/index.html');
   assert.equal(tracked.length,1,'Referrer with query string must not load analytics');
   await p.goto(base+'index.html',{referer:'https://example.test/detailed-path'});
   assert.equal(await p.evaluate(()=>document.referrer),'https://example.test/detailed-path');
   assert.equal(tracked.length,1,'Detailed external referrer must not load analytics');
   await p.goto(base+'privacy.html');
   const off=p.getByRole('button',{name:'Turn analytics off'});
   await off.focus();
   await p.keyboard.press('Enter');
   assert.match(await p.locator('#analytics-status').innerText(),/analytics is off/i);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
   await p.goto(base+'dashboard-live.html');
   assert.equal(tracked.length,1);
   await c.close();
   console.log('PASS '+width+': off by default, opt-in, excluded pages, separate preferences and revocation');
  }
  const gpc=await setup(390,()=>{
   Object.defineProperty(navigator,'globalPrivacyControl',{value:true});
   localStorage.setItem('mra-analytics-consent','allow-v1');
  });
  await gpc.p.goto(base);
  assert.equal(gpc.tracked.length,0);
  await gpc.p.goto(base+'privacy.html');
  assert(await gpc.p.getByRole('button',{name:'Allow optional analytics'}).isDisabled());
  assert.match(await gpc.p.locator('#analytics-status').innerText(),/Global Privacy Control/);
  await gpc.c.close();
  const blocked=await setup(1366,()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError');}}));
  await blocked.p.goto(base);
  assert.equal(blocked.tracked.length,0);
  await blocked.p.goto(base+'privacy.html');
  await blocked.p.getByRole('button',{name:'Allow optional analytics'}).click();
  assert.match(await blocked.p.locator('#analytics-status').innerText(),/did not save.*stays off/);
  assert.equal(blocked.tracked.length,0);
  await blocked.c.close();
  console.log('PASS: Global Privacy Control overrides stored opt-in; blocked storage fails closed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
