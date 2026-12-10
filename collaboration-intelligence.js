(() => {
'use strict';
const arr=x=>Array.isArray(x)?x:[],norm=x=>String(x||'').normalize('NFKD').toLowerCase().replace(/^(?:(?:prof|dr)\.?\s+)+/,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim(),key=x=>norm(x).replace(/ /g,'-'),ownerKey=key('Md. Razu Ahmed');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={published:'Published article',accepted:'Accepted / forthcoming',dataset:'Published dataset',editorial:'Editorial process',conference:'Conference contribution',upcoming:'Upcoming conference acceptance',innovation:'Collaborative innovation'};
const short={fastica:'FastICA',ckd:'CKD',dib:'Food image article','dengue-forecast':'Dengue forecasting','ai-employment':'AI & employment','pust-cafeteria-dataset':'Food image dataset','bs-ccfs-heart-disease':'Heart disease','dr':'Retinopathy','hcv':'HCV','beyond-burden':'Dengue preparedness','food-billing':'Cafeteria billing','sentiment':'Sentiment','academic-performance':'Academic performance'};
function parseAuthors(x){
 const a=x.publicationAuthors||x.authors;
 if(Array.isArray(a))return a.map(v=>typeof v==='string'?{name:v}:v).filter(v=>v?.name);
 if(typeof a==='string')return a.replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰*]/g,'').replace(/,\s*and\s+/gi,', ').replace(/\s+and\s+/gi,', ').split(',').map(name=>({name:name.trim()})).filter(v=>v.name);
 return [];
}
function build(D=window.MRA_V2||{}){
 const people=new Map(),works=[],byTitle=new Map();
 function person(name,profile){
  const k=key(name);if(!k||k===ownerKey)return null;
  let p=people.get(k);if(!p){p={id:k,name,group:'Author-list contributor',profilePage:'',affiliation:'',roles:[],orcid:'',publicationAffiliations:[],interests:[],works:[]};people.set(k,p);}
  if(profile){p.name=profile.name;p.group=profile.group||'Academic network';p.profilePage=profile.profilePage||'';p.affiliation=profile.affiliation||'';p.roles=arr(profile.roles);p.interests=arr(profile.researchInterests).filter(t=>typeof t==='string');p.orcid=arr(profile.links).find(x=>x.label==='ORCID')?.url||p.orcid;}
  return p;
 }
 arr(D.people).filter(p=>p.id!=='rezwan-babu'&&norm(p.name)!=='rezwan babu').forEach(p=>person(p.name,p));
 function add(x,category,href,venue,year,authors,affiliations){
  if(!x.title||!x.id)return;
  const w={id:x.id,title:x.title,short:short[x.id]||x.paperId&&((venue||'Conference')+' · '+x.paperId)||x.title,category,status:x.status||labels[category],venue:venue||x.venue||x.repository||'',year:year||x.year||'',href,doi:x.doi||'',authors:[],participants:[],complete:authors.length>0,domains:arr(x.tags).filter(t=>typeof t==='string')};
  authors.forEach((a,index)=>{
   const name=a.name,k=key(name);if(!k)return;
   w.authors.push({name,position:index+1,corresponding:!!a.corresponding});
   if(k===ownerKey)return;
   const p=person(name);if(!p)return;
   if(!p.orcid&&/^https:\/\/orcid\.org\/[\dX-]+$/i.test(a.orcid||''))p.orcid=a.orcid;
   for(const idx of [a.affiliation,...arr(a.otherAffiliations)]){if(Number.isInteger(idx)&&affiliations[idx-1]&&!p.publicationAffiliations.includes(affiliations[idx-1]))p.publicationAffiliations.push(affiliations[idx-1]);}
   if(!w.participants.some(v=>v.id===k))w.participants.push({id:k,position:index+1,source:'Author list',corresponding:!!a.corresponding});
  });
  works.push(w);byTitle.set(norm(w.title),w);return w;
 }
 arr(D.outputs).forEach(x=>{const cat=x.outputKind==='dataset'||x.type==='Dataset'?'dataset':x.bucket==='published'?'published':x.bucket==='accepted'?'accepted':'editorial';add(x,cat,'publications.html#output-'+x.id,x.venue||x.repository,x.year,parseAuthors(x),arr(x.authorAffiliations));});
 arr(D.conferences).forEach(e=>arr(e.papers).forEach((p,i)=>add({...p,id:e.id+'-'+(p.paperId||i+1)},'conference','conferences.html',e.event||e.title,String(e.date||'').match(/20\d{2}/)?.[0],parseAuthors(p),[])));
 arr(D.upcomingConferenceSubmissions).filter(x=>/accepted/i.test(x.status||'')&&!/wait/i.test(x.status||'')).forEach(x=>add({...x,status:x.presentationStatus||x.status},x.presentationStatus==='Oral Presentation Completed'?'conference':'upcoming','conferences.html#'+x.id,x.event,String(x.date||'').match(/20\d{2}/)?.[0],parseAuthors(x),[]));
 // A public profile can document a shared editorial work when its full author list is not published.
 // Do not infer an author position or a complete list from these profile references.
 arr(D.people).forEach(x=>{const p=people.get(key(x.name));if(!p)return;arr(x.sharedEditorial).forEach(s=>{const w=byTitle.get(norm(s.title));if(w?.category==='editorial'&&!w.complete&&!w.participants.some(v=>v.id===p.id))w.participants.push({id:p.id,position:null,source:'Public shared-work profile'});});});
 const partner=people.get(key('Muhammad Ziaul Haque'));
 if(partner&&arr(D.leadership).some(x=>x.id==='socionova')){works.push({id:'bazarbondhu-ai',title:'BazarBondhu AI · Team SocioNova',short:'BazarBondhu AI',category:'innovation',status:'Capstone demonstration',venue:'AI Navigator',year:2026,href:'projects.html#bazarbondhu-ai',authors:[],participants:[{id:partner.id,position:null,source:'Documented co-development'}],complete:false,domains:['Responsible AI','Budget-aware planning']});}
 for(const w of works)for(const e of w.participants){const p=people.get(e.id);if(p)p.works.push(w.id);}
 const all=[...people.values()].sort((a,b)=>a.name.localeCompare(b.name));
 return {people:all,works,labels,summary:{people:all.length,coauthors:all.filter(p=>works.some(w=>['published','accepted','dataset','editorial','conference','upcoming'].includes(w.category)&&w.participants.some(e=>e.id===p.id&&e.source==='Author list'))).length,profiles:all.filter(p=>p.profilePage).length,works:works.length}};
}
window.MRA_COLLABORATION={build,labels,key};
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id);
function start(){
 const page=document.body.dataset.page,main=$('page-content')||document.querySelector('main');
 if(!main||!window.MRA_V2)return;
 // A deferred page render may replace the shortcut; repeated lifecycle events must not duplicate it.
 if(page!=='network'&&main.querySelector('.ci-shortcut'))return;
 const M=build(),{people,works}=M;
 const link=(href,label)=>'<a href="'+esc(href)+'">'+esc(label)+' ↗</a>';
 if(page!=='network'){
  if(['home','publications','projects','dashboard','network-profile'].includes(page)||location.pathname.endsWith('/cv.html')){
   const box=document.createElement('aside');box.className='ci-shortcut';const id=document.body.dataset.person||'shamim-reza';const selected=page==='network-profile'?people.find(p=>p.profilePage===location.pathname.split('/').pop())||people.find(p=>p.id===id):null;
   box.innerHTML='<div><strong>Research Collaboration Intelligence</strong><p>'+esc(selected?'Explore shared research records for '+selected.name+'.':'Explore authorship, academic relationships, institutions and documented research connections.')+'</p></div>'+link('network.html'+(selected?'?person='+encodeURIComponent(selected.id):'')+'#collaboration-intelligence','Explore collaboration hub');main.append(box);
  }return;
 }
 if($('collaboration-intelligence'))return;
 const section=document.createElement('section');section.id='collaboration-intelligence';section.className='ci-section section alt';
 section.innerHTML='<div class="container"><header class="ci-head"><div><span class="section-kicker">Research collaboration intelligence</span><h2>Research evidence and authorship</h2><p>Explore the public academic network and complete available author lists. Mentorship and innovation are distinct from authorship; editorial-stage work is not published research.</p></div><a class="ci-back" href="#ci-profile-directory">Back to academic profiles ↑</a></header><div class="ci-stats">'+[[M.summary.people,'Documented people'],[M.summary.coauthors,'Named co-authors / contributors'],[M.summary.profiles,'Detailed profiles'],[M.summary.works,'Linked records']].map(([n,l])=>'<div><strong>'+n+'</strong><span>'+esc(l)+'</span></div>').join('')+'</div><div class="ci-legend">'+Object.entries(labels).map(([k,v])=>'<span class="ci-kind ci-'+k+'">'+esc(v)+'</span>').join('')+'</div><div class="ci-controls"><label>Search name, institution or method<input id="ciSearch" type="search" placeholder="e.g. Feroz Ali, Sunway, LightGBM"></label><label>Record category<select id="ciCategory"><option value="">All categories</option>'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join('')+'</select></label><label>Academic relationship<select id="ciGroup"><option value="">All relationships</option>'+[...new Set(people.map(p=>p.group))].map(g=>'<option value="'+esc(g)+'">'+esc(g)+'</option>').join('')+'</select></label><button class="btn" type="button" id="ciReset">Reset</button></div><p id="ciCount" role="status" aria-live="polite"></p><div class="ci-map-scroll" id="ciMap" aria-label="Interactive relationship diagram"></div><div class="ci-explorer"><div class="ci-people" id="ciPeople" aria-label="Select a researcher"></div><article class="ci-detail" id="ciDetail" aria-live="polite"></article></div><h3 class="ci-heading">Shared-work matrix</h3><p class="ci-note">A dot means a named author-list connection or a separately identified public shared-work relationship. An empty cell means no documented connection in this record, not proof of no collaboration.</p><div class="ci-matrix" id="ciMatrix" tabindex="0" aria-label="Scrollable collaboration matrix"></div><h3 class="ci-heading">Institutional connections</h3><p class="ci-note">Recorded profile affiliations and publication-time affiliations are shown separately. They do not establish institutional partnerships.</p><div id="ciInstitutions" class="ci-institutions"></div><h3 class="ci-heading">Research domains & timeline</h3><div id="ciTimeline" class="ci-institutions"></div><aside class="ci-scope"><strong>Collaboration opportunities</strong><p>Discuss statistical modelling, reproducible computational research, responsible AI and interdisciplinary public-health projects. Existing public records only; no confidential manuscripts or editorial correspondence are exposed.</p>'+link('contact.html','Discuss collaboration')+'</aside></div>';
 const anchor=main.querySelector('.network-section');
 const panel=document.createElement('details');panel.className='ci-disclosure';
 const heading=document.createElement('summary');heading.innerHTML='<span><strong>Research collaboration explorer</strong><small>Complete available author lists, shared-work matrix and institutional records</small></span><span class="ci-disclosure-indicator" aria-hidden="true"></span>';
 panel.append(heading);
 const inner=section.firstElementChild;const content=document.createElement('div');content.className='ci-disclosure-content';
 while(inner.firstChild)content.append(inner.firstChild);
 panel.append(content);inner.append(panel);
 if(anchor){
  anchor.id='ci-profile-directory';
  anchor.classList.add('academic-relationship-portfolio');
  const profiles=arr(window.MRA_V2.people).filter(p=>p.id!=='rezwan-babu'&&norm(p.name)!=='rezwan babu');
  const groups=[...anchor.querySelectorAll('.network-group')];
  const chapters=[
   {label:'Academic guidance',description:'Research supervision, scholarly advice and the academic foundations of my work.',short:'Guidance'},
   {label:'Senior collaboration',description:'Departmental seniors and experienced researchers with whom I share research activities.',short:'Senior collaboration'},
   {label:'Peer collaboration',description:'Batchmates and research partners contributing to joint scholarship and interdisciplinary projects.',short:'Peer collaboration'},
   {label:'Junior collaboration',description:'Research engagement, knowledge sharing and mentoring relationships with junior colleagues.',short:'Junior collaboration'}
  ];
  const nav=document.createElement('nav');nav.className='network-chapter-nav';nav.setAttribute('aria-label','Academic network chapters');
  function evidenceFor(profile,card){
   const p=people.find(v=>v.id===key(profile.name));if(!p)return;
   const records=works.filter(w=>w.participants.some(e=>e.id===p.id));
   if(!records.length)return;
   const categories=['published','dataset','accepted','conference','upcoming','innovation','editorial'];
   const counts=categories.map(k=>({k,n:records.filter(w=>w.category===k).length})).filter(v=>v.n);
   const singular={published:'published article',dataset:'public dataset',accepted:'accepted article',conference:'conference contribution',upcoming:'conference acceptance',innovation:'innovation project',editorial:'editorial-stage record'};
   const plural={published:'published articles',dataset:'public datasets',accepted:'accepted articles',conference:'conference contributions',upcoming:'conference acceptances',innovation:'innovation projects',editorial:'editorial-stage records'};
   const evidence=document.createElement('div');evidence.className='network-evidence';
   const ordered=categories.flatMap(k=>records.filter(w=>w.category===k));
   const spotlight=ordered.filter(w=>['published','dataset','accepted','conference','innovation'].includes(w.category)).slice(0,profile.id==='shamim-reza'?2:1);
   evidence.innerHTML='<h4>Shared scholarship</h4><p class="network-evidence-types">'+counts.map(v=>esc(v.n+' '+(v.n===1?singular[v.k]:plural[v.k]))).join(' · ')+'</p>'+spotlight.map(w=>'<a class="network-evidence-work" href="'+esc(w.href)+'"><small>'+esc(labels[w.category])+'</small><span>'+esc(w.title)+'</span></a>').join('')+'<a class="network-evidence-link" href="network.html?person='+encodeURIComponent(p.id)+'#collaboration-intelligence">Explore shared research records <span aria-hidden="true">↗</span></a>';
   const shared=card.querySelector('.network-shared');if(shared)shared.before(evidence);else card.querySelector('.network-person-body')?.append(evidence);
  }
  groups.forEach((g,i)=>{
   const chapter=chapters[i]||{label:'Academic relationships',description:'Documented academic connections.',short:'Relationships'};
   g.id='academic-network-group-'+(i+1);
   const head=g.querySelector('.network-group-head'),original=head?.querySelector('h2,h3')?.textContent||chapter.label;
   if(head){head.innerHTML='<div class="network-chapter-index">Chapter '+String(i+1).padStart(2,'0')+'</div><h2>'+esc(original)+'</h2><p>'+esc(chapter.description)+'</p>';}
   const a=document.createElement('a');a.href='#'+g.id;a.innerHTML='<small>'+String(i+1).padStart(2,'0')+'</small><span>'+esc(chapter.short)+'</span>';nav.append(a);
   const board=g.querySelector('.network-board');
   for(const card of [...g.querySelectorAll('.network-person-card')]){
    const profile=profiles.find(p=>norm(p.name)===norm(card.querySelector('h3')?.textContent));if(!profile)continue;
    card.id='academic-person-'+profile.id;
    const body=card.querySelector('.network-person-body'),media=card.querySelector('.network-person-media'),name=card.querySelector('h3');
    if(!body||!media||!name)continue;
    const identity=document.createElement('div');identity.className='network-identity';
    const role=card.querySelector('.network-roleline');
    const headline=document.createElement('p');headline.className='network-profile-headline';headline.textContent=profile.headline||arr(profile.roles).join(' · ');
    const roleText=arr(profile.profileBadges).filter(Boolean).join(' · ');
    if(role){role.textContent=roleText||arr(profile.roles).join(' · ');}
    identity.append(name);if(role)identity.append(role);if(headline.textContent)identity.append(headline);
    const affiliation=body.querySelector('.network-affiliation');if(affiliation)identity.append(affiliation);
    const chips=body.querySelector('.network-role-chips');if(chips)chips.remove();
    const top=document.createElement('div');top.className='network-identity-row';top.append(media,identity);body.prepend(top);
    const note=body.querySelector('.network-person-relationship-note');
    if(profile.relationship&&typeof profile.relationship.detail==='string'&&profile.relationship.detail){
     const detail=note||document.createElement('div');detail.className='network-person-relationship-note';
     detail.innerHTML='<span>'+esc(profile.relationship.title||'Academic relationship')+'</span><p>'+esc(profile.relationship.detail)+'</p>';
     if(!note){const desc=body.querySelector('.network-description');if(desc)desc.after(detail);else top.after(detail);}
    }
    evidenceFor(profile,card);
    const shared=body.querySelector('.network-shared');if(shared){const summary=shared.querySelector('summary');if(summary){const count=summary.querySelector('span');summary.textContent='All shared work & activities';if(count)summary.append(count);}}
    const action=body.querySelector('.network-person-profile-action a');if(action)action.textContent='Read full academic profile →';
    if(profile.id==='shamim-reza'){card.classList.add('network-primary-supervisor');const tag=document.createElement('p');tag.className='network-supervision-label';tag.textContent='Primary research supervision';body.prepend(tag);board?.prepend(card);const img=media.querySelector('img');if(img){img.loading='eager';img.setAttribute('fetchpriority','high');}}
   }
  });
  const container=anchor.firstElementChild;
  container.prepend(nav);
  const hero=main.querySelector('.hero.compact');
  if(hero){
   hero.classList.add('network-editorial-hero');
   const heroContainer=hero.querySelector('.container');
   if(heroContainer)heroContainer.innerHTML='<div class="network-hero-main"><p class="network-hero-kicker">Md. Razu Ahmed / Academic portfolio</p><h1>Academic Network <span>&amp; Impact</span></h1><p class="lede">The people, relationships and shared scholarship that shape my academic journey.</p></div><div class="network-hero-context"><p>From research supervision and academic guidance to peer collaboration and mentoring, this page documents the relationships behind my research.</p><a href="#academic-network-group-1">Explore the academic network <span aria-hidden="true">↓</span></a></div>';
  }
  anchor.after(section);
 }else main.append(section);
 for(const [id,title] of [['ciMap','Relationship diagram'],['ciMatrix','Shared-work matrix'],['ciInstitutions','Institutional connections'],['ciTimeline','Research domains & timeline']]){
  const node=$(id);if(!node)continue;
  const disclosure=document.createElement('details');disclosure.className='ci-secondary';
  const summary=document.createElement('summary');summary.textContent=title;disclosure.append(summary);
  if(id!=='ciMap'){
   const previous=node.previousElementSibling;
   const head=previous?.matches('.ci-note')?previous.previousElementSibling:previous;
   if(head?.matches('.ci-heading')){head.before(disclosure);head.remove();if(previous?.matches('.ci-note'))disclosure.append(previous);}else node.before(disclosure);
  }else node.before(disclosure);
  disclosure.append(node);
 }
 const q=$('ciSearch'),cat=$('ciCategory'),group=$('ciGroup');const defaultPerson=people.find(p=>p.id===key('Md. Shamim Reza'))?.id||people[0]?.id;let selected=new URLSearchParams(location.search).get('person')||defaultPerson;
 function filtered(){
  const words=norm(q.value).split(' ').filter(Boolean),w=works.filter(w=>!cat.value||w.category===cat.value);
  const rows=people.filter(p=>(!group.value||p.group===group.value)&&(!cat.value||w.some(x=>p.works.includes(x.id)))&&words.every(word=>norm([p.name,p.group,p.affiliation,...p.roles,...p.interests,...p.publicationAffiliations,...w.filter(x=>p.works.includes(x.id)).flatMap(x=>[x.title,...x.domains])].join(' ')).includes(word)));
  return {rows,w};
 }
 function draw(){
  const {rows,w}=filtered();if(!rows.some(p=>p.id===selected))selected=rows[0]?.id||'';
  $('ciCount').textContent=rows.length+' people · '+w.length+' records in selected category';
  const height=Math.max(240,Math.ceil(rows.length/2)*44+46),cx=400,cy=height/2,spots=rows.map((p,i)=>({p,x:i%2?586:214,y:32+Math.floor(i/2)*44,side:i%2?1:-1}));
  $('ciMap').innerHTML=rows.length?'<svg viewBox="0 0 800 '+height+'" role="group" aria-label="Researcher-centred network diagram"><g class="ci-map-lines">'+spots.map(o=>'<line x1="'+cx+'" y1="'+cy+'" x2="'+o.x+'" y2="'+o.y+'" class="'+(o.p.id===selected?'ci-map-active':'')+'"/>').join('')+'</g><circle class="ci-map-owner" cx="'+cx+'" cy="'+cy+'" r="57"/><text class="ci-map-owner-text" x="'+cx+'" y="'+(cy-5)+'" text-anchor="middle">Md. Razu</text><text class="ci-map-owner-text" x="'+cx+'" y="'+(cy+12)+'" text-anchor="middle">Ahmed</text>'+spots.map(o=>'<g data-ci-person="'+esc(o.p.id)+'" tabindex="0" role="button" aria-pressed="'+(o.p.id===selected)+'" aria-label="Select '+esc(o.p.name)+'" class="ci-map-person '+(o.p.id===selected?'ci-map-selected':'')+'"><title>'+esc(o.p.name)+' — '+esc(o.p.group)+'</title><circle cx="'+o.x+'" cy="'+o.y+'" r="9"/><text x="'+(o.x+o.side*15)+'" y="'+(o.y+4)+'" text-anchor="'+(o.side===1?'start':'end')+'">'+esc(o.p.name.replace(/^(?:(?:Prof|Dr)\\.?\\s+)+/i,''))+'</text></g>').join('')+'</svg>':'<p class="ci-note">No relationships match the selected filters.</p>';
  
  $('ciPeople').innerHTML=rows.map(p=>'<button type="button" data-ci-person="'+esc(p.id)+'" aria-pressed="'+(p.id===selected)+'"><strong>'+esc(p.name)+'</strong><span>'+esc(p.group)+' · '+w.filter(x=>p.works.includes(x.id)).length+' connections</span></button>').join('')||'<p>No matching people.</p>';
  const p=rows.find(p=>p.id===selected),records=p?w.filter(x=>p.works.includes(x.id)):[];
  $('ciDetail').innerHTML=p?'<span class="section-kicker">Selected researcher</span><h3>'+esc(p.name)+'</h3><p>'+esc(p.group)+'</p><p>'+esc(p.affiliation||'No current profile affiliation recorded')+'</p><p>'+esc(p.roles.join(' · '))+'</p><div class="ci-links">'+(p.profilePage?link(p.profilePage,'Full academic profile'):'')+(p.orcid?link(p.orcid,'ORCID'):'')+'</div><div class="ci-graph"><div class="ci-node">Md. Razu Ahmed</div><div class="ci-edge" aria-hidden="true">↔</div><div class="ci-node">'+esc(p.name)+'</div></div><p class="ci-note">'+records.length+' documented shared records under current filters</p><div class="ci-records">'+records.map(x=>{const e=x.participants.find(e=>e.id===p.id);return '<article><span class="ci-kind ci-'+x.category+'">'+esc(labels[x.category])+'</span><h4>'+esc(x.title)+'</h4><p>'+esc([x.venue,x.status,x.year,e.source,e.position?'Author '+e.position:''].filter(Boolean).join(' · '))+'</p>'+(x.complete?'<details><summary>Author order ('+x.authors.length+')</summary><ol>'+x.authors.map(a=>'<li>'+esc(a.name)+(a.corresponding?' · Corresponding author':'')+'</li>').join('')+'</ol></details>':'<p class="ci-note">Full author list not available in this record; no author order inferred.</p>')+link(x.href,'Research record')+(x.doi?' · '+link(x.doi,'DOI'):'')+'</article>';}).join('')+'</div>':'<p>No researcher matches your filters.</p>';
  const matrixWorks=w.filter(x=>rows.some(p=>p.works.includes(x.id)));
  $('ciMatrix').innerHTML=rows.length&&matrixWorks.length?'<table><thead><tr><th scope="col">Researcher</th>'+matrixWorks.map(x=>'<th scope="col"><a class="ci-'+x.category+'" href="'+esc(x.href)+'" title="'+esc(x.title)+'">'+esc(x.short)+'</a></th>').join('')+'</tr></thead><tbody>'+rows.map(p=>'<tr><th scope="row"><button type="button" data-ci-person="'+esc(p.id)+'">'+esc(p.name)+'</button></th>'+matrixWorks.map(x=>{const e=x.participants.find(e=>e.id===p.id);return '<td>'+ (e?'<span class="ci-dot ci-'+x.category+'" title="'+esc(e.source)+'" aria-label="'+esc(e.source)+'">●</span>':'<span aria-label="No documented link">—</span>')+'</td>';}).join('')+'</tr>').join('')+'</tbody></table>':'<p>No shared records under current filters.</p>';
  const institutions=new Map();for(const p of rows){for(const [kind,values] of [['Profile affiliation',p.affiliation?[p.affiliation]:[]],['Publication-time affiliation',p.publicationAffiliations]])for(const v of values){const k=kind+'|'+v;if(!institutions.has(k))institutions.set(k,{kind,name:v,people:new Set()});institutions.get(k).people.add(p.name);}}
  $('ciInstitutions').innerHTML=[...institutions.values()].map(v=>'<article><small>'+esc(v.kind)+'</small><h4>'+esc(v.name)+'</h4><p>'+esc([...v.people].join(' · '))+'</p></article>').join('')||'<p>No affiliation records match.</p>';
  const displayed=w.filter(x=>rows.some(p=>p.works.includes(x.id)));const years=[...new Set(displayed.map(x=>String(x.year||'Year not recorded')))].sort().reverse();
  const domains=[...new Set(displayed.flatMap(x=>x.domains))].sort();
  $('ciTimeline').innerHTML='<article><small>Recorded method and topic tags</small><p>'+esc(domains.join(' · ')||'No tags recorded')+'</p></article>'+years.map(y=>'<article><h4>'+esc(y)+'</h4>'+displayed.filter(x=>String(x.year||'Year not recorded')===y).map(x=>'<p>'+link(x.href,x.short)+' · '+esc(labels[x.category])+'</p>').join('')+'</article>').join('');
 }
 section.addEventListener('keydown',e=>{const b=e.target.closest('g[data-ci-person]');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selected=b.dataset.ciPerson;draw();[...section.querySelectorAll('g[data-ci-person]')].find(x=>x.dataset.ciPerson===selected)?.focus();}});
 section.addEventListener('click',e=>{const b=e.target.closest('[data-ci-person]');if(b){selected=b.dataset.ciPerson;draw();const next=[...section.querySelectorAll('[data-ci-person]')].find(x=>x.dataset.ciPerson===selected);next?.focus();}});
 q.addEventListener('input',draw);cat.addEventListener('change',draw);group.addEventListener('change',draw);$('ciReset').addEventListener('click',()=>{q.value='';cat.value='';group.value='';selected=defaultPerson;draw();q.focus();});
 let initialized=false;
 function openPanel(){if(!initialized){draw();initialized=true;}}
 panel.addEventListener('toggle',()=>{if(panel.open)openPanel();});
 function handleDeepLink(){if(location.hash==='#collaboration-intelligence'||/^#ci(?:Detail|Matrix|Map|Institutions|Timeline|People|Search|Category|Group)$/.test(location.hash)||new URLSearchParams(location.search).has('person')){panel.open=true;openPanel();const target=location.hash.slice(1);const node=$(target);if(node){const disclosure=node.closest('.ci-secondary');if(disclosure)disclosure.open=true;requestAnimationFrame(()=>node.scrollIntoView());}}}
 window.addEventListener('hashchange',handleDeepLink);handleDeepLink();
}
// Portable core routes can replace their main content after DOMContentLoaded.
// Reconcile shortcuts after the canonical render event; leave other routes unchanged.
document.addEventListener('mra:page-rendered',()=>{if(['home','publications','dashboard'].includes(document.body.dataset.page))start();});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();