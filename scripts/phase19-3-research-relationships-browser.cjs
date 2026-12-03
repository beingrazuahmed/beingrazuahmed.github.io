'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
const view='research-relationships.html';
async function run(){
 const b=await chromium.launch();
 try{
  for(const width of [320,390,800,1440]){
   const p=await b.newPage({viewport:{width,height:850}});
   const offsite=[],errors=[];
   await p.route('**/*',r=>{
    if(r.request().url().startsWith(base))return r.continue();
    offsite.push(r.request().url());return r.abort();
   });
   p.on('pageerror',e=>errors.push(e.message));
   assert((await p.goto(base+'research-catalogue.html')).ok());
   await p.getByRole('link',{name:'Explore research relationships'}).press('Enter');
   await p.waitForURL(base+view);
   assert.equal(await p.getByRole('article').count(),4);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await p.getByRole('navigation',{name:'Research cases'}).getByRole('link',{name:'Cafeteria image dataset'}).press('Enter');
   await p.waitForURL(base+view+'#case-cafeteria');
   const food=p.locator('#case-cafeteria');
   assert.equal(await food.getByRole('link',{name:'Catalogue record',exact:true}).count(),2);
   assert.match(await food.getByText('Contributors as credited').textContent(),/Contributors/);
   await food.getByRole('link',{name:'Catalogue record',exact:true}).nth(1).press('Enter');
   await p.waitForURL(base+'research-catalogue.html#mra:cafeteria-dataset-v2');
   assert(await p.locator('[id="mra:cafeteria-dataset-v2"]').isVisible());
   await p.goto(base+view);
   assert.deepEqual(offsite,[],'the Data Hub and relationship view use only local resources');
   const fast=p.locator('#case-fastica');
   await fast.getByRole('link',{name:'Jannatul Mauya',exact:true}).press('Enter');
   await p.waitForURL(base+'network-jannatul-mauya.html');
   await p.getByRole('heading',{level:1}).first().waitFor();
   assert.deepEqual(errors,[]);
   await p.close();
   console.log(`PASS ${width}px catalogue, case anchor, dataset and ORCID-matched person link.`);
  }
  const route=await b.newPage({viewport:{width:1280,height:850}});
  await route.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  for(const [id,target] of [['fastica','fastica-audio-project'],['ckd','ckd-prediction-project'],
                            ['cafeteria','dib-food-dataset-project'],['dengue','dengue-bmc-project']]){
   await route.goto(base+view);
   const link=route.locator('#case-'+id).getByRole('link',{name:'Project case study'});
   await link.press('Enter'); await route.waitForURL(base+'projects.html#'+target);
   await route.locator('#'+target).waitFor({state:'visible'});
  }
  await route.goto(base+view);
  await route.locator('#case-dengue').getByRole('link',{name:'Code deposit record'}).press('Enter');
  await route.waitForURL(base+'research-catalogue.html#mra:dengue-code-deposit');
  assert(await route.locator('[id="mra:dengue-code-deposit"]').isVisible());
  await route.close();
  const plain=await b.newPage({javaScriptEnabled:false});
  assert((await plain.goto(base+view)).ok());
  assert.equal(await plain.getByRole('article').count(),4);
  assert(await plain.getByRole('heading',{name:'Research Relationships'}).isVisible());
  console.log('PASS four real project anchors, approved code deposit and no-JavaScript fallback.');
 }finally{await b.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
