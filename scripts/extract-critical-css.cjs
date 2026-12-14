#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base=process.env.PORTFOLIO_TEST_ORIGIN||'http://127.0.0.1:8766/';
const fullFiles=['v2.optimized.css','v2-extra.optimized.css'];
const viewports=[{name:'mobile',width:390,height:844},{name:'tablet-portrait',width:768,height:1024},{name:'tablet-landscape',width:1024,height:768}];
const routes=[{route:'index.html',file:'critical-home.css'},{route:'publications.html',file:'critical-publications.css'},{route:'dashboard-live.html',file:'critical-dashboard.css'}];
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const comparePath=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<Math.max(x.length,y.length);i++){if((x[i]??-1)!==(y[i]??-1))return (x[i]??-1)-(y[i]??-1);}return 0;};
const snapshotSelectors=['html','body','#site-header','#page-content','#site-footer','#homeHero .hero-shell','#homeHero .hero-domain-eyebrow','#homeHero .hero-secondary-links','#homeHero [data-clock]','.skip','#site-header .topbar','#site-header .nav-shell','#site-header .brand','#site-header .monogram','#site-header #menuBtn','#site-header #primaryNav','#mobilePanel','#page-content > .hero','#page-content > .hero .container','#page-content > .hero h1','#page-content > .hero .lede','#page-content > .hero .hero-grid-premium','#page-content > .hero .hero-copy','#page-content > .hero .hero-impact','#homeHero .impact-chip','#homeHero .impact-chip strong','#homeHero .impact-chip span','#page-content > .hero .portrait-stage','#page-content > .hero img.hero-portrait','.hero-home .hero-role-line','.hero-home .hero-intro','.hero-home .hero-status-line','.hero-home .hero-opportunity','.hero-home .hero-actions','.hero-home .portrait-frame','.hero.compact .eyebrow','.hero.compact .hero-domain-eyebrow'];
snapshotSelectors.push('.publication-directory','.publication-controls','#pubSearch','#pubSectionNav','#published-articles','#published-articles .publication-group-grid','#published-articles .publication-group-grid > article:first-child','#citation-export');
const snapshotProps=['display','position','gridTemplateColumns','gridTemplateRows','gap','padding','margin','fontFamily','fontSize','fontWeight','lineHeight','minHeight','maxHeight','height','width','maxWidth','borderRadius','objectFit','aspectRatio','transform','animationName','opacity','visibility','color','backgroundColor','boxShadow','textAlign','letterSpacing','whiteSpace','overflow','overflowX','overflowY','flex','alignItems','justifyContent','alignSelf','top','bottom','boxSizing','flexDirection','zIndex'];
const round=n=>Math.round(n*2)/2;
async function waitForShell(page){
 await page.locator('#site-header #primaryNav').waitFor({state:'attached',timeout:20000});
 await page.locator('#page-content > .hero h1').waitFor({state:'attached',timeout:20000});
 await page.waitForFunction(()=>typeof window.__mraSetMobileMenu==='function'&&document.getElementById('mobilePanel')?.parentElement===document.body,null,{timeout:12000});
 await page.waitForTimeout(60);
}
async function openPage(browser,route,viewport,mode){
 const context=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},deviceScaleFactor:2,hasTouch:true,isMobile:true,reducedMotion:'no-preference'});
 await context.addInitScript(()=>{window.__MRA_CRITICAL_EXTRACTION__=true;});
 const page=await context.newPage();
 // Keep the live Dhaka clock identical across the full and critical CSS snapshots.
 // Only Date is fixed in this test; browser timers and rendering remain real.
 await page.clock.setFixedTime(new Date('2026-12-14T05:45:00Z'));
 await page.route('**/*',r=>{try{const u=new URL(r.request().url());if(u.origin!==new URL(base).origin)return r.abort();}catch{}return r.continue();});
 await page.goto(new URL(route,base).href,{waitUntil:'load',timeout:30000});
 await waitForShell(page);
 if(mode==='full'){
  const fullCss=fullFiles.map(file=>fs.readFileSync(path.join(root,file),'utf8'));
  await page.evaluate(async({fullFiles,fullCss})=>{
   window.mraFullStylesReady=function(){};
   const critical=document.getElementById('mra-critical-css');if(critical)critical.media='not all';
   const links=Array.from(document.querySelectorAll('link[data-mra-mobile-css][data-mra-href]'));
   if(links.length!==2)throw Error('Expected exactly two mobile full stylesheet references, found '+links.length);
   links.forEach((link,i)=>{const style=document.createElement('style');style.dataset.mraFullFile=fullFiles[i];style.textContent=fullCss[i];link.replaceWith(style);});
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   await document.fonts.ready;
  },{fullFiles,fullCss});
 }else{
  await page.waitForFunction(()=>!!document.getElementById('mra-critical-css')?.sheet,null,{timeout:12000});
 }
 return {context,page};
}
async function inspect(page,collectRules){
 return page.evaluate(({fullFiles,snapshotSelectors,snapshotProps,collectRules})=>{
  const round=n=>Math.round(n*2)/2;
  const elements=[document.documentElement,document.body,...document.querySelectorAll('#page-content, #site-footer, body > .skip, #site-header, #site-header *, #mobilePanel, #mobilePanel *, #page-content > .hero, #page-content > .hero *')];
  // Include publication controls and every initial scholarly card in the first-paint cascade.
  if(document.body.dataset.page==='publications'&&document.querySelector('[data-mra-prerendered="publications"]'))elements.push(...document.querySelectorAll('#page-content .publication-directory, #page-content .publication-directory *, #citation-export, #citation-export *'));
  const unique=[...new Set(elements)];
  const themeRule=s=>/:root[^{}]*\[data-(?:mode|theme)/i.test(s);
  const matches=selector=>{
   if(themeRule(selector))return true;
   const noPseudo=selector.replace(/::[\w-]+(?:\([^)]*\))?/g,'');
   const stateFree=noPseudo.replace(/:(?:hover|focus-visible|focus|active|visited|target|checked|disabled|enabled|focus-within|link|any-link)(?![\w-])/g,'');
   const themeFree=stateFree.replace(/\[data-(?:mode|theme)=[^\]]+\]/g,'');
   return unique.some(el=>[selector,noPseudo,stateFree,themeFree].some(value=>{try{return el.matches(value);}catch{return false;}}));
  };
  const animationNames=new Set(unique.flatMap(el=>String(getComputedStyle(el).animationName||'').split(',').map(x=>x.trim()).filter(x=>x&&x!=='none')));
  const fontFamilies=new Set(unique.flatMap(el=>String(getComputedStyle(el).fontFamily||'').split(',').map(x=>x.trim().replace(/^["']|["']$/g,''))));
  const rules=[];
  // Split selector lists only at top-level commas. Preserve commas in functional pseudo-classes, attribute values and escaped identifiers.
  function selectorList(s){let depth=0,quote='',escaped=false,start=0,result=[];for(let i=0;i<s.length;i++){const c=s[i];if(escaped){escaped=false;continue;}if(c==='\\'){escaped=true;continue;}if(quote){if(c===quote)quote='';continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='('||c==='[')depth++;else if(c===')'||c===']')depth--;else if(c===','&&depth===0){result.push(s.slice(start,i).trim());start=i+1;}}result.push(s.slice(start).trim());return depth===0&&!quote&&!escaped&&result.every(Boolean)?result:[s];}
  function walk(list,indices,wrappers,sheetIndex){
   for(let i=0;i<list.length;i++){
    const r=list[i],next=[...indices,i],p=next.join('.');
    if(r.type===1){if(matches(r.selectorText)){const selectors=selectorList(r.selectorText);const matched=selectors.map(s=>matches(s)||/:(?:has|is|where|not|nth-|host|focus|hover|active|target|checked|disabled|enabled|visited|link)|\\\\/i.test(s));rules.push({sheetIndex,path:p,wrappers,cssText:r.cssText,selectorText:r.selectorText,selectors,matched});}continue;}
    if(r.type===4){if(matchMedia(r.conditionText).matches)walk(r.cssRules,next,[...wrappers,{type:'media',condition:r.conditionText}],sheetIndex);continue;}
    if(r.type===12){if(CSS.supports(r.conditionText))walk(r.cssRules,next,[...wrappers,{type:'supports',condition:r.conditionText}],sheetIndex);continue;}
    if(r.type===5){const family=String(r.style?.getPropertyValue('font-family')||'').replace(/["']/g,'').trim();if(family&&fontFamilies.has(family))rules.push({sheetIndex,path:p,wrappers,cssText:r.cssText});continue;}
    if(r.type===7){if(animationNames.has(r.name))rules.push({sheetIndex,path:p,wrappers,cssText:r.cssText});continue;}
    if(r.cssRules&&r.conditionText&&matchMedia(r.conditionText).matches)walk(r.cssRules,next,[...wrappers,{type:'media',condition:r.conditionText}],sheetIndex);
   }
  }
  function collect(){
   for(const file of fullFiles){
    const sheet=[...document.styleSheets].find(x=>x.ownerNode?.dataset?.mraFullFile===file);
    if(!sheet)throw Error('Full production stylesheet not found: '+file);
    walk(sheet.cssRules,[],[],fullFiles.indexOf(file));
   }
  }
  if(collectRules)collect();
  const snapshot=selectors=>selectors.map(selector=>{
   const el=document.querySelector(selector);
   if(!el)return {selector,missing:true};
   const s=getComputedStyle(el),r=el.getBoundingClientRect();
   const pseudo=['::before','::after'].map(p=>{const x=getComputedStyle(el,p);return {pseudo:p,content:x.content,display:x.display,position:x.position,opacity:x.opacity,color:x.color,backgroundColor:x.backgroundColor,transform:x.transform};});
   return {selector,missing:false,rect:{x:round(r.x),y:round(r.y),width:round(r.width),height:round(r.height)},values:Object.fromEntries(snapshotProps.map(p=>[p,s[p]])),pseudo};
  });
  const styles=snapshot(snapshotSelectors);
  // The menu is interactive before the full CSS arrives. Extract actual open-state
  // selectors as well as closed-state selectors, preserving their original cascade order.
  const menu=document.getElementById('menuBtn'),panel=document.getElementById('mobilePanel');
  if(!menu||!panel||typeof window.__mraSetMobileMenu!=='function')throw Error('Critical menu controls missing');
  const menuSelectors=['#menuBtn','#menuBtn .mobile-menu-open-icon','#menuBtn .mobile-menu-close-icon','#mobilePanel',...Array.from(panel.querySelectorAll('a')).map((_,i)=>'#mobilePanel a:nth-of-type('+(i+1)+')')];
  let openStyles;
  try{
   window.__mraSetMobileMenu(true);
   if(menu.getAttribute('aria-expanded')!=='true'||!panel.classList.contains('mobile-open'))throw Error('Critical menu failed to open');
   if(getComputedStyle(panel).display==='none'||panel.getBoundingClientRect().height<=0)throw Error('Critical menu is not visible in open state');
   if(collectRules)collect();
   openStyles=snapshot(menuSelectors);
  }finally{window.__mraSetMobileMenu(false);}
  const debug={bodyColor:getComputedStyle(document.body).color,rootMode:document.documentElement.getAttribute('data-mode'),rootTheme:document.documentElement.getAttribute('data-theme'),scrollY:window.scrollY,fullStyleNodes:Array.from(document.querySelectorAll('style[data-mra-full-file]')).map(x=>({file:x.dataset.mraFullFile,hasSheet:!!x.sheet,rules:x.sheet?.cssRules?.length}))};
  return {rules,styles,openStyles,ruleCount:rules.length,debug};
 },{fullFiles,snapshotSelectors,snapshotProps,collectRules});
}
async function main(){
 if(!base.startsWith('http://127.0.0.1:'))throw Error('Critical CSS extraction is restricted to a local candidate server.');
 const browser=await chromium.launch({headless:true}),reports=[];
 try{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'critical-css-manifest.json'),'utf8'));
  assert.equal(manifest.schema,1);assert.equal(manifest.entries.length,3);assert.equal(manifest.fullStyles.length,2);
  const fullBytes=fullFiles.reduce((n,p)=>n+fs.statSync(path.join(root,p)).size,0);
  for(const item of routes){
   const entry=manifest.entries.find(x=>x.route===item.route&&x.file===item.file);
   assert(entry,'Critical CSS manifest entry missing: '+item.route);
   const collected=new Map(),before=[];
   for(const viewport of viewports){
    const {context,page}=await openPage(browser,item.route,viewport,'full');
    try{
     const data=await inspect(page,true);
     for(const rule of data.rules){const key=rule.sheetIndex+':'+rule.path,previous=collected.get(key);if(!previous){collected.set(key,rule);continue;}if(previous.matched&&rule.matched){assert.deepEqual(previous.selectors,rule.selectors);previous.matched=previous.matched.map((yes,i)=>yes||rule.matched[i]);}}
     before.push({viewport:viewport.name,styles:data.styles,openStyles:data.openStyles,debug:data.debug});
    }finally{await context.close();}
   }
   const ordered=[...collected.values()].sort((a,b)=>a.sheetIndex-b.sheetIndex||comparePath(a.path,b.path));
   assert(ordered.length>0,'No full-stylesheet rules matched '+item.route);
   const blocks=[];
   let prunedBranches=0;
   // Keep the full rule set and cascade order. On Publications, omit only unmatched
   // simple branches of an otherwise matched selector list, based on the union of
   // all sampled widths and open/closed states. Complex/stateful branches survive.
   const publicationRules=item.route==='publications.html';
   for(const rule of ordered){
    const key=rule.sheetIndex+':'+JSON.stringify(rule.wrappers);
    let block=blocks[blocks.length-1];
    if(!block||block.key!==key){block={key,wrappers:rule.wrappers,rules:[]};blocks.push(block);}
    let cssText=rule.cssText;
    if(publicationRules&&rule.selectors?.length>1&&rule.matched&&rule.cssText.startsWith(rule.selectorText)){
     const kept=rule.selectors.filter((_,i)=>rule.matched[i]);
     if(kept.length&&kept.length<rule.selectors.length){prunedBranches+=rule.selectors.length-kept.length;cssText=kept.join(',')+cssText.slice(rule.selectorText.length);}
    }
    block.rules.push(cssText);
   }
   if(publicationRules)assert(prunedBranches>0,'Expected at least one irrelevant simple selector branch to be removed');
   const unminifiedCss=blocks.map(block=>{
    let body=block.rules.join('\n');
    for(let i=block.wrappers.length-1;i>=0;i--){const w=block.wrappers[i];body='@'+w.type+' '+w.condition+'{\n'+body+'\n}';}
    return body;
   }).join('\n')+'\n';
   // Reduce the inline HTML payload without selector pruning or declaration reordering.
   // Preserve the existing full computed-style, geometry and pseudo-element parity gate.
   const {transform}=require('esbuild');
   const whitespace=await transform(unminifiedCss,{loader:'css',minifyWhitespace:true,minifySyntax:false,minifyIdentifiers:false,legalComments:'inline'});
   const compact=await transform(unminifiedCss,{loader:'css',minifyWhitespace:true,minifySyntax:true,minifyIdentifiers:false,legalComments:'inline'});
   assert.equal(whitespace.warnings.length+compact.warnings.length,0,'Critical CSS minifier warnings: '+item.route);
   const css=compact.code;
   assert(Buffer.byteLength(css)<Buffer.byteLength(whitespace.code),'Syntax minification must reduce critical CSS: '+item.route);
   const zlib=require('node:zlib'),whitespaceGzipBytes=zlib.gzipSync(whitespace.code).length,syntaxGzipBytes=zlib.gzipSync(css).length;
   assert(syntaxGzipBytes<=whitespaceGzipBytes,'Critical CSS gzip payload expanded: '+item.route);
   const unminifiedBytes=Buffer.byteLength(unminifiedCss);
   const bytes=Buffer.byteLength(css);
   assert(bytes<unminifiedBytes,'Critical CSS whitespace minification did not reduce payload: '+item.route);
   assert(bytes<fullBytes*.35,'Critical CSS reduction below 65% for '+item.route+': '+fullBytes+' -> '+bytes);
   assert(bytes<=120000,'Critical CSS exceeds 120 KB for '+item.route+': '+bytes);
   fs.writeFileSync(path.join(root,item.file),css);
   const sha256=digest(css);
   Object.assign(entry,{bytes,unminifiedBytes,sha256,matchedRules:ordered.length,sourceBytes:fullBytes,viewports:viewports.map(v=>v.name),whitespaceBytes:Buffer.byteLength(whitespace.code),whitespaceGzipBytes,syntaxGzipBytes,prunedSelectorBranches:prunedBranches});
   let html=fs.readFileSync(path.join(root,item.route),'utf8');
   // Inline the exact verified first-paint rules on all three benchmark routes.
   const criticalNode=/<link\b[^>]*\bid="mra-critical-css"[^>]*>|<style\b[^>]*\bid="mra-critical-css"[^>]*>[\s\S]*?<\/style>/;
   assert(criticalNode.test(html),'Critical style anchor missing '+item.route);
   assert(!/<\/style/i.test(css),'Unsafe inline critical stylesheet content');
   html=html.replace(criticalNode,()=>'<style id="mra-critical-css" data-sha256="'+sha256+'" media="(max-width: 1080px)">'+css+'</style>');
   entry.delivery='inline';
   fs.writeFileSync(path.join(root,item.route),html);
   for(const viewport of viewports){
    const {context,page}=await openPage(browser,item.route,viewport,'critical');
    try{
     const after=await inspect(page,false),expected=before.find(x=>x.viewport===viewport.name).styles;
     const expectedOpen=before.find(x=>x.viewport===viewport.name).openStyles;
     assert.deepEqual(after.openStyles,expectedOpen,'Critical open-menu computed styles/geometry changed for '+item.route+' at '+viewport.name);
     assert.equal(after.styles.length,expected.length,'Critical snapshot length changed for '+item.route+' at '+viewport.name);
     for(let i=0;i<expected.length;i++){
      assert.equal(after.styles[i].selector,expected[i].selector,'Critical selector order changed for '+item.route+' at '+viewport.name);
      assert.equal(after.styles[i].missing,expected[i].missing,'Critical element presence changed for '+item.route+' at '+viewport.name);
      if(expected[i].missing)continue;
      if(!['html','body','#page-content','#site-footer'].includes(expected[i].selector))assert.deepEqual(after.styles[i].rect,expected[i].rect,'Critical layout geometry changed for '+item.route+' at '+viewport.name+' '+expected[i].selector);
      const stableValues=entry=>Object.fromEntries(Object.entries(entry.values).filter(([key])=>!(['html','body','#page-content','#site-footer'].includes(entry.selector)&&['height','width'].includes(key))));
      if(JSON.stringify(stableValues(after.styles[i]))!==JSON.stringify(stableValues(expected[i])))throw Error('Critical computed styles changed for '+item.route+' at '+viewport.name+' '+expected[i].selector+'; full='+JSON.stringify({debug:before.find(x=>x.viewport===viewport.name).debug,style:expected[i].values})+'; critical='+JSON.stringify({debug:after.debug,style:after.styles[i].values}));
      assert.deepEqual(after.styles[i].pseudo,expected[i].pseudo,'Critical pseudo-element styles changed for '+item.route+' at '+viewport.name+' '+expected[i].selector);
     }
    }finally{await context.close();}
   }
   reports.push({route:item.route,file:item.file,sourceBytes:fullBytes,optimizedBytes:bytes,unminifiedBytes,inlineSavingsBytes:unminifiedBytes-bytes,whitespaceBytes:Buffer.byteLength(whitespace.code),whitespaceGzipBytes,syntaxGzipBytes,reductionPercent:Number((100*(1-bytes/fullBytes)).toFixed(1)),matchedRules:ordered.length,prunedSelectorBranches:prunedBranches,sha256,viewports:viewports.map(v=>v.name)});
  }
  manifest.extraction={method:'viewport-matched CSSOM rules from full production stylesheets',scope:'site header, closed/open mobile navigation and initial static hero/publications',viewports:viewports.map(v=>({name:v.name,width:v.width,height:v.height}))};
  fs.writeFileSync(path.join(root,'critical-css-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  const output={generatedAt:new Date().toISOString(),routes:reports,styleParity:'full computed-style, geometry and pseudo-element parity passed'};
  const dir=path.join(root,'quality-artifacts');fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'critical-css-extraction.json'),JSON.stringify(output,null,2)+'\n');
  console.log(JSON.stringify(output,null,2));
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
