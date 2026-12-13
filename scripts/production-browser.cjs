#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {verifySearchAskLinks}=require('./check-search-ask-links.cjs');
const root=path.resolve(__dirname,'..'),base=process.env.PORTFOLIO_TEST_ORIGIN||'http://127.0.0.1:8765/',canonical='https://beingrazuahmed.github.io/';
// Serve the test helper from a virtual same-origin URL; do not relax page CSP.
const axeUrl=new URL('/__portfolio-test-only__/axe.min.js',base).href;
const axePath=require.resolve('axe-core/axe.min.js');
const output=path.join(root,'quality-artifacts');fs.mkdirSync(output,{recursive:true});
const report={checkedAt:new Date().toISOString(),scope:'Chromium against checked-out static site; third-party requests excluded from browser tests',pages:[],links:[],interactions:[],errors:[],advisories:[]};
const publicRoutes=[...fs.readFileSync(path.join(root,'sitemap.xml'),'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1].replace(/&amp;/g,'&')).filter(x=>x.startsWith(canonical)).map(x=>x.slice(canonical.length));
const routes=[...new Set([...publicRoutes,...fs.readdirSync(root).filter(x=>x.endsWith('.html')&&x!=='index.html'),'bazarbondhu-ai/'])];
const screens=[
 {name:'desktop',width:1440,height:900,touch:false},
 {name:'laptop',width:1366,height:768,touch:false},
 {name:'compact-notebook',width:1280,height:720,touch:false},
 {name:'tablet-landscape',width:1024,height:768,touch:true},
 {name:'tablet-portrait',width:768,height:1024,touch:true},
 {name:'mobile',width:390,height:844,touch:true}
];
report.viewports=screens;
const core=['','publications.html','network.html','experience.html','dashboard-live.html','cv.html','search.html','ask-razu.html','projects.html','bazarbondhu-ai/'];
const isLocal=u=>u.origin===new URL(base).origin||u.origin===new URL(canonical).origin;
function fileFor(u){let p=decodeURIComponent(u.pathname).replace(/^\/+/,'');if(!p||p.endsWith('/'))p+='index.html';const f=path.resolve(root,p);return f.startsWith(root+path.sep)?f:null;}
async function main(){
 const browser=await chromium.launch({headless:true});
 try{
  const observedByViewport=new Map(),verifiedAskLinksByViewport=new Map();
  for(const screen of screens){
   const observed=new Map();observedByViewport.set(screen.name,observed);
   const context=await browser.newContext({viewport:{width:screen.width,height:screen.height},deviceScaleFactor:1,hasTouch:screen.touch,isMobile:screen.touch,reducedMotion:'reduce'});
   await context.route('**/*',route=>{try{const u=new URL(route.request().url());if(!isLocal(u)&&/^https?:/.test(u.protocol))return route.abort();}catch{}return route.continue();});
   await context.route(axeUrl,route=>route.fulfill({path:axePath,contentType:'application/javascript'}));
   const page=await context.newPage();
   let faults=[],failed=[];page.on('pageerror',e=>faults.push(e.message));page.on('response',r=>{try{if(isLocal(new URL(r.url()))&&r.status()>=400)failed.push({url:r.url(),status:r.status()});}catch{}});
   for(const route of routes){
    faults=[];failed=[];
    try{
     const response=await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded',timeout:25000});
     await page.waitForFunction(()=>!document.querySelector('link[data-mra-full-css][data-mra-href]')||window.__MRA_FULL_STYLES_READY__===true,null,{timeout:20000});
     // This section is mounted by a deliberately low-priority script.
     if(route==='dashboard-live.html') await page.locator('#annual-academic-report').waitFor({state:'attached',timeout:12000});
     await page.waitForTimeout(120);
     const info=await page.evaluate(()=>({title:document.title,main:!!document.querySelector('main'),body:document.body.innerText.length,viewport:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,ids:[...document.querySelectorAll('[id]')].map(x=>x.id),anchors:[...document.querySelectorAll('a[href]')].map(x=>x.href),images:[...document.images].filter(x=>x.complete&&x.naturalWidth===0&&x.src.startsWith(location.origin)).map(x=>x.src)}));
     const status=response?.status(),duplicateIds=[...new Set(info.ids.filter((id,i)=>info.ids.indexOf(id)!==i))],overflow=Math.max(0,info.scroll-info.viewport);
     const record={route,viewport:screen.name,width:screen.width,height:screen.height,touch:screen.touch,status,title:info.title,overflow,duplicateIds,pageErrors:[...faults],failedRequests:[...failed],brokenLoadedImages:info.images};
     report.pages.push(record);
     if(route!=='404.html'&&(!(status>=200&&status<400)||!info.title||!info.body))report.errors.push(screen.name+': unusable route '+route);
     if(faults.length)report.errors.push(screen.name+': script exception on '+route+': '+faults.join('; '));
     if(overflow>8)report.advisories.push(screen.name+': horizontal document overflow '+overflow+'px on '+route);
     if(duplicateIds.length)report.advisories.push(screen.name+': duplicate IDs on '+route+': '+duplicateIds.join(', '));
     if(failed.length||info.images.length)report.advisories.push(screen.name+': local resource failures on '+route);
     observed.set(new URL(page.url()).pathname+new URL(page.url()).search,{ids:new Set(info.ids),anchors:info.anchors});
     if(core.includes(route)){
      const name=(route||'home').replace(/[^a-z0-9]+/gi,'-');
      await page.screenshot({path:path.join(output,screen.name+'-'+name+'.png'),fullPage:false,timeout:12000});
      await page.addScriptTag({url:axeUrl});
      const axe=await page.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary})).slice(0,12)}));});
      record.accessibility=axe;
      if(axe.length)report.advisories.push(screen.name+': '+axe.length+' accessibility rule violations on '+route);
     }
    }catch(e){report.errors.push(screen.name+': route '+route+': '+e.message);}
   }
   const test=async(name,fn)=>{try{await fn();report.interactions.push({viewport:screen.name,name,passed:true});}catch(e){report.interactions.push({viewport:screen.name,name,passed:false,detail:e.message});report.errors.push(screen.name+': '+name+': '+e.message);}};
   const go=async(route,selector)=>{await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});await page.locator(selector).waitFor({state:'attached',timeout:12000});};
   await test('Route-specific learning asset delivery',async()=>{
    await go('','#homeHero');
    assert.equal(await page.locator('script[src*="knowledge-hub.js"],script[src*="knowledge-project-library.js"],link[href*="knowledge-hub.css"]').count(),0);
    assert.equal(await page.evaluate(()=>typeof window.MRA_KNOWLEDGE),'undefined');
    await go('resources.html','#resource-latest-notes');
    assert.equal(await page.evaluate(()=>typeof window.MRA_KNOWLEDGE?.preview),'function');
    assert(await page.locator('#resource-latest-notes a[href="notes.html"]').count());
   });
   await test('Responsive primary navigation',async()=>{
    await go('','#primaryNav');const menu=page.locator('#menuBtn'),panel=page.locator('#mobilePanel');
    if(screen.width<=1080){
     assert(await menu.isVisible(),'Expected compact navigation button');
     if(screen.touch)await menu.tap();else await menu.click();
     assert.equal(await menu.getAttribute('aria-expanded'),'true');
     assert(await panel.isVisible(),'Expected visible navigation panel');
     const link=panel.locator('a[href="publications.html"]').first();
     if(screen.touch)await link.tap();else await link.click();
    }else{
     const nav=page.locator('#primaryNav');assert(await nav.isVisible(),'Expected full navigation');
     await nav.locator('a[href="publications.html"]').first().click();
    }
    await page.waitForURL('**/publications.html');await page.locator('#primaryNav a[aria-current="page"]').waitFor({state:'attached'});
   });
   await test('Homepage identity, published evidence, comparison and navigation',async()=>{
    await go('','#rh-compare');
    await page.locator('#collection-selected-works').waitFor({state:'attached',timeout:12000});
    const hero=page.locator('#homeHero');
    const clipped=await hero.locator('h1,.rh-roles li,.rh-actions a').evaluateAll(elements=>elements.filter(el=>{
      const r=el.getBoundingClientRect();
      return r.width<1||r.height<1||r.left < -1||r.right>document.documentElement.clientWidth+1||el.scrollWidth>el.clientWidth+2;
    }).map(el=>el.textContent.trim()));
    assert.deepEqual(clipped,[],'Home identity must be readable inside the viewport');
    if(screen.width<=1080){
      const controls=await page.locator('#site-header .nav-actions').evaluate(nav=>
        [...nav.children].map(el=>el.getBoundingClientRect()).filter(r=>r.width)
          .map(r=>[r.left,r.right,r.bottom]));
      const top=await hero.evaluate(el=>el.getBoundingClientRect().top);
      assert(controls.every(([left,right,bottom],i)=>left>=0&&right<=screen.width+1&&bottom<=top+1&&
        (!i||left>=controls[i-1][1]-1)),'Compact controls must fit above the introduction');
      assert(await page.locator('#site-header #floatingAskLaunch').isVisible());
      const size=page.locator('#site-header #textSizeTrigger');
      await size.click();
      assert(await page.locator('#textSizePanel').isVisible());
      await page.keyboard.press('Escape');
      assert(await page.locator('#textSizePanel').isHidden());
    }
    assert.match(await page.locator('.feature-work-card').first().innerText(),/Engineering Reports · 2026/);
    assert.deepEqual(await hero.locator('.rh-roles li').allTextContents(),
      ['Statistician','Data Scientist','Researcher','Peer Reviewer','Mentor']);
    for (const href of ['profile.html','cv.html','contact.html']) {
      assert(await hero.locator('a[href="'+href+'"]').isVisible(),href);
    }
    assert(await page.locator('.rh-news a[href="latest-activity.html"]').isVisible());
    assert.equal(await page.locator('#rh-feed-list>li').count(),3);
    const current=await page.evaluate(()=>window.MRA_V2.impactMetrics.find(m=>m.label==='Research Interest Score'));
    assert.equal(await page.locator('.rh-score-link strong').textContent(),String(current.value));
    assert.equal(await page.locator('.rh-score-link small').textContent(),current.date);
    const csv=fs.readFileSync(path.join(root,'scientific-figures/dengue-wmape.csv'),'utf8').trim().split(/\r?\n/).slice(1);
    const [baseline,...others]=csv.map(line=>line.split(',')[1]);
    assert.equal(await page.locator('.rh-series strong').first().textContent(),baseline+'%');
    for(const error of others){
      await page.locator('#rh-compare').selectOption(error);
      assert.equal(await page.locator('#rh-score').textContent(),error+'%');
      assert((await page.locator('#rh-result').textContent()).includes((Number(error)-Number(baseline)).toFixed(2)+' percentage points'));
    }
    for (const id of ['rh-under-review','rh-methods','rh-survey','research-collaborators']) {
      const summary=page.locator('#'+id+'>summary');
      await summary.press('Enter');
      assert(await summary.evaluate(s=>s.parentElement.open),id);
      await summary.press('Enter');
    }
    assert.equal(await page.locator('#homeHero a.impact-chip').count(),4);
    assert.equal(await page.locator('main h1').count(),1);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
   });
   await test('Homepage selected published works includes the AI employment article',async()=>{
    await go('','.selected-works-grid');
    const cards=page.locator('.selected-works-grid .feature-work-card');
    const actual=await cards.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')));
    assert.deepEqual(actual,['fastica','ckd','dib','dengue-forecast','ai-employment'].map(id=>'publications.html?status=published#output-'+id));
    const article=cards.filter({has:page.locator('h3').filter({hasText:'Perceptions of Artificial Intelligence and Its Implications for Employment in Bangladesh'})});
    assert.equal(await article.count(),1);
    assert(await article.isVisible());
    assert.match(await article.innerText(),/International Journal of Statistical Sciences/);
    const canonical=await page.evaluate(()=>window.MRA_V2.outputs.find(o=>o.id==='ai-employment'));
    assert.equal(canonical.bucket,'published');
    assert.equal(canonical.doi,'https://doi.org/10.3329/ijss.v26i2.95596');
   });
   await test('Optimized homepage image delivery',async()=>{await go('','#homeHero');const img=page.locator('img.hero-portrait');assert.match(await img.getAttribute('src'),/razu-portrait-640\.webp$/);await img.evaluate(i=>i.decode());assert(await img.evaluate(i=>i.naturalWidth>0));const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/optimized/manifest.json'),'utf8'));assert.equal(manifest.length,2);for(const r of manifest){assert(r.optimizedBytes<r.originalBytes);assert.equal(fs.statSync(path.join(root,r.derivative)).size,r.optimizedBytes);assert.equal(fs.statSync(path.join(root,r.original)).size,r.originalBytes);}const fig=page.locator('.field-survey-workflow img');await fig.waitFor({state:'attached'});assert.equal(await fig.count(),1);assert.match(await fig.getAttribute('src'),/ai-employment-workflow-1000\.webp/);assert.equal(await fig.evaluate(i=>getComputedStyle(i).backgroundColor),'rgb(255, 255, 255)');assert.match(await fig.getAttribute('loading'),/lazy/);assert.match(await fig.locator('..').getAttribute('href'),/ai-job-market-field-survey-workflow\.png/);});
   await test('Collaboration default, filter and reset',async()=>{await go('network.html','#ci-profile-directory');const expectedProfiles=await page.evaluate(()=>window.MRA_V2.people.filter(p=>p.id!=='rezwan-babu'&&String(p.name||'').trim().toLowerCase()!=='rezwan babu').length);assert(expectedProfiles>0);assert.equal(await page.locator('.network-person-card').count(),expectedProfiles);assert.equal(await page.locator('.ci-disclosure').getAttribute('open'),null);assert(await page.locator('#ci-profile-directory').evaluate(el=>!!(el.compareDocumentPosition(document.getElementById('collaboration-intelligence'))&Node.DOCUMENT_POSITION_FOLLOWING)));await page.locator('.ci-disclosure > summary').click();await page.locator('#ciDetail h3').waitFor({state:'visible'});assert.match(await page.locator('#ciDetail').innerText(),/Shamim Reza/);await page.locator('#ciCategory').selectOption('published');await page.locator('.ci-secondary:has(#ciMatrix) > summary').click();assert.match(await page.locator('#ciMatrix').innerText(),/AI & employment/);await page.locator('#ciReset').click();assert.match(await page.locator('#ciDetail').innerText(),/Shamim Reza/);});
   await test('Direct collaborator selection',async()=>{await go('network.html?person=md-feroz-ali','#ciDetail');await page.locator('#ciDetail h3').waitFor({state:'visible'});assert.match(await page.locator('#ciDetail').innerText(),/Feroz Ali/);});
   await test('Peer review counts, journal certificates and current evidence',async()=>{
    await go('','#rh-certificate');
    const picker=page.locator('#rh-certificate');
    const journals=await page.evaluate(()=>window.MRA_V2.service.map(j=>[j.id,j.reviews,j.evidencePdf,j.evidenceAsset,j.evidenceHref]));
    const total=journals.reduce((n,j)=>n+j[1],0);
    assert.equal(total,64);
    assert.equal(journals.find(j=>j[0]==='eaai')[1],10);
    assert.equal(await page.locator('#rh-review-total').textContent(),'64 peer reviews across 5 journals');
    assert.equal(await page.locator('#homeHero a[href="#peer-review-record"] strong').textContent(),'64');
    assert.equal(await page.locator('#rh-roles li').count(),4);
    assert.equal(await page.locator('.rh-principles h3').count(),3);
    assert.equal(await picker.inputValue(),'eaai');
    assert.equal(await picker.locator('option').count(),4);
    await picker.scrollIntoViewIfNeeded();
    for(const [id,,pdf,asset,gallery] of journals.filter(j=>j[2])){
      await picker.selectOption(id);
      assert.equal(await page.locator('#rh-proof-pdf').getAttribute('href'),pdf);
      assert.equal(await page.locator('#rh-proof-gallery').getAttribute('href'),gallery);
      const img=page.locator('#rh-proof-image img');
      assert.equal(await img.getAttribute('src'),asset);
      await img.evaluate(i=>i.decode());
      assert(await img.evaluate(i=>i.naturalWidth>0));
    }
    await picker.selectOption('eaai');
    await page.locator('#peer-review-record').screenshot({path:path.join(output,screen.name+'-service.png')});
    await go('profile.html','.ra-reviews a[href="gallery.html#eaai-reviewing-certificate-2026"]');
    assert.equal(await page.locator('[data-count="reviews"]').textContent(),'64');
    await go('latest-activity.html','#activityTimeline .editorial-certificate');
    assert.match(await page.locator('#activityTimeline .editorial-milestone-feature').innerText(),/64 peer reviews/);
    await go('experience.html','#reviewer-eaai');
    assert.match(await page.locator('#reviewer-eaai').innerText(),/10 completed reviews/);
    await go('gallery.html','#eaai-reviewing-certificate-2026');
    const credential=page.locator('#eaai-reviewing-certificate-2026');
    assert.match(await credential.innerText(),/ten completed manuscript reviews/);
    assert(await credential.locator('a[href*="eaai-reviewing-certificate-2026.pdf"]').count());
   });
   await test('Publisher filter and CSV download',async()=>{await go('experience.html','#ssiPublisher');await page.locator('#ssiPublisher').selectOption('Elsevier');assert.match(await page.locator('#ssiCount').innerText(),/39 completed reviews/);const [download]=await Promise.all([page.waitForEvent('download',{predicate:d=>d.suggestedFilename()==='razu-peer-review-journal-summary.csv',timeout:12000}),page.locator('#ssiExport').click()]);assert.equal(await download.failure(),null);});
   await test('Annual report filter and download manifest',async()=>{await go('dashboard-live.html','#arFilter');await page.locator('#arFilter').selectOption('2');assert.equal(await page.locator('[data-ar-group]:visible').count(),1);await page.locator('#arFiles a').first().waitFor({timeout:12000});assert.equal(await page.locator('#arFiles a').count(),3);});
   await test('Official Scilit artwork decodes on publication and contact links',async()=>{
    const official='/assets/academic/logos/contact/scilit-official-icon.ico';
    const verify=async(locator,expectedPathPrefix)=>{
      const result=await locator.evaluate(async img=>{
        img.loading='eager';
        await img.decode();
        const url=new URL(img.currentSrc||img.src),link=new URL(img.closest('a').href);
        const rect=img.getBoundingClientRect();
        return {source:url.pathname,local:url.origin===location.origin,width:img.naturalWidth,height:img.naturalHeight,visible:rect.width>0&&rect.height>0,host:link.hostname,link:link.pathname};
      });
      assert.equal(result.source,official,'Legacy or unexpected Scilit artwork');
      assert(result.local,'Scilit artwork must remain local');
      assert.equal(result.width,32);assert.equal(result.height,32);
      assert(result.visible,'Scilit artwork is not visible');
      assert.equal(result.host,'www.scilit.com');
      assert(result.link.startsWith(expectedPathPrefix),'Unexpected Scilit link destination');
    };
    await go('publications.html','#output-fastica .publication-brand-link.is-scilit img');
    const images=page.locator('.publication-brand-link.is-scilit img');
    assert.equal(await images.count(),5,'Current five article-specific Scilit links');
    for(const img of await images.all())await verify(img,'/publications/');
    await go('contact.html','.contact-brand-scilit img');
    const profile=page.locator('.contact-brand-scilit img');
    assert.equal(await profile.count(),1);
    await verify(profile,'/scholars/');
   });
   await test('AI employment Semantic Scholar evidence link on publication and related research surfaces',async()=>{
    const href='https://www.semanticscholar.org/paper/Perceptions-of-Artificial-Intelligence-and-Its-for-Ahmed-Rakib/33b2e1b5c6121ddfce5a3bfd9a033ef723f2a27d';
    await go('publications.html','#output-ai-employment');
    const article=page.locator('#output-ai-employment a[href="'+href+'"]');
    assert.equal(await article.count(),1);
    assert(await article.isVisible());
    for(const route of ['academic.html','projects.html','conferences.html']){
      await go(route,'a[href="'+href+'"]:visible >> nth=0');
      const links=page.locator('a[href="'+href+'"]:visible');
      assert(await links.count()>0,route+' must expose a visible canonical Semantic Scholar article link');
      for(const link of await links.all()){
        assert.equal(await link.getAttribute('href'),href,route+' exact supplied destination');
        assert.equal(await link.getAttribute('target'),'_blank',route+' external article action');
        assert.match(await link.getAttribute('rel')||'',/\bnoopener\b/,route+' safe external navigation');
      }
    }
   });
   await test('Current portfolio date agrees across rendered surfaces',async()=>{
    let canonicalDate;
    for(const route of ['index.html','profile.html','conferences.html','dashboard-live.html','academic.html']){
      await go(route,'#site-footer footer p.tiny');
      const date=await page.evaluate(()=>window.MRA_V2.lastUpdated);
      assert.match(date,/^\d{1,2} [A-Za-z]+ 20\d{2}$/);
      canonicalDate??=date;
      assert.equal(date,canonicalDate,route+' canonical date');
      // Select the date paragraph only, not the copyright div sharing its class.
      const footer=page.locator('#site-footer footer p.tiny').filter({hasText:'Last updated'});
      await footer.waitFor({state:'visible',timeout:12000});
      assert.equal(await footer.count(),1,route+' unique date paragraph');
      const footerDate=await footer.textContent();
      assert(footerDate.replace(/\s+/g,' ').trim().endsWith('Last updated '+canonicalDate),route+' footer date: '+footerDate);
    }
    await go('cv.html','#cvUpdateDate');
    await page.waitForFunction(()=>window.MRA_V2?.lastUpdated && document.getElementById('cvUpdateDate')?.textContent.trim()===window.MRA_V2.lastUpdated,null,{timeout:12000});
    assert.equal(await page.evaluate(()=>window.MRA_V2.lastUpdated),canonicalDate,'CV canonical date');
    assert.equal((await page.locator('#cvUpdateDate').textContent()).trim(),canonicalDate,'CV visible date');
   });
   await test('Current conference counts agree across visitor surfaces',async()=>{
    await go('index.html','#homeHero');
    const chip=page.locator('#homeHero .impact-chip').filter({hasText:'Conference Contributions'});
    assert.equal(await chip.locator('strong').innerText(),'10');
    await page.getByText('Personal conference presentations',{exact:true}).waitFor({state:'visible'});
    assert.equal(await page.getByText('Conference contributions (incl. accepted abstracts)',{exact:true}).count(),0);
    await go('academic.html','#academic-conferences');
    const stats=await page.locator('.academic-conference-metrics>div strong').allTextContents();
    assert.deepEqual(stats,['4','10','3','1']);
    assert.match(await page.locator('.academic-conference-list>article').first().innerText(),/ICPS 2026/);
    await go('dashboard-live.html','#page-content');
    const dashboard=page.locator('article.card').filter({has:page.getByRole('heading',{name:'Conference record',exact:true})});
    await dashboard.waitFor();
    assert.match(await dashboard.innerText(),/10 contributions \(8 prior \+ 2 completed co-authored oral contributions\) · 3 presentations/);
    await go('cv.html','#cvResearchRecord');
    assert.match(await page.locator('#cvResearchRecord').innerText(),/10 conference contributions \(8 prior \+ 2 completed co-authored oral contributions\)/);
    await go('ask-razu.html','#askInput');
    await page.locator('#askInput').fill('How many conference contributions?');
    await page.locator('#askForm').evaluate(f=>f.requestSubmit());
    assert.match(await page.locator('#askAnswer').innerText(),/10 conference contributions/);
   });
   await test('Unified conference record order with ICPS first',async()=>{
    await go('conferences.html','#conference-upcoming-icps-2026');
    const records=await page.locator('.conference-groups-professional .conference-group-card').evaluateAll(cards=>cards.map(card=>({id:card.id,number:card.querySelector(':scope>.conference-record-number')?.textContent.trim()})));
    assert.deepEqual(records,[
      {id:'conference-upcoming-icps-2026',number:'01'},
      {id:'efast-2026',number:'02'},
      {id:'icasds-2025',number:'03'},
      {id:'icrast-2025',number:'04'}
    ]);
    assert.equal(await page.locator('#conference-upcoming-icps-2026 .conference-submission-abstract').count(),2);
    assert.match(await page.locator('#conference-upcoming-icps-2026 .conference-submission-abstracts-heading').innerText(),/2 completed oral contributions/);
    assert.equal(await page.locator('#conference-upcoming-icps-2026 .conference-list-citation').count(),2);
    assert.deepEqual(await page.locator('#conference-upcoming-icps-2026 .citation-style-label').allTextContents(),['APA','IEEE','APA','IEEE']);
    assert.equal(await page.locator('#conference-upcoming-icps-2026 .conference-list-citation a[download]').count(),0);
    assert.equal(await page.locator('#conference-upcoming-icps-2026 a').filter({hasText:'Read published abstract'}).count(),0);
    assert.equal(await page.locator('#conference-upcoming-icps-2026 a').filter({hasText:'Proceedings (PDF)'}).count(),2);
    assert.equal(await page.locator('.conference-upcoming-section').count(),0);
    assert.equal(await page.locator('#icps-2026-submission-238').count(),1);
    assert.match(await page.locator('#icps-2026-submission').innerText(),/Oral Presentation Completed/);
    assert.match(await page.locator('#icps-2026-submission-454').innerText(),/Oral Presentation Completed/);
    for(const id of ['icps-2026-submission','icps-2026-submission-454']){
      const record=page.locator('#'+id);
      assert.match(await record.locator('.conference-submission-chips').innerText(),/Second Author/);
      assert.match(await record.locator('.icps-deck-caption').innerText(),/Presentation completed/);
      assert.doesNotMatch(await record.innerText(),/delivery not verified|not yet presented/);
    }
    assert.equal(await page.locator('#conference-overview .conference-group-card').count(),4);
    const stats=await page.locator('.conference-profile-stats article').evaluateAll(cards=>cards.map(c=>({label:c.querySelector('span').textContent.trim(),value:c.querySelector('strong').textContent.trim(),detail:c.querySelector('small').textContent.trim()})));
    assert.deepEqual(stats.map(({label,value})=>({label,value})),[
      {label:'Conference events',value:'4'},
      {label:'Contributions',value:'10'},
      {label:'Presented works',value:'3'},
      {label:'Conference award',value:'1'}
    ]);
    assert.equal(stats[0].detail,'Documented conference participation');
    assert.equal(stats[1].detail,'8 prior · 2 completed co-authored oral contributions');
    assert.match(stats[2].detail,/Completed/);
    const overlap=await page.locator('#conference-upcoming-icps-2026').evaluate(card=>{
      const n=card.querySelector(':scope>.conference-record-number').getBoundingClientRect();
      const others=[...card.querySelectorAll('.conference-group-identity img,.conference-group-identity h3')];
      return others.some(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&n.left<r.right-1&&n.right>r.left+1&&n.top<r.bottom-1&&n.bottom>r.top+1;});
    });
    assert(!overlap,'ICPS record number must not overlap logos, title or status');
   });
   await test('Conference source libraries contain only additional evidence',async()=>{
    await go('conferences.html','#conference-overview');
    for(const [id,showcase,count] of [['efast-2026','.efast-presentation-showcase',4],['icasds-2025','.icasds-poster-showcase',4],['icrast-2025','.icrast-presentation-showcase',3]]){
      const result=await page.locator('#'+id).evaluate((card,selector)=>{
        const path=u=>new URL(u,location.href).pathname;
        const featured=new Set([...card.querySelectorAll(selector+' a[href],'+selector+' object[data]')].map(a=>path(a.getAttribute('href')||a.getAttribute('data'))));
        const sources=[...card.querySelectorAll('.conference-source-grid .conference-source-card')];
        return {count:sources.length,duplicates:sources.flatMap(c=>[...c.querySelectorAll('a[href]')].map(a=>path(a.getAttribute('href')))).filter(p=>featured.has(p))};
      },showcase);
      assert.equal(result.count,count,id);
      assert.deepEqual(result.duplicates,[],id+' source library duplicates');
    }
   });
   await test('Official conference theme parity and provenance',async()=>{
    await go('conferences.html','#icasds-2025');
    const theme=page.locator('#icasds-2025 .conference-group-identity .conference-group-theme');
    assert.equal(await theme.count(),1);
    assert.equal((await theme.innerText()).trim(),'Data-driven Solutions: Unlocking New Possibilities');
    assert(await theme.isVisible());
    assert.equal(await page.locator('#efast-2026 .conference-group-theme, #icrast-2025 .conference-group-theme').count(),0);
    assert.match(await page.locator('#conference-upcoming-icps-2026 .conference-group-identity').innerText(),/Fundamental Insights to Global Impact/);
    const record=await page.evaluate(()=>window.PORTFOLIO_DATA.conferences.find(g=>g.id==='icasds-2025'));
    assert.equal(record.themeSource,'https://icasds2025.isrt.ac.bd/');
    assert.equal(record.theme,(await theme.innerText()).trim());
   });
   await test('EFAST conference header identity and action layout',async()=>{
    await go('conferences.html','#efast-2026');
    const card=page.locator('#efast-2026');
    const header=card.locator('.conference-group-head');
    assert.equal(await header.locator('.conference-group-identity>img').count(),3);
    assert.equal(await header.locator('.conference-group-actions>a').count(),4);
    const m=await header.evaluate(el=>{
      const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};
      const identity=el.querySelector('.conference-group-identity');
      return {header:rect(el),identity:rect(identity),title:rect(identity.querySelector('h3')),
        logos:[...identity.querySelectorAll(':scope>img')].map(rect),
        actions:rect(el.querySelector('.conference-group-actions')),
        links:[...el.querySelectorAll('.conference-group-actions>a')].map(rect)};
    });
    assert(m.logos.every(x=>Math.abs(x.y-m.logos[0].y)<2),'EFAST logos must share one row');
    assert(m.actions.y>=m.identity.bottom-1,'Action row must follow identity');
    assert(m.links.every(x=>x.x>=m.header.x-1&&x.right<=m.header.right+1),'Action buttons must fit header');
    if(screen.width>760){
      assert(m.title.x>=m.logos[2].right-1,'Desktop title must follow logos');
      assert(m.title.w>=m.identity.w*.46,'Title width is unnecessarily restricted');
    }else{
      assert(m.title.y>=m.logos[0].bottom-1,'Mobile title must follow logo row');
      assert(m.title.w>=m.identity.w*.9,'Mobile title must use full width');
    }
   });
   await test('ICPS presentation cards match responsive conference layout',async()=>{
    await go('conferences.html','#conference-upcoming-icps-2026');
    const group=page.locator('#conference-upcoming-icps-2026');
    const cards=group.locator('.conference-submission-abstracts > .conference-submission-abstract');
    assert.equal(await cards.count(),2);
    const boxes=await cards.evaluateAll(nodes=>nodes.map(el=>{
      const b=el.getBoundingClientRect(), f=el.querySelector('.icps-deck-frame').getBoundingClientRect();
      return {x:b.x,y:b.y,w:b.width,h:b.height,fx:f.x,fw:f.width,fy:f.y,fh:f.height};
    }));
    const [a,b]=boxes;
    if(screen.width>980){
      assert(Math.abs(a.y-b.y)<3&&Math.abs(a.w-b.w)<3,'Expected balanced desktop columns');
      assert(b.x>=a.x+a.w-1,'Desktop cards overlap');
      assert(Math.abs(a.fh-b.fh)<3,'Presentation previews have unequal heights');
    }else{
      assert(Math.abs(a.x-b.x)<3&&b.y>=a.y+a.h-1,'Expected stacked portable layout');
    }
    assert(boxes.every(b=>b.fx>=b.x-1&&b.fx+b.fw<=b.x+b.w+1),'PDF preview overflows its card');
    const records=await page.evaluate(()=>window.PORTFOLIO_DATA.upcomingConferenceSubmissions.filter(r=>r.event==='ICPS 2026').map(r=>({id:r.id,href:r.presentationHref})));
    assert.equal(records.length,2);
    for(const r of records){
      const card=page.locator('#'+r.id);
      assert.equal(await card.locator('.icps-deck-head a').getAttribute('href'),r.href);
      assert.equal(await card.locator('.icps-deck-fallback a').getAttribute('href'),r.href);
      assert.equal(await card.locator('object[type="application/pdf"]').getAttribute('data'),r.href+'#page=1&view=FitH');
      assert(await card.locator('.icps-deck-head a').isVisible());
    }
   });
   await test('Application package manifest and links',async()=>{await go('cv.html','#applicationFiles');await page.locator('#applicationFiles a').first().waitFor({timeout:12000});assert(await page.locator('#applicationFiles a[download]').count()>=15);});
   await test('Publication GitHub brand icons and repository links',async()=>{
    await go('publications.html','#citationPreview');
    for(const repository of ['fastica-audio-source-separation','ckd-risk-factors-stacking-ml']){
     const link=page.locator('a.publication-brand-link.is-github[href="https://github.com/beingrazuahmed/'+repository+'"]').first();
     await link.waitFor({state:'visible'});
     const img=link.locator('img[src="assets/academic/logos/contact/github.svg"]');
     assert.equal(await img.count(),1);
     assert.equal(await img.getAttribute('alt'),'');
     assert.match(await link.getAttribute('aria-label'),/GitHub/);
     await img.scrollIntoViewIfNeeded();
     await img.evaluate(async i=>{await i.decode();if(!i.naturalWidth)throw Error('GitHub icon did not load');});
    }
   });
   await test('Publication Intelligence stable mount, filters and CSV',async()=>{
    await go('dashboard-live.html','#publication-intelligence');
    const section=page.locator('#publication-intelligence');
    assert.equal(await section.count(),1);
    assert(await page.evaluate(()=>{const main=document.querySelector('main'),s=document.getElementById('publication-intelligence');return s.parentElement===main&&main.firstElementChild!==s&&main.firstElementChild.classList.contains('hero');}));
    const filter=section.locator('.pi-filter');
    await filter.selectOption('Q1');
    assert.equal(await section.locator('.pi-paper:visible').count(),2);
    await filter.selectOption('Q2');
    assert.equal(await section.locator('.pi-paper:visible').count(),1);
    await filter.selectOption('');
    const year=section.locator('.pi-year');
    assert(await year.locator('option').count()>=2);
    const [download]=await Promise.all([page.waitForEvent('download',{timeout:12000}),section.locator('.pi-export').click()]);
    assert.equal(download.suggestedFilename(),'publication-intelligence.csv');
    assert.equal(await download.failure(),null);
    await go('publications.html','#publication-intelligence');
    assert.equal(await page.locator('#publication-intelligence').count(),1);
    assert.equal(await page.locator('#publication-intelligence .pi-paper').count(),5);
   });
   await test('Citation export',async()=>{await go('publications.html','#citationPreview');await page.locator('#citationRecord').selectOption('dengue-forecast');assert.match(await page.locator('#citationPreview').inputValue(),/10\.1186\/s12889-026-30204-3/);const dl=page.waitForEvent('download');await page.locator('#citationDownload').click();assert((await dl).suggestedFilename().length>0);});
   await test('Latest Activity publication briefs and filters',async()=>{
    await go('latest-activity.html','#activityTimeline');
    const cards=page.locator('#activityTimeline .editorial-publication');
    assert.equal(await cards.count(),2);
    assert.match(await cards.nth(0).innerText(),/370 respondents/);
    assert.match(await cards.nth(1).innerText(),/12\.10%/);
    assert.equal(await cards.locator('img').count(),0);
    assert.equal(await cards.locator('a.editorial-source-link[href^="https://doi.org/"]').count(),2);
    await page.locator('[data-activity-filter="Publications"]').click();
    assert.equal(await page.locator('#activityTimeline .activity-entry:visible').count(),2);
    await page.locator('#activitySearch').fill('dengue');
    assert.equal(await page.locator('#activityTimeline .activity-entry:visible').count(),1);
    await page.locator('#activityReset').click();
    assert.equal(await page.locator('#activityTimeline .activity-entry:visible').count(),7);
    assert.equal(await page.locator('#academic-record-timeline').count(),1);
   });
   await test('Global search',async()=>{await go('search.html','#q');await page.locator('#q').fill('AI Navigator');assert.match(await page.locator('#results').innerText(),/AI Navigator/);await page.locator('#q').fill('zzzz-no-such-research-record');assert.match(await page.locator('#results').innerText(),/No matching public record/);});
   await test('Search shortcuts open Ask Razu responses',async()=>{verifiedAskLinksByViewport.set(screen.name,await verifySearchAskLinks(page,base));});
   await test('Ask Razu retrieval',async()=>{await go('ask-razu.html','#askInput');await page.locator('#askInput').fill('How many peer reviews?');await page.locator('#askForm').evaluate(f=>f.requestSubmit());assert.match(await page.locator('#askAnswer').innerText(),/64 completed invited reviews/);});
   await test('BazarBondhu sidebar containment',async()=>{
    await go('bazarbondhu-ai/','#income');
    const side=page.locator('.sidebar'),foot=side.locator('.side-foot');
    if(screen.width<=720){assert(!(await foot.isVisible()));return;}
    await foot.scrollIntoViewIfNeeded();
    const bounds=await side.evaluate(el=>{const a=el.getBoundingClientRect(),b=el.querySelector('.side-foot').getBoundingClientRect();return {top:a.top,bottom:a.bottom,footTop:b.top,footBottom:b.bottom,overflow:getComputedStyle(el).overflowY};});
    assert.equal(bounds.overflow,'auto');
    assert(bounds.footTop>=bounds.top-2&&bounds.footBottom<=bounds.bottom+2,JSON.stringify(bounds));
   });
   await test('BazarBondhu calculator',async()=>{await go('bazarbondhu-ai/','#income');assert(await page.locator('#budgetKpi').innerText());assert(await page.locator('#basketKpi').innerText());});
   await context.close();
  }
  const missing=new Map();
  for(const [viewport,observed] of observedByViewport)for(const [from,info] of observed)for(const value of info.anchors){try{const u=new URL(value);if(!isLocal(u)||!/^https?:/.test(u.protocol))continue;const f=fileFor(u);let reason='';if(!f||!fs.existsSync(f)||!fs.statSync(f).isFile())reason='missing file';else if(u.hash&&/\.html$/.test(f)){const key=u.pathname+u.search,target=observed.get(key)||(!u.search?observed.get(u.pathname):null);if(target&&!target.ids.has(decodeURIComponent(u.hash.slice(1)))&&!(from==='/search.html'&&!u.search&&verifiedAskLinksByViewport.get(viewport)?.has(u.pathname+u.hash)))reason='missing rendered anchor';}if(reason){const k=u.pathname+u.search+u.hash+'|'+reason;if(!missing.has(k))missing.set(k,{target:u.pathname+u.search+u.hash,reason,sources:[],viewports:[]});const r=missing.get(k);if(!r.sources.includes(from))r.sources.push(from);if(!r.viewports.includes(viewport))r.viewports.push(viewport);}}catch{}}
  report.links=[...missing.values()];if(report.links.length)report.advisories.push(report.links.length+' distinct rendered local-link targets require review');
 }finally{await browser.close();fs.writeFileSync(path.join(output,'browser-report.json'),JSON.stringify(report,null,2)+'\n');}
 console.log(JSON.stringify({linkDetails:report.links,advisoryDetails:report.advisories,accessibility:report.pages.filter(p=>p.accessibility?.length).map(p=>({route:p.route,viewport:p.viewport,rules:p.accessibility.map(a=>({id:a.id,nodes:a.nodes.map(n=>n.target)}))}))},null,2));
 console.log(JSON.stringify({byViewport:screens.map(s=>({name:s.name,width:s.width,height:s.height,touch:s.touch,routeVisits:report.pages.filter(p=>p.viewport===s.name).length,overflowFindings:report.pages.filter(p=>p.viewport===s.name&&p.overflow>8).length,accessibilityRuleFindings:report.pages.filter(p=>p.viewport===s.name).reduce((n,p)=>n+(p.accessibility?.length||0),0),interactions:report.interactions.filter(t=>t.viewport===s.name).length,passed:report.interactions.filter(t=>t.viewport===s.name&&t.passed).length})),routeVisits:report.pages.length,interactions:report.interactions.length,passed:report.interactions.filter(x=>x.passed).length,errors:report.errors,advisories:report.advisories.length,renderedLinkFindings:report.links.length,accessibilityRuleFindings:report.pages.reduce((n,x)=>n+(x.accessibility?.length||0),0)},null,2));
 // Require the repaired accessibility and rendered-link baseline to remain clean.
 if(report.errors.length||report.links.length||report.pages.some(p=>p.accessibility?.length))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});