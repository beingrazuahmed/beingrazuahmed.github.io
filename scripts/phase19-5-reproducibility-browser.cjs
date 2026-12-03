'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
const pageName='open-reproducibility.html';
async function run(){
 const browser=await chromium.launch();
 try {
  for(const width of [320,390,800,1440]){
   const p=await browser.newPage({viewport:{width,height:850},javaScriptEnabled:false,acceptDownloads:true});
   const offsite=[];
   await p.route('**/*',r=>{
    if(r.request().url().startsWith(base))return r.continue();
    offsite.push(r.request().url());return r.abort();
   });
   await p.goto(base+'research-catalogue.html');
   await p.getByRole('link',{name:'Open research & reproducibility',exact:true}).press('Enter');
   await p.waitForURL(base+pageName);
   assert(await p.getByRole('heading',{name:'Open Research & Reproducibility',level:1}).isVisible());
   assert.equal(await p.getByRole('article').count(),4);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const caf=p.locator('#repro-cafeteria'),den=p.locator('#repro-dengue'),fast=p.locator('#repro-fastica');
   assert.match(await caf.innerText(),/Version: 2/);
   assert.match(await den.innerText(),/Version: 1\.0\.0/);
   assert.match(await fast.innerText(),/participant recordings are restricted/i);
   assert.match(await p.locator('#repro-ckd').innerText(),/not establish clinical validity/i);
   assert.equal(await caf.getByRole('link',{name:'Mendeley Data V2'}).getAttribute('href'),'https://data.mendeley.com/datasets/fn6yhzjz83/2');
   for(const [label,file] of [
    ['Download the public reproducibility index (.json)','documents/reproducibility-index-v1.json'],
    ['Download the synthetic test report (.json)','quality-artifacts/phase18-29-scientific-computing.json'],
   ]){
    const event=p.waitForEvent('download');
    await p.getByRole('link',{name:label,exact:true}).press('Enter');
    const dl=await event;
    assert.equal(dl.url(),base+file);
    assert((await fs.readFile(await dl.path())).equals(await fs.readFile(file)));
   }
   await den.getByRole('link',{name:'Approved catalogue record'}).press('Enter');
   await p.waitForURL(base+'research-catalogue.html#mra:dengue-code-deposit');
   assert(await p.locator('[id="mra:dengue-code-deposit"]').isVisible());
   assert.deepEqual(offsite,[]);
   await p.close();
   console.log(`PASS ${width}px without JavaScript: versions, limitations, exact downloads and catalogue link.`);
  }
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
