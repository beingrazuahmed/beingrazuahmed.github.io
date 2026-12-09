'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const home='http://127.0.0.1:8765/';
const staticRoutes=[...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>https:\/\/beingrazuahmed\.github\.io\/([^<]*)<\/loc>/g)]
  .map(m=>m[1]).filter(p=>!p.includes('?'));
const profiles=[['phone',390,844],['tablet',768,1024],['notebook',1280,720],['desktop',1440,900]];
const resultPath=process.env.PHASE211_REPORT;
const normalize=t=>t.replace(/\s+/g,' ').trim();
async function go(p,route){
 const response=await p.goto(home+route,{waitUntil:'load'});
 assert.equal(response.status(),200,route);
 await p.waitForFunction(()=>!!document.querySelector('main')&&document.querySelector('main').innerText.trim().length>20);
}
async function visual(p,route){
 await go(p,route);
 const m=await p.evaluate(()=>({
   overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),
   mainHeadings:[...document.querySelectorAll('main h1')].filter(h=>h.getBoundingClientRect().height>0&&getComputedStyle(h).visibility!=='hidden').length,
   headingLocations:[...document.querySelectorAll('main h1')].filter(h=>h.getBoundingClientRect().height>0&&getComputedStyle(h).visibility!=='hidden').map(h=>({parentTag:h.parentElement.tagName,parentClass:h.parentElement.className,sectionClass:h.closest('section')?.className||'',articleClass:h.closest('article')?.className||''})),
 }));
 assert(m.overflow<=2,route+' overflows by '+m.overflow);
 if(route==='ask-razu.html')assert(m.mainHeadings<=1,route);
 else if(/^network-.+\.html$/.test(route))assert(m.mainHeadings>=1&&m.mainHeadings<=2,route);
 else assert.equal(m.mainHeadings,1,route);
 return m;
}
async function tasks(p){
 const tasks=[];
 await go(p,'');
 assert.equal(normalize(await p.locator('#homeHero h1').textContent()),'Md. Razu Ahmed');
 await p.locator('main').getByRole('link',{name:'View CV',exact:true}).click();
 await p.waitForURL(home+'cv.html');
 assert(await p.locator('main h1').isVisible());
 tasks.push(['find-cv',1]);

 await go(p,'');
 await p.locator('main').getByRole('link',{name:'Collaborate',exact:true}).click();
 await p.waitForURL(home+'contact.html');
 await p.getByRole('link',{name:/^Scholarly profiles/}).first().click();
 const scholarly=p.locator('#academic-profiles');
 assert(await scholarly.locator('a[href="https://orcid.org/0009-0001-8646-1881"]').isVisible());
 tasks.push(['reach-scholarly-contact',2]);

 await go(p,'publications.html');
 const dataset=p.locator('#output-pust-cafeteria-dataset');
 await p.locator('main').getByRole('link',{name:'Published Dataset',exact:true}).first().click();
 assert.equal(await dataset.locator('a[href="https://doi.org/10.17632/fn6yhzjz83.2"]').count(),1);
 tasks.push(['find-exact-dataset-doi',1]);

 await go(p,'network.html');
 const nav=p.locator('.network-chapter-nav[data-context-ready=true]');
 await nav.waitFor();
 const nums=await nav.locator('small').evaluateAll(s=>s.map(n=>{
   const r=document.createRange();r.selectNodeContents(n);
   return [n.textContent,r.getClientRects().length];
 }));
 assert.deepEqual(nums,[['01',1],['02',1],['03',1],['04',1],['05',1]]);
 const guidance=nav.getByRole('link',{name:/Guidance/});
 await guidance.click();
 const mentor=p.locator('.network-primary-supervisor');
 assert(await mentor.locator('a[href^="network-shamim-reza.html"]').count()>0);
 tasks.push(['locate-primary-mentor-profile',1]);

 await go(p,'resources.html');
 const shortcut=p.locator('main [data-research-hub-shortcut]');
 assert.equal(await shortcut.count(),1);
 const placement=await shortcut.evaluate(a=>({top:a.getBoundingClientRect().top,bottom:a.getBoundingClientRect().bottom,
  viewport:innerHeight,fallbackTop:document.querySelector('aside[aria-label="Research Data Hub"]').getBoundingClientRect().top}));
 assert(placement.top>=0&&placement.bottom<placement.viewport,'research hub shortcut not visible in first screen');
 assert(placement.fallbackTop>placement.viewport,'expected the original long-page entry to remain available');
 await shortcut.click();
 await p.waitForURL(home+'research-catalogue.html');
 await p.getByRole('link',{name:'Open the Public Research Finder'}).click();
 await p.waitForURL(home+'research-discovery.html');
 await p.getByRole('button',{name:'Cafeteria dataset',exact:true}).click();
 assert.equal(await p.locator('[data-discovery-id="mra:cafeteria-dataset-v2"]:visible').count(),1);
 tasks.push(['find-cafeteria-data-from-resources',3]);
 return tasks;
}
(async()=>{
 const b=await chromium.launch();
 try{
  const results=await Promise.all(profiles.map(async([id,width,height])=>{
   const context=await b.newContext({viewport:{width,height},reducedMotion:'reduce'});
   await context.route('**/*',r=>r.request().url().startsWith(home)?r.continue():r.abort());
   const p=await context.newPage();
   let tested=0, noH1=0, multiH1=0, maxOverflow=0;
   const headingFindings=[];
   for(const f of staticRoutes){
    const m=await visual(p,f);tested++;maxOverflow=Math.max(maxOverflow,m.overflow);
    noH1+=Number(!m.mainHeadings);multiH1+=Number(m.mainHeadings>1);
    if(m.mainHeadings!==1)headingFindings.push({route:f||'/',count:m.mainHeadings,locations:m.headingLocations});
   }
   console.log('Phase 21.1 heading diagnostics: '+JSON.stringify({profile:id,findings:headingFindings}));
   const checks=await tasks(p);
   await context.close();
   console.log(`Phase 21.1: ${id}, ${tested} page layouts, ${checks.length} visitor tasks, ${maxOverflow}px maximum document overflow.`);
   return {id,width,height,tested,noH1,multiH1,maxOverflow,headingFindings,taskActions:Object.fromEntries(checks)};
  }));
  if(resultPath)fs.writeFileSync(resultPath,JSON.stringify({scope:'Local Chromium lab, static sitemap routes and scripted visitor tasks; not field user testing.',profiles:results},null,2)+'\n');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
