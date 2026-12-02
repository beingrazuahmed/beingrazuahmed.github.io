#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const revision=process.env.AUDIT_REVISION,baseline=process.env.MOBILE_BASELINE;
assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),revision);
assert.deepEqual(execFileSync('git',['diff','--name-only',baseline,revision,'--','*.html','*.js','*.css','*.json'],{encoding:'utf8'}).trim().split('\n'),['cv.html','dashboard-live.html','narrow-reflow.css','publications.html']);
const origin='http://127.0.0.1:8765',screens=[['tablet-landscape',1024,768],['tablet-portrait',768,1024],['mobile',390,844],['narrow-mobile',320,640]],routes=['index.html','publications.html','cv.html','dashboard-live.html','network.html','ask-razu.html','search.html','research.html'],rows=[],failures=[];
fs.mkdirSync('quality-artifacts',{recursive:true});
(async()=>{const b=await chromium.launch();try{
 for(const [profile,width,height] of screens)for(const route of routes)for(const scale of [100,120]){
  const c=await b.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block',colorScheme:'light'});try{
   await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   await c.addInitScript(s=>{try{localStorage.setItem('mra-text-scale',String(s));}catch{};const trace=window.__mobileTrace={lcp:[],shifts:[],paint:[]};for(const [type,fn] of [['largest-contentful-paint',e=>trace.lcp.push({time:e.startTime,tag:e.element?.tagName||null,id:e.element?.id||null,classes:e.element?.className?.baseVal||e.element?.className||'',url:e.url||null})],['layout-shift',e=>{if(!e.hadRecentInput)trace.shifts.push({time:e.startTime,value:e.value});}],['paint',e=>trace.paint.push({name:e.name,time:e.startTime})]])new PerformanceObserver(l=>l.getEntries().forEach(fn)).observe({type,buffered:true});},scale);
   const p=await c.newPage(),errors=[],http=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)http.push({path:new URL(r.url()).pathname,status:r.status()});});
   const res=await p.goto(origin+'/'+route,{waitUntil:'load',timeout:30000});assert.equal(res.status(),200);
   await p.waitForFunction(()=>document.querySelector('main')?.innerText.trim().length>0&&(!document.querySelector('link[data-mra-full-css][data-mra-href]')||window.__MRA_FULL_STYLES_READY__===true),null,{timeout:18000});
   await p.waitForFunction(s=>document.documentElement.dataset.textScale===String(s),scale,{timeout:12000});
   await p.waitForTimeout(700);
   const data=await p.evaluate(()=>{
    const root=document.documentElement,viewport=root.clientWidth,sel=e=>{const a=[];for(let n=e;n&&n.nodeType===1&&a.length<6;n=n.parentElement){if(n.id){a.unshift('#'+CSS.escape(n.id));break;}a.unshift(n.localName+[...n.classList].slice(0,3).map(s=>'.'+CSS.escape(s)).join(''));}return a.join(' > ');};
    const box=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {selector:sel(e),left:r.left,right:r.right,width:r.width,client:e.clientWidth,scroll:e.scrollWidth,display:s.display,position:s.position,minWidth:s.minWidth,maxWidth:s.maxWidth,whiteSpace:s.whiteSpace,overflowX:s.overflowX,wordBreak:s.wordBreak,overflowWrap:s.overflowWrap,gridTemplateColumns:s.gridTemplateColumns,flexWrap:s.flexWrap};};
    const nodes=[...document.querySelectorAll('body *')].filter(e=>e instanceof HTMLElement&&e.getClientRects().length&&e.getBoundingClientRect().width>0&&getComputedStyle(e).visibility==='visible').map(e=>({e,r:e.getBoundingClientRect()})).filter(({e,r})=>r.right>viewport+2||r.left< -2).sort((a,b)=>Math.max(b.r.right-viewport,-b.r.left)-Math.max(a.r.right-viewport,-a.r.left));
    const offenders=nodes.slice(0,20).map(({e})=>({element:box(e),ancestors:[e.parentElement,e.parentElement?.parentElement].filter(Boolean).map(box)}));
    const images=[...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>({selector:sel(i),path:i.currentSrc?new URL(i.currentSrc,location.href).pathname:null,width:i.getBoundingClientRect().width,height:i.getBoundingClientRect().height,naturalWidth:i.naturalWidth,naturalHeight:i.naturalHeight,loading:i.loading,fetchPriority:i.fetchPriority,hasDimensions:i.hasAttribute('width')&&i.hasAttribute('height')}));
    const resources=performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin+'/')).map(e=>({path:new URL(e.name).pathname,type:e.initiatorType,start:e.startTime,end:e.responseEnd,transfer:e.transferSize,decoded:e.decodedBodySize})).sort((a,b)=>b.transfer-a.transfer);
    const n=performance.getEntriesByType('navigation')[0];return{viewport,scale:root.dataset.textScale,overflow:Math.max(0,root.scrollWidth-viewport),bodyOverflow:Math.max(0,document.body.scrollWidth-viewport),offenders,images,resources,trace:window.__mobileTrace,dcl:n.domContentLoadedEventEnd,load:n.loadEventEnd};
   });
   assert.equal(data.viewport,width);assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
   if(route==='cv.html'){
    assert(await p.locator('.topbar .nav-actions a[href="index.html"]').isVisible());assert(await p.locator('.topbar .nav-actions a[href="contact.html"]').isVisible());assert(await p.locator('#settingsBtn').isVisible());
    await p.locator('#settingsBtn').click();assert(await p.locator('#settings').isVisible());await p.locator('#appearanceClose').click();
   }
   if(route==='publications.html'){assert(await p.locator('#output-fastica').isVisible());const details=p.locator('#output-fastica .publication-author-details > summary');await details.click();assert(await p.locator('#output-fastica .publication-author-details').evaluate(e=>e.open));assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),'Affiliation disclosure overflow');await details.click();}
   assert.equal(data.scale,String(scale));rows.push({...data,profile,route,scale});
   if(data.overflow>2||['index.html','publications.html','cv.html','dashboard-live.html'].includes(route))await p.screenshot({path:'quality-artifacts/mobile-'+profile+'-'+route.replace('.html','')+'-'+scale+'.png',timeout:15000});
  }catch(e){failures.push({profile,route,scale,error:e.message});}finally{await c.close();}
 }
 }finally{await b.close();}
 const advisories=rows.filter(r=>r.overflow>2).map(r=>({profile:r.profile,route:r.route,scale:r.scale,overflow:r.overflow,offenders:r.offenders.slice(0,4).map(o=>o.element)}));
 const report={revision,baseline,scope:'Chromium local unthrottled touch profiles; 100% and 120% site text scale, external resources blocked. Geometry candidates may be intentionally scrollable; do not hide overflow globally. Single cold measurement per combination, not Lighthouse or field CWV.',expectedSamples:64,validSamples:rows.length,advisories,failures,rows};
 fs.writeFileSync('quality-artifacts/phase16-mobile-reflow.json',JSON.stringify(report,null,2)+'\n');console.log('PHASE16_MOBILE_REFLOW '+JSON.stringify({...report,rows:undefined,advisories:advisories.map(a=>({...a,offenders:a.offenders.slice(0,2)})),homePaint:rows.filter(r=>r.route==='index.html'&&r.scale===100).map(r=>({profile:r.profile,lcp:r.trace.lcp.at(-1),dcl:r.dcl,largestResources:r.resources.slice(0,5)}))}));if(failures.length||rows.length!==64||advisories.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
