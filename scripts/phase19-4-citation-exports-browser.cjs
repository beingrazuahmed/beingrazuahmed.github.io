'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium}=require('playwright');
const home='http://127.0.0.1:8765/';
const names=[
 ['BibTeX citations (.bib)','research-citations.bib'],
 ['CSL-JSON citations (.json)','research-citations.csl.json'],
 ['Catalogue metadata (.csv)','research-catalogue.csv'],
];
async function run(){
 const b=await chromium.launch();
 try{
  for(const cfg of [{width:320,js:false},{width:390,js:true},{width:1440,js:true}]){
   const p=await b.newPage({viewport:{width:cfg.width,height:850},javaScriptEnabled:cfg.js,acceptDownloads:true});
   const outside=[];
   await p.route('**/*',r=>{
    if(r.request().url().startsWith(home))return r.continue();
    outside.push(r.request().url());return r.abort();
   });
   assert((await p.goto(home+'research-catalogue.html')).ok());
   await p.getByRole('link',{name:'Go to citation and metadata downloads'}).press('Enter');
   await p.waitForURL(home+'research-catalogue.html#catalogue-downloads');
   if(cfg.js)assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   for(const [label,file] of names){
    const pending=p.waitForEvent('download');
    await p.getByRole('link',{name:label,exact:true}).press('Enter');
    const dl=await pending;
    assert.equal(dl.suggestedFilename(),file);
    assert.equal(dl.url(),home+'documents/'+file);
    assert((await fs.readFile(await dl.path())).equals(await fs.readFile('documents/'+file)));
   }
   assert.deepEqual(outside,[]);
   await p.close();
   console.log(`PASS ${cfg.width}px (JS ${cfg.js}): keyboard navigation and all three exact downloads.`);
  }
 }finally{await b.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
