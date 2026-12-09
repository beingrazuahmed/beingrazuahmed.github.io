'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium}=require('playwright');
const jsonld=require('jsonld');
const url='http://127.0.0.1:8765/';
const name='scholarly-metadata-v1.jsonld';
const file='documents/'+name;
const schema='https://schema.org/';
async function main(){
  const bytes=await fs.readFile(file);
  const input=JSON.parse(bytes);
  const blocked={documentLoader:async()=>{throw Error('unexpected remote context');}};
  const expanded=await jsonld.expand(input,blocked);
  const byId=new Map(expanded.map(n=>[n['@id'],n]));
  assert.equal(byId.size,8);
  const type=s=>schema+s;
  assert.deepEqual(expanded.map(n=>n['@type'][0]).sort(),[
    type('Person'),...Array(5).fill(type('ScholarlyArticle')),type('Dataset'),type('SoftwareSourceCode'),
  ].sort());
  const owner=byId.get('https://beingrazuahmed.github.io/#person');
  assert.equal(owner[type('sameAs')][0]['@id'],'https://orcid.org/0009-0001-8646-1881');
  const fastica=byId.get('https://doi.org/10.1002/eng2.70575');
  assert(fastica[type('author')].some(p=>p['@id']===owner['@id']));
  assert.equal(fastica[type('datePublished')][0]['@value'],'2025-12-29');
  const ai=byId.get('https://doi.org/10.3329/ijss.v26i2.95596');
  assert(ai[type('author')].some(p=>p['@id']===owner['@id']));
  assert.equal(ai[type('datePublished')][0]['@value'],'2026-12-06');
  const dataset=byId.get('https://doi.org/10.17632/fn6yhzjz83.2');
  assert.equal(dataset[type('version')][0]['@value'],'2');
  assert.equal(dataset[type('license')][0]['@id'],'https://creativecommons.org/licenses/by/4.0/');
  const code=byId.get('https://doi.org/10.5281/zenodo.23928401');
  assert.equal(code[type('version')][0]['@value'],'1.0.0');
  assert.equal(code[type('license')][0]['@id'],'https://opensource.org/licenses/MIT');
  assert(!(type('creator') in code) && !(type('author') in code));
  const triples=await jsonld.toRDF(input,{...blocked,format:'application/n-quads'});
  assert(triples.includes('<https://doi.org/10.17632/fn6yhzjz83.2> <https://schema.org/version> "2"'));
  const browser=await chromium.launch();
  try{
    for(const opts of [{width:390,js:false},{width:1440,js:true}]){
      const page=await browser.newPage({viewport:{width:opts.width,height:900},javaScriptEnabled:opts.js,acceptDownloads:true});
      await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
      assert((await page.goto(url+'research-catalogue.html#catalogue-downloads')).ok());
      const pending=page.waitForEvent('download');
      await page.getByRole('link',{name:'Published research metadata (.jsonld)',exact:true}).press('Enter');
      const download=await pending;
      assert.equal(download.suggestedFilename(),name);
      assert.equal(download.url(),url+file);
      assert((await fs.readFile(await download.path())).equals(bytes));
      await page.close();
    }
  } finally {await browser.close();}
  console.log('Phase 20.3: offline JSON-LD expansion and RDF conversion, plus two byte-exact keyboard downloads.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
