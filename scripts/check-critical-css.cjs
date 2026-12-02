#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),hash=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
if(!fs.existsSync(path.join(root,'critical-css-manifest.json'))){if(process.argv.includes('--required'))throw Error('Critical CSS manifest absent');process.exit(0);}
const m=JSON.parse(read('critical-css-manifest.json'));
const optimized=JSON.parse(read('optimized-assets-manifest.json'));
assert.equal(m.schema,1);assert.equal(m.breakpoint,1080);assert.equal(m.entries.length,3);assert.equal(m.fullStyles.length,2);
const expected={'index.html':'critical-home.css','publications.html':'critical-publications.css','dashboard-live.html':'critical-dashboard.css'};
let fullBytes=0;
for(const s of m.fullStyles){assert.equal(hash(s.file),s.sha256,'Full CSS changed; regenerate and retest critical CSS: '+s.file);fullBytes+=fs.statSync(path.join(root,s.file)).size;}
for(const e of m.entries){
 assert.equal(e.file,expected[e.route]);assert.equal(hash(e.file),e.sha256,'Critical CSS hash mismatch '+e.file);assert.equal(fs.statSync(path.join(root,e.file)).size,e.bytes);
 assert(e.bytes<=120000,'Critical CSS exceeds 120 KB: '+e.file);assert(e.bytes<fullBytes*.35,'Critical CSS must be at least 65% smaller than full stylesheets: '+e.file);
 const html=read(e.route);
 if(e.delivery==='inline'){
  const inline=html.match(/<style id="mra-critical-css" data-sha256="([a-f0-9]{64})" media="\(max-width: 1080px\)">([\s\S]*?)<\/style>/);
  assert(inline,'Inline critical CSS missing');assert.equal(inline[1],e.sha256);
  assert.equal(crypto.createHash('sha256').update(inline[2]).digest('hex'),e.sha256,'Inline CSS differs from validated extraction');
  assert.equal(e.delivery,'inline');
  assert(!html.includes('id="mra-critical-css" href='),'Duplicate critical CSS request');
 }else{assert(html.includes('id="mra-critical-css" href="'+e.file+'?v='+e.sha256.slice(0,12)+'" media="(max-width: 1080px)"'));}
 assert(html.includes("window.mraFullStylesReady=function(){var mobile=window.matchMedia('(max-width:1080px)').matches"));
 for(const s of m.fullStyles){
  const routeStyle=optimized.routeStyles?.find(x=>x.canonical===s.file&&x.routes.includes(e.route));
  const url=routeStyle?routeStyle.output+'?v='+routeStyle.sha256.slice(0,12):s.file+'?v='+s.sha256.slice(0,12);
  const shared='<link rel="stylesheet" data-mra-href="'+url+'" media="all" data-mra-full-css data-mra-mobile-css';
  const fallback='<noscript><link rel="stylesheet" href="'+url+'"></noscript>';
  assert.equal(html.split(shared).length-1,1,'Exactly one shared stylesheet placeholder: '+e.route+' '+s.file);
  assert.equal(html.split(fallback).length-1,1,'Exactly one no-script fallback');
  assert.equal(html.split(url).length-1,2,'Unexpected duplicate stylesheet reference: '+e.route+' '+s.file);
 }
 assert(html.includes("var selector=mobile?'link[data-mra-mobile-css][data-mra-href]'"));
 assert(html.includes("requestAnimationFrame(function(){requestAnimationFrame(function(){load('animation-frame')})})"));
 assert(html.includes("paintObserver.observe({type:'paint',buffered:true})")&&html.includes("load('first-contentful-paint')"),'Missing first-paint-aware scheduling');
 assert(html.includes('if(paintObserver)paintObserver.disconnect()'),'Missing observer cleanup');
 assert(html.includes("deadline=setTimeout(function(){load('frame-deadline')},350)"));
 // Portable delivery fetches each self-contained stylesheet exactly once, then applies both in original order.
 const priority=e.route==='publications.html'?'low':'auto';
 const scheduler=html.match(/<script>\(function\(\)\{if\(window\.__MRA_CRITICAL_EXTRACTION__\)[\s\S]*?<\/script>/);
 assert(scheduler,'Missing resource scheduler: '+e.route);
 const code=scheduler[0];
 assert(code.includes("priority:'low'"),'Portable fetch must be low priority: '+e.route);
 assert(code.includes('pending=fetchPair()')&&code.includes('pending.then(function(result)')&&code.includes('dataset.mraCssAppliedAt=String(performance.now())'),'Missing acquisition and atomic activation gates');
 const paintGate="dataset.mraCssLoadTrigger=reason;if(mobile&&typeof fetch==='function'&&typeof AbortController==='function')pending=fetchPair();";
 if(e.route!=='index.html')assert(code.includes(paintGate)&&!code.includes("}if(mobile&&typeof fetch==='function'&&typeof AbortController==='function')pending=fetchPair();"),'Compact route acquisition must follow the paint gate');
 else assert(!code.includes(paintGate)&&code.includes("}if(mobile&&typeof fetch==='function'&&typeof AbortController==='function')pending=fetchPair();"),'Preserve verified early Home acquisition');
 assert(code.includes("link.setAttribute('fetchpriority','"+priority+"')"),'Incorrect native resource priority: '+e.route);
 assert(code.includes("if(!link.hasAttribute('href'))")&&code.includes('if(started)return;started=true'),'Missing single-start guard: '+e.route);
 assert(code.includes("link.setAttribute('blocking','render')"),'Missing desktop render protection');
 assert(code.includes('Promise.all(links.map')&&code.includes('url.origin!==location.origin')&&code.includes("credentials:'same-origin'"));
 assert(code.includes("style.textContent=css[i]")&&code.includes("link.parentNode.insertBefore(style,link)")&&code.includes("style.sheet.cssRules.length"));
 assert(code.includes("link.dataset.mraLoadedVia='fetch'")&&code.includes("nativeLoad('native-fallback')")&&code.includes('controller.abort()'));
 assert(!code.includes("link.media=")&&!html.includes("a.forEach(function(x){x.media='all'})"),'Media switching can cause repeated downloads');
 for(const s of m.fullStyles){
  const routeStyle=optimized.routeStyles?.find(x=>x.canonical===s.file&&x.routes.includes(e.route));
  assert(!/@import\b|url\s*\(/i.test(read(routeStyle?routeStyle.output:s.file)),'Fetch-applied CSS must be self-contained: '+s.file);
 }
 assert(html.includes("if(!window.__MRA_FULL_STYLES_READY__&&a.length===2"));
 assert(html.includes('window.__MRA_FULL_STYLES_READY__=true'));
 assert(html.includes("document.dispatchEvent(new Event('mra:fullstylesready'))"));
 assert(html.includes('window.__MRA_CRITICAL_EXTRACTION__'));
}
console.log('PASS: full-source critical CSS parity, one active stylesheet pair per viewport, hashes and no-script fallback.');
