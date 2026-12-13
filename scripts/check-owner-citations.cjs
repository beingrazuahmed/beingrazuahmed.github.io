#!/usr/bin/env node
/* Integration regression: visible author typography + publication citations.
   Runs in GitHub Actions with the jsdom development-only test dependency. */
'use strict';

const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {JSDOM}=require('jsdom');
const {createHash}=require('node:crypto');

function text(file){return fs.readFileSync(file,'utf8');}
function htmlFiles(){
  const pages=fs.readdirSync('.').filter(p=>p.endsWith('.html'));
  pages.push('bazarbondhu-ai/index.html');
  return pages.sort();
}

// Validate the actual route renderer, including the content-hashed optimized release.
const manifest=fs.existsSync('optimized-assets-manifest.json')?JSON.parse(text('optimized-assets-manifest.json')):null;
const rendererEntries=[...(manifest?.entries||[]),...(manifest?.networkRenderer?[manifest.networkRenderer]:[])].filter(e=>e.route&&e.source==='v2-app.js');
assert.equal(new Set(rendererEntries.map(e=>e.route)).size,rendererEntries.length,'Duplicate optimized renderer manifest routes');
function assertVersionedRenderer(file,markup=text(file),required=true){
  const scripts=[...markup.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map(m=>m[1]);
  const renderers=scripts.filter(src=>/(?:^|\/)v2-app(?:\.[\w-]+\.optimized)?\.js(?:\?|$)/.test(src));
  if(!required&&!renderers.length)return;
  assert.equal(renderers.length,1,file+' must load exactly one portfolio renderer');
  const entry=rendererEntries.find(e=>e.route===file);
  if(entry){
    assert.equal(renderers[0],entry.output+'?v='+entry.sha256.slice(0,12),file+' must load its current content-hashed optimized renderer');
    assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(entry.output)).digest('hex'),entry.sha256,file+' optimized renderer hash mismatch');
    return entry.output;
  }
  assert(/^(?:\.\.\/)?v2-app\.js\?v=[\w-]+$/.test(renderers[0]),file+' must load cache-versioned canonical renderer');
  return renderers[0].split('?')[0];
}

async function main(){
  const pages=htmlFiles();
  const standalonePolicies=['copyright.html','terms.html'];
  for(const file of standalonePolicies) assert(pages.includes(file),'Missing standalone policy page: '+file);
  const version='20261105-owner-citations1';
  for(const file of pages){
    const markup=text(file);
    // Standalone policy pages are intentionally independent of portfolio renderers.
    if(standalonePolicies.includes(file)){
      assert(!/\bsrc=["'][^"']*(?:v2-app|owner-emphasis)[^"']*["']/.test(markup),file+' must stay independent of portfolio renderers');
      continue;
    }
    const relative=file.includes('/')?'../':'';
    const tag=`src="${relative}owner-emphasis.js?v=${version}"`;
    assert(markup.includes(tag),`Global name emphasis not linked by ${file}`);
    assert.equal(markup.split('owner-emphasis.js').length-1,1,`Duplicate owner script in ${file}`);
    assertVersionedRenderer(file,markup,rendererEntries.some(e=>e.route===file));
  }

  // Guard the actual optimized Network delivery contract, including negative fixtures.
  if(manifest?.networkRenderer){
    const e=manifest.networkRenderer,markup=text(e.route),current=e.output+'?v='+e.sha256.slice(0,12),tag='<script src="'+current+'"></script>';
    assert.equal(assertVersionedRenderer(e.route,markup),e.output);
    assert.throws(()=>assertVersionedRenderer(e.route,'<main></main>'),/exactly one portfolio renderer/);
    assert.throws(()=>assertVersionedRenderer(e.route,tag+tag),/exactly one portfolio renderer/);
    assert.throws(()=>assertVersionedRenderer(e.route,'<script src="v2-app.js?v=old"></script>'),/current content-hashed optimized renderer/);
    const stale=(e.sha256[0]==='0'?'1':'0')+e.sha256.slice(1,12);
    assert.throws(()=>assertVersionedRenderer(e.route,tag.replace(current,e.output+'?v='+stale)),/current content-hashed optimized renderer/);
    console.log('PASS: optimized Network renderer delivery and four negative fixtures');
  }

  const source=text('owner-emphasis.js');
  const dom=new JSDOM(`<!doctype html><html><head>
    <title>Md. Razu Ahmed academic portfolio</title>
    </head><body>
    <p id="n1">Research contributions: Md. Razu Ahmed, Md. Shamim Reza.</p>
    <p id="n2">APA: Ahmed, M. R. (2026). IEEE: M. R. Ahmed (2026).</p>
    <a id="linked" href="https://doi.org/10.1002/eng2.70575">Read Md. Razu Ahmed's work</a>
    <strong id="prebold">Ahmed, M. R.</strong>
    <script id="metadata" type="application/json">{"name":"Md. Razu Ahmed"}</script>
    </body></html>`,{runScripts:'outside-only',pretendToBeVisual:true,url:'https://beingrazuahmed.github.io/projects.html'});

  dom.window.eval(source);
  dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
  const doc=dom.window.document;
  assert.equal(doc.querySelector('#n1 strong.portfolio-owner-emphasis')?.textContent,'Md. Razu Ahmed');
  assert(!doc.querySelector('#n1').innerHTML.includes('<strong>Md. Shamim Reza</strong>'),
    'A co-author must not be emphasized as portfolio owner');
  assert.equal(doc.querySelectorAll('#n2 strong.portfolio-owner-emphasis').length,2,
    'APA and IEEE versions of the portfolio owner name must both be bold');
  assert.equal(doc.querySelector('#linked strong.portfolio-owner-emphasis')?.textContent,'Md. Razu Ahmed');
  assert.equal(doc.querySelector('#linked').getAttribute('href'),'https://doi.org/10.1002/eng2.70575');
  assert.equal(doc.querySelectorAll('#prebold strong').length,0,
    'Already bold names must not gain nested strong tags');
  assert.equal(doc.querySelector('title').textContent,'Md. Razu Ahmed academic portfolio');
  assert.equal(doc.querySelector('#metadata').textContent,'{"name":"Md. Razu Ahmed"}');

  const dynamic=doc.createElement('p');
  dynamic.id='added-later';
  dynamic.textContent='Co-authored by Md. Razu Ahmed';
  doc.body.appendChild(dynamic);
  await new Promise(resolve=>dom.window.setTimeout(resolve,85));
  assert.equal(doc.querySelector('#added-later strong.portfolio-owner-emphasis')?.textContent,
    'Md. Razu Ahmed','Dynamically added portfolio content must be emphasized');
  dom.window.close();

  const dataContext={window:{}};
  vm.runInNewContext(text('data.js'),dataContext,{filename:'data.js'});
  const pubs=dataContext.window.PORTFOLIO_DATA.publications;
  // The supplied ICPS abstract book is evidence of publication, not delivery.
  for(const [id,page] of [['238',522],['454',527]]){
    const papers=dataContext.window.PORTFOLIO_DATA.upcomingConferenceSubmissions.filter(p=>p.paperId===id);
    assert.equal(papers.length,1);
    const p=papers[0];
    assert.equal(p.abstractBookPage,page);
    assert.equal(p.proceedingsHref,'assets/academic/conferences/icps-2026/proceedings/icps-2026-paper-'+id+'-proceedings.pdf');
    assert(fs.existsSync(p.proceedingsHref),'Missing four-page proceedings extract '+id);
    assert.equal(p.abstractBookHref,"assets/academic/conferences/icps-2026/abstract-books/ICPS_2026_Abstract_Book_FULL_Verified.pdf");
    assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(p.abstractBookHref)).digest('hex'),"97c904c42c7ff8eff53056ecdd135d498c3d254b559f4a6ad191e3f8c830d616",'Exact supplied abstract book bytes');
    assert.equal(p.abstractPublicationStatus,'Published conference abstract');
    assert.equal(p.abstractBookCategory,'Statistics / Invited Presentations');
    assert.equal(p.decisionStatus,'Accepted for Oral Presentation');
    assert.equal(p.presentationStatus,'Oral Presentation Completed');
    assert.equal(p.presentationDate,id==='238'?'10 December 2026':'11 December 2026');
    assert.equal(p.role,'Second Author');
    for(const field of ['citation','citationIEEE','citationHarvard','citationVancouver','citationMLA']){
      assert(p[field].includes('p. '+page),id+' citation page missing: '+field);
      assert(!/accepted conference presentation|accepted for oral presentation/i.test(p[field]));
    }
    assert(text(p.citationBibHref).includes('pages = {'+page+'}'));
    assert(text(p.citationRisHref).includes('SP  - '+page));
    assert(text(p.citationBibHref).includes('Ahmed, Md. Razu'));
    assert(text(p.citationRisHref).includes('AU  - Ahmed, Md. Razu'));
  }

  const heartManuscript=(dataContext.window.PORTFOLIO_DATA.manuscripts||[]).find(m=>m.id==='bs-ccfs-heart-disease');
  assert(heartManuscript,'Heart disease manuscript must be present in the main publications data');
  assert.equal(heartManuscript.status,'Editor Invited','Current PLOS ONE status badge must not remain Submitted');
  assert.equal(heartManuscript.submittedDate,'2 November 2026','Preserve the original submission date');
  assert.equal(heartManuscript.role,'Second Author');
  assert(heartManuscript.highlight.includes('7 November 2026'),'The editorial status date must be shown');
  const icrast=(dataContext.window.PORTFOLIO_DATA.conferences||[]).find(c=>c.id==='icrast-2025');
  assert(icrast,'ICRAST 2025 conference record must exist');
  assert.equal(icrast.papers.find(p=>p.paperId==='440').relatedOutputId,'ai-employment');
  assert(!icrast.papers.find(p=>p.paperId==='461').relatedOutputId,'Separate ICRAST contribution must not inherit the AI article link');
  assert.equal(icrast.eventLogo,'assets/academic/conferences/icrast-2025-faculty-science-logo-original.jpeg','Preserve the existing ICRAST logo');
  assert.equal(icrast.hostLogo,'assets/academic/journals/ijss/ru-logo.webp','Display RU logo beside ICRAST logo');
  assert(fs.existsSync(icrast.eventLogo)&&fs.existsSync(icrast.hostLogo),'Both conference logos must exist');
  assert(/data\.js\?v=[\w-]+/.test(text('conferences.html')),'Conference data must be cache-refreshed');
  assert(/data\.js\?v=[\w-]+/.test(text('gallery.html')),'Gallery must load cache-versioned reviewer records');
  const extraData=text('extra-data.js');
  const extraContext={window:{}};
  vm.runInNewContext(extraData,extraContext,{filename:'extra-data.js'});
  const extra=extraContext.window.PORTFOLIO_EXTRA||{};
  const score=extra.impactMetrics.find(m=>m.label==='Research Interest Score');
  assert.equal(score.value,17.4);assert.equal(score.date,'12 December 2026');assert.equal(score.source,'ResearchGate');
  const footerDate=Date.parse(extra.lastUpdated||'');
  const activityDates=(extra.latestUpdates||[]).map(item=>Date.parse(item.date||'')).filter(Number.isFinite);
  assert(Number.isFinite(footerDate)&&activityDates.every(date=>date<=footerDate),
    'Footer date must not precede the latest recorded portfolio activity');
  const allGallery=dataContext.window.PORTFOLIO_DATA.gallery||[];
  const navigator=allGallery.find(g=>g.id==='ai-navigator-2026-certificate');
  assert(navigator?.verified && navigator.evidenceType==='Certificate' && !navigator.caption.includes('Ziaul'));
  assert(fs.existsSync(navigator.asset)&&fs.existsSync(navigator.href),'Both AI Navigator certificate assets must exist');
  const roles=dataContext.window.PORTFOLIO_DATA.leadership||[];
  assert.equal(roles.length,new Set(roles.map(r=>r.id)).size,'Leadership records must be unique');
  assert(roles.some(r=>r.id==='socionova' && /Team Leader/.test(r.role)));
  for(const role of roles){assert(fs.existsSync(role.href.split('#')[0]),'Missing leadership record link: '+role.href);}
  assert(text('v2-app.js').includes('academicIdentityCards()')&&text('v2-app.js').includes('leadershipInnovation(true)'));
  const researchSource=text('v2-data.js'), appSource=text('v2-app.js');
  assert(researchSource.includes('methodExplorer:')&&researchSource.includes('openResources:')&&researchSource.includes('fullStatement:'));
  assert(appSource.includes('id="research-methods-explorer"')&&appSource.includes('id="open-science"'));
  assert(appSource.includes('methodGroup.addEventListener')&&appSource.includes('methodQuery.addEventListener'));
  assert(text('research-intelligence.js').includes('d.research?.methodExplorer')&&text('research-intelligence.js').includes('d.research?.openResources'));
  assert(text('search.html').includes('research-intelligence.js?v='));
  const intelligenceSource=text('research-intelligence.js');
  assert(intelligenceSource.includes('function rank(')&&intelligenceSource.includes('function citation('));
  const intelligenceContext={window:{}};
  for(const file of ['data.js','extra-data.js','coursework-data.js','v2-data.js','research-intelligence.js']){
    vm.runInNewContext(text(file),intelligenceContext,{filename:file});
  }
  const intel=intelligenceContext.window.MRA_INTELLIGENCE, snapshot=intel.snapshot();
  assert.equal(snapshot.published,5);assert.equal(snapshot.datasets,1);assert.equal(snapshot.certificates,25);
  assert.equal(snapshot.reviews,64);assert.equal(snapshot.contributions,8);assert.equal(snapshot.completedCoauthoredConferencePresentations,2);assert.equal(snapshot.acceptedConferenceAbstracts-snapshot.completedCoauthoredConferencePresentations,0);assert.equal(snapshot.acceptedConferenceAbstracts,2);assert.equal(snapshot.presentations,3);
  assert(intel.rank('LightGBM').some(x=>/dengue/i.test(x.title)));
  assert(intel.rank('AI Navigator',{type:'Certificate'}).some(x=>/AI Navigator/.test(x.title)));
  assert.equal(intel.rank('zzzznonexistentquery').length,0);
  assert.equal(intel.rank('zzzz-no-such-research-record').length,0);
  assert(intel.rank('AI Navigator').some(x=>/AI Navigator/i.test(x.title)));
  assert(intel.answer('How many certificates?').answer.includes('25 documented certificates'));
  assert(intel.answer('Show first-author papers').answer.includes('FastICA'));
  assert.equal(intel.citations().length,snapshot.published+snapshot.datasets);
  assert(intel.citations().some(p=>p.id==='ai-employment'),'Published IJSS article must be included in citation exports');
  for(const paper of intel.citations()){
    for(const f of ['APA','IEEE','BibTeX','RIS'])assert(intel.citation(paper,f).length>30);
    assert(intel.citation(paper,'RIS').includes('ER  -'));
    assert(intel.citation(paper,'BibTeX').includes(paper.doi.replace('https://doi.org/','')));
  }
  assert(intel.timeline().some(x=>x.year==='2020'&&x.category==='Leadership'));
  assert(intel.timeline().some(x=>x.year==='2026'&&/AI Navigator/.test(x.title)));
  const searchDom=new JSDOM('<body><input id="q"><select id="searchType"></select><div id="searchCount"></div><button id="searchClear"></button><div id="results"></div></body>',{runScripts:'outside-only',url:'https://beingrazuahmed.github.io/search.html?q=LightGBM'});
  searchDom.window.MRA_V2=intelligenceContext.window.MRA_V2;
  searchDom.window.eval(intelligenceSource);searchDom.window.eval(text('research-intelligence-ui.js'));searchDom.window.MRA_INTELLIGENCE_ACTIVATE();
  assert(/dengue/i.test(searchDom.window.document.querySelector('#results').textContent));
  searchDom.window.close();
  const scholarlyCertificates=allGallery.filter(g=>['bspc-reviewing-certificate-2026','data-in-brief-reviewing-certificate-2026','array-reviewing-certificate-2026','eaai-reviewing-certificate-2026'].includes(g.id));
  assert.equal(scholarlyCertificates.length,4,'All four Elsevier reviewing certificates must have gallery records');
  scholarlyCertificates.forEach(g=>{
    assert(!/\b(?:updated|uploaded|latest|replacement|preview|rendered|source file)\b/i.test(g.caption),
      'Gallery certificate caption contains website-maintenance wording: '+g.id);
    assert(g.caption.includes('Certificate of Reviewing'),'Gallery caption must identify the credential: '+g.id);
  });
  assert.equal((dataContext.window.PORTFOLIO_DATA.metrics||[]).find(m=>m.label==='Completed Peer Reviews')?.value,64,
    'Overview peer review metric must match the editorial service total');
  const service=dataContext.window.PORTFOLIO_DATA.service||[];
  const dibReview=service.find(x=>x.id==='data-in-brief');
  const milestoneData=text('extra-data.js');
  const milestoneRender=text('v2-app.js');
  assert(milestoneData.includes('50 Completed Peer Reviews'), 'The 50-review milestone must be documented');
  assert(milestoneData.includes('50 completed peer reviews — Scholarly Service Milestone'), 'The milestone must appear in the activity archive');
  assert(milestoneRender.includes('id="peer-review-50-milestone"'), 'The milestone card is missing from portfolio rendering');
  assert(milestoneRender.includes('Scholarly Service'), 'Scholarly service activity category is missing');
  const bspcReview=service.find(x=>x.id==='bspc');
  assert(dibReview&&bspcReview,'Data in Brief and BSPC reviewer records must both exist');
  assert.equal(dibReview.journal,'Data in Brief');
  assert.equal(dibReview.issn,'2352-3409');
  assert.equal(dibReview.journalUrl,'https://www.sciencedirect.com/journal/data-in-brief');
  assert.equal(dibReview.reviews,1);
  assert.equal(dibReview.startDate,'2026-11-03');
  assert.equal(dibReview.startLabel,'3 November 2026');
  assert.equal(dibReview.ongoing,true,'Data in Brief peer reviewer service is ongoing');
  assert.equal(bspcReview.reviews,22);
  const arrayReview=service.find(r=>r.id==="array");
  assert(arrayReview,"Array reviewer record must exist");
  assert.equal(arrayReview.reviews,6,"Array must show 6 reviews");
  assert(arrayReview.recognition.includes("6 completed reviews"));
  assert(arrayReview.evidencePdf.includes("array6-certificate"));
  assert(arrayReview.evidenceAsset.includes("array6-certificate"));

  const eaaiReview=service.find(r=>r.id==="eaai");
  assert(eaaiReview,"EAAI reviewer record must exist");
  assert.equal(eaaiReview.reviews,10,"EAAI must show 10 reviews");
  assert(eaaiReview.recognition.includes("10 completed reviews"));
  assert(bspcReview.recognition.includes('22 completed reviews'));
  assert(bspcReview.evidencePdf.includes('bspc22-certificate'));
  assert(bspcReview.evidenceAsset.includes('bspc22-certificate'));
  assert(eaaiReview.evidencePdf.includes("eaai10-certificate"));
  assert(eaaiReview.evidenceAsset.includes("eaai10-certificate"));
  assert.equal(service.reduce((total,r)=>total+Number(r.reviews||0),0),64,
    'The total number of invited peer reviews must be 64');
  assert.equal(service.length,5,'Exactly five journals have review records');
  assert(dibReview.artwork.endsWith('/data-in-brief-cover.jpg'));
  assert(dibReview.evidencePdf.includes('data-in-brief-reviewing-certificate-2026.pdf'));
  assert(dibReview.evidenceHref.includes('gallery.html#data-in-brief-reviewing-certificate-2026'));
  const original='assets/academic/journals/data-in-brief/data-in-brief-reviewing-certificate-2026.pdf';
  const cover='assets/academic/journals/data-in-brief/data-in-brief-cover.jpg';
  const preview='assets/gallery/data-in-brief-reviewing-certificate-2026.webp';
  for(const [file,minSize] of [[original,10000],[cover,1000],[preview,10000],
    ['assets/recognition/eaai-reviewing-certificate-2026.pdf',10000],
    ['assets/gallery/eaai-reviewing-certificate-2026.webp',10000],
    ['assets/recognition/array-reviewing-certificate-2026.pdf',10000],
    ['assets/gallery/array-reviewing-certificate-2026.webp',10000],
    ['assets/recognition/bspc-reviewing-certificate-2026.pdf',10000],
    ['assets/gallery/bspc-reviewing-certificate-2026.webp',10000]]){
    assert(fs.existsSync(file) && fs.statSync(file).size>minSize,
      'Missing uploaded review artifact '+file);
  }
  const dibGallery=(dataContext.window.PORTFOLIO_DATA.gallery||[]).find(x=>x.id==='data-in-brief-reviewing-certificate-2026');
  const bspcGallery=(dataContext.window.PORTFOLIO_DATA.gallery||[]).find(x=>x.id==='bspc-reviewing-certificate-2026');
  assert(dibGallery?.verified && dibGallery.href.includes('data-in-brief-reviewing-certificate-2026.pdf'));
  assert(bspcGallery?.verified && /22 completed manuscript reviews/.test(bspcGallery.caption),
    'BSPC certificate must accurately recognize 22 completed manuscript reviews');
  const arrayGallery=allGallery.find(g=>g.id==='array-reviewing-certificate-2026');
  const eaaiGallery=allGallery.find(g=>g.id==='eaai-reviewing-certificate-2026');
  assert(arrayGallery?.verified && /six completed manuscript reviews/.test(arrayGallery.caption));
  assert(eaaiGallery?.verified && /ten completed manuscript reviews/.test(eaaiGallery.caption));
  assert.equal(eaaiReview.evidencePdf,eaaiGallery.href);
  assert.equal(eaaiReview.evidenceAsset,eaaiGallery.asset);
  assert.equal(eaaiReview.evidenceHref,'gallery.html#'+eaaiGallery.id);
  assert.equal(eaaiGallery.related,'experience.html#reviewer-eaai');
  assert((extra.latestUpdates||[]).some(item=>item.title?.includes('61 completed peer reviews')),'Retain 61-review milestone');
  assert((extra.latestUpdates||[]).some(item=>item.title?.includes('59 completed peer reviews')),'Retain the 59-review milestone in activity history');
  assert((extra.latestUpdates||[]).some(item=>item.title?.includes('AI')&&/publish/i.test(item.title)),'Published AI article must appear in activity history');
  const reviewFolder='assets/academic/journals/data-in-brief/README.md';
  assert(fs.existsSync(reviewFolder) && text(reviewFolder).includes('3 November 2026'));
    for(const [id,doi] of [
    ['fastica','10.1002/eng2.70575'],
    ['ckd','10.3329/ijss.v25i2.85732'],
    ['dib','10.1016/j.dib.2026.113262'],
    ['dengue-forecast','10.1186/s12889-026-30204-3'],
    ['ai-employment','10.3329/ijss.v26i2.95596']
  ]){
    const p=pubs.find(x=>x.id===id);
    assert(p&&p.citationAPA&&p.citationIEEE,`Missing canonical published citations for ${id}`);
    assert(p.citationAPA.includes(doi) && p.citationIEEE.includes(doi),
      `Citation DOI mismatch for ${id}`);
  }

  const app=text('v2-app.js');
  const discoveryContext={window:{}};
  for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js'])vm.runInNewContext(text(f),discoveryContext,{filename:f});
  const discovery=discoveryContext.window.MRA_V2.publicationLinks;
  assert.deepEqual(Array.from(['primary','discovery','social'].flatMap(k=>discovery['ai-employment'][k]||[]),l=>l.label),['DOI','Scilit','SciProfiles','Google Scholar','Semantic Scholar','ResearchGate'],'AI article links must preserve the author-supplied discovery links without the generic IJSS site');
  const semanticScholarAI='https://www.semanticscholar.org/paper/Perceptions-of-Artificial-Intelligence-and-Its-for-Ahmed-Rakib/33b2e1b5c6121ddfce5a3bfd9a033ef723f2a27d';
  for(const links of [discovery['ai-employment'].discovery,discoveryContext.window.MRA_V2.fieldSurvey.article.links]){
    const scholars=links.filter(l=>l.label==='Google Scholar');
    assert.equal(scholars.length,1,'Exactly one Google Scholar search per AI record');
    assert.equal(scholars[0].url,'https://scholar.google.com/scholar?hl=en&as_sdt=0%2C5&q=Perceptions+of+Artificial+Intelligence+and+Its+Implications+for+Employment+in+Bangladesh&btnG=');
    assert(scholars[0].identifier.includes('not a unique publication record or verified indexing confirmation'));
    const records=links.filter(l=>l.label==='Semantic Scholar');
    assert.equal(records.length,1,'Exactly one Semantic Scholar article link per AI record');
    assert.equal(records[0].url,semanticScholarAI,'AI Semantic Scholar record must match the supplied article URL');
  }
  assert(!discoveryContext.window.MRA_V2.fieldSurvey.article.links.some(l=>l.url==='https://www.ru.ac.bd/stat/ijss/'),'Do not reintroduce generic IJSS site via field survey');
  for(const o of discoveryContext.window.MRA_V2.outputs.filter(o=>o.bucket==='published'))assert.deepEqual(JSON.stringify(o.links),JSON.stringify(discovery[o.id]),o.id+' canonical links must survive optimized projection');
  assert(app.includes("cls:'is-scilit'"),'Scilit must have an explicit publication icon');
  for(const [id,url] of Object.entries({"ai-employment":"https://www.scilit.com/publications/84c65de49f3b36a1c6fa849f1f923a76","ckd":"https://www.scilit.com/publications/c2356fba6ebf70ea3a33c33e96d97484","fastica":"https://www.scilit.com/publications/70c053707d2608ee10798b3c28985f62","dib":"https://www.scilit.com/publications/cea42b6e1a8c66341e4f72f0e19b551b","dengue-forecast":"https://www.scilit.com/publications/c2e3902090e85d1727725ad7014fb061"})){
    const links=discovery[id].discovery.filter(l=>l.label==='Scilit');
    assert.equal(links.length,1,id+' must have exactly one Scilit article link');
    assert.equal(links[0].url,url,id+' Scilit record must match supplied article URL');
    assert.equal(discovery[id].discovery.filter(l=>l.label==='SciProfiles').length,1,id+' must have one SciProfiles discovery link');
  }
  assert(app.includes("record.ongoing===false?'Completed':'Ongoing'"),
    'Completed DIB review must be labelled accurately');
  assert(app.includes('editorial-journal-grid--five'),
    'Five editorial-service cards should use balanced grid styling');
  assert(app.includes('D.service||[]).reduce'), 'The public overview must derive review totals from canonical records');
  assert(!app.includes('<strong>44</strong><span>Peer Reviews</span>'),'Homepage may not display the stale 44-review count');
  assert(!app.includes('Source file ·'),'Gallery cards must not expose raw source filenames as editorial copy');
  assert(app.includes('View certificate ↗'),'Certificate gallery actions must be credential-oriented');
  const v2DataSource=text('v2-data.js');
  vm.runInNewContext(v2DataSource,dataContext,{filename:'v2-data.js'});
  for (const [id, repository] of [
    ['fastica', 'https://github.com/beingrazuahmed/fastica-audio-source-separation'],
    ['ckd', 'https://github.com/beingrazuahmed/ckd-risk-factors-stacking-ml']
  ]) {
    const links=dataContext.window.MRA_V2.publicationLinks[id].primary;
    assert(links.some(link=>link.label==='GitHub'&&link.url===repository),
      `${id} published article must have a GitHub-icon research-code link`);
  }
  assert(app.includes("'github': {src:'assets/academic/logos/contact/github.svg'"),
    'Publication link icons must use the verified GitHub SVG');
  const publicationRenderer=assertVersionedRenderer('publications.html');
  assert(text(publicationRenderer).includes('assets/academic/logos/contact/github.svg'),
    'Active publication renderer must retain the verified GitHub brand icon');
  assert(!v2DataSource.includes("{ value: '44', label: 'Completed Peer Reviews' }"),
    'At-a-glance metric must derive from the current editorial records');
  assert(app.includes("j.reviews+' for '+j.journal"),'Assistant must derive journal review breakdown');
  assert((extra.latestUpdates||[]).some(item=>item.title?.includes('63 completed peer reviews')),'Retain the 63-review milestone in the archive');
  assert((extra.latestUpdates||[]).some(item=>item.journalId==='eaai' && item.title?.startsWith('64 completed peer reviews') && item.href==='experience.html#reviewer-eaai'),'Connect the current review milestone to EAAI');
  assert(app.includes('data-in-brief-reviewing-certificate-2026.pdf'),
    'DIB certificate PDF must be connected in the public gallery');

  assert(app.includes("publishedProjectCitationPanel('fastica')"),'Missing FastICA citation panel');
  assert(app.includes("publishedProjectCitationPanel('ckd')"),'Missing CKD citation panel');
  assert(app.includes('dualAcademicCitation(p.citationAPA,p.citationIEEE)'),
    'Project citation blocks must reuse canonical records');
  const galleryStart=app.indexOf('function ckdProjectExtras(){');
  const galleryStop=app.indexOf('function ckdProjectCase(){',galleryStart);
  assert(galleryStart>=0 && galleryStop>galleryStart,'CKD gallery implementation not located');
  const gallerySource=app.slice(galleryStart,galleryStop);
  assert(!gallerySource.includes("n:5,file:'fig05-methodology-workflow.webp'"),
    'Figure 5 is already featured and must not repeat in the lower CKD gallery');
  assert(app.includes('fig05-methodology-workflow.webp'),
    'Featured CKD Figure 5 must remain available');
  assert((gallerySource.match(/\{n:(?:2|3|4|6|11|16|21|26),file:/g)||[]).length===8,
    'Exactly eight nonduplicate figure files should remain in CKD gallery');

  vm.runInNewContext(text('heart-bsccfs-project.js'),dataContext,{filename:'heart-bsccfs-project.js'});
  assert.equal(typeof dataContext.window.MRA_HEART_CASE,'function','Heart disease project renderer missing');
  assert.equal(typeof dataContext.window.MRA_HEART_ACTIVATE,'function','Heart disease preview initializer missing');
  const heartHtml=dataContext.window.MRA_HEART_CASE();
  assert(heartHtml.includes('BS-CCFS: Bootstrap-Stable Consensus Feature Selection'),
    'Full official heart disease research title missing');
  assert(heartHtml.includes('Editor Invited · PLOS ONE · 7 Nov 2026'),'Heart manuscript must display its current Editor Invited status');
  assert(heartHtml.includes('Submitted to PLOS ONE:</strong> 2 November 2026'),'Original heart manuscript submission date must be preserved');
  assert(heartHtml.includes('PLOS ONE')&&!heartHtml.includes('published article · DOI'),
    'Submission must not be represented as a peer-reviewed publication DOI');
  for(const id of ['heart-bsccfs-project','heart-bsccfs-overview','heart-bsccfs-method','heart-bsccfs-figures','heart-bsccfs-record']){
    assert(heartHtml.includes('id="'+id+'"'), 'Missing heart project section anchor '+id);
  }
  const heartFigs=[...heartHtml.matchAll(/src="([^"]+\.webp)"/g)]
    .map(x=>x[1]).filter(x=>x.startsWith('assets/academic/projects/bs-ccfs-heart-disease/'));
  const uniqueHeartFigs=[...new Set(heartFigs)];
  assert.equal(uniqueHeartFigs.length,11,'The heart gallery must reference 11 distinct original panels');
  const featuredFile='assets/academic/projects/bs-ccfs-heart-disease/fig01-complete-methodology.webp';
  assert.equal(heartFigs.filter(x=>x===featuredFile).length,1,
    'Figure 1 must appear exactly once as the hero image');
  const galleryOnly=heartHtml.slice(heartHtml.indexOf('id="heart-bsccfs-figures"'));
  const galleryBeforeRecord=galleryOnly.slice(0,galleryOnly.indexOf('id="heart-bsccfs-record"'));
  assert(!galleryBeforeRecord.includes('fig01-complete-methodology.webp'),
    'Do not repeat featured Figure 1 in lower heart disease gallery');
  assert.equal((galleryBeforeRecord.match(/class="heart-figure-card /g)||[]).length,10,
    'The lower heart disease gallery must display exactly 10 other figure cards');
  assert(heartHtml.includes('Featured research visualization') || heartHtml.includes('FEATURED RESEARCH VISUALIZATION'),
    'The methodology figure should be visibly highlighted');
  assert(heartHtml.includes('Figure 1 is featured above'),
    'Heart gallery introduction should distinguish the ten other images');
  assert(!heartHtml.includes('when their web-optimized versions are uploaded'),
    'Remove obsolete pre-upload copy once images are hosted');
  assert(heartHtml.includes('Figure 1')||heartHtml.includes('FIGURE 1'));
  assert(heartHtml.includes('736 / 184'),'Heart dataset split should match manuscript');
  assert(heartHtml.includes('5 / 13'),'The selected feature subset must match manuscript');
  assert(app.includes('MRA_HEART_CASE()')&&app.includes('MRA_HEART_ACTIVATE'),
    'Portfolio shell must render and activate BS-CCFS case study');
  assert(app.includes('href="#heart-bsccfs-project"'),'Heart study must appear in Projects navigation');
  assert(app.includes('projects.html#heart-bsccfs-project'),'Submission record should link to the new heart study');

  vm.runInNewContext(text('dib-project.js'),dataContext,{filename:'dib-project.js'});
  const dib=dataContext.window.MRA_DIB_CASE();
  assert(dib.includes('Cite the peer-reviewed Data in Brief article'));
  assert(dib.includes('citation-format-apa')&&dib.includes('citation-format-ieee'));
  assert(dib.includes('10.1016/j.dib.2026.113262'));
  assert(dib.includes('10.17632/fn6yhzjz83.2'));

  const projectStyles=text('project-research-links.css');
  for(const menu of ['.project-portfolio-index','.academic-showcase-jump','.dib-section-nav']){
    assert(projectStyles.includes(menu+' a[aria-current="location"]'),
      'Missing selected-menu light background for '+menu);
  }
  assert(projectStyles.includes('background:#e3f2ff!important'),
    'Selected project navigation must have a light background');
  assert(projectStyles.includes('background:#eef7ff!important'),
    'Hover and focused project navigation must have a light background');
  assert(projectStyles.includes('background:#ddf4f0!important'),
    'Primary DOI and project action buttons must use light-teal background');
  assert(projectStyles.includes('color:#174f49!important'),
    'Light project action buttons must have high-contrast dark text');
  assert(projectStyles.includes('background:#c5eae3!important'),
    'Project buttons must use a distinct light hover and focus background');

  const projects=text('projects.html');
  assert(projects.includes('published-project-citations.css'));
  assert(/dib-project\.js\?v=[\w-]+/.test(projects), 'DIB project script must be cache-versioned');
  assert(projects.includes('dib-project.css?v=20261109-pubmed-pmc1'));
  assert(text('v2-data.js').includes('https://pubmed.ncbi.nlm.nih.gov/42824703/'), 'DIB PubMed link must be present');
  assert(text('v2-data.js').includes('https://pmc.ncbi.nlm.nih.gov/articles/PMC13629197/'), 'DIB PMC link must be present');
  assert(text('dib-project.js').includes('PMID: 42824703') && text('dib-project.js').includes('PMCID: PMC13629197'), 'DIB project must display article identifiers');
  assert(/heart-bsccfs-project\.js\?v=[\w-]+/.test(projects),
    'Projects page must load a cache-versioned BS-CCFS project script');
  assert(projects.includes('heart-bsccfs-project.css?v=20261105-fig01-featured-v2'));
  assert(/v2-app\.js\?v=[\w-]+/.test(projects), 'The Projects page must use versioned v2-app.js');
  assert(projects.includes('projects-hub.css?v=20261106-project-hub-redesign1'));
  assert(/projects-hub\.js\?v=[\w-]+/.test(projects));
  assert(projects.indexOf('src="projects-hub.js') < projects.indexOf('src="v2-app.js'),
    'The Projects hub must register before the main renderer');
  const hubSource=text('projects-hub.js');
  const hubContext={window:{}};
  vm.runInNewContext(hubSource,hubContext,{filename:'projects-hub.js'});
  assert.equal(typeof hubContext.window.MRA_PROJECT_HUB_RENDER,'function',
    'The portfolio directory must expose its renderer');
  assert.equal(typeof hubContext.window.MRA_PROJECT_HUB_ACTIVATE,'function',
    'The portfolio directory must expose active search/filter controls');
  const hubMarkup=hubContext.window.MRA_PROJECT_HUB_RENDER();
  assert.equal((hubMarkup.match(/class="prh-project-card prh-project-card--/g)||[]).length,10,
    'The overview must link to all ten documented projects');
  for(const key of ['dengue-bmc-project','ckd-prediction-project','fastica-audio-project',
    'field-survey-project','dr-grading-project','heart-bsccfs-project',
    'dib-food-dataset-project','bazarbondhu-ai','ask-razu-ai-project','hcv-mice-median-project']){
    assert(hubMarkup.includes('href="#'+key+'"'), 'Missing portfolio directory link '+key);
  }
  assert(text('v2-app.js').includes('MRA_PROJECT_HUB_ACTIVATE'),
    'The main app must initialize the directory controls');
  assert(text('v2-app.js').includes('href="#projects-overview"'),
    'The sticky projects subnavigation must link to the overview');
  assert(projects.includes('hcv-project.js?v=20261106-hcv-hybrid-case1'),
    'HCV project script must be versioned and loaded');
  assert(projects.includes('hcv-project.css?v=20261106-hcv-hybrid-case1'),
    'HCV project stylesheet must be versioned and loaded');
  assert(projects.indexOf('src="hcv-project.js') < projects.indexOf('src="v2-app.js'),
    'HCV renderer must load before the main Projects renderer');
  assert(text('v2-app.js').includes("MRA_HCV_CASE()"),
    'HCV project must render in the detailed Projects list');
  assert(text('v2-app.js').includes('href="#hcv-mice-median-project"'),
    'HCV project must be in the sticky project navigation');
  const hcvJs = text('hcv-project.js');
  for(const metric of ['0.827','0.754','0.914','0.841','0.955','8 / 11']){
    assert(hcvJs.includes(metric), 'HCV project missing documented metric: '+metric);
  }
  for(const image of ['fig01-hcv-evaluation-workflow.webp','fig02-hybrid-mice-median-reconstruction.webp']){
    assert(hcvJs.includes(image), 'HCV project missing original figure asset: '+image);
  }
  assert(/dengue-bmc-project\.js\?v=[\w-]+/.test(projects));
  assert(/dengue-bmc-project\.css\?v=[\w-]+/.test(projects));
  assert(projects.indexOf('src="dengue-bmc-project.js') < projects.indexOf('src="v2-app.js'),
    'Published dengue renderer must load before the main Projects renderer');
  assert(text('v2-app.js').includes('MRA_DENGUE_CASE()'),
    'Projects must render the published dengue study');
  assert(text('v2-app.js').includes('href="#dengue-bmc-project"'),
    'Projects submenu must include the dengue study');
  assert(text('v2-app.js').includes('AI &amp; Employment · Field Survey'),
    'Projects submenu must identify the AI employment field-survey study');
  assert(text('v2-app.js').includes("esc(article.title||'Perceptions of Artificial Intelligence and Its Implications for Employment in Bangladesh')"),
    'Field survey heading must use the final official published article title');
  assert(/<link\b[^>]*href="field-survey-project\.css\?v=[\w-]+"[^>]*>/.test(projects),
    'Field survey stylesheet must be loaded with a cache version');
  assert(!app.includes('progressed to an oral conference presentation and an accepted journal article.'),'Fieldwork summary must reflect publication');
  assert(app.includes('Field survey journal publication links'),'Field survey must expose canonical publication links');
  assert(app.includes("publishedProjectCitationPanel('ai-employment')"),'Field survey project must include journal citations');
  const surveyCss=text('field-survey-project.css');
  assert(/\.survey-project-head h2\s*\{[^}]*font-size:clamp\(/.test(surveyCss),
    'Field survey heading must retain its responsive typography');
  for(const selector of ['.survey-project-image','.survey-project-image img']){
    const rule=surveyCss.split('body[data-page="projects"] '+selector+'{')[1]?.split('}')[0]||'';
    assert(/background:\s*#fff(?:;|$)/i.test(rule),'Field survey diagram must have a white background: '+selector);
  }
  assert(projects.includes('ask-razu-project.css?v=20261106-ask-redesign6'));
  assert(/ask-razu-project\.js\?v=[\w-]+/.test(projects));
  assert(projects.indexOf('src="ask-razu-project.js') < projects.indexOf('src="v2-app.js'),
    'Ask Razu portfolio renderer must load before the main Projects renderer');
  const askPage = text('ask-razu.html');
  for(const asset of ['ask-razu-ui.css','ask-razu-ui.js','ask-public-core.js']){
    const pin=createHash('sha256').update(fs.readFileSync(asset)).digest('hex').slice(0,12);
    assert(askPage.includes(asset+'?v='+pin+'"'), 'Ask Razu asset must use its current content fingerprint: '+asset);
  }
  assert(/v2-app\.js\?v=[\w-]+/.test(askPage), 'The Ask page must use versioned v2-app.js');
  assert(askPage.indexOf('src="ask-razu-ui.js') < askPage.indexOf('src="v2-app.js'),
    'Ask Razu interface renderer must load before the main application');
  assert(projects.includes('projects-subnav.css?v=20261106-projects-navigation5'));
  assert(projects.includes('projects-subnav.js?v=20261106-projects-navigation5'));
  assert(projects.indexOf('src="v2-app.js') < projects.indexOf('src="projects-subnav.js'),
    'Project submenu navigation must load after the main renderer');
  assert(text('v2-app.js').includes('data-project-jump-nav'),
    'Projects submenu must use its dedicated navigation handler');
  assertVersionedRenderer('publications.html');
  assert(projects.includes('project-research-links.css?v=20261105-soft-teal-ctas3'));
  assert(projects.includes('project-research-links.js?v=20261105-pub-doi-light-nav2'));
  for(const file of ['assets/academic/logos/vendor/doi-user.png','assets/academic/logos/contact/github.svg']){
    assert(fs.statSync(file).size>300, 'Missing or invalid project icon: '+file);
  }
  const iconDom=new JSDOM(`<!doctype html><body data-page="projects"><main id="page-content">
    <a id="doi-link" href="https://doi.org/10.1002/eng2.70575">Paper DOI</a>
    <a id="github-link" href="https://github.com/beingrazuahmed/fastica-audio-source-separation">Source code</a>
    <p><a id="inline-doi" href="https://doi.org/10.17632/fn6yhzjz83.2">Dataset DOI</a></p>
    <figure><a id="figure-link" href="https://github.com/beingrazuahmed/fastica-audio-source-separation/blob/main/figures/example.png"><img src="figure.png"></a></figure>
    <a id="other-link" href="https://data.mendeley.com/datasets/fn6yhzjz83/2">Mendeley Data V2</a>
  </main></body>`,{runScripts:'outside-only',url:'https://beingrazuahmed.github.io/projects.html'});
  iconDom.window.eval(text('project-research-links.js'));
  iconDom.window.document.dispatchEvent(new iconDom.window.Event('DOMContentLoaded'));
  const iconDoc=iconDom.window.document;
  const doi=iconDoc.querySelector('#doi-link');
  const git=iconDoc.querySelector('#github-link');
  assert.equal(doi.querySelector('img.project-link-icon--doi')?.getAttribute('src'),'assets/academic/logos/vendor/doi-user.png');
  assert.equal(git.querySelector('img.project-link-icon--github')?.getAttribute('src'),'assets/academic/logos/contact/github.svg');
  assert.equal(iconDoc.querySelector('#inline-doi').dataset.projectLinkIcon,'doi');
  assert(iconDoc.querySelector('#inline-doi').classList.contains('project-link-icon-inline'));
  assert.equal(doi.getAttribute('href'),'https://doi.org/10.1002/eng2.70575','DOI URL must not change');
  assert.equal(git.getAttribute('href'),'https://github.com/beingrazuahmed/fastica-audio-source-separation','Repository URL must not change');
  assert.equal(doi.querySelector('img').getAttribute('alt'),'','Branded icons must be decorative');
  assert.equal(doi.querySelector('img').getAttribute('aria-hidden'),'true');
  assert(!iconDoc.querySelector('#figure-link .project-link-icon'),'Figure links must not receive extra icon overlays');
  assert(!iconDoc.querySelector('#other-link .project-link-icon'),'Unrelated links must remain unchanged');
  iconDom.window.refreshProjectResearchLinks();
  assert.equal(doi.querySelectorAll('img.project-link-icon--doi').length,1,'Icon rendering must be idempotent');
  iconDom.window.close();
  assert(dib.includes('Published figures · GitHub'),'Figure attribution GitHub link must appear in data article project');
  assert(dib.includes('Dataset DOI'),'Dataset DOI action must appear in the data article project');
  const ciContext={window:{}};
  for(const file of ['data.js','extra-data.js','coursework-data.js','v2-data.js','collaboration-intelligence.js'])vm.runInNewContext(text(file),ciContext,{filename:file});
  const ci=ciContext.window.MRA_COLLABORATION.build();
  const work=id=>ci.works.find(w=>w.id===id),person=id=>ci.people.find(p=>p.id===id);
  assert.equal(work('dengue-forecast').authors.length,8);
  assert.equal(work('dengue-forecast').participants.length,7);
  assert(work('dengue-forecast').participants.some(p=>p.id==='md-feroz-ali'&&p.position===4&&p.corresponding));
  assert.equal(person('md-feroz-ali').profilePage,'network-feroz-ali.html');
  assert.equal(work('ai-employment').category,'published');
  assert.equal(work('ai-employment').authors.length,6);
  assert.equal(work('ai-employment').participants.length,5);
  assert.equal(work('pust-cafeteria-dataset').category,'dataset');
  assert.equal(ci.works.filter(w=>w.category==='published').length,5);
  assert.equal(ci.works.filter(w=>w.category==='conference').length,10);
  assert.equal(ci.works.filter(w=>w.category==='upcoming').length,0);
  assert.equal(work('bazarbondhu-ai').category,'innovation');
  assert(!ci.people.some(p=>p.id==='md-razu-ahmed'));
  assert(work('dr').participants.every(p=>p.position===null));
  // Verify the actual conference renderer, not only the canonical citation fields.
  const conferenceSource=text('v2-app.js');
  const conferenceFixture=conferenceSource.replace(/  render\(\);\s*\}\)\(\);\s*$/,'  window.__conferenceMarkup=conferences();\n})();');
  assert.notEqual(conferenceFixture,conferenceSource,'Canonical conference render entry changed');
  const conferenceContext={window:{MRA_V2:ciContext.window.MRA_V2},document:{body:{dataset:{page:'conferences'}}}};
  vm.runInNewContext(conferenceFixture,conferenceContext,{filename:'conference-fixture.js',timeout:5000});
  const conferenceDom=new JSDOM('<!doctype html><body>'+conferenceContext.window.__conferenceMarkup+'</body>');
  const conferenceDoc=conferenceDom.window.document;
  for(const [id,page,anchor] of [['238',522,'icps-2026-submission'],['454',527,'icps-2026-submission-454']]){
    const record=conferenceDoc.getElementById(anchor);
    assert(record,'Missing stable ICPS deep link '+id);
    assert(record.textContent.includes('Published conference abstract'));
    assert(record.textContent.includes('p. '+page));
    assert(record.textContent.includes('Statistics / Invited Presentations'));
    assert(record.textContent.includes('Accepted for Oral Presentation'));
    assert(record.textContent.includes(id==='238'?'oral presentation completed on 10 December 2026':'oral presentation completed on 11 December 2026'));
    const panel=record.querySelector('details.conference-list-citation');
    assert(panel,'Missing citation disclosure '+id);
    assert.deepEqual([...panel.querySelectorAll('.citation-style-label')].map(e=>e.textContent.trim()),['APA','IEEE']);
    const links=[...panel.querySelectorAll('a[download]')].map(e=>e.getAttribute('href'));
    const p=dataContext.window.PORTFOLIO_DATA.upcomingConferenceSubmissions.find(x=>x.paperId===id);
    assert.deepEqual(links,[],'Only APA and IEEE shown; preserve archived citation files separately');
    const pageLinks=[...record.querySelectorAll('a[href]')].filter(a=>a.getAttribute('href')===p.abstractBookHref+'#page='+page);
    assert.equal(pageLinks.length,0,'No redundant page-specific abstract link when proceedings exists for '+id);
    const proceedingsLinks=[...record.querySelectorAll('a[href]')].filter(a=>a.getAttribute('href')===p.proceedingsHref);
    assert.equal(proceedingsLinks.length,1,'One proceedings link for '+id);
    assert.equal(proceedingsLinks[0].getAttribute('target'),'_blank');
    assert(proceedingsLinks[0].textContent.includes('Proceedings (PDF)'));
    assert(!record.textContent.includes('Read published abstract'),'Proceedings replaces redundant abstract action for '+id);
    for(const link of [p.citationBibHref,p.citationRisHref])assert(fs.existsSync(link),'Missing preserved citation archive '+link);
    assert(record.querySelector('.icps-deck-preview'),'Existing presentation deck must be retained');
  }
  assert.equal(conferenceDoc.querySelectorAll('#icps-2026-submission-238').length,1);
  assert.equal([...conferenceDoc.querySelectorAll('a[href]')].filter(a=>a.getAttribute('href')==="assets/academic/conferences/icps-2026/abstract-books/ICPS_2026_Abstract_Book_FULL_Verified.pdf").length,1,'One full abstract book link per event');
  conferenceDom.window.close();
  console.log('PASS: ICPS abstract publication labels, two rendered citation styles, preserved citation archive, stable anchors and preserved decks');
  // Exercise the actual Network directory markup instead of an obsolete empty section.
  const networkSource=text('v2-app.js');
  const fixtureSource=networkSource.replace(/  render\(\);\s*\}\)\(\);\s*$/,'  window.__networkMarkup=network();\n})();');
  assert.notEqual(fixtureSource,networkSource,'Canonical Network render entry changed');
  const fixtureContext={window:{MRA_V2:ciContext.window.MRA_V2},document:{body:{dataset:{page:'network'}}}};
  vm.runInNewContext(fixtureSource,fixtureContext,{filename:'network-fixture.js',timeout:5000});
  const networkMarkup=fixtureContext.window.__networkMarkup;
  assert(networkMarkup.includes('network-section')&&networkMarkup.includes('network-person-card'),'Canonical Network fixture missing');
  function createCiDom(query=''){
    const instance=new JSDOM('<!doctype html><body data-page="network"><main id="page-content">'+networkMarkup+'</main></body>',{runScripts:'outside-only',pretendToBeVisual:true,url:'https://beingrazuahmed.github.io/network.html'+query});
    instance.window.MRA_V2=ciContext.window.MRA_V2;
    instance.window.eval(text('collaboration-intelligence.js'));
    instance.window.document.dispatchEvent(new instance.window.Event('DOMContentLoaded'));
    const doc=instance.window.document;
    assert(doc.querySelector('#ci-profile-directory .network-chapter-nav'),'Editorial Network directory must render');
    const expected=ciContext.window.MRA_V2.people.filter(p=>p.id!=='rezwan-babu'&&String(p.name||'').trim().toLowerCase()!=='rezwan babu').length;
    assert.equal(doc.querySelectorAll('.network-person-card').length,expected,'All public profiles must remain in the directory');
    assert(doc.querySelector('#academic-person-shamim-reza.network-primary-supervisor'),'Primary supervisor spotlight must render');
    assert(doc.querySelector('#ci-profile-directory').nextElementSibling?.id==='collaboration-intelligence','Explorer must follow directory');
    return instance;
  }
  const ciDom=createCiDom('?person=md-feroz-ali');
  const ciDoc=ciDom.window.document;
  assert(ciDoc.querySelector('.ci-disclosure').open,'Direct collaborator link must open explorer');
  assert(/Feroz Ali/.test(ciDoc.querySelector('#ciDetail').textContent));
  assert.equal(ciDoc.querySelectorAll('#ciMap g[data-ci-person]').length,ci.summary.people);
  ciDoc.querySelector('#ciMap').closest('details').open=true;
  const ciNode=ciDoc.querySelector('#ciMap g[data-ci-person="protiva-rani-kundu"]');assert(ciNode);ciNode.dispatchEvent(new ciDom.window.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));assert(/Protiva Rani Kundu/.test(ciDoc.querySelector('#ciDetail').textContent));
  const ciSelect=ciDoc.querySelector('#ciCategory');ciSelect.value='published';ciSelect.dispatchEvent(new ciDom.window.Event('change'));
  assert(/AI & employment/.test(ciDoc.querySelector('#ciMatrix').textContent));
  assert(/Dengue forecasting/.test(ciDoc.querySelector('#ciMatrix').textContent));
  ciDoc.querySelector('#ciReset').click();
  assert(/Shamim Reza/.test(ciDoc.querySelector('#ciDetail').textContent));
  ciDom.window.close();
  const defaultCiDom=createCiDom();
  const defaultDoc=defaultCiDom.window.document,defaultPanel=defaultDoc.querySelector('.ci-disclosure');
  assert(!defaultPanel.open,'Default explorer must be collapsed');
  defaultPanel.open=true;
  defaultPanel.dispatchEvent(new defaultCiDom.window.Event('toggle'));
  assert(/Shamim Reza/.test(defaultDoc.querySelector('#ciDetail').textContent),'Opening explorer must select primary supervisor');
  defaultCiDom.window.close();
  const siContext={window:{}};
  for(const file of ['data.js','extra-data.js','coursework-data.js','v2-data.js','scholarly-service-intelligence.js','research-intelligence.js'])vm.runInNewContext(text(file),siContext,{filename:file});
  const si=siContext.window.MRA_SCHOLARLY_SERVICE,sm=si.build();
  assert.equal(sm.total,64);assert.equal(sm.journals.length,5);assert.equal(sm.publishers.length,2);assert.equal(sm.certifiedCount,4);assert.equal(sm.certifiedReviews,39);
  assert.equal(sm.publishers.find(x=>x.name==='Elsevier').reviews,39);
  assert.deepEqual(Array.from(sm.snapshots,x=>x.count),[50,53,55,58,59,61,63,64]);assert.equal(sm.appointments[0].id,'plos-one');
  assert.equal(si.csv(sm).trim().split('\r\n').length,6);
  assert(siContext.window.MRA_INTELLIGENCE.rank('Scholarly Service Intelligence').some(x=>x.href==='experience.html#scholarly-service-intelligence'));
  const siDom=new JSDOM('<body data-page="experience"><main id="page-content"><section id="editorial-peer-review"><div class="container"><div class="editorial-journal-grid"></div></div></section></main></body>',{runScripts:'outside-only',url:'https://beingrazuahmed.github.io/experience.html'});
  siDom.window.MRA_V2=siContext.window.MRA_V2;siDom.window.eval(text('scholarly-service-intelligence.js'));siDom.window.document.dispatchEvent(new siDom.window.Event('DOMContentLoaded'));
  assert.equal(siDom.window.document.querySelectorAll('.ssi-journal').length,5);
  const publisherSelect=siDom.window.document.querySelector('#ssiPublisher');publisherSelect.value='Elsevier';publisherSelect.dispatchEvent(new siDom.window.Event('change'));
  assert.equal(siDom.window.document.querySelectorAll('.ssi-journal').length,4);
  assert(/39 completed reviews/.test(siDom.window.document.querySelector('#ssiCount').textContent));
  siDom.window.close();console.log('PASS scholarly service: '+sm.total+' reviews, '+sm.journals.length+' journals, '+sm.snapshots.length+' milestones');
  const arContext={window:{}};
  for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','annual-report-data.js'])vm.runInNewContext(text(f),arContext,{filename:f});
  const ar=arContext.window.MRA_ANNUAL_REPORT.build(),am=Object.fromEntries(ar.metrics),ac=Object.fromEntries(ar.cumulative);
  assert(ar.dateValid);assert.equal(am['Published journal articles'],4);assert.equal(ac['Published journal articles'],5);assert.equal(am['Conference contributions'],6);assert.equal(am['Presentations delivered'],1);assert.equal(am['Upcoming accepted abstracts'],0);assert.equal(am['Completed review assignments'],64);assert.equal(am['Public dataset releases'],1);assert.equal(am['Accepted / forthcoming articles'],0);
  assert.equal(ac['Conference contributions'],10);assert.equal(ac['Documented certificates'],25);assert(am['Dated certificate records']<=25);
  console.log('PASS annual report metrics: '+JSON.stringify(am));
  console.log('PASS collaboration: '+ci.summary.people+' people; '+ci.summary.works+' records; '+ci.summary.coauthors+' named contributors; '+ci.summary.profiles+' full profiles');
  console.log('PASS: '+pages.length+' HTML pages, bold owner names, APA/IEEE citations, DOI + GitHub project icon links and preserved URLs');
}
main().catch(err=>{console.error(err);process.exitCode=1;});
