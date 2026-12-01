(() => {
'use strict';
const arr=x=>Array.isArray(x)?x:[],norm=x=>String(x||'').normalize('NFKC').trim().toLowerCase(),id=x=>typeof x==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x);
const requireThat=(ok,msg)=>{if(!ok)throw Error(msg);};
const kind=x=>x.outputKind==='dataset'||x.type==='Dataset'?'dataset':'article';
const category=x=>x.bucket==='published'?(kind(x)==='dataset'?'publishedDataset':'publishedArticle'):x.bucket==='accepted'&&kind(x)==='article'?'acceptedArticle':null;
const labels={publishedArticle:'Published article',publishedDataset:'Published dataset',acceptedArticle:'Accepted article'};
const supported=(x,e)=>e&&['title','tags','summary','highlight','annotationFormats'].includes(e.field)&&norm(e.term)&&(Array.isArray(x[e.field])?x[e.field].some(v=>norm(v)===norm(e.term)):norm(x[e.field]).includes(norm(e.term)));
const doi=x=>norm(x).replace(/^https?:\/\/(?:dx\.)?doi\.org\//,'').replace(/^doi:\s*/,'');
const authors=x=>arr(x.publicationAuthors||x.authors).map(a=>norm(typeof a==='string'?a:a?.name)).filter(Boolean);
function model(D,T){
 requireThat(T.version===1&&Array.isArray(T.records),'Invalid taxonomy');
 const outputs=arr(D.outputs),resources=arr(D.research?.openResources),methods=arr(D.research?.methodExplorer);
 const byId=new Map(outputs.map(x=>[x.id,x])),taxonomy=new Map(T.records.map(x=>[x.id,x]));
 requireThat(byId.size===outputs.length&&taxonomy.size===T.records.length&&taxonomy.size===byId.size&&T.records.every(t=>byId.has(t.id)),'Classification coverage mismatch');
 const records=[];
 for(const t of T.records){
  const x=byId.get(t.id),cat=category(x);if(!cat)continue;
  requireThat(id(x.id)&&x.title&&x.status&&Object.hasOwn(T.domains,t.domain)&&supported(x,t.domainEvidence),'Invalid public domain evidence');
  requireThat(arr(t.methods).length&&new Set(t.methods.map(m=>m.family)).size===t.methods.length,'Invalid method coverage');
  for(const m of t.methods)requireThat(Object.hasOwn(T.families,m.family)&&['investigated-method','data-method'].includes(m.role)&&(kind(x)!=='dataset'||m.role==='data-method')&&arr(m.evidence).length&&m.evidence.every(e=>supported(x,e)),'Invalid public method evidence');
  records.push({id:x.id,title:x.title,kind:kind(x),category:cat,status:x.status,href:'publications.html#output-'+x.id,domain:{id:t.domain,label:T.domains[t.domain]},methods:t.methods.map(m=>({id:m.family,label:T.families[m.family],role:m.role})),methodRecordIds:methods.filter(m=>m.output===x.id).map(m=>m.id),directResourceIds:resources.filter(r=>r.output===x.id).map(r=>r.id),relatedResources:[]});
 }
 // The same documented companion rule used by the academic data audit.
 const a=byId.get('dib'),b=byId.get('pust-cafeteria-dataset');
 if(a&&b&&a.bucket==='published'&&b.bucket==='published'&&kind(a)==='article'&&kind(b)==='dataset'&&doi(a.doi)==='10.1016/j.dib.2026.113262'&&doi(b.doi)==='10.17632/fn6yhzjz83.2'&&norm(a.title)===norm(b.title)&&outputs.filter(x=>norm(x.title)===norm(a.title)).length===2&&authors(a).length&&JSON.stringify(authors(a))===JSON.stringify(authors(b))){
  for(const [x,y] of [[a,b],[b,a]]){const r=records.find(z=>z.id===x.id),other=records.find(z=>z.id===y.id);if(r&&other)r.relatedResources=other.directResourceIds.filter(z=>!r.directResourceIds.includes(z)).map(resourceId=>({resourceId,viaOutputId:y.id,relationship:'companion article and dataset'}));}
 }
 return records;
}
function filter(records,{domain='',method='',status='',query=''}={}){
 const q=norm(query);
 return records.filter(r=>(!domain||r.domain.id===domain)&&(!method||r.methods.some(m=>m.id===method))&&(!status||r.category===status)&&(!q||norm([r.title,r.status,r.domain.label,...r.methods.map(m=>m.label)].join(' ')).includes(q)));
}
window.MRA_RESEARCH_EVIDENCE={model,filter};
if(typeof document==='undefined')return;
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n;};
const link=(href,txt)=>{const a=el('a',txt);a.href=href;return a;};
const safeHref=value=>{try{const u=new URL(value,location.href);return u.protocol==='https:'||(u.protocol==='http:'&&u.origin===location.origin)?u.href:null;}catch{return null;}};
function add(parent,...nodes){parent.append(...nodes);return parent;}
async function mount(){
 const anchor=document.getElementById('research-methods-explorer');if(!anchor||document.getElementById('research-evidence-explorer'))return;
 const section=el('section',null,'section evidence-explorer');section.id='research-evidence-explorer';section.setAttribute('aria-labelledby','research-evidence-heading');
 const container=el('div',null,'container'),heading=el('h2','Research evidence');heading.id='research-evidence-heading';
 const intro=el('p','Explore published articles, published data and separately labelled accepted work by domain and documented method. Editorial-stage work and declared interests are not included.','evidence-intro');
 const status=el('p','Loading evidence…','evidence-result-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const fallback=el('p');fallback.append(link('publications.html','Browse the full publication directory'));
 add(container,el('span','Evidence-linked scholarship','section-kicker'),heading,intro,status,fallback);section.append(container);anchor.before(section);
 const nav=document.querySelector('nav[aria-label="Research page sections"] a[href="#research-methods-explorer"]');if(nav)nav.before(link('#research-evidence-explorer','Research Evidence'));
 try{
  const response=await fetch('research-taxonomy.json',{cache:'no-cache'});if(!response.ok)throw Error('Taxonomy unavailable');
  const records=model(window.MRA_V2,await response.json()),resources=new Map(arr(window.MRA_V2.research?.openResources).map(r=>[r.id,r]));
  const totals=el('div',null,'evidence-totals');
  for(const [k,label] of Object.entries(labels))add(totals,add(el('div'),el('strong',String(records.filter(r=>r.category===k).length)),el('span',label+'s')));
  const form=el('div',null,'evidence-filters');
  const select=(name,title,options)=>{const l=el('label',title),s=el('select');s.id='evidence-'+name;l.htmlFor=s.id;const all=el('option','All '+title.toLowerCase());all.value='';s.append(all);for(const [value,text] of options){const o=el('option',text);o.value=value;s.append(o);}l.append(s);form.append(l);return s;};
  const opts=xs=>[...new Map(xs.map(x=>[x.id,x.label]))].sort((a,b)=>a[1].localeCompare(b[1]));
  const domain=select('domain','Domains',opts(records.map(r=>r.domain))),method=select('method','Methods',opts(records.flatMap(r=>r.methods))),lifecycle=select('status','Output types',Object.entries(labels));
  const q=el('input');q.type='search';q.id='evidence-query';q.placeholder='Search title or method';const ql=el('label','Search');ql.htmlFor=q.id;ql.append(q);form.append(ql);
  const reset=el('button','Clear filters','btn');reset.type='button';form.append(reset);
  const grid=el('div',null,'evidence-grid');
  const resourceLinks=(card,ids,related)=>{for(const resourceId of ids){const res=resources.get(resourceId);if(!res)continue;const block=el('div',null,'evidence-resource');block.append(el('strong',(related?'Related companion resource: ':'Direct resource: ')+res.title));for(const l of arr(res.links)){const href=safeHref(l.url);if(href)block.append(link(href,l.label));}if(res.scope)block.append(el('small',res.scope));card.append(block);}};
  function render(){
   const matches=filter(records,{domain:domain.value,method:method.value,status:lifecycle.value,query:q.value});status.textContent=matches.length+' of '+records.length+' research outputs';grid.replaceChildren();
   for(const r of matches){
    const card=el('article',null,'evidence-card');card.dataset.outputId=r.id;card.dataset.category=r.category;
    const meta=el('div',null,'evidence-meta');add(meta,el('span',r.domain.label),el('span',labels[r.category]));card.append(meta);
    const h=el('h3');h.append(link(r.href,r.title));card.append(h,el('p',r.status,'evidence-lifecycle'));
    const tags=el('div',null,'evidence-methods');for(const m of r.methods)tags.append(el('span',m.label+(m.role==='data-method'?' · Data method':' · Investigated method')));card.append(tags);
    resourceLinks(card,r.directResourceIds,false);resourceLinks(card,r.relatedResources.map(x=>x.resourceId),true);
    const detail=link(r.href,'View research record');detail.setAttribute('aria-label','View '+labels[r.category].toLowerCase()+': '+r.title);card.append(detail);grid.append(card);
   }
   if(!matches.length)grid.append(el('p','No matching research outputs. Try clearing a filter.','evidence-empty'));
  }
  for(const x of [domain,method,lifecycle])x.addEventListener('change',render);q.addEventListener('input',render);
  reset.addEventListener('click',()=>{domain.value=method.value=lifecycle.value=q.value='';render();domain.focus();});
  status.before(totals,form);fallback.before(grid,el('p','This view describes documented research, not measured proficiency or independent verification. Public resources have their own access and reuse conditions.','evidence-intro'));render();
  section.dataset.ready='true';
 }catch{status.textContent='Research evidence is temporarily unavailable. The publication directory remains available.';section.dataset.ready='fallback';}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
