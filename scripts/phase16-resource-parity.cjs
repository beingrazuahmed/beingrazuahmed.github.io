#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const revision=process.env.GITHUB_SHA,baseline=process.env.RESOURCE_BASELINE;
assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),revision);
assert.deepEqual(execFileSync('git',['diff','--name-only',baseline,revision,'--','*.html','*.js','*.css','*.json'],{encoding:'utf8'}).trim().split('\n'),['dashboard-live.html','index.html','publications.html']);
const routes=['index.html','publications.html','dashboard-live.html'],screens=[['desktop',1440,900,false],['laptop',1366,768,false],['notebook',1280,720,false],['tablet-landscape',1024,768,true],['tablet-portrait',768,1024,true],['mobile',390,844,true],['narrow',320,640,true]],base='http://127.0.0.1:8767',candidate='http://127.0.0.1:8768',results=[],failures=[];
const assets=['/v2.benchmark.optimized.css','/v2-extra.benchmark.optimized.css'];
async function measure(b,origin,route,screen,scale,mode){
 const [profile,width,height,touch]=screen,c=await b.newContext({viewport:{width,height},deviceScaleFactor:touch?2:1,isMobile:touch,hasTouch:touch,reducedMotion:'reduce',colorScheme:mode,serviceWorkers:'block'});
 try{
  await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await c.addInitScript(s=>{localStorage.setItem('mra-text-scale',String(s));},scale);
  const p=await c.newPage(),errors=[],failed=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)failed.push(r.status()+' '+new URL(r.url()).pathname);});
  const response=await p.goto(origin+'/'+route,{waitUntil:'load',timeout:30000});assert.equal(response.status(),200);
  await p.waitForFunction(()=>window.__MRA_FULL_STYLES_READY__===true&&document.querySelector('#site-footer .footer'),null,{timeout:20000});
  if(route==='index.html')await p.waitForFunction(()=>{const e=document.querySelector('#homeHero .hero-impact');return e&&!e.hasAttribute('aria-hidden')&&e.children.length>0;});
  await p.waitForTimeout(300);
  const r=await p.evaluate(()=>{const root=document.documentElement,hero=document.querySelector('#page-content > .hero'),h=hero.querySelector('h1'),main=document.querySelector('main');const norm=e=>e.innerText.replace(/\s+/g,' ').trim();const links=[...main.querySelectorAll('a[href]')].map(a=>[a.getAttribute('href'),norm(a)]);const signature=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return {font:s.fontFamily,fontSize:s.fontSize,color:s.color,width:r.width,height:r.height};};return{width:root.clientWidth,overflow:Math.max(0,root.scrollWidth-root.clientWidth),scale:root.dataset.textScale,mode:root.dataset.mode,heading:norm(h),hero:norm(hero).replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g,'TIME'),headingStyle:signature(h),links,records:[...main.querySelectorAll('[data-output-bucket]')].map(x=>[x.id,x.dataset.outputBucket]),resources:performance.getEntriesByType('resource').map(e=>({path:new URL(e.name).pathname,transfer:e.transferSize,encoded:e.encodedBodySize})),styles:[...document.querySelectorAll('link[data-mra-full-css],link[data-mra-mobile-css]')].filter(l=>l.media==='all'&&l.dataset.loaded==='1').map(l=>new URL(l.href).pathname).sort(),preloads:document.querySelectorAll('link[data-phase16-preload]').length};});
  assert.equal(r.width,width);assert.equal(r.scale,String(scale));assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert.deepEqual(r.styles,[...assets].sort());
  if(origin===candidate)assert.equal(r.preloads,2);
  const deliveries=assets.map(path=>({path,transfers:r.resources.filter(e=>e.path===path&&e.transfer>0).length,entries:r.resources.filter(e=>e.path===path).length}));for(const d of deliveries)assert(d.transfers<=1,'Duplicate transferred stylesheet '+d.path);
  return{...r,deliveries};
 }finally{await c.close();}
}
(async()=>{const b=await chromium.launch();try{for(const screen of screens)for(const route of routes)for(const [scale,mode] of (screen[0]==='narrow'?[[100,'light'],[120,'light'],[120,'dark']]:[[100,'light']])){
 try{const a=await measure(b,base,route,screen,scale,mode),z=await measure(b,candidate,route,screen,scale,mode);for(const k of ['heading','headingStyle','links','records','mode','scale'])assert.deepEqual(z[k],a[k],'Final '+k+' parity mismatch');assert(z.overflow<=Math.max(a.overflow,2),'Overflow regression');results.push({profile:screen[0],route,scale,mode,baselineOverflow:a.overflow,candidateOverflow:z.overflow,baselineTransfers:a.deliveries,candidateTransfers:z.deliveries});}catch(e){failures.push({profile:screen[0],route,scale,mode,error:e.message.slice(0,1500)});}
 }}finally{await b.close();}
 const report={revision,baseline,expectedPairs:27,validPairs:results.length,scope:'Local gzip servers, Playwright Chromium final content/style parity and unique transferred stylesheets; external requests blocked.',results,failures};fs.mkdirSync('quality-artifacts',{recursive:true});fs.writeFileSync('quality-artifacts/phase16-resource-parity.json',JSON.stringify(report,null,2)+'\n');console.log('PHASE16_RESOURCE_PARITY '+JSON.stringify(report));if(failures.length||results.length!==27)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
