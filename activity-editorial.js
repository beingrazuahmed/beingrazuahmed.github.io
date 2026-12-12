(() => {
  'use strict';
  if(document.body.dataset.page!=='activity')return;
  const D=window.MRA_V2||{};
  const esc=(v='')=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
  const totalConferenceContributions=()=> (D.conferences||[]).flatMap(g=>g.papers||g.items||[]).length+(D.upcomingConferenceSubmissions||[]).filter(p=>/^accepted for oral presentation$/i.test(String(p.decisionStatus||p.status||'').trim())).length;
  function activityCategory(item){
    const type=String(item.type||'').toLowerCase();
    if(type.includes('scholarly service')||type.includes('peer review'))return 'Scholarly Service';
    if(type.includes('conference'))return 'Conferences';
    if(type.includes('media coverage'))return 'Media Coverage';
    if(type.includes('professional development'))return 'Professional Development';
    if(type.includes('publication'))return 'Publications';
    if(type.includes('dataset')||type.includes('research data'))return 'Datasets';
    if(type.includes('manuscript')||type.includes('submission'))return 'Manuscripts';
    return 'Other Updates';
  }
  function activityDateValue(label){
    const match=String(label||'').match(/(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/);
    if(!match)return /^\d{4}$/.test(String(label||''))?Date.UTC(Number(label),0,1):0;
    const months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
    const month=months.indexOf(match[2].slice(0,3).toLowerCase());
    return month<0?0:Date.UTC(Number(match[3]),month,Number(match[1]));
  }
  function activityFeed(){
    return [...(D.latestUpdates||[])].filter(item=>!item.archiveOnly).sort((a,b)=>activityDateValue(b.date)-activityDateValue(a.date));
  }
  function activityCard(item,featured=false){
    const kind=activityCategory(item);
    const slug=[item.date,item.title||item.label].join('-').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    return `<article class="activity-entry milestone-card${featured?' milestone-featured':''}" id="activity-${esc(slug)}" data-activity-category="${esc(kind)}">
      <div class="milestone-meta"><span class="milestone-category">${esc(kind)}</span><time>${esc(item.date||'')}</time></div>
      <h3>${esc(item.title||item.label||'Research update')}</h3>
      <p>${esc(item.detail||item.description||'')}</p>
      ${item.href?`<a class="timeline-milestone-link" href="${esc(item.href)}">${esc(item.linkLabel||'View related record')} <span aria-hidden="true">→</span></a>`:''}
    </article>`;
  }
  // The old publication visual metadata points to absent files. These editorial
  // summaries use documented study facts, not reconstructed manuscript figures.
  function publicationVisual(id){
    const start='<svg class="editorial-study-diagram" viewBox="0 0 560 210" role="img" xmlns="http://www.w3.org/2000/svg">';
    if(id==='ai-employment'){
      const diagram=start+'<title>Study overview: 370 respondents, 33-item survey instrument, multivariate analysis</title><rect width="560" height="210" rx="10" fill="#eef4fb"/><g font-family="system-ui, sans-serif" fill="#16365b"><text x="24" y="32" font-size="15" font-weight="700" letter-spacing="1">AI &amp; EMPLOYMENT</text><g fill="#fff" stroke="#c2d4e8"><rect x="24" y="49" width="158" height="116" rx="10"/><rect x="201" y="49" width="158" height="116" rx="10"/><rect x="378" y="49" width="158" height="116" rx="10"/></g><g text-anchor="middle"><text x="103" y="104" font-size="36" font-weight="750" fill="#145da0">370</text><text x="103" y="130" font-size="15">Respondents</text><text x="280" y="104" font-size="36" font-weight="750" fill="#145da0">33</text><text x="280" y="130" font-size="15">Survey items</text><text x="457" y="98" font-size="19" font-weight="750" fill="#145da0">Multivariate</text><text x="457" y="123" font-size="15">analysis</text></g><text x="24" y="193" font-size="12">Survey-based research in Bangladesh</text></g></svg>';
      return '<div class="editorial-research-visual" data-publication-visual="ai-employment">'+diagram+'<span>Study overview</span></div>';
    }
    if(id==='dengue-forecast'){
      const diagram=start+'<title>District-informed forecasting overview: 64 districts, pooled LightGBM, national one-week-ahead forecast</title><rect width="560" height="210" rx="10" fill="#eef7f5"/><g font-family="system-ui, sans-serif" fill="#153f45"><text x="24" y="32" font-size="15" font-weight="700" letter-spacing="1">NATIONWIDE DENGUE FORECASTING</text><g fill="#fff" stroke="#bddbd6"><rect x="24" y="49" width="158" height="116" rx="10"/><rect x="201" y="49" width="158" height="116" rx="10"/><rect x="378" y="49" width="158" height="116" rx="10"/></g><g text-anchor="middle"><text x="103" y="102" font-size="36" font-weight="750" fill="#08796b">64</text><text x="103" y="130" font-size="15">Districts</text><text x="280" y="100" font-size="21" font-weight="750" fill="#08796b">LightGBM</text><text x="280" y="126" font-size="15">Pooled model</text><text x="457" y="100" font-size="22" font-weight="750" fill="#08796b">1 week</text><text x="457" y="126" font-size="15">Ahead forecast</text></g><g stroke="#08796b" stroke-width="2" fill="none"><path d="M185 106h12m-5-5 5 5-5 5"/><path d="M362 106h12m-5-5 5 5-5 5"/></g><text x="24" y="193" font-size="12">District predictions aggregated nationally</text></g></svg>';
      return '<div class="editorial-research-visual" data-publication-visual="dengue-forecast">'+diagram+'<span>Study overview</span></div>';
    }
    return '';
  }
  function latestActivity(){
    // Keep the source history intact: the public landing view is editorial, not a change log.
    const history=[...(D.latestUpdates||[])].sort((a,b)=>activityDateValue(b.date)-activityDateValue(a.date));
    const publicMilestones=history.filter(item=>{
      if(item.archiveOnly)return false;
      const type=String(item.type||'').toLowerCase(),title=String(item.title||'');
      if(type==='research impact'||type.includes('manuscript')||type.includes('acceptance'))return false;
      if(type==='scholarly service')return /milestone surpassed/i.test(title);
      if(type==='conference'&&/ICPS 2026:/i.test(title))return false;
      return ['publication','media coverage','conference','dataset','research data & code','professional development'].includes(type);
    });
    const icps=history.filter(item=>item.type==='Conference'&&/ICPS 2026:.*oral presentation completed/i.test(item.title||''));
    const conferenceHighlight=icps.length>=2?{
      date:icps[0].date,type:'Conference',title:'Two research contributions presented at ICPS 2026',
      detail:'The research team presented studies on causal-consensus feature selection for heart disease and weighted RNN–BiLSTM sentiment classification at SUST. Second author on both studies.',
      href:'conferences.html#conference-upcoming-icps-2026',linkLabel:'Explore both conference contributions'
    }:null;
    const updates=[...publicMilestones,...(conferenceHighlight?[conferenceHighlight]:icps)].sort((a,b)=>activityDateValue(b.date)-activityDateValue(a.date)).slice(0,7);
    const archive=history.filter(item=>!updates.includes(item));
    const kinds=['Publications','Conferences','Scholarly Service','Datasets','Media Coverage','Professional Development','Other Updates'];
    const categories=[['All Activities',updates.length],...kinds.map(name=>[name,updates.filter(x=>activityCategory(x)===name).length]).filter(x=>x[1]>0)];
    const published=(D.outputs||[]).filter(x=>x.bucket==='published'&&x.outputKind!=='dataset'&&x.type!=='Dataset').length;
    const reviews=(D.service||[]).reduce((n,x)=>n+Number(x.reviews||0),0);
    const featured=updates[0];
    const cards=featured?[featured,...updates.filter(x=>x!==featured)]:updates;
    const icpsRecord=(D.upcomingConferenceSubmissions||[]).find(p=>p.event==='ICPS 2026');
    const displayTitles={
      'AI-employment article published — International Journal of Statistical Sciences':'AI and employment in Bangladesh',
      'Nationwide dengue forecasting article published — BMC Public Health':'Nationwide dengue forecasting'
    };
    const renderEditorialCard=(item,isFeatured=false)=>{
      const kind=activityCategory(item);
      const slug=[item.date,item.title||item.label].join('-').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      const icpsFeature=isFeatured&&item===conferenceHighlight;
      const title=displayTitles[item.title]||(/60-review milestone surpassed/.test(item.title||'')?'60 peer reviews completed':item.title||item.label||'Research update');
      const outputId=(item.href||'').match(/#output-([\w-]+)/)?.[1];
      const output=(D.outputs||[]).find(p=>p.id===outputId);
      const visual=publicationVisual(outputId);
      const publicationContext=output?.venue?[output.venue,output.role].filter(Boolean).join(' · '):'';
      let detail=item.detail||item.description||'';
      if(item.title==='AI-employment article published — International Journal of Statistical Sciences')detail='Investigates public perceptions of artificial intelligence and its implications for employment in Bangladesh. Volume 26(2), pages 133–152.';
      if(item.title==='Nationwide dengue forecasting article published — BMC Public Health')detail='Evaluates one-week-ahead dengue hospital-admission forecasting across all 64 districts of Bangladesh.';
      if(/60-review milestone surpassed/.test(item.title||''))detail='More than 60 completed invited manuscript reviews across five international journals. The journal-wise reviewing record and certificates document this contribution.';
      return `<article class="activity-entry editorial-milestone${isFeatured?' editorial-milestone-feature':''}" id="activity-${esc(slug)}" data-activity-category="${esc(kind)}">
        ${visual&&!isFeatured?visual:''}<div class="editorial-milestone-copy">
          <div class="editorial-milestone-meta"><span>${esc(kind)}</span><time>${esc(item.date||'')}</time></div>
          ${isFeatured?'<div class="editorial-feature-label">In the spotlight</div>':''}
          <h3>${esc(title)}</h3>${publicationContext?`<div class="editorial-publication-context">${esc(publicationContext)}</div>`:''}<p>${esc(detail)}</p>
          ${item.href?`<a class="editorial-record-link" href="${esc(item.href)}">${esc(item.linkLabel||'View related record')} <span aria-hidden="true">↗</span></a>`:''}
        </div>
        ${icpsFeature?`<div class="editorial-conference-panel"><div class="editorial-conference-logos">${[icpsRecord?.eventLogo,icpsRecord?.hostLogo].filter(Boolean).map((logo,i)=>`<img src="${esc(logo)}" alt="${i===0?'ICPS 2026':'SUST'}" width="72" height="72" decoding="async">`).join('')}</div><span class="editorial-conference-name">ICPS 2026</span><p>2nd International Conference of Physical Sciences<br>10–12 December · SUST, Sylhet</p><div class="editorial-topic-list"><a href="conferences.html#icps-2026-submission-238">Heart disease · causal feature selection <span aria-hidden="true">↗</span></a><a href="conferences.html#icps-2026-submission-454">Sentiment analysis · RNN–BiLSTM <span aria-hidden="true">↗</span></a></div></div>`:''}
      </article>`;
    };
    const archiveYears=[...new Set(archive.map(item=>String(item.date||'').match(/\d{4}$/)?.[0]||'Undated'))];
    return `<section class="activity-editorial-hero"><div class="container activity-editorial-hero-inner"><div><span class="section-kicker">Academic portfolio · research news</span><h1>Latest <span>Activity</span></h1><p>Selected publications, conference contributions and scholarly service.</p></div><div class="activity-editorial-edition"><span>Academic record</span><strong>${esc(String(featured?.date||'').match(/\d{4}$/)?.[0]||'')}</strong><a href="#activity-history">Browse the archive <span aria-hidden="true">↓</span></a></div></div></section>
    <section class="section milestone-showcase activity-editorial"><div class="container">

      <div class="editorial-section-head"><div><h2>Research &amp; academic highlights</h2></div></div>
      <div class="milestone-toolbar editorial-toolbar"><div class="activity-filter-list" role="group" aria-label="Filter highlights by category">${categories.map(([name,count])=>`<button type="button" class="activity-filter${name==='All Activities'?' is-active':''}" data-activity-filter="${esc(name)}" aria-pressed="${name==='All Activities'?'true':'false'}">${esc(name==='All Activities'?'All highlights':name)}</button>`).join('')}</div><div class="milestone-search"><label class="activity-search-label" for="activitySearch">Search highlights</label><input type="search" class="search-input" id="activitySearch" placeholder="Search highlights…" autocomplete="off"></div></div>
      <div class="activity-results-row milestone-results"><p id="activityCount" aria-live="polite">Showing ${updates.length} milestones</p><button type="button" class="activity-clear" id="activityReset">Clear filters</button></div>
      <div class="activity-timeline editorial-milestone-grid" id="activityTimeline">${cards.map(item=>renderEditorialCard(item,item===featured)).join('')}</div>
      <p class="activity-empty" id="activityEmpty" hidden>No matching highlights. Try another keyword or category.</p>
      <nav class="activity-editorial-metrics" aria-label="Academic record at a glance"><a href="publications.html?status=published"><strong>${published}</strong><span>Published journal articles</span><span aria-hidden="true">↗</span></a><a href="experience.html#editorial-peer-review"><strong>${reviews}</strong><span>Completed peer reviews</span><span aria-hidden="true">↗</span></a><a href="conferences.html"><strong>${totalConferenceContributions()}</strong><span>Conference contributions</span><span aria-hidden="true">↗</span></a></nav>
      <div class="editorial-archive-heading"><span class="section-kicker">The full record</span><h2>Academic archive</h2><p>Earlier achievements and detailed historical records, preserved separately from the highlights.</p></div>
      <details class="milestone-archive editorial-archive" id="activity-history"><summary><span class="editorial-archive-summary">Earlier milestones &amp; activity history <small>${archive.length} records</small></span><span aria-hidden="true">+</span></summary><div class="editorial-history">${archiveYears.map(year=>`<section class="editorial-history-year"><h3>${esc(year)}</h3><div>${archive.filter(item=>(String(item.date||'').match(/\d{4}$/)?.[0]||'Undated')===year).map(item=>activityCard(item)).join('')}</div></section>`).join('')}</div></details>
      <details class="milestone-archive editorial-archive"><summary><span class="editorial-archive-summary">Complete academic record <small>Browse by year and category</small></span><span aria-hidden="true">+</span></summary><div><div id="editorial-academic-record-mount"></div></div></details>
    </div></section>`;
  }

  const main=document.getElementById('page-content');
  if(!main||!main.querySelector('#activityTimeline'))return;
  const record=main.querySelector('#academic-record-timeline');
  // Keep the original academic timeline node and its existing listeners.
  const template=document.createElement('template');
  template.innerHTML=latestActivity();
  const mount=template.content.querySelector('#editorial-academic-record-mount');
  if(record&&mount)mount.replaceWith(record);
  main.replaceChildren(template.content);
  const buttons=[...main.querySelectorAll('[data-activity-filter]')];
  const entries=[...main.querySelectorAll('#activityTimeline .activity-entry')];
  const search=main.querySelector('#activitySearch'),count=main.querySelector('#activityCount'),empty=main.querySelector('#activityEmpty');
  let category='All Activities';
  const apply=()=>{
    const term=String(search.value||'').trim().toLowerCase();
    let visible=0;
    entries.forEach(entry=>{
      const match=(category==='All Activities'||entry.dataset.activityCategory===category)&&(!term||term.split(/\s+/).every(word=>entry.textContent.toLowerCase().includes(word)));
      entry.hidden=!match;if(match)visible++;
    });
    buttons.forEach(button=>{const active=button.dataset.activityFilter===category;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));});
    count.textContent=visible===entries.length?'':visible+' of '+entries.length+' highlights';
    empty.hidden=visible!==0;
  };
  buttons.forEach(button=>button.addEventListener('click',()=>{category=button.dataset.activityFilter;apply();}));
  search.addEventListener('input',apply);
  main.querySelector('#activityReset').addEventListener('click',()=>{category='All Activities';search.value='';apply();search.focus();});
  const reveal=()=>{
    let id=location.hash.slice(1);try{id=decodeURIComponent(id);}catch{return;}
    if(!id)return;
    const target=document.getElementById(id);if(!target||!main.contains(target))return;
    if(target.hidden&&target.matches('.activity-entry')){category='All Activities';search.value='';apply();}
    const archive=target.closest('details.editorial-archive');if(archive)archive.open=true;
    requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
  };
  apply();reveal();window.addEventListener('hashchange',reveal);
})();
