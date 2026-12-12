'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
const target='research-impact-trends.html';
const file='documents/research-impact-series-v1.json';
async function run(){
 const browser=await chromium.launch();
 try{
  const data=JSON.parse(await fs.readFile(file,'utf8'));
  const latest=data.researchInterest.points.at(-1),prior=data.researchInterest.points.at(-2);
  assert.equal(latest.date,'2026-12-12');assert.equal(latest.value,17.4);
  assert.equal(prior.date,'2026-12-10');assert.equal(prior.value,17.2);
  for(const width of [320,390,800,1440]){
   const p=await browser.newPage({viewport:{width,height:830},javaScriptEnabled:false,acceptDownloads:true});
   const remote=[];
   await p.route('**/*',r=>{
    if(r.request().url().startsWith(base))return r.continue();
    remote.push(r.request().url());return r.abort();
   });
   assert((await p.goto(base+'research-catalogue.html')).ok());
   await p.getByRole('link',{name:'Research impact over time',exact:true}).press('Enter');
   await p.waitForURL(base+target);
   assert(await p.getByRole('heading',{name:'Research Impact Over Time',level:1}).isVisible());
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.equal(await p.getByRole('img').count(),2);
   assert.equal(await p.getByRole('table').count(),3);
   for(const [id,points] of [
    ['research-interest',data.researchInterest.points],['dataset-usage',data.cafeteriaUsage.points],['review-service',data.peerReview.points],
   ]){
    const section=p.locator('#'+id);
    const rows=await section.locator('tbody tr').all();
    assert.equal(rows.length,points.length);
    for(let i=0;i<rows.length;i++){
     const time=rows[i].locator('time');assert.equal(await time.getAttribute('datetime'),points[i].date);
     const text=await rows[i].locator('td').first().textContent();
     assert.equal(+text.replace(/,/g,''),points[i].value??points[i].total);
    }
   }
   const pending=p.waitForEvent('download');
   await p.getByRole('link',{name:'Download the dated observations (.json)',exact:true}).press('Enter');
   const d=await pending;
   assert.equal(d.url(),base+file);
   assert.equal(d.suggestedFilename(),'research-impact-series-v1.json');
   assert((await fs.readFile(await d.path())).equals(await fs.readFile(file)));
   assert.deepEqual(remote,[]);
   await p.close();
   console.log(`PASS ${width}px without JavaScript: dated tables, labelled charts and exact JSON download.`);
  }
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
