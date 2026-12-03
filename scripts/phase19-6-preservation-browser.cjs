'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
async function run(){
 const browser=await chromium.launch();
 try{
  for(const width of [320,390,1440]){
   const p=await browser.newPage({viewport:{width,height:840},javaScriptEnabled:false,acceptDownloads:true});
   const remote=[];
   await p.route('**/*',r=>{
    if(r.request().url().startsWith(base))return r.continue();
    remote.push(r.request().url());return r.abort();
   });
   assert((await p.goto(base+'open-reproducibility.html#verify-downloads')).ok());
   assert(await p.getByRole('heading',{name:'Verify public downloads'}).isVisible());
   for(const [name,file] of [
    ['Download the provenance manifest (.json)','research-preservation-manifest-v1.json'],
    ['Download the SHA-256 checksums (.txt)','research-downloads-sha256.txt'],
   ]){
    const next=p.waitForEvent('download');
    await p.getByRole('link',{name,exact:true}).press('Enter');
    const d=await next;
    assert.equal(d.suggestedFilename(),file);
    assert.equal(d.url(),base+'documents/'+file);
    assert((await fs.readFile(await d.path())).equals(await fs.readFile('documents/'+file)));
   }
   assert.deepEqual(remote,[]);
   await p.close();
   console.log(`PASS ${width}px, JavaScript off: both verification files download byte-for-byte.`);
  }
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
