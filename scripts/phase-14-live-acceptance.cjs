#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{chromium}=require('playwright');
const origin='https://beingrazuahmed.github.io',release=process.env.EVIDENCE_RELEASE,sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const files=['research.html','research-evidence-explorer.js','research-evidence-explorer.css','research-taxonomy.json','data.js','extra-data.js','coursework-data.js','v2-data.js','v2-app.js'];
const report={release,scope:'Public Pages byte parity and Chromium interaction; third-party resources blocked',assets:[],profiles:[],errors:[]};
(async()=>{const b=await chromium.launch();try{
 for(const [name,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]){
  const c=await b.newContext({viewport:{width,height},reducedMotion:'reduce'});try{
   await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   if(name==='desktop')for(const f of files){const response=await c.request.get(origin+'/'+f+'?phase14='+release,{headers:{'cache-control':'no-cache'}});assert.equal(response.status(),200,f);const hash=sha(await response.body());assert.equal(hash,sha(fs.readFileSync(f)),f+' deployed byte parity');report.assets.push({file:f,sha256:hash});}
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(origin+'/research.html?phase14='+release,{waitUntil:'domcontentloaded'});const s=p.locator('#research-evidence-explorer[data-ready="true"]');await s.waitFor({timeout:30000});
   const expected=JSON.parse(fs.readFileSync('quality-artifacts/public-research-evidence.json','utf8')),cards=s.locator('.evidence-card');
   assert.deepEqual(await cards.evaluateAll(a=>a.map(n=>n.dataset.outputId)),expected.records.map(r=>r.id));
   await s.locator('#evidence-status').selectOption('publishedDataset');assert.equal(await cards.count(),expected.totals.publishedDataset);
   await s.locator('#evidence-query').fill('isolated-no-match-fixture');assert.equal(await cards.count(),0);
   await s.getByRole('button',{name:'Clear filters'}).click();assert.equal(await cards.count(),expected.records.length);
   assert.equal(await p.locator('#research-methods-explorer').count(),1);assert.deepEqual(errors,[]);
   await s.screenshot({path:'quality-artifacts/live-evidence-'+name+'.png'});report.profiles.push({name,width,height,passed:true});
  }finally{await c.close();}
 }
 }catch(e){report.errors.push(e.message);}finally{await b.close();fs.mkdirSync('quality-artifacts',{recursive:true});fs.writeFileSync('quality-artifacts/phase14-live-acceptance.json',JSON.stringify(report,null,2)+'\n');}console.log('PHASE14_LIVE_ACCEPTANCE '+JSON.stringify(report));if(report.errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
