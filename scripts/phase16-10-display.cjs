#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium,firefox,webkit}=require('playwright');
const motionAudit=process.env.PHASE1615_MOTION==='1';
const colorAudit=process.env.PHASE1614_COLOR==='1';
const hidpi=process.env.PHASE1613_HIDPI==='1';
const adaptive=motionAudit||colorAudit||hidpi||process.env.PHASE1612_ADAPTIVE==='1';
const highResolution=adaptive||process.env.PHASE1611_HIGH_RES==='1';
const phase=motionAudit?'1615':colorAudit?'1614':hidpi?'1613':adaptive?'1612':highResolution?'1611':'1610';
const profiles=motionAudit?{
 'desktop-balanced':[1440,900,1,1440,900],'desktop-os-reduced':[1440,900,1,1440,900],
 'desktop-site-reduced':[1440,900,1,1440,900],'mobile-balanced':[390,844,2,780,1688]
}:colorAudit?{
 'desktop-standard':[1440,900,1,1440,900],'desktop-forced':[1440,900,1,1440,900],
 'mobile-standard':[390,844,2,780,1688],'mobile-forced':[390,844,2,780,1688]
}:hidpi?{
 'standard':[1440,900,1,1440,900],'desktop-150dpr':[1440,900,1.5,2160,1350],
 'desktop-2dpr':[1440,900,2,2880,1800],'desktop-3dpr':[1440,900,3,4320,2700],
 'zoom-125':[1152,720,1.25,1440,900],'zoom-150':[960,600,1.5,1440,900],
 'zoom-200':[720,450,2,1440,900],'mobile-3dpr':[390,844,3,1170,2532]
}:adaptive?{
 'ultrawide':[3440,1440,1,3440,1440],'super-ultrawide':[5120,1440,1,5120,1440],
 'portrait':[1080,1920,1,1080,1920],'folded':[390,844,1,390,844],
 'unfolded':[884,1104,1,884,1104],'split-window':[960,1080,1,960,1080],
 'tv':[1920,1080,2,3840,2160]
}:highResolution?{
 '4k':[3840,2160,1,3840,2160],'5k':[5120,2880,1,5120,2880],'8k':[7680,4320,1,7680,4320],
 '4k-125':[3072,1728,1.25,3840,2160],'4k-150':[2560,1440,1.5,3840,2160],
 '5k-200':[2560,1440,2,5120,2880],'8k-200':[3840,2160,2,7680,4320]
}:{
 hd:[1280,720,1,1280,720],hdplus:[1600,900,1,1600,900],fhd:[1920,1080,1,1920,1080],qhd:[2560,1440,1,2560,1440],wuxga:[1920,1200,1,1920,1200],
 'fhd-125':[1536,864,1.25,1920,1080],'qhd-125':[2048,1152,1.25,2560,1440],'qhd-150':[1707,960,1.5,2560,1440],'wuxga-150':[1280,800,1.5,1920,1200]
};
const engines={chromium,firefox,webkit},engine=process.env.PHASE1610_ENGINE,profile=process.env.PHASE1610_PROFILE;
assert(Object.hasOwn(profiles,profile)&&Object.hasOwn(engines,engine));
const [width,height,dpr,physicalWidth,physicalHeight]=profiles[profile],origin=process.env.PORTFOLIO_TEST_ORIGIN||'http://127.0.0.1:8765/';
assert.equal(new URL(origin).hostname,'127.0.0.1');
const routes=['index.html','publications.html','dashboard-live.html','network.html','academic.html','experience.html','projects.html','resources.html','notes.html','ask-razu.html','cv.html','search.html','bazarbondhu-ai/'];
const rendered={'index.html':'home','publications.html':'publications','dashboard-live.html':'dashboard'};
const variants=[{theme:'scientific',mode:'light',scale:100},{theme:'scientific',mode:'dark',scale:120}];
const mobile=adaptive&&width<=1080,touch=adaptive&&['folded','unfolded','mobile-3dpr','mobile-standard','mobile-forced','mobile-balanced'].includes(profile);
const osMotion=motionAudit?(profile==='desktop-os-reduced'?'reduce':'no-preference'):'reduce';
const siteMotion=motionAudit?(profile==='desktop-site-reduced'?'reduced':'balanced'):'reduced';
const forcedColors=colorAudit&&profile.endsWith('-forced')?'active':'none';
if(highResolution){
 assert(Math.abs(width*dpr-physicalWidth)<=1 && Math.abs(height*dpr-physicalHeight)<=1,'Invalid effective viewport');
}
const rows=[],failures=[],interactions=[],signatures=new Map(),out=path.resolve('quality-artifacts');fs.mkdirSync(out,{recursive:true});
async function ready(p,route){
 const response=await p.goto(new URL(route,origin).href,{waitUntil:'load',timeout:30000});assert.equal(response.status(),200);
 if(rendered[route]){await p.waitForFunction(name=>window.__MRA_PAGE_RENDERED__===name,rendered[route],{timeout:20000});await p.locator('main .ci-shortcut').waitFor({state:'attached',timeout:12000});}
 if(route==='network.html')await p.locator('.network-chapter-nav[data-context-ready="true"]').waitFor({timeout:12000});
 await p.waitForFunction(()=>!document.querySelector('link[data-mra-full-css][data-mra-href]')||window.__MRA_FULL_STYLES_READY__===true,null,{timeout:18000});
 await p.locator(route==='ask-razu.html'?'main #ask-ui-heading':'main h1').first().waitFor({state:'visible',timeout:12000});
 await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
}
async function verifyMobileNav(p){
 const trigger=p.locator('#menuBtn'),panel=p.locator('#mobilePanel');
 assert(await trigger.isVisible(),'Responsive navigation toggle hidden');
 assert.equal(await trigger.getAttribute('aria-expanded'),'false');
 assert.equal(await panel.isVisible(),false);
 if(touch)await trigger.tap();else{await trigger.focus();await p.keyboard.press('Enter');}
 await panel.waitFor({state:'visible'});
 assert.equal(await trigger.getAttribute('aria-expanded'),'true');
 const rect=await panel.boundingBox();
 assert(rect&&rect.x>=-2&&rect.x+rect.width<=width+2&&rect.y>=-2&&rect.y<height,'Mobile navigation outside viewport '+JSON.stringify(rect));
 const links=panel.locator('a[href]');
 assert(await links.count()>0,'Mobile navigation has no links');
 for(const link of [links.first(),links.last()]){
  await link.focus();
  await p.waitForFunction(h=>{const x=document.activeElement,r=x.getBoundingClientRect();return !!x.closest('#mobilePanel')&&r.top>=-2&&r.bottom<=h+2;},height,{timeout:4000});
 }
 if(touch)await trigger.tap();else{await trigger.focus();await p.keyboard.press('Enter');}
 await panel.waitFor({state:'hidden'});
 assert.equal(await trigger.getAttribute('aria-expanded'),'false');
 return {mode:'mobile',links:await links.count()};
}
async function verifyNavReachability(p){
 const nav=p.locator('#primaryNav');if(!await nav.count())return null;
 if(mobile)return verifyMobileNav(p);
 // Measure one atomic DOM snapshot, including the control state and endpoint geometry.
 const measure=()=>nav.evaluate(n=>{const r=n.getBoundingClientRect(),links=[...n.querySelectorAll('a[href]')],first=links[0]?.getBoundingClientRect(),last=links.at(-1)?.getBoundingClientRect(),l=document.querySelector('#navScrollLeft'),b=document.querySelector('#navScrollRight');return{left:n.scrollLeft,width:n.clientWidth,total:n.scrollWidth,max:Math.max(0,n.scrollWidth-n.clientWidth),first:!!first&&first.left>=r.left-2&&first.right<=r.right+2,last:!!last&&last.left>=r.left-2&&last.right<=r.right+2,leftDisabled:l?.disabled,rightDisabled:b?.disabled,leftAria:l?.getAttribute('aria-disabled'),rightAria:b?.getAttribute('aria-disabled'),active:document.activeElement?.getAttribute('href')||null};});
 const left=p.locator('#navScrollLeft'),right=p.locator('#navScrollRight');
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const consistent=m=>{const ld=m.max<=4||m.left<=4,rd=m.max<=4||m.left>=m.max-4;return m.leftDisabled===ld&&m.rightDisabled===rd&&m.leftAria===String(ld)&&m.rightAria===String(rd);};
 const same=(a,b)=>Math.abs(a.left-b.left)<.25&&a.width===b.width&&a.total===b.total&&a.leftDisabled===b.leftDisabled&&a.rightDisabled===b.rightDisabled&&a.first===b.first&&a.last===b.last;
 // Do not pass async predicates to waitForFunction: a Promise is truthy even
 // before its boolean result is known. Poll resolved snapshots on the runner.
 const settled=async(predicate=()=>true,reason='Navigation did not settle')=>{
  const deadline=Date.now()+8000;let anchor=null,since=0,last=null;
  while(Date.now()<deadline){last=await measure();if(consistent(last)&&predicate(last)){
   if(!anchor||!same(anchor,last)){anchor=last;since=Date.now();}
   else if(Date.now()-since>=400)return last;
  }else{anchor=null;since=0;}await delay(50);}
  throw Error(reason+'; last snapshot '+JSON.stringify(last));
 };
 const initial=await settled();if(initial.max<=4){assert(initial.first&&initial.last,'Non-overflowing navigation hides endpoint');return {initial,first:initial,last:initial};}
 assert(await left.isVisible()&&await right.isVisible());
 const atEnd=(m,end)=>end?m.left>=m.max-4:m.left<=4;
 const travel=async(control,end)=>{for(let i=0;i<24;i++){
  const before=await settled();if(atEnd(before,end))return before;
  assert(end?!before.rightDisabled:!before.leftDisabled,'Navigation control disabled before settled endpoint '+JSON.stringify(before));
  // A genuine user click must produce measurable directional movement before
  // the next settled sample can pass. No forced click or synthetic scrolling.
  if(highResolution&&engine==='webkit'&&profile==='8k'){
   // Avoid locator auto-scroll on a button already visible and hit-testable.
   // Use real mouse input and retain the same directional movement requirement.
   const target=(pointer=null)=>control.evaluate((b,pointer)=>{
    const r=b.getBoundingClientRect(),x=pointer?.x??r.left+r.width/2,y=pointer?.y??r.top+r.height/2,a=document.elementFromPoint(x,y),s=getComputedStyle(b);
    return {x:r.left+r.width/2,y:r.top+r.height/2,inViewport:r.width>0&&r.height>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,hit:a===b||b.contains(a),enabled:!b.disabled&&b.getAttribute('aria-disabled')==='false'&&s.visibility==='visible'&&s.display!=='none'};
   },pointer);
   const point=await target();
   assert(point.inViewport&&point.hit&&point.enabled,'Nav control not directly actionable: '+JSON.stringify({before,point}));
   await p.mouse.move(point.x,point.y);
   const hovered=await target({x:point.x,y:point.y}),atClick=await measure();
   assert(hovered.inViewport&&hovered.hit&&hovered.enabled&&same(before,atClick),'Nav control changed before pointer click: '+JSON.stringify({before,point,hovered,atClick}));
   await p.mouse.down();
   await p.mouse.up();
  }else await control.click({timeout:5000});
  const advanced=m=>end?m.left>before.left+1:m.left<before.left-1;
  const after=await settled(advanced,'Navigation click did not advance toward endpoint from '+JSON.stringify(before));
  if(atEnd(after,end))return after;
 }throw Error('Navigation endpoint unreachable');};
 const first=await travel(left,false);assert(first.first,'First navigation link clipped at left endpoint');
 const last=await travel(right,true);assert(last.last,'Last navigation link clipped at right endpoint');
 // Keyboard focus must reveal the first and last actual destination.
 for(const a of [nav.locator('a[href]').first(),nav.locator('a[href]').last()]){await a.focus();await p.waitForFunction(()=>{const a=document.activeElement,n=document.querySelector('#primaryNav');if(!n.contains(a))return false;const r=a.getBoundingClientRect(),b=n.getBoundingClientRect();return r.left>=b.left-2&&r.right<=b.right+2;},null,{timeout:4000});}
 await nav.evaluate((n,x)=>{n.scrollLeft=x;},initial.left);return {initial,first,last};
}
async function geometry(p){return p.evaluate(()=>{
 const root=document.documentElement,main=document.querySelector('main'),heading=main.querySelector('h1')||main.querySelector('#ask-ui-heading'),rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};
 const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden';};
 const overflow=Math.max(0,root.scrollWidth-root.clientWidth),offenders=[];
 if(overflow>2){for(const e of document.querySelectorAll('body *')){if(!(e instanceof HTMLElement)||!visible(e))continue;const r=e.getBoundingClientRect();if(r.right<=root.clientWidth+2&&r.x>=-2)continue;let clipped=false;for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){if(/^(auto|scroll|hidden|clip)$/.test(getComputedStyle(a).overflowX)){clipped=true;break;}}if(!clipped)offenders.push({node:e.tagName,id:e.id,cls:String(e.className).slice(0,120),rect:rect(e),overflowX:getComputedStyle(e).overflowX});if(offenders.length>=16)break;}}
 const nav=document.querySelector('#primaryNav'),items=nav?[...nav.querySelectorAll('a')].filter(visible).map(a=>({text:a.innerText,rect:rect(a)})):[];
 const image=document.querySelector('img.hero-portrait');
 return{viewport:{width:root.clientWidth,height:innerHeight,dpr:devicePixelRatio},overflow,offenders,heading:heading.innerText,headingRect:rect(heading),mainRect:rect(main),heroRect:rect(main.querySelector('.hero')),theme:root.dataset.theme||null,mode:root.dataset.mode||null,scale:root.dataset.textScale||null,nav:nav?{visible:visible(nav),rect:rect(nav),items,clientWidth:nav.clientWidth,scrollWidth:nav.scrollWidth,scrollLeft:nav.scrollLeft,overflowX:getComputedStyle(nav).overflowX,left:rect(document.querySelector('#navScrollLeft')),right:rect(document.querySelector('#navScrollRight')),active:rect(nav.querySelector('[aria-current="page"]'))}:null,portrait:image?{rect:rect(image),naturalWidth:image.naturalWidth,naturalHeight:image.naturalHeight,source:image.getAttribute('src')}:null,links:[...main.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).sort(),profiles:document.querySelectorAll('.network-person-card').length};
 });}
async function imageDiagnostics(p,route){
 return p.evaluate(async route=>{
  const visible=i=>{const r=i.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&getComputedStyle(i).visibility==='visible';};
  const candidates=[...document.querySelectorAll('main img[srcset],main picture img')].filter(visible).slice(0,6);
  const responsive=candidates.map(i=>({currentSrc:i.currentSrc||null,srcset:i.getAttribute('srcset'),sizes:i.getAttribute('sizes'),pictureSources:[...(i.closest('picture')?.querySelectorAll('source')||[])].map(n=>({media:n.media,srcset:n.srcset,sizes:n.sizes}))}));
  if(route!=='index.html')return {responsive};
  const i=document.querySelector('img.hero-portrait'),requested=new URL(i.currentSrc,location.href);
  if(requested.origin!==location.origin)throw Error('Featured portrait is not a same-origin asset');
  const native=new Image();native.src=requested.href;await native.decode();
  const r=i.getBoundingClientRect(),required=Math.ceil(r.width*devicePixelRatio);
  return {responsive,hero:{source:requested.pathname,sourceWidth:native.naturalWidth,sourceHeight:native.naturalHeight,cssWidth:r.width,requiredPixels:required,meetsDpr:native.naturalWidth>=required,srcset:i.getAttribute('srcset'),sizes:i.getAttribute('sizes')}};
 },route);
}
async function colorDiagnostics(p){
 return p.evaluate(()=>{
  const media={forced:matchMedia('(forced-colors: active)').matches,highRange:matchMedia('(dynamic-range: high)').matches,p3:matchMedia('(color-gamut: p3)').matches,rec2020:matchMedia('(color-gamut: rec2020)').matches,moreContrast:matchMedia('(prefers-contrast: more)').matches};
  const rgb=s=>{const m=s.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d+(?:\.\d+)?))?\s*\)$/);return m?{v:m.slice(1,4).map(Number),a:m[4]===undefined?1:Number(m[4])}:null;};
  const luminance=v=>v.map(n=>{const x=n/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((r,v,i)=>r+v*[.2126,.7152,.0722][i],0);
  const sample=e=>{
   const s=getComputedStyle(e),rect=e.getBoundingClientRect();
   if(rect.width<=0||rect.height<=0||s.visibility!=='visible')return null;
   const fg=rgb(s.color);let bg=null,reason='';
   for(let n=e;n;n=n.parentElement){
    const x=getComputedStyle(n),c=rgb(x.backgroundColor);
    if(x.backgroundImage!=='none'||Number(x.opacity)!==1||x.mixBlendMode!=='normal'||x.filter!=='none'){reason='composited or image background';break;}
    if(!c){reason='color space not measured';break;}
    if(c.a===1){bg=c;break;}
    if(c.a>0){reason='translucent background';break;}
   }
   return {role:e.getAttribute('role')||e.tagName,id:e.id||null,label:(e.getAttribute('aria-label')||e.textContent).trim().slice(0,80),foreground:s.color,background:s.backgroundColor,forcedColorAdjust:s.forcedColorAdjust,contrast:fg?.a===1&&bg?Number(((Math.max(luminance(fg.v),luminance(bg.v))+.05)/(Math.min(luminance(fg.v),luminance(bg.v))+.05)).toFixed(2)):null,unmeasured:reason||(!bg?'no known opaque background':null)};
  };
  const samples=[...document.querySelectorAll('main h1,main #ask-ui-heading,#settingsBtn,#menuBtn,#searchBtn,#primaryNav a[aria-current="page"],main a.btn,main button')].map(sample).filter(Boolean).slice(0,16);
  return {media,samples};
 });
}
async function motionDiagnostics(p){
 return p.evaluate(async()=>{
  const canvas=document.querySelector('#mraResearchConstellation'),frames=[];
  const from=Number(window.__mra1615Paints||0);
  await new Promise(resolve=>{const end=setTimeout(resolve,1250);function frame(t){frames.push(t);if(frames.length<32)requestAnimationFrame(frame);else{clearTimeout(end);resolve();}}requestAnimationFrame(frame);});
  const delta=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b);
  const all=performance.getEntriesByType('resource').filter(e=>new URL(e.name).origin===location.origin);
  const bytes=key=>all.reduce((n,e)=>n+(e[key]||0),0);
  const stats=all.reduce((a,e)=>{const k=e.initiatorType;a[k]??={count:0,transferBytes:0};a[k].count++;a[k].transferBytes+=e.transferSize||0;return a;},{});
  return {motion:document.documentElement.dataset.motion,osReduced:matchMedia('(prefers-reduced-motion: reduce)').matches,canvas:canvas?{width:canvas.width,height:canvas.height,initialPaints:from,observedPaints:Number(window.__mra1615Paints||0)-from}:null,frames:frames.length,medianFrameMs:delta.length?delta[Math.floor(delta.length/2)]:null,resources:{count:all.length,transferBytes:bytes('transferSize'),decodedBodyBytes:bytes('decodedBodySize'),byType:stats}};
 });
}
function validate(d,route,v){
 assert.equal(d.viewport.width,width);assert.equal(d.viewport.height,height);assert(Math.abs(d.viewport.dpr-dpr)<.02,'DPR mismatch '+JSON.stringify(d.viewport));
 assert(d.overflow<=2,'Horizontal document overflow '+d.overflow+'px: '+JSON.stringify(d.offenders));
 assert(d.heading.trim()&&d.headingRect.w>0&&d.headingRect.h>0,'Missing visible heading');
 assert(d.headingRect.x>=-2&&d.headingRect.right<=width+2,'Heading outside viewport '+JSON.stringify(d.headingRect));
 if(route!=='bazarbondhu-ai/'){assert.equal(d.theme,v.theme);assert.equal(d.mode,v.mode);assert.equal(d.scale,String(v.scale));}
 if(d.nav&&mobile)assert(!d.nav.visible,'Desktop navigation visible at mobile width');
 if(d.nav&&!mobile){
  const n=d.nav,within=r=>r&&r.w>0&&r.x>=-2&&r.right<=width+2;
  assert(n.visible&&within(n.rect),'Desktop navigation scrollport outside viewport '+JSON.stringify(n.rect));
  assert(n.items.length>0,'Missing navigation links');
  if(n.scrollWidth>n.clientWidth+4){assert(/^(auto|scroll)$/.test(n.overflowX),'Overflowing navigation is not scrollable');assert(within(n.left)&&within(n.right),'Scroll controls outside viewport');assert(n.scrollLeft>=-2&&n.scrollLeft<=n.scrollWidth-n.clientWidth+2,'Invalid scroll position');}
  else for(const item of n.items)assert(item.rect.x>=n.rect.x-2&&item.rect.right<=n.rect.right+2,'Unscrollable link clipped '+JSON.stringify(item));
 }
 if(route==='network.html')assert.equal(d.profiles,16);
 if(route==='index.html'){assert(d.portrait?.naturalWidth>0&&d.portrait.naturalHeight>0,'Portrait did not decode');assert(d.portrait.rect.w>0&&d.portrait.rect.h>0);}
}
(async()=>{const browser=await engines[engine].launch();try{
 for(const v of variants){
  const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,colorScheme:v.mode,...(colorAudit?{forcedColors}:{}),reducedMotion:osMotion,hasTouch:touch,isMobile:false,serviceWorkers:'block'});
  await c.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await c.addInitScript(v=>{if(!sessionStorage.getItem('phase1610-seeded')){localStorage.setItem('mra-theme',v.theme);localStorage.setItem('mra-mode',v.mode);localStorage.setItem('mra-text-scale',String(v.scale));localStorage.setItem('mra-motion',v.siteMotion);sessionStorage.setItem('phase1610-seeded','1');}}, {...v,siteMotion});
  if(motionAudit)await c.addInitScript(()=>{
   window.__mra1615Paints=0;
   const proto=window.CanvasRenderingContext2D?.prototype;if(!proto)return;
   const clear=proto.clearRect;
   proto.clearRect=function(...args){if(this.canvas.id==='mraResearchConstellation')window.__mra1615Paints++;return clear.apply(this,args);};
  });
  try{for(const route of routes){
   const p=await c.newPage(),errors=[],http=[];let d;
   p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(new URL(r.url()).origin===new URL(origin).origin&&r.status()>=400)http.push({url:r.url(),status:r.status()});});
   try{
    await ready(p,route);if(route==='index.html')await p.locator('img.hero-portrait').evaluate(i=>i.decode());
    d=await geometry(p);validate(d,route,v);if(motionAudit){d.motionDiagnostics=await motionDiagnostics(p);const m=d.motionDiagnostics;if(route!=='bazarbondhu-ai/')assert.equal(m.motion,siteMotion);assert.equal(m.osReduced,osMotion==='reduce');if(m.canvas&&(mobile||osMotion==='reduce'||siteMotion==='reduced'))assert.equal(m.canvas.observedPaints,0,'Reduced or compact profile continuously repaints the decorative canvas');}if(colorAudit){d.colorDiagnostics=await colorDiagnostics(p);assert.equal(d.colorDiagnostics.media.forced,forcedColors==='active','Forced-colors media emulation state mismatch');}if(hidpi){d.imageDiagnostics=await imageDiagnostics(p,route);const h=d.imageDiagnostics.hero;if(h)assert(h.sourceWidth>=Math.floor(h.cssWidth)&&h.sourceHeight>0,'Featured portrait is below rendered CSS size: '+JSON.stringify(h));}d.navReachability=await verifyNavReachability(p);assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
    if(['index.html','publications.html','dashboard-live.html','network.html'].includes(route)){
     const signature={heading:d.heading.replace(/\s+/g,' ').trim(),links:d.links,profiles:d.profiles};if(signatures.has(route))assert.deepEqual(signature,signatures.get(route),'Appearance altered core academic content');else signatures.set(route,signature);
     // Keep screenshot capture bounded even at an 8K viewport. Full geometry is recorded separately.
     const clip=highResolution?{x:Math.floor((width-Math.min(width,1920))/2),y:0,width:Math.min(width,1920),height:Math.min(height,1080)}:undefined;
     await p.screenshot({clip,path:path.join(out,profile+'-'+v.mode+'-'+route.replace('.html','')+'.png'),fullPage:false,scale:'css',timeout:20000});
    }
    rows.push({route,variant:v,geometry:d,passed:true});
   }catch(e){failures.push({route,variant:v,error:e.message.slice(0,2500),geometry:d??null,errors,http});}
   finally{await p.close();}
  }}finally{await c.close();}
 }
 const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,colorScheme:'light',...(colorAudit?{forcedColors}:{}),reducedMotion:osMotion,hasTouch:touch,serviceWorkers:'block'});
 await c.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
 const p=await c.newPage();
 const test=async(name,fn)=>{try{await fn();interactions.push({name,passed:true});}catch(e){failures.push({interaction:name,error:e.message.slice(0,2000)});}};
 try{
  await test('Desktop keyboard appearance and text-size control',async()=>{await ready(p,'index.html');const settings=p.locator('#settingsBtn');await settings.focus();await p.keyboard.press('Enter');await p.locator('#themeSel').waitFor({state:'visible'});await p.locator('#textSel').selectOption('120');await p.waitForFunction(()=>document.documentElement.dataset.textScale==='120');await p.locator('#appearanceClose').click();assert.equal(await settings.getAttribute('aria-expanded'),'false');const trigger=p.locator('#textSizeTrigger');await trigger.focus();await p.keyboard.press('Enter');await p.locator('#textSizePanel').waitFor({state:'visible'});assert.equal(await trigger.getAttribute('aria-expanded'),'true');assert.equal(await p.locator('.text-size-option[data-text-scale="120"]').getAttribute('aria-pressed'),'true');await p.locator('.text-size-option[data-text-scale="100"]').click();await p.waitForFunction(()=>document.documentElement.dataset.textScale==='100');assert.equal(await p.locator('.text-size-option[data-text-scale="100"]').getAttribute('aria-pressed'),'true');await p.locator('#textSizeClose').click();assert.equal(await trigger.getAttribute('aria-expanded'),'false');});
  await test('Desktop primary navigation and active state',async()=>{await ready(p,'index.html');if(mobile){const toggle=p.locator('#menuBtn');if(touch)await toggle.tap();else await toggle.click();const link=p.locator('#mobilePanel a[href="publications.html"]').first();if(touch)await link.tap();else await link.click();}else await p.locator('#primaryNav a[href="publications.html"]').first().click();await p.waitForURL('**/publications.html');await p.locator((mobile?'#mobilePanel':'#primaryNav')+' a[aria-current="page"]').waitFor({state:'attached'});});
  await test('Resize desktop without reload, preserve heading and route',async()=>{await ready(p,'index.html');const url=p.url(),heading=await p.locator('main h1').first().innerText();await p.evaluate(()=>{window.__phase1610ResizeSentinel=1;});for(const [w,h] of [[1280,720],[2560,1440],[width,height]]){await p.setViewportSize({width:w,height:h});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const g=await geometry(p);assert.equal(g.viewport.width,w);assert(g.overflow<=2,'Resize overflow '+JSON.stringify(g.offenders));assert.equal(g.heading.replace(/\s+/g,' ').trim(),heading.replace(/\s+/g,' ').trim());assert.equal(p.url(),url);assert.equal(await p.evaluate(()=>window.__phase1610ResizeSentinel),1);assert.equal(g.nav?.visible,!(adaptive&&w<=1080));}});
 }finally{await c.close();}
}finally{await browser.close();const report={revision:process.env.GITHUB_SHA||null,engine,profile,viewport:{width,height,dpr,referencePhysicalWidth:physicalWidth,referencePhysicalHeight:physicalHeight},expected:routes.length*variants.length,passed:rows.length,expectedInteractions:3,interactions,failures,scope:motionAudit?'Runner frame cadence, drawing and same-origin resource timing diagnostics; not physical refresh, device power or field performance measurements.':colorAudit?'Browser color capabilities and forced-colors emulation; sampled opaque contrasts only. No physical HDR or accessibility certification.':hidpi?'CSS viewport and DPR emulation; zoom levels are approximations, not real browser zoom. Image source density is measured, not a hardware certification.':adaptive?'Adaptive CSS viewport/DPR and touch emulation, not hardware certification.':'Desktop browser viewport/DPR emulation; scaled profiles approximate effective CSS sizes, not actual OS scaling or hardware certification. Site appearance is tested where supported; BazarBondhu is a standalone application. Third-party requests excluded. No field-performance or WCAG certification claim.',rows};fs.writeFileSync(path.join(out,'phase'+phase+'-report.json'),JSON.stringify(report,null,2)+'\n');console.log('PHASE'+phase+'_DISPLAY '+JSON.stringify({...report,rows:undefined}));}
assert.equal(rows.length,routes.length*variants.length);assert.equal(interactions.length,3);assert.deepEqual(failures,[]);
})().catch(e=>{console.error(e);process.exitCode=1;});
