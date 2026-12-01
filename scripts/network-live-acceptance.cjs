#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{chromium}=require('playwright');
const origin='https://beingrazuahmed.github.io',release=process.env.NETWORK_RELEASE,sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const files=['network.html','network-evidence-context.js','network-evidence-context.css','collaboration-intelligence.js','collaboration-intelligence.css','research-taxonomy.json','data.js','extra-data.js','coursework-data.js','v2-data.js','v2-app.js','v2.css','v2-extra.css'];
const report={release,scope:'Public Pages exact-byte parity and scoped Chromium interactions; third-party requests blocked.',assets:[],profiles:[],fallback:false,errors:[]};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();try{
 const probe=await b.newContext();try{
  // Bound the deployment-propagation check; never accept old bytes or a failed response.
  for(let attempt=0;attempt<24;attempt++){
   const observed=[];for(const f of files){const response=await probe.request.get(origin+'/'+f+'?phase15='+release+'&attempt='+attempt,{headers:{'cache-control':'no-cache'},timeout:15000});observed.push({file:f,status:response.status(),sha256:sha(await response.body()),expected:sha(fs.readFileSync(f))});}
   report.assets=observed;if(observed.every(x=>x.status===200&&x.sha256===x.expected))break;
   if(attempt===23)throw Error('Published asset bytes do not match release: '+observed.filter(x=>x.status!==200||x.sha256!==x.expected).map(x=>x.file).join(', '));await pause(15000);
  }
 }finally{await probe.close();}
 for(const [name,width,height,touch] of [['desktop',1440,900,false],['laptop',1366,768,false],['notebook',1280,720,false],['tablet-landscape',1024,768,true],['tablet-portrait',768,1024,true],['mobile',390,844,true],['narrow-mobile',320,640,true]]){
  const c=await b.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});try{
   await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const p=await c.newPage(),errors=[],requests=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(new URL(r.url()).pathname));
   const res=await p.goto(origin+'/network.html?phase15='+release,{waitUntil:'domcontentloaded'});assert.equal(res.status(),200);
   const nav=p.locator('.network-chapter-nav[data-context-ready="true"]');await nav.waitFor();assert.equal(await nav.locator('a').count(),5);assert.match(await nav.innerText(),/International collaboration/);assert.equal(await p.locator('.network-primary-supervisor').count(),1);
   assert.equal(await p.locator('.ci-disclosure').getAttribute('open'),null);assert(!requests.includes('/research-taxonomy.json'));
   await p.locator('.ci-disclosure > summary').focus();await p.keyboard.press('Enter');
   const box=p.locator('.network-research-context');await p.waitForFunction(()=>document.querySelector('.network-research-context .network-context-section'));
   await box.locator('summary').focus();await p.keyboard.press('Enter');assert.equal(await box.evaluate(e=>e.open),true);assert(await box.locator('[data-milestone]').count()>0);
   assert.match(await box.innerText(),/Research domains and methods/);assert.match(await box.innerText(),/Recorded affiliations/);assert.equal(requests.filter(x=>x==='/research-taxonomy.json').length,1);
   await p.locator('#ciSearch').fill('Ashad Alam');await p.waitForFunction(()=>document.querySelector('.network-research-context')?.dataset.person==='md-ashad-alam');await box.locator('summary').click();assert.match(await box.innerText(),/No explicitly dated linked milestones/);
   await p.locator('#ciReset').click();await p.waitForFunction(()=>document.querySelector('.network-research-context')?.dataset.person==='md-shamim-reza');assert.equal(await box.count(),1);
   await box.locator('summary').click();assert(await box.locator('[data-milestone]').count()>0);assert(await box.evaluate(e=>e.scrollWidth<=e.clientWidth+2));assert.deepEqual(errors,[]);
   await nav.screenshot({path:'quality-artifacts/network-live-chapters-'+name+'.png'});await box.screenshot({path:'quality-artifacts/network-live-context-'+name+'.png'});report.profiles.push({name,width,height,passed:true});
  }finally{await c.close();}
 }
 const c=await b.newContext();try{await c.route('**/*',r=>new URL(r.request().url()).origin===origin&&!r.request().url().includes('research-taxonomy.json')?r.continue():r.abort());const p=await c.newPage();await p.goto(origin+'/network.html?person=md-feroz-ali#ciDetail',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.querySelector('.network-research-context')?.textContent.includes('temporarily unavailable'));assert.match(await p.locator('#ciDetail h3').textContent(),/Feroz Ali/);report.fallback=true;}finally{await c.close();}
 }catch(e){report.errors.push(e.stack||e.message);}finally{await b.close();fs.mkdirSync('quality-artifacts',{recursive:true});fs.writeFileSync('quality-artifacts/network-live-acceptance.json',JSON.stringify(report,null,2)+'\n');}
 console.log('NETWORK_LIVE_ACCEPTANCE '+JSON.stringify(report));if(report.errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
