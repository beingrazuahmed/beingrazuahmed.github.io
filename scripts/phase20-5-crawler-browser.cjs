'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('playwright');
const local='http://127.0.0.1:8765/';
const publicRoot='https://beingrazuahmed.github.io/';
const urls=[...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>https:\/\/beingrazuahmed\.github\.io\/(reading\.html\?[^<]+)<\/loc>/g)]
  .map(m=>m[1].replaceAll('&amp;','&'));
async function main(){
  const browser=await chromium.launch();
  try{
    const ca=await browser.newContext({serviceWorkers:'block'});
    await ca.route('**/*',r=>r.request().url().startsWith(local)?r.continue():r.abort());
    const page=await ca.newPage();
    const titles=new Set(),descriptions=new Set();
    const canonical=()=>page.locator('link[rel=canonical]');
    const capture=async route=>{
      assert.equal((await page.goto(local+route,{waitUntil:'domcontentloaded'})).status(),200,route);
      return page.evaluate(()=>{
        const get=selector=>document.querySelector(selector)?.getAttribute('content');
        return {
          title: document.title, description:get('meta[name=description]'),
          ogTitle:get('meta[property="og:title"]'),ogDescription:get('meta[property="og:description"]'),
          ogUrl:get('meta[property="og:url"]'), robots:get('meta[name=robots]'), heading:document.querySelector('main h1')?.textContent,
        };
      });
    };
    for(const route of urls){
      const m=await capture(route);
      assert.equal(m.robots,undefined,route);
      assert.equal(await canonical().count(),1,route);
      assert.equal(await canonical().getAttribute('href'),publicRoot+route);
      assert.equal(m.ogUrl,publicRoot+route);
      assert.equal(m.ogTitle,m.title);
      assert.equal(m.ogDescription,m.description);
      assert(m.heading&&m.title.startsWith(m.heading),route);
      assert(m.description&&!titles.has(m.title)&&!descriptions.has(m.description),route);
      titles.add(m.title);descriptions.add(m.description);
    }
    const sample=urls[0];
    const tracked=await capture(sample+'&utm_source=example');
    assert.equal(tracked.ogUrl,publicRoot+sample);
    assert.equal(tracked.robots,undefined);
    for(const route of ['reading.html','reading.html?type=blog','reading.html?type=note&slug=unknown-note',
      'reading.html?type=other&slug=unknown','reading.html?type=blog&type=note&slug=unknown',
      sample+'&slug=duplicate']) {
      const blocked=await capture(route);
      assert.equal(blocked.robots,'noindex,follow',route);
      assert.equal(await canonical().count(),0,route);
    }
    await ca.close();
    const nojs=await browser.newContext({javaScriptEnabled:false});
    await nojs.route('**/*',r=>r.request().url().startsWith(local)?r.continue():r.abort());
    const fallback=await nojs.newPage();
    assert((await fallback.goto(local+sample)).ok());
    assert.equal(await fallback.locator('meta[name=robots]').count(),0,'valid content shares the initial shell');
    assert.equal(await fallback.locator('main h1').innerText(),'Reading Library');
    for(const name of ['Research Blog','Academic Notes','Research Data Hub'])
      assert(await fallback.locator('main').getByRole('link',{name,exact:true}).isVisible());
    await nojs.close();
    console.log(`Phase 20.5: ${urls.length} article and note previews, one tracking alias, six noindex variants and a no-JavaScript fallback verified.`);
  }finally{await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
