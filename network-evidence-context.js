/* Network-only progressive enhancement; canonical model remains the source. */
(()=>{
'use strict';
const arr=x=>Array.isArray(x)?x:[],norm=x=>String(x||'').normalize('NFKC').toLowerCase().trim();
const chapters={
 'Academic Guidance & Advisors':['Guidance','Research supervision, scholarly guidance and academic mentorship.'],
 'International Research Collaborators':['International collaboration','Documented external research guidance and international collaboration.'],
 'Departmental Seniors & Senior Collaborators':['Senior collaboration','Departmental seniors and experienced research collaborators.'],
 'Peer & Batchmate Research Collaborators':['Peer collaboration','Batchmates and peers contributing to shared scholarship.'],
 'Junior Collaborators & Mentees':['Junior collaboration','Junior academic colleagues, collaboration and mentoring relationships.']
};
function build(D,C,T){
 const M=C.build(D),works=new Map(M.works.map(w=>[w.id,w])),outputs=new Map(arr(D.outputs).map(x=>[x.id,x])),tax=new Map(arr(T?.records).map(x=>[x.id,x]));
 if(T?.version!==1||tax.size!==outputs.size||tax.size!==arr(T.records).length||[...outputs.keys()].some(id=>!tax.has(id)))throw Error('Taxonomy coverage mismatch');
 const supported=(x,e)=>e&&['title','tags','summary','highlight','annotationFormats'].includes(e.field)&&norm(e.term)&&(Array.isArray(x[e.field])?x[e.field].some(v=>norm(v)===norm(e.term)):norm(x[e.field]).includes(norm(e.term)));
 const methods=new Map(),milestones=[],affiliations=[];
 for(const [id,x] of outputs){
  const t=tax.get(id);if(!Object.hasOwn(T.domains,t.domain)||!supported(x,t.domainEvidence)||!arr(t.methods).length||t.methods.some(m=>!Object.hasOwn(T.families,m.family)||!arr(m.evidence).length||!m.evidence.every(e=>supported(x,e))))throw Error('Invalid research taxonomy evidence');
  methods.set(id,{domain:T.domains[t.domain],methods:t.methods.map(m=>T.families[m.family])});
 }
 const add=(w,kind,label)=>{if(label!==undefined&&label!==null&&label!=='')milestones.push({id:w.id+'|'+kind,workId:w.id,kind,dateLabel:String(label)});};
 for(const [id,x] of outputs){
  const w=works.get(id);if(!w)throw Error('Unknown work');
  if(['published','dataset'].includes(w.category)){if(x.publishedDate)add(w,'publication',x.publishedDate);else if(x.year)add(w,'recorded-publication-year',x.year);}
  for(const [field,kind] of [['acceptedDate','acceptance'],['submittedDate','submission'],['statusUpdated','status-update'],['productionDate','production-update']])add(w,kind,x[field]);
  if(!milestones.some(e=>e.workId===id)&&x.year)add(w,'recorded-work-year',x.year);
  const authors=x.publicationAuthors||x.authors;
  if(Array.isArray(authors))authors.forEach(a=>{
   if(typeof a==='string'||!a?.name)return;
   const personId=C.key(a.name);if(!w.participants.some(p=>p.id===personId&&p.source==='Author list'))return;
   for(const i of new Set([a.affiliation,...arr(a.otherAffiliations)])){
    const label=arr(x.authorAffiliations)[i-1];if(Number.isInteger(i)&&typeof label==='string'&&label.trim())affiliations.push({personId,workId:id,label,affiliationIndex:i});
   }
  });
 }
 for(const e of arr(D.conferences))arr(e.papers).forEach((p,i)=>{const w=works.get(e.id+'-'+(p.paperId||i+1));if(w)add(w,'conference-event',e.date);});
 for(const e of arr(D.upcomingConferenceSubmissions)){const w=works.get(e.id);if(w&&['upcoming','conference'].includes(w.category)){add(w,'submission',e.submittedDate);add(w,'status-update',e.statusUpdated);if(e.presentationStatus==='Oral Presentation Completed')add(w,'conference-event',e.presentationDate);else add(w,'scheduled-conference',e.date);}}
 const innovation=works.get('bazarbondhu-ai'),lead=arr(D.leadership).find(x=>x.id==='socionova');
 if(innovation&&lead)add(innovation,'documented-project-year',String(lead.period||'').match(/^(\d{4})\b/)?.[1]);
 const people=M.people.map(p=>({id:p.id,profileAffiliation:p.affiliation||'',workIds:p.works,workAffiliations:affiliations.filter(a=>a.personId===p.id),milestones:milestones.filter(e=>p.works.includes(e.workId)),undatedWorkIds:p.works.filter(id=>!milestones.some(e=>e.workId===id)),research:p.works.filter(id=>methods.has(id)).map(id=>({workId:id,...methods.get(id)}))}));
 return{people,milestones,affiliations,works:M.works};
}
window.MRA_NETWORK_CONTEXT={build,chapters};
if(typeof document==='undefined')return;
const node=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n;};
const names={publication:'Publication',acceptance:'Acceptance',submission:'Submission','status-update':'Recorded status update','production-update':'Production update','conference-event':'Conference event','scheduled-conference':'Scheduled conference','documented-project-year':'Project year','recorded-publication-year':'Recorded publication year','recorded-work-year':'Recorded work year'};
function mount(){
 const panel=document.querySelector('.ci-disclosure'),detail=document.getElementById('ciDetail'),list=document.getElementById('ciPeople');if(!panel||!detail||!list)return;
 const groups=[...document.querySelectorAll('#ci-profile-directory .network-group')],nav=document.querySelector('.network-chapter-nav');
 const profiles=new Map(arr(window.MRA_V2?.people).map(p=>['academic-person-'+p.id,p]));
 let mapped=0;
 groups.forEach(g=>{
  const groupNames=new Set([...g.querySelectorAll('.network-person-card[id]')].map(card=>profiles.get(card.id)?.group).filter(Boolean));
  if(groupNames.size!==1)return;
  const group=[...groupNames][0],entry=chapters[group];if(!entry)return;
  const head=g.querySelector('.network-group-head h2'),p=g.querySelector('.network-group-head p');
  if(head)head.textContent=group;if(p)p.textContent=entry[1];
  const a=[...nav?.querySelectorAll('a')||[]].find(a=>a.getAttribute('href')==='#'+g.id)?.querySelector('span');
  if(a){a.textContent=entry[0];mapped++;}
 });
 if(nav&&groups.length&&mapped===groups.length)nav.dataset.contextReady='true';
 let model=null,loading=false,failed=false;
 function render(){
  if(!panel.open||detail.querySelector('.network-research-context'))return;
  const selected=list.querySelector('[aria-pressed="true"][data-ci-person]')?.dataset.ciPerson;if(!selected)return;
  const box=node('details',null,'network-research-context');box.dataset.person=selected;box.append(node('summary','Research context & milestones'));
  if(!model){box.append(node('p',failed?'Research context is temporarily unavailable. The shared work records above remain available.':'Loading documented research context…'));detail.append(box);return;}
  const p=model.people.find(x=>x.id===selected);if(!p)return;
  const workMap=new Map(model.works.map(w=>[w.id,w]));
  // The context reflects all linked records, independent of the category filter.
  box.append(node('p','All documented work for this researcher, independent of the current record-category filter. Dates describe records, not relationship duration.','network-context-note'));
  const section=(title)=>{const s=node('section',null,'network-context-section');s.append(node('h4',title));box.append(s);return s;};
  let s=section('Research domains and methods');const research=p.research;
  if(!research.length)s.append(node('p','No classified formal research records in this directory.'));
  else{const ul=node('ul');for(const r of research){const w=workMap.get(r.workId),li=node('li');li.append(node('strong',w.title),node('small',w.status+' · '+r.domain+' · '+r.methods.join(' · ')));ul.append(li);}s.append(ul);}
  s=section('Recorded affiliations');
  s.append(node('p','Profile affiliation: '+(p.profileAffiliation||'Not recorded')));
  if(p.workAffiliations.length){const ul=node('ul');for(const a of p.workAffiliations){const w=workMap.get(a.workId),li=node('li',a.label);li.append(node('small','Work-record affiliation · '+w.title+' · '+w.status));ul.append(li);}s.append(ul);}else s.append(node('p','No indexed work-record affiliations.'));
  s.append(node('p','Affiliation records do not establish institutional partnerships or verified current employment.','network-context-note'));
  s=section('Documented milestones');
  const ul=node('ul'),year=e=>Number(String(e.dateLabel).match(/\b\d{4}\b/)?.[0]||0);
  for(const e of [...p.milestones].sort((a,b)=>year(b)-year(a)||a.workId.localeCompare(b.workId))){const w=workMap.get(e.workId),li=node('li');li.dataset.milestone=e.id;li.append(node('strong',names[e.kind]+' · '+e.dateLabel),node('small',w.title+' · '+w.status));ul.append(li);}
  if(p.milestones.length)s.append(ul);else s.append(node('p','No explicitly dated linked milestones.'));
  if(p.undatedWorkIds.length){s.append(node('h5','Records without explicit dates'));const u=node('ul');for(const id of p.undatedWorkIds)u.append(node('li',workMap.get(id).title+' · '+workMap.get(id).status));s.append(u);}
  s.append(node('p','Scheduled conferences are not completed presentations. Year-only records retain year precision.','network-context-note'));
  detail.append(box);
 }
 async function init(){
  if(!panel.open)return;
  if(model||failed||loading){render();return;}
  loading=true;render();
  try{const r=await fetch('research-taxonomy.json',{cache:'no-cache'});if(!r.ok)throw Error('Taxonomy unavailable');model=build(window.MRA_V2,window.MRA_COLLABORATION,await r.json());}
  catch{failed=true;}
  finally{
   loading=false;
   const previous=detail.querySelector('.network-research-context'),person=previous?.dataset.person,wasOpen=previous?.open,hadFocus=previous?.contains(document.activeElement);
   previous?.remove();render();
   const next=detail.querySelector('.network-research-context');
   if(next&&next.dataset.person===person){if(wasOpen)next.open=true;if(hadFocus)next.querySelector('summary')?.focus({preventScroll:true});}
  }
 }
 new MutationObserver(()=>{if(panel.open)render();}).observe(detail,{childList:true});
 panel.addEventListener('toggle',init);init();
}
// The existing collaboration renderer registers DOMContentLoaded while parsing.
// A deferred script executes at interactive, before that callback has mounted the hub.
if(document.readyState!=='complete'&&!document.querySelector('.ci-disclosure'))document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();