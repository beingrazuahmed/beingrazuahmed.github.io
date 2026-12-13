'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const candidate='http://127.0.0.1:8765/',baseline='http://127.0.0.1:8767/';
const screens=[[320,640],[390,844],[768,1024],[1024,768],[1366,768],[1440,900]],themes=['scientific','executive','quantum','mono'];
async function ready(p,atlas){
 await p.waitForFunction(()=>window.__MRA_PAGE_RENDERED__==='home',{},{timeout:30000});
 if(atlas)await p.waitForFunction(()=>document.querySelector('main')?.dataset.atlasReady==='true',{},{timeout:30000});
 await p.waitForFunction(()=>window.__MRA_FULL_STYLES_READY__===true,{},{timeout:30000});
 if(atlas)await p.waitForFunction(()=>document.querySelector('link[href^="home-atlas.css"]')?.media==='all');
}
async function records(p){return p.evaluate(()=>{const main=document.getElementById('page-content');return {
 links:[...new Set([...main.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')))].sort(),
 images:[...new Set([...main.querySelectorAll('img[src]')].map(a=>a.getAttribute('src')))].sort(),
 headings:[...main.querySelectorAll(':scope > section h2')].map(x=>x.textContent.trim()),
 hero:main.querySelector('.hero-portrait')?.getAttribute('src'),
 sections:main.querySelectorAll(':scope > section').length
}})}
async function screenshot(p,name){
 await p.evaluate(async()=>{for(const img of document.querySelectorAll('main img'))img.loading='eager';await Promise.allSettled([...document.querySelectorAll('main img')].map(img=>img.decode()));window.scrollTo(0,0)});
 await p.screenshot({path:'quality-artifacts/home-atlas/'+name+'.png',fullPage:true,animations:'disabled',timeout:60000});
}
(async()=>{fs.mkdirSync('quality-artifacts/home-atlas',{recursive:true});const b=await chromium.launch();let runs=0;
try{
 for(const [width,height] of screens){
 const c=await b.newContext({viewport:{width,height},reducedMotion:'reduce'});
 await c.route('**/*',r=>['http://127.0.0.1:8765','http://127.0.0.1:8767'].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(baseline);await ready(p,false);const old=await records(p);
 if([390,1440].includes(width))await screenshot(p,'baseline-'+width);
 await p.goto(candidate);await ready(p,true);const current=await records(p);
 assert.equal(current.hero,old.hero);assert.equal(current.sections,old.sections);
 assert.deepEqual(current.headings,old.headings);
 for(const x of old.links)assert(current.links.includes(x),'Missing baseline link '+x);
 for(const x of old.images)assert(current.images.includes(x),'Missing baseline image '+x);
 assert.equal(await p.locator('.feature-work-card').count(),5);
 const ris=await p.evaluate(()=>window.MRA_V2.impactMetrics.find(x=>x.label==='Research Interest Score'));
 const risChip=p.locator('.hero-impact .impact-chip').filter({hasText:'Research Interest Score'});
 assert.equal(await risChip.locator('strong').textContent(),String(ris.value));
 assert.equal(await p.locator('.identity-metric-card').filter({hasText:'Accepted / forthcoming'}).count(),1);
 assert.equal(await p.locator('.atlas-affiliation').count(),1);
 assert.equal(await p.locator('.identity-metric-card').filter({hasText:'Conference events'}).locator('strong').textContent(),'4');
 assert.equal(await p.locator('.identity-metric-card').filter({hasText:'Conference contributions'}).locator('strong').textContent(),'10');
 assert.equal(await p.locator('.home-under-review-work .compact-output-card h4').count(),0,'No skipped pipeline heading levels');
 assert.equal(await p.locator('.academic-network-feature-card[aria-label],.academic-network-compact-card[aria-label]').count(),0,'Use visible network link text as accessible name');
 assert.equal(await p.locator('.atlas-plate').count(),5);
 assert.equal(await p.locator('.home-under-review-work .compact-output-card').count(),await p.evaluate(()=>window.MRA_V2.outputs.filter(x=>x.bucket==='under-review').length));
 assert.equal(await p.locator('.portfolio-compass-v3 .compass-card').count(),12);
 assert.equal(await p.locator('.atlas-service-track').count(),await p.evaluate(()=>window.MRA_V2.service.length));
 assert.equal(await p.locator('.atlas-network-index span').count(),5);
 // Ensure all newly introduced same-origin document anchors actually resolve.
 for(const href of current.links.filter(x=>!old.links.includes(x)&&!/^https?:|^mailto:|^tel:/.test(x))){
   const url=new URL(href,candidate);const response=await c.request.get(url.href);assert(response.ok(),'New local link not found: '+href);
   if(url.hash&&url.pathname.endsWith('.html')){
     const target=await c.newPage();await target.goto(url.href);await target.waitForLoadState('domcontentloaded');
     await target.waitForFunction(id=>!!document.getElementById(id),decodeURIComponent(url.hash.slice(1)),{timeout:20000});await target.close();
   }
 }
 const img=p.locator('.atlas-dataset img');await img.evaluate(async n=>{n.loading='eager';await n.decode()});assert.equal(await img.evaluate(n=>n.naturalWidth),1599);
 await p.locator('#atlas-visitor').selectOption('Journal editors');assert.equal(await p.locator('.atlas-compass-preferred').count(),3);await p.locator('#atlas-visitor').selectOption('All destinations');
 const disclosure=p.locator('#home-field-survey-evidence');
 assert.equal(await disclosure.count(),1,'One outer field-survey evidence disclosure');
 const summary=disclosure.locator(':scope > summary');
 assert.equal(await summary.count(),1);
 await summary.press('Enter');assert(await disclosure.evaluate(n=>n.open));await summary.press('Enter');assert(!(await disclosure.evaluate(n=>n.open)));
 for(const theme of themes)for(const mode of ['light','dark']){
 await p.evaluate(({theme,mode})=>{localStorage.setItem('mra-theme',theme);localStorage.setItem('mra-mode',mode)},{theme,mode});await p.reload();await ready(p,true);
 assert.equal(await p.locator('html').getAttribute('data-theme'),theme);assert.equal(await p.locator('html').getAttribute('data-mode'),mode);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width+' '+theme+' '+mode);
 if([390,1440].includes(width)&&theme==='scientific')await screenshot(p,'candidate-'+width+'-'+mode);
 runs++;
 }
 assert.deepEqual(errors,[]);await c.close();
 console.log('Preserved original links, images and sections at '+width+'px; all 8 theme/mode combinations passed.');
 }
 const nojs=await b.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});const p=await nojs.newPage();await p.goto(candidate);assert(await p.locator('#homeHero h1').isVisible());assert(await p.locator('#homeHero .hero-role-line').innerText().then(x=>x.includes('Mentor')));assert.equal(await p.locator('.hero-impact .impact-chip').filter({hasText:'Research Interest Score'}).count(),1);assert.equal(await p.locator('.atlas-affiliation').count(),1);await nojs.close();
 console.log(JSON.stringify({runs,baselineContentPreserved:true,errors:0}));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
