#!/usr/bin/env node
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{const b=await chromium.launch(),reports=[];try{
 for(const [name,width,height] of [['desktop',1440,900],['laptop',1366,768],['notebook',1280,720],['tablet-landscape',1024,768],['tablet-portrait',768,1024],['mobile',390,844]]){
 const p=await b.newPage({viewport:{width,height}}),errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));await p.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:8765'?r.continue():r.abort());
 await p.goto('http://127.0.0.1:8765/network.html');await p.locator('.network-primary-supervisor').waitFor();assert.equal(await p.locator('.ci-disclosure').getAttribute('open'),null);assert(!requests.some(x=>x.includes('research-taxonomy.json')));
 assert.equal(await p.locator('.network-chapter-nav a').count(),await p.locator('.network-group').count());assert.match(await p.locator('.network-chapter-nav').innerText(),/International collaboration/);
 await p.locator('.ci-disclosure > summary').click();const box=p.locator('.network-research-context');await box.waitFor({state:'attached'});await p.waitForFunction(()=>document.querySelector('.network-research-context .network-context-section'));await box.locator('summary').click();assert.match(await box.innerText(),/Research domains and methods/);assert.match(await box.innerText(),/Recorded affiliations/);assert(await box.locator('[data-milestone]').count()>0);
 await p.locator('#ciSearch').fill('Ashad Alam');await p.waitForFunction(()=>document.querySelector('.network-research-context')?.dataset.person==='md-ashad-alam');await box.locator('summary').click();assert.match(await box.innerText(),/No explicitly dated linked milestones/);await p.locator('#ciReset').click();await p.waitForFunction(()=>document.querySelector('.network-research-context')?.dataset.person==='md-shamim-reza');assert.equal(await box.count(),1);assert.deepEqual(errors,[]);
 await box.locator('summary').click();assert(await box.evaluate(e=>e.scrollWidth<=e.clientWidth+2));await box.screenshot({path:'quality-artifacts/network-context-'+name+'.png'});reports.push({name,passed:true});await p.close();
 }
 const p=await b.newPage();await p.route('**/research-taxonomy.json',r=>r.abort());await p.goto('http://127.0.0.1:8765/network.html?person=md-feroz-ali#ciDetail');await p.waitForFunction(()=>document.querySelector('.network-research-context')?.textContent.includes('temporarily unavailable'));assert.match(await p.locator('#ciDetail h3').textContent(),/Feroz Ali/);await p.close();reports.push({name:'fallback',passed:true});
 }finally{await b.close();fs.writeFileSync('quality-artifacts/network-context-browser.json',JSON.stringify(reports,null,2)+'\n');}console.log('PASS: network context browser checks',reports);
})().catch(e=>{console.error(e);process.exitCode=1;});
