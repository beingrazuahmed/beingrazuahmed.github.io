/* Home-only progressive enhancement; original renderer and evidence remain the baseline. */
(()=>{
'use strict';
if(document.body.dataset.page!=='home')return;
// Static reading dock works before below-fold rendering and hands off to the canonical settings handler.
const earlyTop=document.querySelector('body > .accessibility-dock[data-mra-static-dock] #backToTop');
if(earlyTop&&earlyTop.dataset.mraReadingReady!=='true'){
 const syncTop=()=>{
  const offset=window.scrollY||window.pageYOffset||document.scrollingElement?.scrollTop||0;
  const show=offset>Math.min(360,window.innerHeight*.4);
  earlyTop.classList.toggle('is-visible',show);
  earlyTop.tabIndex=show?0:-1;
  earlyTop.setAttribute('aria-hidden',String(!show));
 };
 const earlyClick=event=>{
  if(event.detail===0){const target=document.querySelector('main h1')||document.querySelector('main');if(target){const had=target.hasAttribute('tabindex');if(!had)target.setAttribute('tabindex','-1');target.focus({preventScroll:true});if(!had)target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});}}
  const reduced=document.documentElement.dataset.motion==='reduced'||matchMedia('(prefers-reduced-motion:reduce)').matches;
  try{window.scrollTo({top:0,left:0,behavior:reduced?'auto':'smooth'});}catch{window.scrollTo(0,0);}
  if(reduced&&document.scrollingElement)document.scrollingElement.scrollTop=0;
 };
 window.addEventListener('scroll',syncTop,{passive:true});earlyTop.addEventListener('click',earlyClick);syncTop();
 earlyTop.__mraEarlyCleanup=()=>{window.removeEventListener('scroll',syncTop);earlyTop.removeEventListener('click',earlyClick);delete earlyTop.__mraEarlyCleanup;};
}
const main=document.getElementById('page-content');
const Q=(s,r=main)=>r.querySelector(s), A=(s,r=main)=>Array.from(r.querySelectorAll(s));
const E=(t,c,v)=>{const n=document.createElement(t);if(c)n.className=c;if(v!==undefined)n.textContent=v;return n};
const L=(t,u,c)=>{const n=E('a',c,t);n.href=u;return n};
const icons={book:'M4 4h7c3 0 5 2 5 4v13c0-3-2-4-5-4H4zM20 4v13c-2 0-3 1-4 4',shield:'M12 3l8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V7zM8 12l3 3 5-6',award:'M12 2a7 7 0 1 0 0 14 7 7 0 0 0 0-14M7 15l-2 7 7-3 7 3-2-7',data:'M3 6c0-5 18-5 18 0s-18 5-18 0zm0 0v12c0 5 18 5 18 0V6M3 12c0 5 18 5 18 0',talk:'M3 3h18v13H3zM12 16v5m-5 0h10M7 12V9m5 3V6m5 6V8',file:'M5 2h10l4 4v16H5zM15 2v5h4M8 12h8m-8 4h6',flow:'M3 3h6v6H3zm12 12h6v6h-6zM9 6h9v9M6 9v9h9',chart:'M3 3v18h18M6 16l5-6 4 3 6-8',code:'m7 6-5 6 5 6m10-12 5 6-5 6M14 4l-4 16',people:'M9 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M2 21v-3c0-5 14-5 14 0v3M16 5c6-1 6 8 0 7m2 3c4 0 4 3 4 6',spark:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',eye:'M2 12c5-10 15-10 20 0-5 10-15 10-20 0zm10-4a4 4 0 1 0 0 8 4 4 0 1 0 0-8'};
const svg=(d,view='0 0 24 24',cls='atlas-icon')=>{const n=document.createElementNS('http://www.w3.org/2000/svg','svg');n.setAttribute('viewBox',view);n.setAttribute('aria-hidden','true');n.setAttribute('focusable','false');if(cls)n.setAttribute('class',cls);const p=document.createElementNS(n.namespaceURI,'path');p.setAttribute('d',d);n.append(p);return n};
const I=k=>svg(icons[k]||icons.flow);
const section=t=>A(':scope > section').find(s=>Q('h2',s)?.textContent.trim()===t);
const links=(pairs)=>{const n=E('div','atlas-links');for(const [t,u] of pairs)n.append(L(t,u));return n};
let enhancing=false;
const portable=window.matchMedia('(max-width:1080px)').matches;
// Yield between genuine independent render batches, not a fixed idle delay.
const yieldForInput=()=>portable&&!document.hidden?(globalThis.scheduler?.yield?globalThis.scheduler.yield():new Promise(resolve=>setTimeout(resolve,0))):Promise.resolve();
async function enhance(){
 const D=window.MRA_V2;if(!D||!main||main.dataset.atlasReady||enhancing||!Q('.selected-works-grid'))return;
 enhancing=true;
 const outputs=D.outputs||[],service=D.service||[],pub=outputs.filter(x=>x.bucket==='published'&&x.outputKind!=='dataset'&&x.type!=='Dataset'),ris=(D.impactMetrics||[]).find(x=>x.label==='Research Interest Score'&&x.source==='ResearchGate'),total=service.reduce((n,x)=>n+Number(x.reviews||0),0);
 A(':scope > section').filter(s=>s.id!=='homeHero').forEach(s=>s.classList.add('atlas-section'));
 const role=Q('.hero-role-line');if(role&&!role.textContent.includes('Mentor'))role.append(' ',E('span','','·'),' Mentor');
 const intro=Q('.hero-intro');if(intro&&!Q('.atlas-affiliation'))intro.after(E('p','atlas-affiliation','Deep Statistical Learning and Research (DSLR) Lab · Department of Statistics and Data Science, PUST'));
 // Retain accepted/coming counts in the detailed metric grid; promote the dated RIS in the hero.
 if(ris){const chip=A('.hero-impact .impact-chip').find(n=>Q('span',n)?.textContent==='Accepted / Forthcoming');if(chip){Q('strong',chip).textContent=String(ris.value);const label=Q('span',chip);label.replaceChildren(L('Research Interest Score','research-impact-trends.html#research-interest'));chip.title='ResearchGate · recorded '+ris.date}}
 const metrics=A('.identity-metric-card'),metricGrid=Q('.identity-metrics-grid');
 const conferenceMetric=metrics.find(a=>Q('.identity-metric-label',a)?.textContent==='Conference contributions');
 const conferences=Number(conferenceMetric?.querySelector('strong')?.textContent||0);
 const events=Number(metrics.find(a=>Q('.identity-metric-label',a)?.textContent==='Conference events')?.querySelector('strong')?.textContent||0);
 const notes=['First author: '+pub.filter(x=>x.role==='First Author').length,service.length+' international journals','Verified gallery records','Mendeley Data','Conference record','Conference record','Separate from published work','ICASDS 2025'];
 metrics.forEach((a,i)=>{Q('.identity-metric-top',a)?.prepend(I(['book','shield','award','data','talk','talk','file','award'][i]));a.append(E('small','atlas-metric-note',notes[i]||''))});
 if(metricGrid&&ris){const n=E('div','atlas-current-line');n.append(E('strong','',String(ris.value)),E('span','','Research Interest Score · ResearchGate · recorded '+ris.date),L('Dated impact record','research-impact-trends.html#research-interest'));metricGrid.after(n)}
 Q('#peer-review-50-milestone .peer-review-milestone-copy')?.append(E('p','atlas-evidence-key','Historical milestone · current total: '+total+' completed invited reviews.'));
 await yieldForInput();
 // Study-specific graphical abstracts, not reproductions of measured figures.
 const plates={
 fastica:{label:'Blind-source separation',caption:'Method schematic · illustrative waveforms, not recorded signals.',body:'<g class="guide"><path d="M12 26H348M12 62H348M12 98H348"/></g><g class="panel"><rect x="12" y="15" width="92" height="96" rx="10"/><rect x="132" y="30" width="94" height="66" rx="10"/><rect x="254" y="15" width="94" height="96" rx="10"/></g><g class="ink"><path d="M22 43q7-17 14 0t14 0t14 0t14 0t14 0M22 82q5-7 10 0t10 0t10 0t10 0t10 0t10 0t10 0"/><path d="M264 43q7-14 14 0t14 0t14 0t14 0t14 0M264 82q9-9 18 0t18 0t18 0t18 0"/><path d="M105 63h25m-6-5 6 5-6 5M227 63h25m-6-5 6 5-6 5"/></g><g class="node"><circle cx="155" cy="51" r="5"/><circle cx="155" cy="75" r="5"/><circle cx="203" cy="51" r="5"/><circle cx="203" cy="75" r="5"/></g><g class="soft"><path d="M160 51l38 24M160 75l38-24M160 51h38M160 75h38"/></g><text x="58" y="126">Mixed audio</text><text x="179" y="91">FastICA</text><text x="301" y="126">Separated sources</text><text x="180" y="148" class="sub">Benchmark: FastICA · PCA · NMF</text>'},
 ckd:{label:'Stacked risk prediction',caption:'Method schematic · benchmark and synthetic data; not a clinical validation claim.',body:'<g class="panel"><rect x="10" y="39" width="79" height="72" rx="10"/><rect x="111" y="12" width="88" height="35" rx="8"/><rect x="111" y="57" width="88" height="35" rx="8"/><rect x="111" y="102" width="88" height="35" rx="8"/><rect x="224" y="46" width="66" height="58" rx="10"/><rect x="309" y="53" width="41" height="44" rx="8"/></g><g class="ink"><path d="M89 75h12V29h10M101 75h10M101 75v44h10M199 29h12v46h13M199 75h25M199 119h12V75M290 75h18m-5-4 5 4-5 4"/><path d="M21 56h55M21 65h55M21 74h55M21 83h55"/></g><g class="node"><circle cx="330" cy="68" r="5"/><circle cx="330" cy="83" r="5"/></g><text x="49" y="101">Risk factors</text><text x="155" y="34">Base learner 1</text><text x="155" y="79">Base learner 2</text><text x="155" y="124">Base learner …</text><text x="257" y="69">Meta</text><text x="257" y="84">learner</text><text x="330" y="115">Risk</text><text x="180" y="152" class="sub">Feature selection → stacking → evaluation</text>'},
 dib:{label:'Food image annotation',caption:'Annotation schematic · illustrative objects, not an original dataset photograph.',body:'<g class="panel"><rect x="11" y="13" width="150" height="123" rx="12"/><rect x="199" y="13" width="150" height="123" rx="12"/></g><g class="soft"><circle cx="86" cy="75" r="49"/><circle cx="274" cy="75" r="49"/></g><g class="food"><path d="M48 42q20-12 38 0l-3 35-37-3zM95 47q26-8 29 15l-12 21-20-10zM65 87q18-14 40 0l-7 25H73z"/><path d="M236 42q20-12 38 0l-3 35-37-3zM283 47q26-8 29 15l-12 21-20-10zM253 87q18-14 40 0l-7 25h-25z"/></g><g class="ink"><rect x="43" y="31" width="47" height="51" rx="1"/><rect x="90" y="40" width="39" height="47" rx="1"/><rect x="61" y="79" width="49" height="38" rx="1"/><path d="M164 75h32m-6-5 6 5-6 5"/></g><g class="outline"><path d="M236 42l17-8 21 8-3 35-37-3zM283 47l21-3 8 18-12 21-20-10zM253 87l18-9 22 9-7 25h-25z"/></g><text x="86" y="149">Bounding boxes</text><text x="274" y="149">Polygon masks</text>'},
 'dengue-forecast':{label:'Forecasting error · 2025',caption:'Reported 2025 wMAPE for two of four approaches; lower is better, superiority not established.',body:'<g class="guide"><path d="M127 27V112M180 27V112M233 27V112M286 27V112M339 27V112"/></g><g class="panel"><rect x="127" y="35" width="212" height="23" rx="5"/><rect x="127" y="78" width="212" height="23" rx="5"/></g><rect class="bar-a" x="127" y="35" width="128.26" height="23" rx="5"/><rect class="bar-b" x="127" y="78" width="197.90" height="23" rx="5"/><text x="119" y="43" class="left">District-informed</text><text x="119" y="55" class="left">bottom-up</text><text x="119" y="92" class="left">Direct national</text><text x="250" y="50" class="bar-value">12.10%</text><text x="320" y="93" class="bar-value">18.67%</text><text x="127" y="125">0</text><text x="180" y="125">5</text><text x="233" y="125">10</text><text x="286" y="125">15</text><text x="339" y="125">20%</text><text x="180" y="147" class="sub">Weighted mean absolute percentage error</text>'},
 'ai-employment':{label:'Multivariate survey analysis',caption:'Method schematic · conceptual workflow, not actual PCA scores or correspondence coordinates.',body:'<g class="panel"><rect x="12" y="18" width="100" height="116" rx="10"/><rect x="144" y="18" width="96" height="50" rx="9"/><rect x="144" y="84" width="96" height="50" rx="9"/><rect x="272" y="44" width="76" height="64" rx="10"/></g><g class="ink"><path d="M25 41h74M25 53h74M25 65h74M25 77h74M25 89h74M112 76h15V43h17M127 76v33h17M240 43h16v33h16M240 109h16V76"/><path d="M157 52V31m0 21h25m-25 0 17-16m-17 16 8-19M157 119V96m0 23h25"/></g><g class="node"><circle cx="164" cy="111" r="3"/><circle cx="174" cy="101" r="3"/><circle cx="178" cy="114" r="3"/></g><text x="62" y="119">Survey responses</text><text x="208" y="46">PCA</text><text x="211" y="105">Correspondence</text><text x="211" y="118">analysis</text><text x="310" y="70">AI &amp;</text><text x="310" y="84">employment</text><text x="180" y="152" class="sub">Statistical structure and associations</text>'}
 };
 A('.feature-work-card').forEach(a=>{const id=a.hash.replace('#output-',''),p=pub.find(x=>x.id===id),plot=plates[id],copy=Q('.feature-work-copy',a);if(!p||!plot||!copy)return;
 const meta=E('div','atlas-pub-meta');meta.append(E('strong','',p.venue+' · '+p.year),E('span','',p.role));copy.append(meta);
 const graphic=E('figure','atlas-plate atlas-graphic-abstract');graphic.dataset.study=id;
 const heading=E('div','atlas-graphic-heading');heading.append(E('span','','GRAPHICAL OVERVIEW'),E('strong','',plot.label));graphic.append(heading);
 const diagram=document.createElementNS('http://www.w3.org/2000/svg','svg');diagram.setAttribute('viewBox','0 0 360 160');diagram.setAttribute('aria-hidden','true');diagram.setAttribute('focusable','false');diagram.innerHTML=plot.body;
 graphic.append(diagram,E('figcaption','',plot.caption));copy.before(graphic);
 });
 const ds=outputs.find(x=>x.outputKind==='dataset'||x.type==='Dataset'),wrap=Q('.home-published-dataset');
 if(ds&&wrap){const block=E('div','atlas-dataset'),fig=E('figure'),pic=E('img'),path='assets/academic/projects/pust-food-dataset/fig05-detection-segmentation-annotations.webp';pic.src=path;pic.alt='Published food detection and polygon annotation examples';pic.width=1599;pic.height=680;pic.loading='lazy';pic.decoding='async';const a=L('',path);a.setAttribute('aria-label','Open published food image annotation figure');a.append(pic);fig.append(a);const cap=E('figcaption','','Figure 5, Yeasmin et al. (2026), Data in Brief 69, 113262. WebP, no crop. ');cap.append(L('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'));fig.append(cap);const side=E('div'),dl=E('dl','atlas-facts');for(const [k,v] of [['Original photographs',ds.originalImages],['Food classes',ds.classes]]){const row=E('div');row.append(E('dt','',k),E('dd','',String(v)));dl.append(row)}side.append(dl,E('p','atlas-evidence-key','Bounding boxes and polygons · published dataset version '+(ds.version||'2')),links([['Dataset DOI',ds.doi],['Published article','https://doi.org/10.1016/j.dib.2026.113262'],['Research case study','research-case-studies.html#cafeteria']]));block.append(fig,side);wrap.append(block)}
 await yieldForInput();
 const pipeline=Q('.home-under-review-work .home-status-output-grid'),pending=outputs.filter(x=>x.bucket==='under-review');
 if(pipeline&&pending.length){for(const p of pending){if(A('a',pipeline).some(a=>a.hash==='#output-'+p.id))continue;const a=L('','publications.html?status=under-review#output-'+p.id,'compact-output-card'),top=E('div','compact-output-top');top.append(E('span','compact-output-status',p.status),E('span','compact-output-arrow','↗'));a.append(top,E('h3','',p.title),E('p','',p.venue||'Editorial-process record'));pipeline.append(a)}
 const summary=E('div','atlas-pipeline'),number=E('div');number.append(E('strong','',String(pending.length)),E('small','','Editorial-process manuscripts'));const panel=E('div'),track=E('div','atlas-status-track'),list=E('ul','atlas-status-legend'),counts=new Map();for(const p of pending)counts.set(p.status,(counts.get(p.status)||0)+1);for(const [status,n] of counts){const segment=E('span');segment.style.flex=String(n);track.append(segment);list.append(E('li','',n+' '+status))}track.setAttribute('aria-hidden','true');panel.append(track,list);summary.append(number,panel);pipeline.before(summary)}
 await yieldForInput();
 const statement=section('Statistics, AI & decision-relevant evidence');if(statement){const grid=E('div','atlas-framework');for(const [key,t,s] of [['book','Statistical foundations','Study design · inference'],['flow','Predictive intelligence','Machine learning · deep learning'],['shield','Scientific credibility','Validation · reproducibility'],['eye','Decision relevance','Explainability · uncertainty']]){const n=E('div');n.append(I(key),E('strong','',t),E('small','',s));grid.append(n)}Q('.feature-band',statement)?.before(grid)}
 const themes=Q('.home-research-themes .research-theme-matrix');if(themes){themes.after(links([['Statistical learning','research-case-studies.html#ckd'],['Forecasting','research-case-studies.html#dengue'],['Audio signal processing','research-case-studies.html#fastica'],['Food computing','research-case-studies.html#cafeteria']]));const label=Q('.research-theme-column:nth-child(2) small',themes);if(label)label.textContent='Established areas & developing interests'}
 const evolution=Q('.research-evolution-track');if(evolution){const refs=[['FastICA study','publications.html#output-fastica'],['Dengue forecasting','publications.html#output-dengue-forecast'],['Current research direction','research.html']];A('.evolution-copy',evolution).forEach((n,i)=>{if(refs[i])n.append(links([refs[i]]))})}
 const leadership=Q('#home-leadership');if(leadership)A('h3',leadership).slice(0,2).forEach((h,i)=>h.prepend(I(i===0?'code':'talk'),' '));
 await yieldForInput();
 const field=Q('.field-survey-card');if(field){const bridge=Q('.field-survey-conference-bridge',field);if(bridge){const details=E('details','atlas-disclosure'),content=E('div');details.id='home-field-survey-evidence';details.append(E('summary','','Conference and journal publication evidence'),content);bridge.before(details);let next=bridge;while(next){const after=next.nextElementSibling;content.append(next);next=after}}}
 const net=section('Research guidance & collaboration');if(net){const groups=new Map();for(const p of D.people||[])groups.set(p.group,(groups.get(p.group)||0)+1);const bar=E('div','atlas-network-index');for(const [group,n] of groups){const x=E('span');x.append(E('b','',String(n)+' '),group);bar.append(x)}Q('.section-head',net)?.after(bar)}
 const knowledge=Q('#knowledge-studio');if(knowledge)A('.knowledge-hub-card',knowledge).forEach((a,i)=>Q('.knowledge-hub-symbol',a)?.replaceChildren(I(i?'file':'book')));
 await yieldForInput();
 const scholarly=section('Peer review & academic contribution');if(scholarly){const max=Math.max(1,...service.map(x=>Number(x.reviews)||0));A('.service-grid-v3 article',scholarly).forEach((n,i)=>{const rec=service[i];if(!rec)return;const bar=E('span','atlas-service-track'),fill=E('span');fill.style.width=(Number(rec.reviews)/max*100)+'%';bar.setAttribute('aria-hidden','true');bar.append(fill);Q('p',n)?.after(bar)});const line=E('div','atlas-current-line');line.append(E('strong','',String(total)),E('span','','Current record · '+service.length+' journals'),L('Historical milestone','#peer-review-50-milestone'));Q('.service-grid-v3',scholarly)?.after(line)}
 const news=Q('#research-in-the-news');if(news)Q('.section-head',news)?.after(E('p','atlas-evidence-key','Coverage classification: original science-news report · syndication · publisher-affiliated listing'));
 // Homepage is a curated showcase; the dedicated activity page retains the full chronological archive.
 const feed=Q('.milestone-home-grid');
 if(feed){
  const host=feed.closest('.container'),head=host&&Q('.section-head',host);
  const highlights=E('div','atlas-highlight-grid');
  const highlight=(key,value,title,description,href)=>{const a=L('',href,'atlas-highlight');const icon=E('span','atlas-highlight-icon');icon.append(I(key));const number=E('strong','atlas-highlight-number',String(value));a.append(icon,number,E('h3','',title),E('p','',description),E('span','atlas-highlight-link','Explore record ↗'));return a};
  highlights.append(highlight('book',pub.length,'Published research',pub.filter(x=>x.role==='First Author').length+' first-author articles · interdisciplinary journal research','publications.html?status=published'));
  if(ds)highlights.append(highlight('data',outputs.filter(x=>x.outputKind==='dataset'||x.type==='Dataset').length,'Open research data','Public, annotated food-image resource · reusable research evidence','publications.html?status=dataset'));
  highlights.append(highlight('talk',conferences,'Conference contributions',events+' conference events · scientific dissemination','conferences.html'));
  if(head){const kicker=Q('.section-kicker',head);if(kicker)kicker.textContent='Selected academic record';const desc=Q('p',head);if(desc)desc.textContent='Explore the published research, open scientific resources and conference contributions that shape my academic work.';head.after(highlights)}
  const originalSection=feed.closest('section'),archive=host&&Q('.section-action',host);
  const activitySection=E('section','section atlas-section atlas-activity-section');activitySection.id='home-latest-activity';activitySection.setAttribute('aria-labelledby','home-latest-activity-heading');
  const activityContainer=E('div','container'),latest=E('header','atlas-activity-heading section-head'),intro=E('div'),heading=E('h2','','Latest activity');heading.id='home-latest-activity-heading';
  intro.append(E('span','section-kicker','Research & scholarly news'),heading,E('p','','Recent developments in research, scholarly service and academic engagement.'));
  latest.append(intro,L('Explore full activity archive ↗','latest-activity.html','atlas-activity-archive'));
  if(originalSection&&host){originalSection.id=originalSection.id||'home-academic-highlights';originalSection.classList.add('atlas-academic-highlights');activitySection.append(activityContainer);activityContainer.append(latest,feed);if(archive)activityContainer.append(archive);originalSection.after(activitySection)}else{feed.before(latest)}
  const original=A('article',feed),seen=new Set(),chosen=[];
  const dates=x=>{const d=Date.parse(x.date);return Number.isFinite(d)?d:0};
  const updates=[...(D.latestUpdates||[])].filter(x=>!x.archiveOnly).sort((a,b)=>dates(b)-dates(a));
  const allowed=new Set(['Manuscript','Scholarly Service','Research Impact','Conference','Publication','Professional Development','Research Data & Code','Media Coverage']);
  for(const item of updates){const kind=item.type||'Research update';if(!allowed.has(kind)||seen.has(kind))continue;seen.add(kind);chosen.push(item);if(chosen.length===4)break}
  if(chosen.length){
   const fragment=document.createDocumentFragment();
   const iconMap={'Manuscript':'file','Scholarly Service':'shield','Research Impact':'chart','Conference':'talk','Publication':'book','Professional Development':'award','Research Data & Code':'data','Media Coverage':'file'};
   chosen.forEach((item,i)=>{
    const title=item.title||item.label||'Research update',kind=item.type||'Research update';
    const slug=[item.date,title].join('-').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    const a=original.find(n=>Q('h3',n)?.textContent.trim()===title)||E('article','activity-entry milestone-card');
    a.id='activity-'+slug;a.dataset.activityCategory=kind;a.classList.add('atlas-activity-story');if(i===0)a.classList.add('atlas-activity-lead');
    const top=E('div','atlas-story-top'),icon=E('span','atlas-story-icon');icon.append(I(iconMap[kind]||'spark'));top.append(icon,E('span','atlas-story-category',kind));
    const time=E('time','atlas-story-date',item.date||'');
    // Use brief editorial headlines on home; preserve original titles and complete detail in the archive.
    let storyTitle=title,storyDetail=item.detail||item.description||'',metric=null;
    if(kind==='Scholarly Service'&&/completed peer reviews/i.test(title)&&total){metric=String(total);storyTitle='Completed peer reviews';storyDetail='Invited manuscript evaluations across '+service.length+' international journals. Explore the current journal-wise record and reviewing certificates.'}
    if(kind==='Research Impact'&&ris&&/Research Interest Score/i.test(title)){metric=String(ris.value);storyTitle='Research Interest Score';storyDetail='Latest recorded ResearchGate research-interest observation. This is not a citation count.'}
    if(kind==='Conference'&&/presentation completed/i.test(title)){storyTitle='Research dissemination';storyDetail=title.replace(/^.*?:\s*/,'').replace(/\s*—\s*Paper\s*\d+$/i,'').replace(/oral presentation completed/i,'study presented')+'. '+(item.detail||'').split('. ').find(s=>s.includes('second author')||s.includes('research team'))?.replace(/\.$/,'')+'.';if(storyDetail.includes('undefined'))storyDetail=item.detail||title}
    if(kind==='Publication'){const id=(item.href||'').split('#output-')[1],record=pub.find(p=>p.id===id);if(record){storyTitle=record.id==='ai-employment'?'AI and employment in Bangladesh':record.id==='dengue-forecast'?'Nationwide dengue forecasting':record.title;storyDetail=record.venue+' · '+record.role+'. '+record.summary}}
    const heading=E('h3','',storyTitle),detail=E('p','atlas-story-detail',storyDetail);
    const foot=E('div','atlas-story-foot');foot.append(time);if(item.href)foot.append(L(item.linkLabel||'View related record',item.href,'timeline-milestone-link'));
    const copy=E('div','atlas-story-copy');if(metric!==null)copy.append(E('strong','atlas-story-metric',metric));copy.append(heading,detail);
    a.replaceChildren(top,copy,foot);fragment.append(a);
   });
   feed.replaceChildren(fragment);feed.classList.add('atlas-editorial-feed');
  }
 }
 await yieldForInput();
 const compass=Q('.portfolio-compass-v3');if(compass){const cards=A('.compass-card',compass),keys=['book','flow','talk','people','talk','award','people','chart','file','data','spark','file'];cards.forEach((a,i)=>{const mark=E('span','atlas-compass-mark');mark.append(I(keys[i]));a.prepend(mark);if(Q('h3',a)?.textContent==='Conferences'&&conferences)Q('p',a).textContent=events+' conference events · '+conferences+' conference contributions'});
 const toolbar=E('div','atlas-compass-toolbar'),label=E('label','','Explore by academic interest'),select=E('select');select.id='atlas-visitor';label.htmlFor=select.id;const choices={'All destinations':[],'Academic supervisors':['publications.html','academic.html','cv.html'],'Research collaborators':['projects.html','network.html','experience.html'],'Journal editors':['publications.html','experience.html','cv.html'],'Students & researchers':['resources.html','academic.html','experience.html']};for(const title of Object.keys(choices)){const op=E('option','',title);op.value=title;select.append(op)}toolbar.append(label,select,E('small','','Suggested pathways are highlighted; all destinations remain visible.'));compass.before(toolbar);select.addEventListener('change',()=>{const preferred=choices[select.value]||[];cards.forEach(a=>a.classList.toggle('atlas-compass-preferred',preferred.includes(a.getAttribute('href'))))})}
 const ask=Q('.research-intelligence-cta');if(ask)Q('div',ask)?.append(links([['Published research','publications.html?status=published'],['Research methods','research.html#research-methods-explorer'],['Peer-review record','experience.html#editorial-peer-review'],['Collaboration','contact.html']]));
 // Compact the original navigation and current-status cards using the new scoped layout.
 main.classList.add('atlas-ready');
 main.dataset.atlasReady='true';
 enhancing=false;
}
const start=()=>{enhance().catch(error=>{enhancing=false;console.error('Homepage atlas enhancement failed:',error)});};
document.addEventListener('mra:page-rendered',start);
if(window.__MRA_PAGE_RENDERED__==='home')start();
})();
