#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const origin=process.env.PORTFOLIO_TEST_ORIGIN||'http://127.0.0.1:8765/';
const profiles=[['mobile',390,844],['tablet-portrait',768,1024],['tablet-landscape',1024,768]];
(async()=>{const b=await chromium.launch(),rows=[];try{
 for(const [profile,width,height] of profiles){
  const c=await b.newContext({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});
  let release;const gate=new Promise(resolve=>{release=resolve});let held=0;
  try{await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==new URL(origin).origin)return r.abort();if(r.request().resourceType()==='fetch'&&/\/v2(?:-extra)?\.publications\.benchmark\.optimized\.css$/.test(u.pathname)){held++;await gate;}return r.continue();});
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   const response=await p.goto(new URL('publications.html',origin).href,{waitUntil:'domcontentloaded',timeout:20000});assert.equal(response.status(),200);
   await p.waitForFunction(()=>document.querySelector('#page-content > .hero h1')&&document.querySelector('#page-content > .hero [data-clock]')?.textContent.includes('Dhaka')&&!window.__MRA_FULL_STYLES_READY__,null,{timeout:4000});
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const snapshot=()=>p.evaluate(()=>{const heading=document.querySelector('#page-content > .hero h1'),clock=document.querySelector('#page-content > .hero [data-clock]'),style=getComputedStyle(heading),rect=heading.getBoundingClientRect();if(!window.__mraInitialPubHeading)window.__mraInitialPubHeading=heading;return{same:window.__mraInitialPubHeading===heading,text:heading.textContent,clock:clock.textContent,rect:[rect.x,rect.y,rect.width,rect.height].map(n=>Math.round(n*2)/2),font:[style.fontFamily,style.fontSize,style.fontWeight,style.lineHeight,style.color,style.visibility,style.opacity],ready:!!window.__MRA_FULL_STYLES_READY__};});
   const early=await snapshot();assert(!early.ready);assert(held>=1);assert(early.rect[2]>0&&early.rect[3]>0);assert.notEqual(early.clock,'Dhaka · UTC+06:00');
   release();await p.waitForFunction(()=>window.__MRA_FULL_STYLES_READY__===true&&window.__MRA_PAGE_RENDERED__==='publications',null,{timeout:20000});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const final=await snapshot();assert(final.same&&final.ready);assert.equal(final.text,early.text);assert.deepEqual(final.font,early.font);assert.deepEqual(final.rect,early.rect,'Publication heading geometry changed: '+profile);assert.deepEqual(errors,[]);rows.push({profile,early,final,held});
  }finally{release();await c.close();}
 }
}finally{await b.close();}assert.equal(rows.length,3);fs.mkdirSync('quality-artifacts',{recursive:true});fs.writeFileSync('quality-artifacts/phase16-publication-heading.json',JSON.stringify({rows},null,2)+'\n');console.log('PHASE16_PUBLICATION_HEADING '+JSON.stringify({passed:rows.length,rows}));})().catch(e=>{console.error(e);process.exitCode=1;});
