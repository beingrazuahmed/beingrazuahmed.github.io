#!/usr/bin/env node
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const b=await chromium.launch(),report=[];try{
 const expected=JSON.parse(fs.readFileSync('quality-artifacts/public-research-evidence.json','utf8'));
 for(const [name,width,height] of [['desktop',1440,900],['laptop',1366,768],['notebook',1280,720],['tablet-landscape',1024,768],['tablet-portrait',768,1024],['mobile',390,844]]){
  const p=await b.newPage({viewport:{width,height}}),faults=[];
  p.on('pageerror',e=>faults.push(e.message));await p.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:8765'?r.continue():r.abort());
  await p.goto('http://127.0.0.1:8765/research.html');const s=p.locator('#research-evidence-explorer[data-ready="true"]');await s.waitFor();
  const cards=s.locator('.evidence-card');assert.equal(await cards.count(),expected.records.length);
  assert.deepEqual(await cards.evaluateAll(xs=>xs.map(x=>x.dataset.outputId)),expected.records.map(r=>r.id));
  assert.equal(await p.locator('#research-methods-explorer').count(),1);
  await s.locator('#evidence-domain').selectOption('food-computing');assert.equal(await cards.count(),expected.domains.find(g=>g.id==='food-computing').outputIds.length);
  await s.locator('#evidence-status').selectOption('publishedDataset');assert.equal(await cards.count(),1);
  await s.locator('#evidence-query').fill('no-matching-record-fixture');assert.equal(await cards.count(),0);
  await s.getByRole('button',{name:'Clear filters'}).click();assert.equal(await cards.count(),expected.records.length);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'evidence-domain');
  assert.equal(await s.locator('article[data-output-id="dib"] .evidence-resource strong').textContent(),'Related companion resource: '+await p.evaluate(()=>window.MRA_V2.research.openResources.find(x=>x.id==='food-data').title));
  assert(await s.evaluate(e=>e.scrollWidth<=e.clientWidth+2),'explorer overflow at '+name);
  assert.deepEqual(faults,[]);await s.screenshot({path:'quality-artifacts/evidence-'+name+'.png'});report.push({name,width,height,passed:true});await p.close();
 }
 const p=await b.newPage();await p.route('**/research-taxonomy.json',r=>r.abort());await p.goto('http://127.0.0.1:8765/research.html');await p.locator('#research-evidence-explorer[data-ready="fallback"]').waitFor();assert.equal(await p.locator('#research-evidence-explorer a[href="publications.html"]').count(),1);await p.close();report.push({name:'taxonomy failure fallback',passed:true});
 }finally{await b.close();fs.writeFileSync('quality-artifacts/research-evidence-browser.json',JSON.stringify(report,null,2)+'\n');}console.log('PASS: research explorer browser and fallback checks',report);
})().catch(e=>{console.error(e);process.exitCode=1;});
