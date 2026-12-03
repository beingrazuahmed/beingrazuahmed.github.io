'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base='http://127.0.0.1:8765/';
const evidence=[
 ['cafeteria-data-v2','https://data.mendeley.com/datasets/fn6yhzjz83/2','10.17632/fn6yhzjz83.2'],
 ['cafeteria-article','https://pmc.ncbi.nlm.nih.gov/articles/PMC13629197/','10.1016/j.dib.2026.113262'],
 ['dengue-article','https://link.springer.com/article/10.1186/s12889-026-30204-3','10.1186/s12889-026-30204-3']
];
async function main(){
 const audit=fs.readFileSync('docs/PHASE17-8-RIGHTS-AUDIT.md','utf8');
 const refs=[...audit.matchAll(/\b10\.\d{4,}\/[-.a-z0-9]+(?=[`\)])/gi)].map(m=>m[0]);
 assert.deepEqual([...new Set(refs)].sort(),evidence.map(x=>x[2]).sort());
 const b=await chromium.launch();
 try{
  for(const width of [390,1366]){
   const c=await b.newContext({viewport:{width,height:800},javaScriptEnabled:width!==390});
   await c.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   const p=await c.newPage();
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   assert.equal((await p.goto(base+'copyright.html')).status(),200);
   assert(await p.getByRole('heading',{name:'Copyright & Reuse'}).isVisible());
   assert(await p.getByRole('heading',{name:'Verified source licenses'}).isVisible());
   for(const [id,href,doi] of evidence){
    assert.equal(await p.locator('#'+id).count(),1);
    const record=p.locator('#'+id+' + dd');
    assert.match(await record.innerText(),/CC BY 4\.0/);
    assert.equal(await record.getByRole('link',{name:new RegExp(doi.replace(/[.]/g,'\\.'))}).getAttribute('href'),href);
   }
   assert.equal(await p.getByRole('link',{name:'CC BY 4.0',exact:true}).getAttribute('href'),'https://creativecommons.org/licenses/by/4.0/');
   assert.match(await p.locator('#reuse-boundaries + ul').innerText(),/grants no blanket license/);
   assert.match(await p.getByRole('link',{name:'email the portfolio owner'}).getAttribute('href'),/^mailto:/);
   assert.equal(await p.getByRole('link',{name:'Skip to content'}).getAttribute('href'),'#page-content');
   assert.equal(await p.locator('main').count(),1);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth<=2));
   assert.deepEqual(errors,[]);
   await p.getByRole('link',{name:'Privacy',exact:true}).click();
   assert.equal(new URL(p.url()).pathname,'/privacy.html');
   await c.close();
   console.log('PASS '+width+': separate license records, local links, viewport fit, and '+(width===390?'no-JavaScript':'normal')+' reading');
  }
 }finally{await b.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
