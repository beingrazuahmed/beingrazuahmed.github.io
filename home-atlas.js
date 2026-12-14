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
 const plates={
 fastica:['M3 36h114M4 36c9 0 9-23 18-23s9 46 18 46 9-31 18-31 9 16 18 16 9-24 18-24 9 16 22 16','Controlled audio separation · schematic'],
 ckd:['M4 7h23v15H4zM4 29h23v15H4zM4 51h23v15H4zM27 14l27 22M27 36h27M27 58l27-22M54 23h25v26H54zM79 36h26m-5-5 5 5-5 5','Stacking workflow · schematic'],
 dib:['M60 3a42 33 0 1 0 0 66 42 33 0 1 0 0-66M25 16h39v30H25zm43 20h25v22H68zM28 20l29-2 5 20-28 6z','Detection + segmentation · schematic'],
 'dengue-forecast':['M4 11h65v17H4zM4 43h100v17H4z','2025 wMAPE: district-informed 12.10%; direct national 18.67%. Two of four approaches; superiority not established.'],
 'ai-employment':['M4 7h29v58H4zM9 17h18M9 26h18M9 35h18M9 44h18M9 53h18M33 36h25m-5-5 5 5-5 5M63 14h20v20H63zM91 38h25v25H91zM83 24l19 14','Survey → PCA / correspondence analysis · schematic']
 };
 A('.feature-work-card').forEach(a=>{const id=a.hash.replace('#output-',''),p=pub.find(x=>x.id===id),plot=plates[id],copy=Q('.feature-work-copy',a);if(!p||!plot||!copy)return;
 const meta=E('div','atlas-pub-meta');meta.append(E('strong','',p.venue+' · '+p.year),E('span','',p.role));copy.append(meta);
 const graphic=E('div','atlas-plate');graphic.append(svg(plot[0],'0 0 120 72',''),E('small','',plot[1]));copy.before(graphic);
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
 const feed=Q('.milestone-home-grid');if(feed&&ris&&!A('h3',feed).some(x=>x.textContent.includes('reaches '+ris.value))){const old=A('article',feed).find(x=>Q('h3',x)?.textContent.includes('Research Interest Score'));if(old)Q('h3',old).textContent+=' · historical observation';const item=E('article','activity-entry milestone-card atlas-activity-current'),meta=E('div','milestone-meta');meta.append(E('span','milestone-category','Research Impact'),E('time','',ris.date));item.append(meta,E('h3','','Research Interest Score reaches '+ris.value),E('p','','ResearchGate · recorded '+ris.date+'. This is a dated research-interest measure, not a citation count.'),L('View dated research impact observations →','research-impact-trends.html#research-interest','timeline-milestone-link'));const first=A('article',feed).find(n=>new Date(Q('time',n)?.textContent||'')<new Date(ris.date));if(first)first.before(item);else feed.append(item)}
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
