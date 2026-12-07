(()=> {
 const main=document.querySelector('main');
 function enhancePortrait(portrait){
  if(!portrait)return;
  const stage=document.createElement('div');
  stage.className='profile-portrait-stage';
  portrait.before(stage);
  stage.append(portrait);
  const root=document.documentElement;
  const motion=matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const motionEnabled=()=>!['reduced','off'].includes(root.dataset.motion);
  const allowed=()=>motion.matches && motionEnabled();
  const touchMotion=matchMedia('(max-width:760px) and (pointer:coarse) and (prefers-reduced-motion:no-preference)');
  let tapAnimation;
  const resetTap=()=>{tapAnimation?.cancel();tapAnimation=undefined;};
  portrait.querySelector('.dossier-portrait-photo')?.addEventListener('click',event=>{
   if(!touchMotion.matches || !motionEnabled() || !event.detail || !portrait.animate)return;
   resetTap();
   tapAnimation=portrait.animate([
    {transform:'perspective(700px) rotateX(0deg) rotateY(0deg)'},
    {transform:'perspective(700px) rotateX(4deg) rotateY(-6deg) translateY(-2px)',offset:.42},
    {transform:'perspective(700px) rotateX(0deg) rotateY(0deg)'}
   ],{duration:370,easing:'ease-in-out'});
  });
  touchMotion.addEventListener?.('change',resetTap);
  const props=['rx','ry','x','y','shine-x','shine-y'];
  let raf=0, x=0, y=0;
  const reset=()=>{
   if(raf)cancelAnimationFrame(raf);
   raf=0;delete stage.dataset.tilting;
   for(const key of props)stage.style.removeProperty('--profile-portrait-'+key);
  };
  stage.addEventListener('pointermove',event=>{
   if(event.pointerType==='touch' || !allowed())return;
   x=event.clientX;y=event.clientY;
   if(raf)return;
   raf=requestAnimationFrame(()=>{
    raf=0;
    if(!allowed())return reset();
    const rect=stage.getBoundingClientRect();
    if(!rect.width || !rect.height)return;
    const px=Math.max(0,Math.min(1,(x-rect.left)/rect.width));
    const py=Math.max(0,Math.min(1,(y-rect.top)/rect.height));
    const values=[((.5-py)*13).toFixed(2)+'deg',((px-.5)*15).toFixed(2)+'deg',
     ((px-.5)*8).toFixed(2)+'px',((py-.5)*7).toFixed(2)+'px',(px*100).toFixed(1)+'%',(py*100).toFixed(1)+'%'];
    for(const [i,key] of props.entries())stage.style.setProperty('--profile-portrait-'+key,values[i]);
    stage.dataset.tilting='';
   });
  },{passive:true});
  stage.addEventListener('pointerleave',reset);
  stage.addEventListener('pointercancel',reset);
  window.addEventListener('blur',reset);
  motion.addEventListener?.('change',reset);
  new MutationObserver(()=>{if(!allowed())reset();if(!motionEnabled())resetTap();}).observe(root,{attributes:true,attributeFilter:['data-motion']});
 }
 function render(){
  const copy=main.querySelector('.dossier-hero-copy');
  const nav=main.querySelector('.dossier-section-nav-inner');
  const work=main.querySelector('#profile-strengths');
  if(!copy || !nav || !work || main.querySelector('#profile-selected-research'))return;
  const roles='Statistician · Researcher · Data Scientist · Peer Reviewer · Mentor';
  copy.querySelector('.dossier-eyebrow').textContent='Pabna, Bangladesh';
  copy.querySelector('.dossier-hero-roles').textContent=roles;
  const intro=copy.querySelector('.dossier-hero-manifesto');
  const primary=document.createElement('span'), detail=document.createElement('span');
  primary.className='profile-intro-primary';
  primary.textContent='I’m a statistician and data scientist at the DSLR Lab, Pabna University of Science and Technology.';
  detail.className='profile-intro-detail';
  detail.textContent='My research combines applied statistics and interpretable machine learning to study public health, speech, images, and how people in Bangladesh view AI and employment.';
  intro.replaceChildren(primary,' ',detail);
  copy.querySelector('.dossier-hero-focus').textContent='I also review journal manuscripts and mentor junior researchers. Across those roles, I care about fair model comparisons, clear explanations, and results others can check.';
  copy.querySelector('.dossier-hero-affiliation p').textContent='Department of Statistics and Data Science · PUST · Pabna, Bangladesh';
  copy.querySelector('.dossier-hero-actions').innerHTML='<a href="#profile-selected-research" class="btn primary">Explore my research</a><a href="cv.html#academic-application-centre" class="btn ghost">Academic CV</a>';
  enhancePortrait(main.querySelector('.dossier-portrait'));
  const cap=main.querySelector('.dossier-portrait figcaption');if(cap)cap.innerHTML='<a href="https://orcid.org/0009-0001-8646-1881">ORCID profile</a>';
  const roleLine=main.querySelector('.dossier-role-line');
  if(roleLine && ![...roleLine.children].some(role=>role.textContent.trim()==='Mentor')){
   const mentor=document.createElement('span');mentor.textContent='Mentor';roleLine.append(mentor);
  }
  nav.querySelector('a').insertAdjacentHTML('afterend','<a href="#profile-selected-research">Selected research</a>');
  work.insertAdjacentHTML('beforebegin',`<section class="section dossier-section profile-studies" id="profile-selected-research"><div class="container">
   <header class="profile-study-head"><h2>What I work on</h2><p>Three areas show how I put my research principles into practice.</p></header>
   <div class="profile-study-group">
    <h3><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2-5 3 10 2-5h7"/></svg> Health prediction &amp; forecasting</h3>
    <dl><div><dt><a href="research-case-studies.html#ckd">Chronic kidney disease prediction</a></dt><dd>First author. Compared stacking models on a benchmark, without claiming clinical validation.</dd></div>
    <div><dt><a href="research-case-studies.html#dengue">Dengue admissions forecasting</a></dt><dd>Co-author. Compared district-informed and direct national one-week-ahead forecasts for Bangladesh.</dd></div></dl>
   </div>
   <div class="profile-study-group">
    <h3><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h3l2-4 3 8 3-8 2 4h5"/></svg> Signals &amp; images</h3>
    <dl><div><dt><a href="https://onlinelibrary.wiley.com/doi/10.1002/eng2.70575">FastICA for separating mixed speech</a></dt><dd>First author. Compared FastICA with PCA and NMF under controlled mixing conditions.</dd></div>
    <div><dt><a href="https://doi.org/10.1016/j.dib.2026.113262">PUST cafeteria images · Data in Brief</a></dt><dd>Co-author. Documented Bangladeshi meal images with boxes and outlines for 16 food classes. <a href="https://data.mendeley.com/datasets/fn6yhzjz83/2">Mendeley dataset</a></dd></div></dl>
   </div>
   <div class="profile-study-group">
    <h3><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14v10H9l-4 3zM9 11h6m-6 3h4"/></svg> AI &amp; society</h3>
    <dl><div><dt><a href="publications.html#output-ai-employment">Perceptions of AI and employment in Bangladesh</a></dt><dd>First author · Published online 6 December 2026 · IJSS 26(2), 133–152. A survey-based study of how people perceive AI’s implications for work.</dd></div></dl>
   </div>
   <p class="profile-study-next">The methods differ, but the habit is the same: check what the data support before drawing a conclusion. That carries into how I review, mentor, and collaborate.</p>
  </div></section>`);
  work.classList.remove('alt');
  main.querySelector('#profile-engagement')?.classList.remove('alt');
  const lead=main.querySelector('.dossier-strength-list');
  lead?.insertAdjacentHTML('afterend','<p class="profile-practice-links"><a href="experience.html#editorial-peer-review">Peer-review record</a> · <a href="network.html">Research network and mentorship</a></p>');
 }
 document.addEventListener('mra:page-rendered',render);render();
})();
