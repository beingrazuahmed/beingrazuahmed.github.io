(() => {
  'use strict';
  const D=()=>window.MRA_V2||{};
  const arr=x=>Array.isArray(x)?x:[];
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
  const norm=v=>String(v??'').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const stop=new Set('a an the is are was were of in on for to from with by and or which what who how many does do did has have had can could show tell me about please my his her your razu ahmed studies study research papers paper used use using such record records'.split(' '));
  const tokens=q=>[...new Set(norm(q).split(/\s+/).filter(t=>t.length>1&&!stop.has(t)))];
  const text=(...v)=>v.flat(Infinity).filter(x=>typeof x==='string'||typeof x==='number').join(' · ');
  const safeHref=v=>/^(?:https:\/\/|[a-z0-9][a-z0-9_./-]*(?:[?#].*)?$)/i.test(String(v||''))&&!String(v).startsWith('//')?String(v):'';
  const records=()=>{
    const d=D(),out=[],add=(type,title,summary,href,status='',terms='')=>{if(title&&safeHref(href))out.push({type,title:String(title),summary:String(summary||''),href:String(href),status:String(status||''),terms:String(terms||'')});};
    arr(d.outputs).forEach(x=>add('Research output',x.title,text(x.summary,x.description), 'publications.html#output-'+x.id,x.status,text(x.role,x.venue,x.journal,x.publisher,x.tags,x.highlight,x.doi,arr(x.publicationAuthors||x.authors).map(a=>[a.name,a.orcid]))));
    arr(d.research?.methodExplorer).forEach(x=>add('Research method',x.title,x.detail,x.href,arr(d.outputs).find(o=>o.id===x.output)?.status,text(x.group,x.tags)));
    arr(d.research?.openResources).forEach(x=>add('Open science',x.title,text(x.description,x.scope),'resources.html#open-science',x.kind,text(x.links?.map(l=>l.label))));
    add('Research identity','Research statement',text(d.research?.fullStatement?.paragraphs),'research.html#research-statement','',text(d.research?.methods,d.research?.applications));
    arr(d.people).forEach(x=>add('Academic network',x.name,text(x.headline,x.affiliation,x.description),x.profilePage||'network.html','',text(x.roles,x.shared,x.researchInterests)));
    arr(d.conferences).forEach(e=>arr(e.papers).forEach(p=>add('Conference',p.title,text(e.event,e.date,p.role,p.authors),'conferences.html#'+e.id,p.presentedBy==='Md. Razu Ahmed'?'Presented':'Contribution',text(p.paperId,p.presentation))));
    arr(d.upcomingConferenceSubmissions).forEach(x=>add('Conference',x.title,text(x.event,x.date,x.role),'conferences.html#'+x.id,x.presentationStatus||x.status,x.presentationStatus==='Oral Presentation Completed'?'Completed co-authored presentation':'Upcoming'));
    arr(d.workshopsAndSeminars).forEach(x=>add('Workshop / seminar',x.title||x.event,text(x.description,x.event,x.date,x.host),'workshops.html'+(x.id?'#'+x.id:''),'',text(x.skills,x.venue)));
    arr(d.gallery).filter(x=>x.verified).forEach(x=>add(x.evidenceType==='Certificate'?'Certificate':'Evidence',x.title,text(x.caption,x.issuer,x.date),'gallery.html#'+x.id,x.evidenceType,x.category));
    arr(d.training).forEach(x=>add('Training',x.title,text(x.provider,x.detail,x.date,x.duration),x.evidenceHref||'recognition.html#recognition-training'));
    arr(d.leadership).forEach(x=>add('Leadership',x.role+' — '+x.organization,text(x.description,x.period),x.href,'',x.evidenceNote));
    arr(d.awards).forEach(x=>add('Award',x.title||x.name,text(x.issuer,x.description,x.detail),x.evidenceHref||'recognition.html'));
    const si=window.MRA_SCHOLARLY_SERVICE?.build(d);if(si)add('Scholarly service','Scholarly Service Intelligence',si.total+' completed reviews across '+si.journals.length+' journals; '+si.publishers.length+' publishers; '+si.certifiedCount+' journal reviewing certificates.','experience.html#scholarly-service-intelligence','Peer-review analytics','Review milestones, publisher distribution, journal summary CSV');
    arr(d.service).forEach(x=>add('Scholarly service',x.journal,text(x.reviews+' completed reviews',x.publisher),'experience.html#reviewer-'+x.id,'Peer review'));
    arr(d.experience).forEach(x=>add('Experience',x.title||x.role||arr(x.appointments)[0]?.title,text(x.period,x.organization,x.description,arr(x.appointments).map(a=>a.title)),'experience.html#'+x.id));
    arr(d.tools).forEach(g=>arr(g.items).forEach(x=>add('Tool',x.name,text(g.group,x.detail),'resources.html#research-toolkit')));
    arr(d.coursework?.categories||d.coursework?.groups).forEach(g=>arr(g.courses||g.items).forEach(c=>add('Coursework',typeof c==='string'?c:c.name||c.title,text(g.name,g.title),'academic.html#academic-curriculum')));
    // Keep activity retrieval citations on the public portfolio, not external navigations.
    // The linked portfolio records retain their user-initiated DOI links.
    arr(d.latestUpdates).forEach(x=>{
      const href=x.href||'latest-activity.html';
      const local=/^https?:\/\//i.test(href)?(href.includes('10.5281/zenodo.23928401')?'resources.html#open-science':href.includes('10.17632/fn6yhzjz83.2')?'publications.html#output-pust-cafeteria-dataset':'latest-activity.html'):href;
      add('Activity',x.title,text(x.date,x.detail),local,x.type);
    });
    const collaboration=window.MRA_COLLABORATION?.build(d);if(collaboration)collaboration.people.forEach(p=>add('Collaboration',p.name,text(p.group,p.affiliation,p.works.map(id=>collaboration.works.find(w=>w.id===id)?.title)),'network.html?person='+encodeURIComponent(p.id)+'#collaboration-intelligence','Documented connection',text(p.roles,p.publicationAffiliations,p.orcid)));
    const ar=window.MRA_ANNUAL_REPORT?.build(d);if(ar)add('Academic report','2026 Year-to-Date Academic Report',ar.scope,'dashboard-live.html#annual-academic-report','Dated annual review',ar.metrics.map(x=>x.join(' ')).join(' '));
    arr(d.mediaCoverage).forEach(x=>add('Media & press',x.source+' — '+x.title,text(x.detail,x.date),'resources.html#research-media',x.group));
    arr(d.impactMetrics).forEach(x=>add('Impact metric',x.label,text(x.value,x.source,x.date),'dashboard-live.html','Recorded snapshot'));
    return [...new Map(out.map(x=>[x.type+'|'+x.title+'|'+x.href,x])).values()];
  };
  function rank(query,{type='',limit=50}={}){
    const q=norm(query),ts=tokens(query),pool=records().filter(r=>!type||r.type===type);
    if(!q)return pool.slice(0,limit).map(r=>({...r,score:0}));
    return pool.map(r=>{const title=norm(r.title),hay=norm([r.title,r.summary,r.terms,r.type,r.status].join(' '));const words=new Set(hay.split(' '));const tw=new Set(title.split(' '));const matches=ts.filter(t=>words.has(t)|| (t.length>=4&&hay.includes(t)));const phrase=hay.includes(q);const score=(title===q?50:0)+(title.includes(q)?22:0)+(phrase?10:0)+matches.reduce((s,t)=>s+(tw.has(t)?7:3),0);return {...r,score,coverage:ts.length?matches.length/ts.length:0,phrase};}).filter(r=>r.score>0&&(r.phrase||r.coverage===1)).sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title)).slice(0,limit);
  }
  const outputs=()=>arr(D().outputs);
  const dataset=x=>x.outputKind==='dataset'||x.type==='Dataset';
  function snapshot(){const d=D(),o=outputs(),p=arr(d.conferences).flatMap(e=>arr(e.papers));return {published:o.filter(x=>x.bucket==='published'&&!dataset(x)).length,datasets:o.filter(x=>x.bucket==='published'&&dataset(x)).length,accepted:o.filter(x=>x.bucket==='accepted').length,editorial:o.filter(x=>x.bucket==='under-review').length,reviews:arr(d.service).reduce((n,x)=>n+Number(x.reviews||0),0),journals:arr(d.service).length,certificates:arr(d.gallery).filter(x=>x.verified&&x.evidenceType==='Certificate').length,contributions:p.length,completedCoauthoredConferencePresentations:arr(d.upcomingConferenceSubmissions).filter(x=>x.presentationStatus==='Oral Presentation Completed').length,acceptedConferenceAbstracts:arr(d.upcomingConferenceSubmissions).filter(x=>/^accepted for oral presentation$/i.test(String(x.decisionStatus||x.status||'').trim())).length,presentations:p.filter(x=>x.presentedBy==='Md. Razu Ahmed').length};}
  function answer(q){
    const d=D(),s=snapshot(),n=norm(q),link=(title,href)=>({title,href});
    const result=(answer,sources)=>({answer,sources});
    if(/\b(q[1-4]|quartiles?|journal analytics|publication intelligence|indexed journals|sjr)\b/.test(n)&&window.MRA_PUBLICATION_INTELLIGENCE){const p=window.MRA_PUBLICATION_INTELLIGENCE.build(d);return result(p.total+' published journal articles: '+p.counts.Q1+' SJR Q1, '+p.counts.Q2+' SJR Q2, '+p.counts.Q3+' Q3, '+p.counts.Q4+' Q4, '+p.counts['Other indexed']+' other indexed, and '+p.counts['Not classified']+' not classified. Q1–Q2 share: '+Math.round(p.share)+'%. Rankings use 2025 SCImago SJR, not JCR. IJSS has journal-reported indexing and discovery but no established quartile.',[link('Publication Intelligence','dashboard-live.html#publication-intelligence'),link('Published articles','publications.html?status=published')]);}

    if(/\b(annual report|academic report|year to date|2026 report)\b/.test(n)&&window.MRA_ANNUAL_REPORT){const r=window.MRA_ANNUAL_REPORT.build(d);return result(r.dateValid?'2026 year-to-date record ('+r.date+'): '+r.metrics.map(([k,v])=>k+': '+v).join('; ')+'. '+r.scope:'Use the dated 2026 archived report.',[link('Annual academic report','dashboard-live.html#annual-academic-report')]);}
    if(/\b(scholarly service intelligence|peer review analytics|publisher distribution|review milestones|reviewing certificates)\b/.test(n)&&window.MRA_SCHOLARLY_SERVICE){const m=window.MRA_SCHOLARLY_SERVICE.build(d);return result(m.total+' completed invited reviews across '+m.journals.length+' journals. '+m.publishers.map(p=>p.name+': '+p.reviews+' reviews').join('; ')+'. '+m.certifiedCount+' journal reviewing certificates are linked. Counts represent review assignments, not necessarily unique manuscripts.',[link('Scholarly Service Intelligence','experience.html#scholarly-service-intelligence')]);}
    if(/\b(collaboration network|collaboration matrix|co authorship|collaboration intelligence|collaborators)\b/.test(n)&&window.MRA_COLLABORATION){const c=window.MRA_COLLABORATION.build(d);return result(c.summary.people+' documented people across '+c.summary.works+' linked records. Published articles, accepted work, data, conferences, editorial records and innovation are distinguished.',[link('Collaboration Intelligence Hub','network.html#collaboration-intelligence')]);}
    if(/\b(first author|first authored)\b/.test(n)){const p=outputs().filter(x=>/first author/i.test(x.role||'')&&['published','accepted'].includes(x.bucket)&&!dataset(x));return result(p.length+' published or accepted first-author journal records: '+p.map(x=>x.title+' ('+x.status+')').join('; ')+'.',p.map(x=>link(x.title,'publications.html#output-'+x.id)));}
    if(/^(metrics|publications|conferences|training|certificates|peer reviews|reviews|datasets)$/.test(n)||/\b(how many|total|number of|count)\b/.test(n)){
      if(/\b(certificates?|training)\b/.test(n))return result(s.certificates+' documented certificates classified as Certificate in the evidence archive; posters and other evidence are excluded.',[link('Verified credentials','recognition.html#recognition-credentials')]);
      if(/\b(peer review|reviews|reviewing)\b/.test(n))return result(s.reviews+' completed invited reviews across '+s.journals+' journals: '+arr(d.service).map(x=>x.journal+' ('+x.reviews+')').join('; ')+'.',[link('Scholarly service','experience.html#editorial-peer-review')]);
      if(/\b(conferences?|presentations?)\b/.test(n))return result((s.contributions+s.acceptedConferenceAbstracts)+' conference contributions: '+s.contributions+' historical contributions, '+s.completedCoauthoredConferencePresentations+' completed ICPS co-authored presentation(s), and '+(s.acceptedConferenceAbstracts-s.completedCoauthoredConferencePresentations)+' accepted abstract(s) awaiting recorded delivery. '+s.presentations+' presentations have been delivered by Md. Razu Ahmed; accepted abstracts do not increase the personal delivered count. '+(arr(d.upcomingConferenceSubmissions).filter(p=>p.presentationStatus==='Oral Presentation Completed').length)+ ' ICPS co-authored oral presentation(s) are documented as completed.',[link('Conference record','conferences.html')]);
      if(/\b(publications?|articles?|papers?|metrics|datasets?)\b/.test(n))return result(s.published+' published journal articles; '+s.datasets+' public dataset; '+s.accepted+' accepted/forthcoming article; '+s.editorial+' manuscripts in editorial process. Counts are based on the portfolio, not live indexing.',[link('Publications','publications.html'),link('Research dashboard','dashboard-live.html')]);
    }
    if(/\b(citation export|bibtex|ris format|cite publications)\b/.test(n))return result('The Citation Export Centre provides recorded APA and IEEE citations and generated BibTeX/RIS for published articles and datasets.',[link('Citation Export Centre','publications.html#citation-export')]);
    const hits=rank(q,{limit:4});
    if(!hits.length||hits[0].score<3)return null;
    // Return record extracts, not inferred answers or fabricated relationships.
    return result('Relevant public records (not a generated interpretation): '+hits.slice(0,3).map(r=>r.title+(r.status?' ['+r.status+']':'')+': '+r.summary.slice(0,260)).join('\n\n'),hits.map(r=>link(r.title,r.href)));
  }
  function citations(){return outputs().filter(x=>x.bucket==='published'&&x.citationAPA&&x.citationIEEE);}
  const meta={fastica:{volume:'8',issue:'1',pages:'e70575'},ckd:{volume:'25',issue:'2',pages:'1--32'},dib:{volume:'69',pages:'113262'}};
  const clean=v=>String(v??'').replace(/[\r\n]+/g,' ').trim();
  const bib=v=>clean(v).replace(/\\/g,'\\textbackslash{}').replace(/[&%_$#]/g,c=>'\\'+c).replace(/[{}]/g,c=>'\\'+c);
  function citation(x,format){
    if(!x||!citations().some(o=>o.id===x.id))return '';
    if(format==='APA')return x.citationAPA;if(format==='IEEE')return x.citationIEEE;
    const ds=dataset(x),a=arr(x.publicationAuthors||x.authors).map(a=>typeof a==='string'?a:a.name).filter(Boolean),m=meta[x.id]||{},doi=String(x.doi||'').replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,'');
    if(format==='BibTeX'){const fields={author:a.join(' and '),title:'{'+bib(x.title)+'}',year:x.year,[ds?'publisher':'journal']:ds?x.repository:x.venue,volume:m.volume,number:m.issue,pages:m.pages,version:ds?x.version:undefined,doi,url:x.doi};return '@'+(ds?'misc':'article')+'{razu'+x.year+x.id.replace(/[^a-z0-9]/gi,'')+',\n'+Object.entries(fields).filter(([,v])=>v!==undefined&&v!=='').map(([k,v])=>'  '+k+' = {'+(k==='title'?v:bib(v))+'}').join(',\n')+'\n}';}
    if(format==='RIS'){const lines=['TY  - '+(ds?'DATA':'JOUR'),...a.map(v=>'AU  - '+clean(v)),'TI  - '+clean(x.title),'PY  - '+x.year];if(ds){lines.push('PB  - '+clean(x.repository));if(x.version)lines.push('ET  - '+clean(x.version));}else lines.push('JO  - '+clean(x.venue));if(m.volume)lines.push('VL  - '+m.volume);if(m.issue)lines.push('IS  - '+m.issue);if(m.pages){const [sp,ep]=m.pages.split('--');lines.push('SP  - '+sp);if(ep)lines.push('EP  - '+ep);}if(doi)lines.push('DO  - '+doi);if(x.doi)lines.push('UR  - '+x.doi);return lines.concat('ER  - ').join('\n');}
    return '';
  }
  const timeline=()=>{const d=D(),items=[];arr(d.gallery).filter(x=>x.verified&&x.evidenceType==='Certificate').forEach(x=>items.push({title:x.title,description:text(x.issuer,x.category),date:x.date,category:'Certificates',href:'gallery.html#'+x.id}));arr(d.outputs).filter(x=>x.bucket==='published'||x.bucket==='accepted').forEach(x=>items.push({title:x.title,description:text(x.venue,x.role,x.status),date:x.publishedDate||x.acceptedDate||String(x.year||''),category:'Research outputs',href:'publications.html#output-'+x.id}));arr(d.conferences).forEach(e=>items.push({title:e.event,description:text(e.host,arr(e.papers).length+' contributions'),date:e.date,category:'Conferences',href:'conferences.html#'+e.id}));arr(d.leadership).forEach(x=>items.push({title:x.role+' — '+x.organization,description:x.description,date:x.period,category:'Leadership',href:x.href}));return items.map(x=>({...x,year:(String(x.date||'').match(/\b20\d{2}\b/g)||[]).slice(-1)[0]||''})).filter(x=>x.year).sort((a,b)=>Number(b.year)-Number(a.year)||a.category.localeCompare(b.category)||a.title.localeCompare(b.title));};
  window.MRA_INTELLIGENCE={records,rank,answer,snapshot,citations,citation,timeline,esc,safeHref};
})();