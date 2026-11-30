#!/usr/bin/env node
'use strict';
/* Isolated candidate: keep every full stylesheet, reduce only the blocking path. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const postcss=require('postcss'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),origin=process.env.PORTFOLIO_BASELINE_ORIGIN;
if(process.env.PORTFOLIO_CRITICAL_CSS_EXPERIMENT!=='1'||!origin||new URL(origin).hostname!=='127.0.0.1')throw Error('Local disposable checkout required');
const files=['v2.optimized.css','v2-extra.optimized.css'];
const routes=[['index.html','home'],['publications.html','publications'],['dashboard-live.html','dashboard']];
const profiles=[[390,844],[768,1024],[1024,768],[1080,900],[721,900],[360,800]];
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),write=(p,s)=>fs.writeFileSync(path.join(root,p),s);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const full=Object.fromEntries(files.map(f=>[f,read(f)]));
function subset(source,ranges){
 const ast=postcss.parse(source);
 const covered=n=>{const start=n.source?.start?.offset,end=n.source?.end?.offset;if(!Number.isInteger(start)||!Number.isInteger(end))return true;return ranges.some(r=>r.start<end&&r.end>start);};
 function visit(parent){for(const node of [...parent.nodes||[]]){
  if(node.type==='rule'){if(!covered(node)&&!/(?:^|[,\s])(?:html|body|:root)(?:$|[\s.[#:,>])/.test(node.selector)&&!/(?:data-mode|data-theme|prefers-reduced-motion)/.test(node.selector))node.remove();}
  else if(node.type==='atrule'&&node.nodes&&/^(media|supports|container|layer|document)$/i.test(node.name)){visit(node);if(!node.nodes.length)node.remove();}
  // Preserve keyframes, font faces, custom-property registrations and other global at-rules.
 }}
 visit(ast);return ast.toString();
}
async function main(){
 const browser=await chromium.launch({headless:true}),report=[];
 try{for(const [html,route] of routes){
  const coverage=Object.fromEntries(files.map(f=>[f,[]])),diagnostics=[];
  for(const [width,height] of profiles){
   const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   try{
    await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
    await context.addInitScript(()=>{window.__portfolioLayoutShifts=[];new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__portfolioLayoutShifts.push({value:e.value,time:e.startTime,sources:e.sources.map(s=>({tag:s.node?.tagName,id:s.node?.id,className:typeof s.node?.className==='string'?s.node.className.slice(0,160):'',previousRect:s.previousRect.toJSON(),currentRect:s.currentRect.toJSON()}))});}).observe({type:'layout-shift',buffered:true});});
    const page=await context.newPage();await page.coverage.startCSSCoverage({resetOnNavigation:false});
    await page.goto(new URL(html,origin).href,{waitUntil:'load',timeout:30000});
    await page.locator('#primaryNav').waitFor({state:'attached'});await page.waitForTimeout(500);
    diagnostics.push({width,height,layoutShifts:await page.evaluate(()=>window.__portfolioLayoutShifts)});
    for(const entry of await page.coverage.stopCSSCoverage()){
     const f=new URL(entry.url||origin).pathname.split('/').pop();
     if(!files.includes(f))continue;
     assert.equal(entry.text,full[f],'CSS coverage source mismatch: '+f);
     coverage[f].push(...entry.ranges);
    }
   }finally{await context.close();}
  }
  for(const f of files)assert(coverage[f].length,'No CSS coverage '+route+' '+f);
  const critical=files.map(f=>subset(full[f],coverage[f])).join('\n');
  const bytes=Buffer.byteLength(critical),original=files.reduce((n,f)=>n+Buffer.byteLength(full[f]),0);
  assert(bytes>0&&bytes<original*.70,'Critical CSS must reduce blocking CSS by at least 30%: '+route);
  const name='critical-'+route+'.css',version=hash(critical).slice(0,12);write(name,critical);
  let markup=read(html);
  const loader='<script>window.mraFullStylesReady=function(){var a=Array.from(document.querySelectorAll("link[data-mra-full-css]"));if(a.length===2&&a.every(function(x){return x.dataset.loaded==="1"})){a.forEach(function(x){x.media="all"});var c=document.getElementById("mra-critical-css");if(c)c.remove()}};</script>';
  const link='<link rel="stylesheet" id="mra-critical-css" href="'+name+'?v='+version+'" media="(max-width: 1080px)">';
  for(const [i,f] of files.entries()){
   const re=new RegExp('<link rel="stylesheet" href="('+f.replace(/\./g,'\\.')+'\\?v=[a-f0-9]+)">','g');
   let count=0;
   markup=markup.replace(re,(_,href)=>{count++;return (i===0?loader+link:'')+'<link rel="stylesheet" href="'+href+'" media="(min-width: 1081px)" data-mra-full-css onload="this.dataset.loaded=\'1\';window.mraFullStylesReady()"><noscript><link rel="stylesheet" href="'+href+'" media="(max-width: 1080px)"></noscript>';});
   assert.equal(count,1,'Unexpected full stylesheet reference '+html+' '+f);
  }
  markup=markup.replaceAll('(min-width: 721px)','(min-width: 1081px)').replace('@media(max-width:720px){:root{--font:','@media(max-width:1080px){:root{--font:');
  assert(markup.includes('@media(max-width:1080px){:root{--font:'),'Missing responsive font rule '+html);
  write(html,markup);
  report.push({route,critical:name,sha256:hash(critical),originalBlockingBytes:original,criticalBlockingBytes:bytes,reduction:1-bytes/original,coverageProfiles:profiles.length,diagnostics});
 }}finally{await browser.close();}
 fs.mkdirSync(path.join(root,'quality-artifacts'),{recursive:true});
 write('quality-artifacts/critical-css-report.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report.map(({diagnostics,...r})=>({...r,layoutShifts:diagnostics.map(d=>({width:d.width,height:d.height,total:d.layoutShifts.reduce((n,e)=>n+e.value,0),largest:d.layoutShifts.sort((a,b)=>b.value-a.value).slice(0,2)}))})),null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
