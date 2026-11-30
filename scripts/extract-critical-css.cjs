#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base=process.env.PORTFOLIO_TEST_ORIGIN||'http://127.0.0.1:8766/';
const viewports=[{name:'mobile',width:390,height:844},{name:'tablet-portrait',width:768,height:1024},{name:'tablet-landscape',width:1024,height:768}];
const routes=[{route:'index.html',file:'critical-home.css',maxBytes:60000,includeFirst:false},{route:'publications.html',file:'critical-publications.css',maxBytes:60000,includeFirst:true},{route:'dashboard-live.html',file:'critical-dashboard.css',maxBytes:60000,includeFirst:true}];
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const comparePath=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){if((x[i]??-1)!==(y[i]??-1))return (x[i]??-1)-(y[i]??-1);}return 0;};
const snapshotSelectors=['#site-header .topbar','#site-header .nav-shell','#site-header .brand','#site-header .monogram','#site-header #menuBtn','#site-header #primaryNav','#mobilePanel','#page-content > .hero','#page-content > .hero .container','#page-content > .hero h1','#page-content > .hero .lede','#page-content > .hero .hero-grid-premium','#page-content > .hero .hero-copy','#page-content > .hero .hero-impact','#page-content > .hero .portrait-stage','#page-content > .hero img.hero-portrait'];
const snapshotProps=['display','position','gridTemplateColumns','gridTemplateRows','gap','padding','margin','fontSize','fontWeight','lineHeight','minHeight','height','width','maxWidth','borderRadius','objectFit','aspectRatio','transform','animationName','opacity','visibility'];
async function waitForShell(page,route){
 await page.locator('#site-header #primaryNav').waitFor({state:'attached',timeout:20000});
 await page.locator('#page-content > .hero h1').waitFor({state:'attached',timeout:20000});
 if(route==='index.html')await page.waitForFunction(()=>document.querySelector('#homeHero .hero-impact')?.children.length>0,null,{timeout:10000});
 await page.waitForTimeout(80);
}
async function inspect(page,file,includeFirst){
 return page.evaluate(({file,includeFirst,snapshotSelectors,snapshotProps})=>{
  const sheet=[...document.styleSheets].find(x=>{try{return x.href&&new URL(x.href).pathname.endsWith('/'+file);}catch{return false;}});
  if(!sheet)throw Error('Critical stylesheet not found: '+file);
  const elements=[document.documentElement,document.body,...document.querySelectorAll('#site-header, #site-header *, #mobilePanel, #mobilePanel *, #page-content > .hero, #page-content > .hero *')];
  const first=includeFirst?document.querySelector('#page-content > .section'):null;
  if(first)elements.push(first,...first.querySelectorAll('*'));
  const themeRule=s=>/:root[^{}]*\[data-(?:mode|theme)/i.test(s);
  const matches=selector=>{
   if(themeRule(selector))return true;
   const noPseudo=selector.replace(/::[\w-]+(?:\([^)]*\))?/g,'');
   const stateFree=noPseudo.replace(/:(?:hover|focus-visible|focus|active|visited|target|checked|disabled|enabled|focus-within|link|any-link)(?![\w-])/g,'');
   const themeFree=stateFree.replace(/:root:not\(\[data-(?:mode|theme)=[^\]]+\]\)/g,':root').replace(/\[data-(?:mode|theme)=[^\]]+\]/g,'');
   const variants=[selector,noPseudo,stateFree,themeFree];
   return elements.some(el=>variants.some(value=>{try{return el.matches(value);}catch{return false;}}));
  };
  const rules=[];
  function walk(list,indices,wrappers){
   for(let i=0;i<list.length;i++){
    const r=list[i],next=[...indices,i];
    if(r.type===1){if(matches(r.selectorText))rules.push({path:next.join('.'),wrappers,cssText:r.cssText});continue;}
    if(r.type===4){if(matchMedia(r.conditionText).matches)walk(r.cssRules,next,[...wrappers,{type:'media',condition:r.conditionText}]);continue;}
    if(r.type===12){if(CSS.supports(r.conditionText))walk(r.cssRules,next,[...wrappers,{type:'supports',condition:r.conditionText}]);continue;}
    if(r.cssRules&&r.conditionText&&matchMedia(r.conditionText).matches)walk(r.cssRules,next,[...wrappers,{type:'media',condition:r.conditionText}]);
   }
  }
  walk(sheet.cssRules,[],[]);
  const selectors=includeFirst?[...snapshotSelectors,'#page-content > .section:first-of-type']:snapshotSelectors;
  const styles=selectors.map(selector=>{
   const el=document.querySelector(selector);
   if(!el)return {selector,missing:true};
   const s=getComputedStyle(el);
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
   const colorPixel=value=>{ctx.clearRect(0,0,1,1);ctx.fillStyle='rgba(0,0,0,0)';ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data).map(v=>Math.round(v/4)*4);};
   return {selector,values:Object.fromEntries(snapshotProps.map(p=>[p,s[p]])),colorPixel:colorPixel(s.color),backgroundColorPixel:colorPixel(s.backgroundColor)};
  });
  return {rules,styles,ruleCount:rules.length};
 },{file,includeFirst,snapshotSelectors,snapshotProps});
}
async function openPage(browser,route,viewport){
 const context=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},deviceScaleFactor:2,hasTouch:true,isMobile:true,reducedMotion:'no-preference'});
 await context.addInitScript(()=>{window.__MRA_CRITICAL_EXTRACTION__=true;});
 const page=await context.newPage();
 await page.route('**/*',r=>{try{const u=new URL(r.request().url());if(u.origin!==new URL(base).origin)return r.abort();}catch{}return r.continue();});
 await page.goto(new URL(route,base).href,{waitUntil:'load',timeout:30000});
 await waitForShell(page,route);
 return {context,page};
}
async function main(){
 if(!base.startsWith('http://127.0.0.1:'))throw Error('Critical CSS extraction is restricted to a local candidate server.');
 const browser=await chromium.launch({headless:true}),reports=[],colorVariance=[];
 try{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'critical-css-manifest.json'),'utf8'));
  assert.equal(manifest.schema,1);assert.equal(manifest.entries.length,3);
  for(const item of routes){
   const entry=manifest.entries.find(x=>x.route===item.route&&x.file===item.file);
   assert(entry,'Critical CSS manifest entry missing: '+item.route);
   const originalBytes=fs.statSync(path.join(root,item.file)).size;
   const collected=new Map(),before=[];
   for(const viewport of viewports){
    const {context,page}=await openPage(browser,item.route,viewport);
    try{
     const data=await inspect(page,item.file,item.includeFirst);
     for(const rule of data.rules)if(!collected.has(rule.path))collected.set(rule.path,rule);
     before.push({viewport:viewport.name,styles:data.styles});
    }finally{await context.close();}
   }
   const ordered=[...collected.values()].sort((a,b)=>comparePath(a.path,b.path));
   assert(ordered.length>0,'No critical CSS rules matched '+item.route);
   const blocks=[];
   for(const rule of ordered){
    const key=JSON.stringify(rule.wrappers);
    let block=blocks[blocks.length-1];
    if(!block||block.key!==key){block={key,wrappers:rule.wrappers,rules:[]};blocks.push(block);}
    block.rules.push(rule.cssText);
   }
   const css=blocks.map(block=>{
    let body=block.rules.join('\n');
    for(let i=block.wrappers.length-1;i>=0;i--){const w=block.wrappers[i];body='@'+w.type+' '+w.condition+'{\n'+body+'\n}';}
    return body;
   }).join('\n')+'\n';
   const bytes=Buffer.byteLength(css);
   assert(bytes<originalBytes*.75,'Critical CSS reduction below 25% for '+item.route+': '+originalBytes+' -> '+bytes);
   assert(bytes<=item.maxBytes,'Critical CSS exceeds '+item.maxBytes+' bytes for '+item.route+': '+bytes);
   fs.writeFileSync(path.join(root,item.file),css);
   const sha256=digest(css);
   Object.assign(entry,{bytes,sha256,matchedRules:ordered.length,sourceBytes:originalBytes,viewports:viewports.map(v=>v.name)});
   let html=fs.readFileSync(path.join(root,item.route),'utf8');
   const hrefRe=new RegExp('(id="mra-critical-css" href=")'+item.file.replace(/\./g,'\\.')+'\\?v=[a-f0-9]{12}(")');
   assert(hrefRe.test(html),'Critical CSS link missing '+item.route);
   html=html.replace(hrefRe,'$1'+item.file+'?v='+sha256.slice(0,12)+'$2');
   fs.writeFileSync(path.join(root,item.route),html);
   for(const viewport of viewports){
    const {context,page}=await openPage(browser,item.route,viewport);
    try{
     const after=await inspect(page,item.file,item.includeFirst);
     const expected=before.find(x=>x.viewport===viewport.name).styles;
     assert.equal(after.styles.length,expected.length,'Critical style snapshot length changed for '+item.route+' at '+viewport.name);
     for(let i=0;i<expected.length;i++){
      assert.equal(after.styles[i].selector,expected[i].selector,'Critical style selector order changed for '+item.route+' at '+viewport.name);
      assert.equal(after.styles[i].missing,expected[i].missing,'Critical element presence changed for '+item.route+' at '+viewport.name);
      if(expected[i].missing)continue;
      assert.deepEqual(after.styles[i].values,expected[i].values,'Critical layout styles changed for '+item.route+' at '+viewport.name+' '+expected[i].selector);
      for(const key of ['colorPixel','backgroundColorPixel']){
       const delta=after.styles[i][key].map((v,j)=>Math.abs(v-expected[i][key][j]));
       const maxDelta=Math.max(...delta);
       assert(maxDelta<=32,'Critical color changed beyond tolerance for '+item.route+' at '+viewport.name+' '+expected[i].selector+' '+key+': '+delta.join(','));
       if(maxDelta>10)colorVariance.push({route:item.route,viewport:viewport.name,selector:expected[i].selector,property:key,maxDelta});
      }
     }
    }finally{await context.close();}
   }
   reports.push({route:item.route,file:item.file,originalBytes,optimizedBytes:bytes,reductionPercent:Number((100*(1-bytes/originalBytes)).toFixed(1)),matchedRules:ordered.length,sha256,viewports:viewports.map(v=>v.name)});
  }
  manifest.extraction={method:'viewport-matched CSSOM rules',scope:'site header, first hero and first content section',viewports:viewports.map(v=>({name:v.name,width:v.width,height:v.height}))};
  fs.writeFileSync(path.join(root,'critical-css-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  const output={generatedAt:new Date().toISOString(),routes:reports,styleParity:'layout and critical element parity passed',colorVariance};
  const dir=path.join(root,'quality-artifacts');fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'critical-css-extraction.json'),JSON.stringify(output,null,2)+'\n');
  console.log(JSON.stringify(output,null,2));
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
