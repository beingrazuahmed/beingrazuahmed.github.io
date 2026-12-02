#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium,firefox,webkit}=require('playwright');
const profiles={desktop:[1440,900,false],laptop:[1366,768,false],notebook:[1280,720,false],'tablet-landscape':[1024,768,true],'tablet-portrait':[768,1024,true],mobile:[390,844,true],narrow:[320,640,true]};
const profile=process.env.PHASE16_PROFILE,engine=process.env.PHASE16_ENGINE||'chromium',engines={chromium,firefox,webkit};assert(Object.hasOwn(profiles,profile)&&Object.hasOwn(engines,engine));
const [width,height,touch]=profiles[profile],origin='http://127.0.0.1:8765',themes=['scientific','executive','quantum','mono'],modes=[['light','dark'],['dark','light'],['system','light'],['system','dark']],routes=['index.html','publications.html','dashboard-live.html','network.html'];
const rendered={'index.html':'home','publications.html':'publications','dashboard-live.html':'dashboard'},rows=[],failures=[],parity=new Map();
async function ready(p,route){
 const response=await p.goto(origin+'/'+route,{waitUntil:'load',timeout:30000});assert.equal(response.status(),200);
 if(rendered[route]){await p.waitForFunction(v=>window.__MRA_PAGE_RENDERED__===v,rendered[route],{timeout:20000});await p.locator('main .ci-shortcut').waitFor({state:'attached'});}
 if(route==='network.html')await p.locator('.network-chapter-nav[data-context-ready="true"]').waitFor({timeout:12000});
 await p.waitForFunction(()=>!document.querySelector('link[data-mra-full-css][data-mra-href]')||window.__MRA_FULL_STYLES_READY__===true,null,{timeout:18000});
 await p.locator('main h1').first().waitFor({state:'visible'});
}
(async()=>{const b=await engines[engine].launch();try{
 for(const theme of themes)for(const [mode,system] of modes){
 const c=await b.newContext({viewport:{width,height},deviceScaleFactor:touch?2:1,isMobile:engine==='firefox'?false:touch,hasTouch:touch,colorScheme:system,reducedMotion:'reduce',serviceWorkers:'block'});
 await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await c.addInitScript(({theme,mode})=>{if(!sessionStorage.getItem('phase16-theme-seeded')){localStorage.setItem('mra-theme',theme);localStorage.setItem('mra-mode',mode);localStorage.setItem('mra-text-scale','100');localStorage.setItem('mra-motion','reduced');sessionStorage.setItem('phase16-theme-seeded','1');}}, {theme,mode});
 try{for(const route of routes){const p=await c.newPage(),errors=[],http=[],failed=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)http.push(r.url());});p.on('requestfailed',r=>{if(r.url().startsWith(origin+'/'))failed.push(r.url());});
 try{await ready(p,route);const expected=mode==='system'?system:mode;const d=await p.evaluate(()=>{const r=document.documentElement,m=document.querySelector('main'),h=m.querySelector('h1'),s=getComputedStyle(r);return {theme:r.dataset.theme,mode:r.dataset.mode,choice:r.dataset.modeChoice,scheme:s.colorScheme,scale:r.dataset.textScale,viewport:r.clientWidth,overflow:Math.max(0,r.scrollWidth-r.clientWidth),heading:h.innerText,links:[...m.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).sort(),profiles:document.querySelectorAll('.network-person-card').length,background:s.getPropertyValue('--bg').trim(),foreground:s.getPropertyValue('--text').trim()};});
 assert.equal(d.theme,theme);assert.equal(d.mode,expected);assert.equal(d.choice,mode);assert.equal(d.scheme,expected);assert.equal(d.scale,'100');assert.equal(d.viewport,width);assert(d.overflow<=2,'Horizontal overflow: '+d.overflow);assert(d.heading.trim()&&d.background&&d.foreground,'Missing heading or theme tokens');assert.deepEqual(errors,[]);assert.deepEqual(http,[]);assert.deepEqual(failed,[]);
 if(route==='network.html')assert.equal(d.profiles,16);const signature={heading:d.heading,links:d.links,profiles:d.profiles};if(parity.has(route))assert.deepEqual(signature,parity.get(route),'Appearance changed academic content or navigation');else parity.set(route,signature);
 if(route==='index.html'&&theme==='scientific'&&mode==='light'){const settings=p.locator('#settingsBtn');if(touch&&engine!=='firefox')await settings.tap();else if(touch)await settings.click();else{await settings.focus();await p.keyboard.press('Enter');}await p.locator('#themeSel').waitFor({state:'visible'});await p.locator('#themeSel').selectOption('quantum');await p.waitForFunction(()=>document.documentElement.dataset.theme==='quantum');await p.locator('#themeSel').selectOption('scientific');await p.waitForFunction(()=>document.documentElement.dataset.theme==='scientific');await p.locator('#appearanceClose').click();assert.equal(await settings.getAttribute('aria-expanded'),'false');}
 if(theme==='scientific'&&mode==='system'&&system==='dark'&&['index.html','network.html'].includes(route))await p.screenshot({path:'quality-artifacts/'+profile+'-'+route.replace('.html','')+'.png',timeout:15000});
 rows.push({profile,theme,mode,system,route,overflow:d.overflow,heading:d.heading,linkCount:d.links.length,passed:true});
 }catch(e){failures.push({profile,theme,mode,system,route,error:e.message.slice(0,2000)});}finally{await p.close();}
 }}finally{await c.close();}
 }
 }finally{await b.close();}
 const report={revision:process.env.GITHUB_SHA||null,engine,profile,expected:themes.length*modes.length*routes.length,passed:rows.length,scope:'Cross-engine emulation on the reconciled candidate; Firefox uses desktop-class viewport with touch capability, not mobile Firefox emulation. External requests blocked; this is a theme/content/layout gate, not field performance or physical-device certification.',rows,failures};fs.writeFileSync('quality-artifacts/phase16-theme-'+profile+'.json',JSON.stringify(report,null,2)+'\n');console.log('PHASE16_THEME '+JSON.stringify({...report,rows:undefined}));if(failures.length||rows.length!==report.expected)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
