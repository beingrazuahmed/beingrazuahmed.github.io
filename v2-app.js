(() => {
  'use strict';
  const D = window.MRA_V2 || {};
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const esc = (v='') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
  const ASSET_REV='20260928-moi-scouts1';
  const versionedAsset=(value='')=>{
    const raw=String(value||'').trim();
    if(!raw||/^(?:https?:|data:|blob:|#)/i.test(raw)) return raw;
    const shouldVersion=/^assets\/gallery\//i.test(raw)||/^assets\/academic\/logos\/vendor\//i.test(raw);
    if(!shouldVersion) return raw;
    const hashIndex=raw.indexOf('#');
    const base=hashIndex>=0?raw.slice(0,hashIndex):raw;
    const hash=hashIndex>=0?raw.slice(hashIndex):'';
    const sep=base.includes('?')?'&':'?';
    return base+sep+'v='+ASSET_REV+hash;
  };
  const ext = (u,l) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(l)}</a>`;
  const verifiedEvidenceBadge = (label='Verified record') => `<span class="verified-evidence-badge" title="Documentary evidence linked to this portfolio record"><span class="verified-evidence-mark" aria-hidden="true">✓</span><span>${esc(label)}</span></span>`;
  const verifiedCornerRibbon = (label='VERIFIED') => `<span class="verified-corner-ribbon" aria-label="${esc(label)}"><span>${esc(label)}</span></span>`;
  const page = document.body.dataset.page || 'home';

  const nav = [
    ['home','Home','index.html'],['profile','Profile','profile.html'],['activity','Latest Activity','latest-activity.html'],['languages','Languages','languages.html'],['research','Research','research.html'],
    ['publications','Publications','publications.html'],['projects','Projects','projects.html'],['academic','Academic','academic.html?v=20260919-logosvg17'],
    ['experience','Experience','experience.html'],['conferences','Conferences','conferences.html?v=20260928-workshops1'],['workshops','Workshops & Seminars','workshops.html'],['recognition','Recognition','recognition.html'],
    ['network','Network & Impact','network.html'],['resources','Resources','resources.html'],['gallery','Gallery','gallery.html'],['dashboard','Dashboard','dashboard-live.html?v=20260923-dashboardlive56'],['contact','Contact','contact.html']
  ];

  function headerMarkup(page){
    return `<div class="topbar"><div class="container nav-shell">
      <a class="brand" href="index.html"><span class="monogram">MRA</span><span class="brand-name"><span class="brand-primary">Md. Razu</span><span class="brand-accent">Ahmed</span></span></a>
      <div class="nav-scroll-zone">
        <button class="nav-scroll-btn left" id="navScrollLeft" type="button" aria-label="Scroll navigation left">‹</button>
        <nav class="nav" id="primaryNav" aria-label="Primary">${nav.map(([k,l,h])=>`<a href="${h}" ${(page===k||(page==='network-profile'&&k==='network')||(['blogs','notes','reading'].includes(page)&&k==='resources'))?'aria-current="page"':''}>${l}</a>`).join('')}</nav>
        <button class="nav-scroll-btn right" id="navScrollRight" type="button" aria-label="Scroll navigation right">›</button>
      </div>
      <div class="nav-actions"><a class="btn ghost desktop-only" href="ask-razu.html">Ask Razu AI</a><button class="icon-btn" id="searchBtn" aria-label="Search">⌕</button><button class="icon-btn" id="settingsBtn" type="button" aria-label="Appearance settings" aria-controls="settings" aria-expanded="false">◐</button><button class="icon-btn menu-btn" id="menuBtn" type="button" aria-label="Open navigation menu" aria-controls="mobilePanel" aria-expanded="false"><span class="mobile-menu-open-icon" aria-hidden="true">☰</span><span class="mobile-menu-close-icon" aria-hidden="true">×</span></button></div>
    </div></div><nav class="mobile-panel" id="mobilePanel" aria-label="Mobile navigation">${nav.map(([k,l,h])=>`<a href="${h}" ${(page===k||(page==='network-profile'&&k==='network')||(['blogs','notes','reading'].includes(page)&&k==='resources'))?'aria-current="page"':''}>${l}</a>`).join('')}<a href="blogs.html" ${page==='blogs'?'aria-current="page"':''}>Research Blog</a><a href="notes.html" ${page==='notes'?'aria-current="page"':''}>Academic Notes</a><a href="ask-razu.html">Ask Razu AI</a><a href="cv.html">CV</a></nav>`;
  }

  function header(){
    const el = $('#site-header'); if(!el) return;
    if(!el.querySelector('#primaryNav'))el.innerHTML=headerMarkup(page);

    const menuBtn = $('#menuBtn');
    const mobilePanel = $('#mobilePanel');
    if(mobilePanel && mobilePanel.parentElement !== document.body){
      document.body.appendChild(mobilePanel);
    }
    const syncMobileMenuTop = () => {
      const topbar = document.querySelector('.topbar');
      const bottom = topbar ? Math.max(0, Math.round(topbar.getBoundingClientRect().bottom)) : 66;
      document.documentElement.style.setProperty('--mobile-nav-top', bottom + 'px');
    };
    syncMobileMenuTop();
    const setHeaderMobileMenu = open => {
      if(!menuBtn || !mobilePanel) return;
      const shouldOpen = Boolean(open) && window.innerWidth <= 1080;
      syncMobileMenuTop();
      mobilePanel.classList.toggle('mobile-open', shouldOpen);
      menuBtn.setAttribute('aria-expanded', String(shouldOpen));
      menuBtn.setAttribute('aria-label', shouldOpen ? 'Close navigation menu' : 'Open navigation menu');
      document.body.classList.toggle('mobile-nav-open', shouldOpen);
    };
    window.__mraSetMobileMenu = setHeaderMobileMenu;
    menuBtn?.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      setHeaderMobileMenu(!mobilePanel?.classList.contains('mobile-open'));
    });
    mobilePanel?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setHeaderMobileMenu(false)));
    document.addEventListener('click', event => {
      if(!mobilePanel?.classList.contains('mobile-open')) return;
      if(el.contains(event.target)) return;
      setHeaderMobileMenu(false);
    });
    window.addEventListener('resize', () => {
      syncMobileMenuTop();
      if(window.innerWidth > 1080) setHeaderMobileMenu(false);
    }, {passive:true});
    window.addEventListener('orientationchange', () => {
      setTimeout(syncMobileMenuTop, 80);
    }, {passive:true});

    const navEl = $('#primaryNav');
    const leftBtn = $('#navScrollLeft');
    const rightBtn = $('#navScrollRight');
    if(navEl && leftBtn && rightBtn){
      const step = () => Math.max(260, Math.round(navEl.clientWidth * 0.65));
      const updateNavControls = () => {
        const maxScroll = Math.max(0, navEl.scrollWidth - navEl.clientWidth);
        const overflowing = maxScroll > 4;
        leftBtn.disabled = !overflowing || navEl.scrollLeft <= 4;
        rightBtn.disabled = !overflowing || navEl.scrollLeft >= maxScroll - 4;
        leftBtn.setAttribute('aria-disabled', String(leftBtn.disabled));
        rightBtn.setAttribute('aria-disabled', String(rightBtn.disabled));
      };
      leftBtn.addEventListener('click', () => navEl.scrollBy({left:-step(), behavior:'smooth'}));
      rightBtn.addEventListener('click', () => navEl.scrollBy({left:step(), behavior:'smooth'}));
      navEl.addEventListener('scroll', updateNavControls, {passive:true});
      navEl.addEventListener('wheel', (e) => {
        if(navEl.scrollWidth <= navEl.clientWidth) return;
        if(Math.abs(e.deltaY) > Math.abs(e.deltaX)){
          e.preventDefault();
          navEl.scrollLeft += e.deltaY;
        }
      }, {passive:false});
      navEl.tabIndex = 0;
      navEl.addEventListener('keydown', (e) => {
        if(e.key === 'ArrowRight'){ e.preventDefault(); navEl.scrollBy({left:step(),behavior:'smooth'}); }
        if(e.key === 'ArrowLeft'){ e.preventDefault(); navEl.scrollBy({left:-step(),behavior:'smooth'}); }
      });
      window.addEventListener('resize', updateNavControls, {passive:true});
      // Header initialization can precede desktop stylesheet/font application.
      // Scroll events alone cannot repair disabled controls when a formerly
      // non-overflowing scrollport becomes scrollable without a user scroll.
      updateNavControls();
      document.addEventListener('mra:fullstylesready', updateNavControls, {once:true});
      window.addEventListener('load', updateNavControls, {once:true});
      if(document.fonts?.ready) document.fonts.ready.then(updateNavControls, updateNavControls);
      if(typeof ResizeObserver==='function'){
        const observer = new ResizeObserver(updateNavControls);
        observer.observe(navEl);
        navEl.querySelectorAll('a[href]').forEach(link => observer.observe(link));
      }
      const active = navEl.querySelector('[aria-current="page"]');
      requestAnimationFrame(() => {
        // Center the current item without changing sequential keyboard focus.
        if(active && navEl.scrollWidth > navEl.clientWidth + 4){
          const item=active.getBoundingClientRect(), viewport=navEl.getBoundingClientRect();
          navEl.scrollLeft += item.left + item.width / 2 - viewport.left - navEl.clientWidth / 2;
        }
        updateNavControls();
      });
    }
  }

  function settings(){
    document.body.insertAdjacentHTML('beforeend', `<aside class="settings appearance-panel" id="settings" hidden aria-label="Appearance settings">
      <div class="appearance-panel-head"><div><span class="appearance-eyebrow">Interface</span><strong>Appearance</strong><p>Choose a color system, display mode and motion level.</p></div><button class="appearance-close" id="appearanceClose" type="button" aria-label="Close appearance settings">×</button></div>
      <div class="appearance-group">
        <label for="themeSel">Color theme</label>
        <select id="themeSel"><option value="scientific">Scientific Horizon</option><option value="executive">Executive Intelligence</option><option value="quantum">Quantum Research</option><option value="mono">Minimal Monochrome</option></select>
      </div>
      <div class="appearance-group">
        <span class="appearance-label">Display mode</span>
        <div class="mode-segmented" id="modeSegmented" role="group" aria-label="Display mode">
          <button type="button" data-mode-choice="system" aria-pressed="false"><span class="mode-icon">◐</span><span>System</span></button>
          <button type="button" data-mode-choice="light" aria-pressed="false"><span class="mode-icon">☀</span><span>Light</span></button>
          <button type="button" data-mode-choice="dark" aria-pressed="false"><span class="mode-icon">◒</span><span>Dark</span></button>
        </div>
        <select id="modeSel" class="appearance-native-select" aria-label="Display mode fallback"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select>
        <p class="appearance-mode-status" id="modeStatus" aria-live="polite"></p>
      </div>
      <div class="appearance-group appearance-grid-2">
        <div><label for="textSel">Text size</label><select id="textSel"><option value="90">90%</option><option value="100">100%</option><option value="110">110%</option><option value="120">120%</option></select></div>
        <div><label for="motionSel">Motion</label><select id="motionSel"><option value="balanced">Balanced</option><option value="reduced">Reduced</option></select></div>
      </div>
      <p class="tiny appearance-shortcuts">Shortcuts: <span class="kbd">/</span> search · <span class="kbd">H</span> home · <span class="kbd">T</span> appearance · <span class="kbd">Esc</span> close</p>
    </aside>
      <div class="accessibility-dock" aria-label="Reading controls">
        <button class="accessibility-fab text-size-trigger" id="textSizeTrigger" type="button" aria-label="Text size controls" aria-expanded="false" aria-controls="textSizePanel" title="Text size"><span aria-hidden="true">AA</span></button>
        <button class="accessibility-fab back-to-top" id="backToTop" type="button" aria-label="Back to top" title="Back to top" tabindex="-1" aria-hidden="true"><svg class="back-to-top-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m7.5 14.5 4.5-4.5 4.5 4.5"/></svg></button>
      </div>
      <aside class="text-size-panel" id="textSizePanel" hidden aria-label="Text size controls">
        <div class="text-size-panel-head"><strong>Text size</strong><button type="button" class="text-size-close" id="textSizeClose" aria-label="Close text size controls">×</button></div>
        <div class="text-size-options" role="group" aria-label="Choose text size">
          <button type="button" class="text-size-option size-90" data-text-scale="90" aria-label="Small text, 90 percent">A</button>
          <button type="button" class="text-size-option size-100" data-text-scale="100" aria-label="Default text, 100 percent">A</button>
          <button type="button" class="text-size-option size-110" data-text-scale="110" aria-label="Large text, 110 percent">A</button>
          <button type="button" class="text-size-option size-120" data-text-scale="120" aria-label="Extra large text, 120 percent">A</button>
        </div>
        <div class="text-size-status"><span id="textSizePercent">100%</span><button type="button" class="text-size-reset" id="textSizeReset">Reset</button></div>
      </aside>`);

    const root=document.documentElement;
    // Private browsing, blocked cookies and embedded mobile browsers can deny storage.
    // Controls still work for the current page when persistence is unavailable.
    const transientSettings=new Map();
    const store={
      getItem:key=>{try{return window.localStorage?.getItem(key)??transientSettings.get(key)??null;}catch{return transientSettings.get(key)??null;}},
      setItem:(key,value)=>{
        transientSettings.set(key,String(value));
        try{window.localStorage?.setItem(key,String(value));}catch{}
      }
    };
    const normalizeScale=value=>{
      const n=parseInt(value,10);
      return [90,100,110,120].includes(n)?n:100;
    };
    const applyTextScale=value=>{
      const scale=normalizeScale(value);
      root.style.setProperty('--mra-text-scale',scale+'%');
      root.style.setProperty('--mra-text-factor',String(scale/100));
      root.dataset.textScale=String(scale);
      store.setItem('mra-text-scale',String(scale));
      const sel=$('#textSel'); if(sel) sel.value=String(scale);
      const pct=$('#textSizePercent'); if(pct) pct.textContent=scale+'%';
      $$('.text-size-option').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.textScale)===scale)));
    };
    const legacyText=store.getItem('mra-text');
    const storedScale=store.getItem('mra-text-scale')||(legacyText==='large'?'110':'100');

    const systemMode=window.matchMedia('(prefers-color-scheme: dark)');
    const validThemes=new Set(['scientific','executive','quantum','mono']);
    const validModes=new Set(['system','light','dark']);
    const validMotion=new Set(['balanced','reduced']);

    const syncThemeColor=resolved=>{
      let meta=document.querySelector('meta[name="theme-color"]');
      if(!meta){
        meta=document.createElement('meta');
        meta.name='theme-color';
        document.head.appendChild(meta);
      }
      const bg=getComputedStyle(root).getPropertyValue('--bg').trim();
      meta.content=bg|| (resolved==='dark'?'#06111d':'#f6fbff');
    };

    const apply=()=>{
      let theme=store.getItem('mra-theme')||'scientific';
      let mode=store.getItem('mra-mode')||'system';
      let motion=store.getItem('mra-motion')||'balanced';
      if(!validThemes.has(theme)) theme='scientific';
      if(!validModes.has(mode)) mode='system';
      if(!validMotion.has(motion)) motion='balanced';

      const resolved=mode==='system'?(systemMode.matches?'dark':'light'):mode;
      root.dataset.theme=theme;
      root.dataset.modeChoice=mode;
      root.dataset.mode=resolved;
      root.dataset.motion=motion;
      root.style.colorScheme=resolved;

      const themeSel=$('#themeSel'), modeSel=$('#modeSel'), motionSel=$('#motionSel');
      if(themeSel) themeSel.value=theme;
      if(modeSel) modeSel.value=mode;
      if(motionSel) motionSel.value=motion;

      $$('#modeSegmented [data-mode-choice]').forEach(btn=>{
        const active=btn.dataset.modeChoice===mode;
        btn.setAttribute('aria-pressed',String(active));
        btn.classList.toggle('is-active',active);
      });
      const status=$('#modeStatus');
      if(status) status.textContent=mode==='system'?('System is currently using '+resolved+' mode.'):(resolved.charAt(0).toUpperCase()+resolved.slice(1)+' mode is active.');
      applyTextScale(store.getItem('mra-text-scale')||storedScale);
      requestAnimationFrame(()=>syncThemeColor(resolved));
    };

    $('#themeSel')?.addEventListener('change',e=>{store.setItem('mra-theme',e.target.value);apply();});
    $('#modeSel')?.addEventListener('change',e=>{store.setItem('mra-mode',e.target.value);apply();});
    $('#motionSel')?.addEventListener('change',e=>{store.setItem('mra-motion',e.target.value);apply();});
    $$('#modeSegmented [data-mode-choice]').forEach(btn=>btn.addEventListener('click',()=>{
      store.setItem('mra-mode',btn.dataset.modeChoice);
      apply();
    }));
    if(typeof systemMode.addEventListener==='function') systemMode.addEventListener('change',()=>{if((store.getItem('mra-mode')||'system')==='system')apply();});
    else if(typeof systemMode.addListener==='function') systemMode.addListener(()=>{if((store.getItem('mra-mode')||'system')==='system')apply();});
    $('#textSel')?.addEventListener('change',e=>applyTextScale(e.target.value));

    const trigger=$('#textSizeTrigger'), panel=$('#textSizePanel'), close=$('#textSizeClose'), reset=$('#textSizeReset'), topBtn=$('#backToTop'), appearanceClose=$('#appearanceClose');
    const closePanel=()=>{if(!panel)return;panel.hidden=true;trigger?.setAttribute('aria-expanded','false');};
    const openPanel=()=>{if(!panel)return;panel.hidden=false;trigger?.setAttribute('aria-expanded','true');};
    trigger?.addEventListener('click',e=>{e.stopPropagation();panel?.hidden?openPanel():closePanel();});
    close?.addEventListener('click',closePanel);
    const appearance=$('#settings'), appearanceButton=$('#settingsBtn');
    const closeAppearance=(restoreFocus=false)=>{
      if(!appearance)return;
      appearance.hidden=true;
      appearanceButton?.setAttribute('aria-expanded','false');
      if(restoreFocus)appearanceButton?.focus({preventScroll:true});
    };
    const toggleAppearance=()=>{
      if(!appearance)return;
      const opening=appearance.hidden;
      window.__mraSetMobileMenu?.(false);
      closePanel();
      appearance.hidden=!opening;
      appearanceButton?.setAttribute('aria-expanded',String(opening));
      if(opening){
        const topbar=document.querySelector('.topbar');
        const bottom=topbar?.getBoundingClientRect().bottom;
        if(Number.isFinite(bottom))root.style.setProperty('--appearance-top',Math.max(8,Math.round(bottom+8))+'px');
      }
    };
    appearanceButton?.addEventListener('click',event=>{
      event.preventDefault();
      event.stopPropagation();
      toggleAppearance();
    });
    appearanceClose?.addEventListener('click',()=>closeAppearance(true));
    document.addEventListener('click',event=>{
      if(appearance&&!appearance.hidden&&!appearance.contains(event.target)&&!appearanceButton?.contains(event.target))closeAppearance();
    });
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'){
        if(appearance&&!appearance.hidden){event.preventDefault();closeAppearance(true);}
        closePanel();
      }
      const tag=document.activeElement?.tagName||'';
      if(!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.shiftKey&&
         event.key.toLowerCase()==='t'&&!/INPUT|TEXTAREA|SELECT/.test(tag)&&
         !document.activeElement?.isContentEditable){
        event.preventDefault();
        toggleAppearance();
      }
    });
    panel?.addEventListener('click',e=>e.stopPropagation());
    $$('.text-size-option').forEach(btn=>btn.addEventListener('click',()=>applyTextScale(btn.dataset.textScale)));
    reset?.addEventListener('click',()=>applyTextScale(100));
    document.addEventListener('click',e=>{if(panel&&!panel.hidden&&!panel.contains(e.target)&&e.target!==trigger)closePanel();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape')closePanel();});

    const updateTopButton=()=>{
      if(!topBtn)return;
      const offset=window.scrollY||window.pageYOffset||document.scrollingElement?.scrollTop||0;
      const show=offset>Math.min(360,window.innerHeight*.4);
      topBtn.classList.toggle('is-visible',show);
      topBtn.tabIndex=show?0:-1;
      topBtn.setAttribute('aria-hidden',String(!show));
    };
    topBtn?.addEventListener('click',event=>{
      const reduced=root.dataset.motion==='reduced'||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(event.detail===0){
        const target=document.querySelector('main h1')||document.querySelector('main');
        if(target){
          const hadTabIndex=target.hasAttribute('tabindex');
          if(!hadTabIndex)target.setAttribute('tabindex','-1');
          target.focus({preventScroll:true});
          if(!hadTabIndex)target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});
        }
      }
      try{window.scrollTo({top:0,left:0,behavior:reduced?'auto':'smooth'});}
      catch(_err){window.scrollTo(0,0);}
      // Safari and nested scroll roots may not honor the Window scroll operation.
      if(reduced && document.scrollingElement)document.scrollingElement.scrollTop=0;
    });
    window.addEventListener('scroll',updateTopButton,{passive:true});
    updateTopButton();
    apply();
  }

  function footer(){
    const el=$('#site-footer'); if(!el) return;
    el.innerHTML=`<footer class="footer"><div class="container footer-grid"><div><div class="brand"><span class="monogram">MRA</span><span>Md. Razu Ahmed</span></div><p>${esc(D.brand?.tagline||'')}</p><p class="tiny">Public portfolio · Privacy-safe by design · Last updated ${esc(D.lastUpdated||'')}</p></div><div><strong>Navigate</strong><p><a href="latest-activity.html">Latest Activity</a><br><a href="search.html">Search</a><br><a href="blogs.html">Research Blog</a><br><a href="notes.html">Academic Notes</a><br><a href="languages.html">Languages & MOI</a><br><a href="workshops.html">Workshops & Seminars</a><br><a href="dashboard-live.html?v=20260923-dashboardlive56">Dashboard</a><br><a href="cv.html">CV</a><br><a href="copyright.html">Copyright & Reuse</a><br><a href="privacy.html">Privacy</a></p></div><div><strong>Connect</strong><p><a href="mailto:razuahmed038@gmail.com">Email</a><br><a href="https://github.com/beingrazuahmed" target="_blank" rel="noopener">GitHub</a><br><a href="contact.html">Collaborate</a></p></div></div><div class="container footer-collaboration-wrap">
  <div class="footer-collaboration-note">
    <span class="footer-collaboration-symbol" aria-hidden="true">✦</span>
    <div class="footer-collaboration-copy"><strong>Research collaboration, worldwide.</strong><span>Open to thoughtful academic enquiries and interdisciplinary partnerships.</span></div>
    <a class="footer-collaboration-link" href="contact.html">Get in touch <span aria-hidden="true">↗</span></a>
  </div>
</div>
<div class="container tiny">© 2026 Md. Razu Ahmed. All rights reserved.</div></footer>`;
  }

  function clock(){
    const els=[...document.querySelectorAll('[data-clock]')]; if(!els.length) return;
    const timeFormat=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Dhaka',hour:'2-digit',minute:'2-digit',hour12:true}); const dateFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dhaka',weekday:'short',day:'2-digit',month:'short',year:'numeric'}); const tick=()=>{const now=new Date(),value=`${dateFormat.format(now)} · ${timeFormat.format(now)} · Dhaka`; els.forEach(el=>{if(el.textContent!==value)el.textContent=value;});}; tick(); setInterval(tick,60000);
  }

  const tags = arr => `<div class="pill-row">${(Array.isArray(arr)?arr:arr?[arr]:[]).map(x=>`<span class="tag">${esc(typeof x==='string'?x:(x.label||x.name||x.title||''))}</span>`).join('')}</div>`;
  const sectionHead=(k,t,c='')=>`<div class="section-head"><div><div class="section-kicker">${esc(k)}</div><h2>${esc(t)}</h2></div>${c?`<p class="section-copy">${esc(c)}</p>`:''}</div>`;
  const safeImg=(src,alt,cls='portrait')=>{
    const priority=String(cls).includes('hero-portrait');
    return `<img class="${cls} safe-img" src="${esc(src)}" alt="${esc(alt)}" loading="${priority?'eager':'lazy'}" decoding="async" ${priority?'fetchpriority="high"':''} data-safe-fallback="Verified portrait will appear when the original asset is available.">`;
  };
  const links=(obj={})=>['primary','discovery','social'].flatMap(k=>obj[k]||[]).map(x=>ext(x.url,x.label)).join(' · ');

  function publicationBrandMeta(label=''){
    const key=String(label||'').trim().toLowerCase();
    const favicon=domain=>`https://www.google.com/s2/favicons?sz=128&domain=${domain}`;
    const map={
      'doi': {src:'assets/academic/logos/vendor/doi-user.png', cls:'is-doi'},
      'engineering reports': {src:'assets/academic/journals/engineering-reports/logo.webp', cls:'is-wide is-journal'},
      'scopus': {src:'assets/academic/logos/scopus-circle.png', cls:'is-scopus'},
      'pubmed': {src:favicon('pubmed.ncbi.nlm.nih.gov'), cls:'is-pubmed'},
      'pubmed central': {src:favicon('pmc.ncbi.nlm.nih.gov'), cls:'is-pmc'},
      'google scholar': {src:favicon('scholar.google.com'), cls:'is-google-scholar'},
      'proquest': {src:favicon('proquest.com'), cls:'is-proquest'},
      'semantic scholar': {src:favicon('semanticscholar.org'), cls:'is-semantic-scholar'},
      'zenodo': {src:favicon('zenodo.org'), cls:'is-zenodo'},
      'draconitic research': {src:'assets/academic/logos/vendor/draconitic-research-custom.svg', cls:'is-draconitic'},
      'github': {src:'assets/academic/logos/contact/github.svg', cls:'is-github'},
      'sciprofiles': {src:'assets/academic/logos/contact/sciprofiles-logo.jpg', cls:'is-sciprofiles'},
      'scilit': {src:'assets/academic/logos/contact/scilit-official-icon.ico', cls:'is-scilit'},
      'researchgate': {src:'assets/academic/logos/contact/researchgate-teal-brand-v2.svg', cls:'is-researchgate'},
      'sciencedirect': {src:favicon('sciencedirect.com'), cls:'is-sciencedirect'},
      'dataset': {src:favicon('data.mendeley.com'), cls:'is-mendeley'},
      'dataset (mendeley)': {src:favicon('data.mendeley.com'), cls:'is-mendeley'},
      'mendeley data': {src:favicon('data.mendeley.com'), cls:'is-mendeley'},
      'plumx': {src:'assets/academic/logos/plumx-metrics.svg', cls:'is-plumx'},
      'plumx metrics': {src:'assets/academic/logos/plumx-metrics.svg', cls:'is-plumx'},
      'gmail': {src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAJ+0lEQVR42u1aa4xV1RX+1tp7n3PvvGdAMaAUVLBYQ2oEC0g1pKbVNm2MUn80KqaxmoggtKZoIYrSqpVGFKG1Nj5ojUattaaJqLUR0aK1lhatpVR8tCICM2FezMw995y1Vn/cERhecy8MQ0ndWT9mJnfOXd/61rf2OmtvMjMczYtxlK9PARzp5fv8ZgYDSqoggAhE/wNOGkyBklZLLu2KO/WKuOQ37+WuKpiPsOvk9vq7lgL8CQAzECmg27uwcSs3twFqx9XZKcdTTZUrMTP4VJiByABNWtG2hno2kku1ajTVfgHR8dwbdfKlz0l3MfvNWl6zkTq7UehSTZhFG+PsvAl2wTmeabCpMAWxmMrf7+Z/Lyd9H0EtB8SwmqF6zOUYNp+5ATAyM2nt1iXPuw3buCaGg2nBJOEsRdKRdbZlU05zc74VaqshCjcoGEyMnPRslxev9psf44Yqq2aKFHGGSCwycprVT+bhv3Z+OEuq+uAr4V9buTEPBtQgClFTNe+ooTZes05uuDP58GNzDNHD7r2Kkcta3pHHLwzvPu3yw4hiqAIZLIMp4MnX+8Krtm2masrpn97lv/4H9VXIFLZXFopQbU14bxPNu6249i1xDNXDKFkVY5duXG2/vDBsXUe5IdAU0L2ULeSGuq6V2vmEu/Gz5/vmLvK8y3vLYEKmsNQsYxGKmLs69cXV0ljHY0+i3jpLAyxZmLBLX3uMHr/aaSdX5eGLFCmCmVfyCqdwgGdyHt4RUtNO5g9bKTDUDkwr4hCY3R33FH+xQoiMaCCpUAVRRpQ+tdg/fF0ghs/BhEAHootiLr7NrpCWFUtVI/LVeb/iV8nCRVl3N3iA0knFmLOe7nTZXH76bpevNnYwKYMxNutkk2K5yWAGVa5vCM//XubMKX682Zghckjeiyi7dNtHest3wsu/49omlPal8hzaYTFboQXkASv/K6mhwb/1ll59Vfrm3+DcwWNQgXPZ22vt+m+79Wu5poFEyvReQUD2rgxh6/iHWan1qSBsVFvjm7dh7qzk+efEOaiiovcKM5hm7AovPEs3zAwtW6y6FpKVXa16O9GV6RimHRu1Yz1cHqaVYYhzXpQWLsgeeiBjBlE/lWBPyXL24P38wwUsYnFcEY1ixNzzh/Sk1cUTGcTW/JJ0vmO+qoJEKsnaOZfPu5/ek956SzEtGpdRmlTBnKVp9qNb/M+W+TiPEoFlx15BnrpfTUbf1T2ZNWWQIxP7+BnZvtZc3Ieisoo3qL7eP/WkzL02bW7uR9Yixpy2NGdzZvnfPskNDQDK5Q0wEACP9Kns9Pld04rKBGHAQI6I0bzKtq42OJCrIKHNIMINTdEbr+s1V6b/XG/7k7WIOpdsWC8zrwpvvE6NTRApP1hqzCQgWpqe/ePuKaSimhVUeWfIycXa+hfdshKaEfvK0kky1NaGTZswe2a6+kXbQ9ZmUFXnCi+9RLOuiT7ahLo6ZFkFjwc5pB3IX6/nPZSNz2uPZFrMNMuUd48luRx2bJQtKzXrJA4VYhDkq31SoB9c3/PowxkzQPjkZUOYC4884ufP80mP5asqkywoWPI+NV3F33hGT8xbdw+sAEtgCczdOHpkn49TRNkO6/rIojr4atKEzIAMyGBCmsHU0PvDnrXXDN4TO169Kmtvp0mTmRlEIpLcudjdf1/I5+H8TskSEdjgFF7hQF4RlINaZPBKwRBMI3O+8Fp+xOz8ue9RU40VU3gF7zS/ry0ikPZYyxqrP5VzwyCFSrsarq8Ljz2abt4sCxc5puymBWH1Kq5vNNPyi7URADgtPpkfc3PNpMx8bEk3iPrmhd+P3B1BrW2dVY9GbmTvwyqQtVFDY3h5VTr3GhCFN9ehobGitFGioAqTO5s+f1f953IqHknPvtzw+y+4RBSw4wPJurlqJMiDkopkTQ2N0YYNAFDfUJH3RhxEdzDNGzHxicZR9VI0INlPx+b7mxsFFJpVixQdS2kRgaGVyDrOgVBZ7NlR0v5BTX7m2NNfqRvSlBUSKu0AhoMBAIML6GpJhw3B8PFhzR9Rl0P5BdC0kkpGYKfd2934qbPHnfCCbj+umCS9cbdDmMwRoMY1VXTzd5OvTNP2zsMy8CICk+5olQkX4fIVbdVNPunqJhRVkwOaL/PpVEx9Lkfzv5cddwyveMh5A3Nl/d+BEpWhmfR06vTZ/qLrCGRpUqAomNP+UtaXmwtMZBYMfMWMbPixsvgOV+xBLn+oLzQAnLNij+TZrrw9TJvOVhoSVkHz0LjfpsaXnZ4AEcycCH/1/HTYMenCBb6lhWoq6OP35b1H13YdPtSuuzUaP4lVjBkgQ06tSi3W/gCUO6iynTicI5FwxgRefq+cMs7a2+D8QcceHa3p2FNx6wPx+EksAnalWKnEkJyVYVwBA7t9MalGI0fx0mXZtC9pWxtKLzSVSJaYtbU1Oedcd/t90fGjSAXO7Va9ImiNWXW/ViEDfWSnoa7e33ZHdull2tkJs3KHp8ykJh0d2SUzwqLFvq4OquC+I2iLITEktv7MHwwDOzGYeSKaPbc4fIRbusQB6Pfl0DkkxQym378hTL/YldrVvZFrDpbPNMhAidj2V7zNnEg8/eJ0+HBZdLNrb0N19X4xOI+uHWlDA+bfFJ01lVX3t6WYxdC8aDRgIqYDbEDOsUg0ZSqWLk9HjUZH+75l7Tw62pPPfAZLl8dnTWWRAylHY2gVLN+v8SEx0FfWYcxYXnZvNvksa2+Fc7ucI4JzaGstTpril/88PnksSR/J7ouBHCxvZdghM9BHmho1NbnFS4oXfVPaWskMzsE5Mlh7Rzr9Yv+TJVHTEFI9sPeAkUaQKpN8v+YHhoHdZR085s1PR5yAe5e5pAiyLMQ269pw6Yze06r+ixVBY0js2etA7sRl9mRm3owvuSwdN06ee9bYcO55YcKZXMlQniWQRbG5fmcuA8rATgwEVo3PmGhnTLTSeWJlR2wWzAXLR8YDBqDi7pkZqrTzHys7ICRnIcok0MABOMgm+WBXkDiIBecGTAODvIL5WKI4oyPKwMEv8xZHhmBHKwAE9UEQ3FEMIIrURYKjFYBTDuKCO2oBBPFBOEg5KXREbqL0v2+SGqmVwYB6z4c+WRhwAGoq0P404J2wnHgykqSf9nCwKTI1lI6L920GZhQyjG4StktnKAhJgZwvdb97mvdkKgQbZAKEiHZdfOu1UmfF6E6gll4xxXw09Yvpgptk6RK3vYVkr+sJBAUZAV/7ugF0+AVjBiJ3wWnFP39A2zp4X12YMWNolcz7sp49JpCpGHHW0ow3Xue2tr3vV5iqjhnrJ55JgyV3Awjy6vu6fgs77tsJE8zQWKWTR/GxdU6tdGeurF7XDqIlPaxLDUy7bi3agU6biQb/7mKphtKeBPQGkj+ZZtCnd6c/BfB/DuC/XeIP0ci0TMoAAAAASUVORK5CYII=', cls:'is-gmail'},
      'email': {src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAJ+0lEQVR42u1aa4xV1RX+1tp7n3PvvGdAMaAUVLBYQ2oEC0g1pKbVNm2MUn80KqaxmoggtKZoIYrSqpVGFKG1Nj5ojUattaaJqLUR0aK1lhatpVR8tCICM2FezMw995y1Vn/cERhecy8MQ0ndWT9mJnfOXd/61rf2OmtvMjMczYtxlK9PARzp5fv8ZgYDSqoggAhE/wNOGkyBklZLLu2KO/WKuOQ37+WuKpiPsOvk9vq7lgL8CQAzECmg27uwcSs3twFqx9XZKcdTTZUrMTP4VJiByABNWtG2hno2kku1ajTVfgHR8dwbdfKlz0l3MfvNWl6zkTq7UehSTZhFG+PsvAl2wTmeabCpMAWxmMrf7+Z/Lyd9H0EtB8SwmqF6zOUYNp+5ATAyM2nt1iXPuw3buCaGg2nBJOEsRdKRdbZlU05zc74VaqshCjcoGEyMnPRslxev9psf44Yqq2aKFHGGSCwycprVT+bhv3Z+OEuq+uAr4V9buTEPBtQgClFTNe+ooTZes05uuDP58GNzDNHD7r2Kkcta3pHHLwzvPu3yw4hiqAIZLIMp4MnX+8Krtm2masrpn97lv/4H9VXIFLZXFopQbU14bxPNu6249i1xDNXDKFkVY5duXG2/vDBsXUe5IdAU0L2ULeSGuq6V2vmEu/Gz5/vmLvK8y3vLYEKmsNQsYxGKmLs69cXV0ljHY0+i3jpLAyxZmLBLX3uMHr/aaSdX5eGLFCmCmVfyCqdwgGdyHt4RUtNO5g9bKTDUDkwr4hCY3R33FH+xQoiMaCCpUAVRRpQ+tdg/fF0ghs/BhEAHootiLr7NrpCWFUtVI/LVeb/iV8nCRVl3N3iA0knFmLOe7nTZXH76bpevNnYwKYMxNutkk2K5yWAGVa5vCM//XubMKX682Zghckjeiyi7dNtHest3wsu/49omlPal8hzaYTFboQXkASv/K6mhwb/1ll59Vfrm3+DcwWNQgXPZ22vt+m+79Wu5poFEyvReQUD2rgxh6/iHWan1qSBsVFvjm7dh7qzk+efEOaiiovcKM5hm7AovPEs3zAwtW6y6FpKVXa16O9GV6RimHRu1Yz1cHqaVYYhzXpQWLsgeeiBjBlE/lWBPyXL24P38wwUsYnFcEY1ixNzzh/Sk1cUTGcTW/JJ0vmO+qoJEKsnaOZfPu5/ek956SzEtGpdRmlTBnKVp9qNb/M+W+TiPEoFlx15BnrpfTUbf1T2ZNWWQIxP7+BnZvtZc3Ieisoo3qL7eP/WkzL02bW7uR9Yixpy2NGdzZvnfPskNDQDK5Q0wEACP9Kns9Pld04rKBGHAQI6I0bzKtq42OJCrIKHNIMINTdEbr+s1V6b/XG/7k7WIOpdsWC8zrwpvvE6NTRApP1hqzCQgWpqe/ePuKaSimhVUeWfIycXa+hfdshKaEfvK0kky1NaGTZswe2a6+kXbQ9ZmUFXnCi+9RLOuiT7ahLo6ZFkFjwc5pB3IX6/nPZSNz2uPZFrMNMuUd48luRx2bJQtKzXrJA4VYhDkq31SoB9c3/PowxkzQPjkZUOYC4884ufP80mP5asqkywoWPI+NV3F33hGT8xbdw+sAEtgCczdOHpkn49TRNkO6/rIojr4atKEzIAMyGBCmsHU0PvDnrXXDN4TO169Kmtvp0mTmRlEIpLcudjdf1/I5+H8TskSEdjgFF7hQF4RlINaZPBKwRBMI3O+8Fp+xOz8ue9RU40VU3gF7zS/ry0ikPZYyxqrP5VzwyCFSrsarq8Ljz2abt4sCxc5puymBWH1Kq5vNNPyi7URADgtPpkfc3PNpMx8bEk3iPrmhd+P3B1BrW2dVY9GbmTvwyqQtVFDY3h5VTr3GhCFN9ehobGitFGioAqTO5s+f1f953IqHknPvtzw+y+4RBSw4wPJurlqJMiDkopkTQ2N0YYNAFDfUJH3RhxEdzDNGzHxicZR9VI0INlPx+b7mxsFFJpVixQdS2kRgaGVyDrOgVBZ7NlR0v5BTX7m2NNfqRvSlBUSKu0AhoMBAIML6GpJhw3B8PFhzR9Rl0P5BdC0kkpGYKfd2934qbPHnfCCbj+umCS9cbdDmMwRoMY1VXTzd5OvTNP2zsMy8CICk+5olQkX4fIVbdVNPunqJhRVkwOaL/PpVEx9Lkfzv5cddwyveMh5A3Nl/d+BEpWhmfR06vTZ/qLrCGRpUqAomNP+UtaXmwtMZBYMfMWMbPixsvgOV+xBLn+oLzQAnLNij+TZrrw9TJvOVhoSVkHz0LjfpsaXnZ4AEcycCH/1/HTYMenCBb6lhWoq6OP35b1H13YdPtSuuzUaP4lVjBkgQ06tSi3W/gCUO6iynTicI5FwxgRefq+cMs7a2+D8QcceHa3p2FNx6wPx+EksAnalWKnEkJyVYVwBA7t9MalGI0fx0mXZtC9pWxtKLzSVSJaYtbU1Oedcd/t90fGjSAXO7Va9ImiNWXW/ViEDfWSnoa7e33ZHdull2tkJs3KHp8ykJh0d2SUzwqLFvq4OquC+I2iLITEktv7MHwwDOzGYeSKaPbc4fIRbusQB6Pfl0DkkxQym378hTL/YldrVvZFrDpbPNMhAidj2V7zNnEg8/eJ0+HBZdLNrb0N19X4xOI+uHWlDA+bfFJ01lVX3t6WYxdC8aDRgIqYDbEDOsUg0ZSqWLk9HjUZH+75l7Tw62pPPfAZLl8dnTWWRAylHY2gVLN+v8SEx0FfWYcxYXnZvNvksa2+Fc7ucI4JzaGstTpril/88PnksSR/J7ouBHCxvZdghM9BHmho1NbnFS4oXfVPaWskMzsE5Mlh7Rzr9Yv+TJVHTEFI9sPeAkUaQKpN8v+YHhoHdZR085s1PR5yAe5e5pAiyLMQ269pw6Yze06r+ixVBY0js2etA7sRl9mRm3owvuSwdN06ee9bYcO55YcKZXMlQniWQRbG5fmcuA8rATgwEVo3PmGhnTLTSeWJlR2wWzAXLR8YDBqDi7pkZqrTzHys7ICRnIcok0MABOMgm+WBXkDiIBecGTAODvIL5WKI4oyPKwMEv8xZHhmBHKwAE9UEQ3FEMIIrURYKjFYBTDuKCO2oBBPFBOEg5KXREbqL0v2+SGqmVwYB6z4c+WRhwAGoq0P404J2wnHgykqSf9nCwKTI1lI6L920GZhQyjG4StktnKAhJgZwvdb97mvdkKgQbZAKEiHZdfOu1UmfF6E6gll4xxXw09Yvpgptk6RK3vYVkr+sJBAUZAV/7ugF0+AVjBiJ3wWnFP39A2zp4X12YMWNolcz7sp49JpCpGHHW0ow3Xue2tr3vV5iqjhnrJ55JgyV3Awjy6vu6fgs77tsJE8zQWKWTR/GxdU6tdGeurF7XDqIlPaxLDUy7bi3agU6biQb/7mKphtKeBPQGkj+ZZtCnd6c/BfB/DuC/XeIP0ci0TMoAAAAASUVORK5CYII=', cls:'is-email'},
      'orcid': {src:favicon('orcid.org'), cls:'is-orcid'},
      'pust profile': {src:favicon('pust.ac.bd'), cls:'is-pust'},
      'ru profile': {src:'assets/academic/journals/ijss/ru-logo.webp', cls:'is-university is-ru'},
      'khulna university': {src:favicon('ku.ac.bd'), cls:'is-university'},
      'personal email': {src:'assets/academic/logos/vendor/personal-email-blue.png?v=20260923-exact1', cls:'is-personal-email'},
      'staans lab blog': {src:favicon('blogger.com'), cls:'is-blogger'},
      'ad scientific index': {src:favicon('adscientificindex.com'), cls:'is-adscientific'},
      'banglajol': {src:'assets/academic/journals/ijss/banglajol.png', cls:'is-wide'}
    };
    return map[key]||{src:favicon((key.replace(/[^a-z0-9]+/g,'')||'google')+'.com'),cls:'is-generic'};
  }

  function publicationBrandLink(item={}){
    const label=item.label||'Scholarly link';
    const key=String(label||'').trim().toLowerCase();
    if(key==='doi'){
      return `<a class="publication-brand-link publication-doi-link doi-icon-link doi-icon-link-modern" href="${esc(item.url||'#')}" target="_blank" rel="noopener noreferrer" aria-label="Open DOI" title="DOI" data-label="DOI">
        ${scholarlyBrandIcon('doi')}
      </a>`;
    }
    const meta=publicationBrandMeta(label);
    return `<a class="publication-brand-link ${esc(meta.cls||'')}" href="${esc(item.url||'#')}" target="_blank" rel="noopener noreferrer" aria-label="Open ${esc(label)}${item.identifier?` · ${esc(item.identifier)}`:''}" title="${esc(label)}${item.identifier?` · ${esc(item.identifier)}`:''}" data-label="${esc(label)}">
      <span class="publication-brand-logo"><img src="${esc(meta.src)}" alt="" loading="lazy" decoding="async"></span>
    </a>`;
  }

  function outputDiscoveryLinks(id){
    return (D.outputs||[]).find(x=>x.id===id)?.links||D.publicationLinks?.[id]||{};
  }

  function publicationBrandLinks(obj={}){
    return ['primary','discovery','social'].flatMap(k=>obj[k]||[]).map(publicationBrandLink).join('');
  }

  function uiIcon(name){
    const paths={
      language:'<path d="M4 5h10M9 3v2m-4 4c1.5 3 3.6 5.2 6.5 6.8M13 9c-1.5 3.1-3.6 5.4-6.6 7M15 20l3-8 3 8m-5-3h4"/>',
      graduation:'<path d="m2 10 10-5 10 5-10 5L2 10Zm4 2.5V17c2.8 2.2 8.2 2.2 11 0v-4.5M22 10v6"/>',
      publication:'<path d="M5 4h10a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V4Zm4 4h4m-4 4h5m-5 4h3"/>',
      conference:'<path d="M4 20V8h16v12M8 8V4h8v4M8 12h8M8 16h3m2 0h3"/>',
      review:'<path d="M5 3h10l4 4v14H5V3Zm10 0v5h5M8 12l2 2 4-4m-6 8h8"/>',
      field:'<path d="M3 18c4-4 8-4 12 0m-12-6c4-4 8-4 12 0M17 5h4v4h-4zM5 5h4v4H5z"/>',
      calendar:'<path d="M6 3v3m12-3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Zm3 7h3m2 0h3m-8 4h3m2 0h3"/>',
      location:'<path d="M12 21s7-5.2 7-12a7 7 0 1 0-14 0c0 6.8 7 12 7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/>',
      school:'<path d="M3 21h18M5 21V9l7-4 7 4v12M9 21v-6h6v6M8 11h2m4 0h2"/>',
      board:'<path d="M4 5h16v14H4zM8 9h8m-8 4h5"/>',
      lab:'<path d="M9 3h6m-5 0v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M8 15h8"/>',
      project:'<path d="M4 5h6l2 2h8v12H4zM8 12h8m-8 4h5"/>',
      viva:'<path d="M5 6h14v9H9l-4 4V6Zm4 4h6"/>',
      credits:'<path d="M4 6h16M4 12h16M4 18h16M7 4v4m5 2v4m5 2v4"/>',
      analysis:'<path d="M4 19V9m5 10V5m5 14v-7m5 7V3M2 21h20"/>',
      code:'<path d="m8 9-4 3 4 3m8-6 4 3-4 3m-5 3 2-12"/>',
      web:'<path d="M3 5h18v14H3zM3 9h18m-14 6 2-2 2 2 3-3 3 3"/>',
      terminal:'<path d="M4 5h16v14H4zM7 9l3 3-3 3m5 0h4"/>',
      branch:'<path d="M6 4v10a4 4 0 0 0 4 4h4M6 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0-12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0 0c0 5-2 6-6 6"/>',
      workspace:'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
      check:'<path d="m5 12 4 4L19 6"/>'
    };
    return `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths[name]||paths.check}</svg>`;
  }

  function languageCard(l){
    return `<article class="card language-card language-card-${esc(l.id||'generic')}">
      <div class="language-card-head">
        <div class="language-icon">${uiIcon(l.icon||'language')}</div>
        <div>
          <h3>${esc(l.name||'')}${l.nativeName?` <span class="native-script">${esc(l.nativeName)}</span>`:''}</h3>
          ${l.level?`<div class="language-level">${esc(l.level)}</div>`:''}
          <div class="language-badge">${uiIcon(l.id==='english'?'graduation':'check')}<span>${esc(l.badge||l.level||'')}</span></div>
        </div>
      </div>
      <p class="language-note">${esc(l.note||'')}</p>
      <div class="language-evidence-title">${uiIcon('check')}<span>Evidence of academic use</span></div>
      <ul class="language-evidence-list">${(l.evidence||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
    </article>`;
  }

  function languageEvidenceCard(x){
    return `<article class="card language-evidence-card">
      <div class="language-icon small">${uiIcon(x.icon||'check')}</div>
      <div><h3>${esc(x.title||'')}</h3><p>${esc(x.detail||'')}</p></div>
    </article>`;
  }

  function educationCard(e){
    const logo=e.logo? `<img class="education-logo-img" src="${esc(e.logo)}" alt="${esc(e.institution||e.degree)} logo" loading="lazy" decoding="async">` : `<span class="education-logo-fallback">${uiIcon(e.icon||'school')}</span>`;
    return `<article class="education-timeline-item">
      <span class="education-timeline-dot" aria-hidden="true"></span>
      <div class="card education-card">
        <div class="education-logo-wrap">${logo}</div>
        <div class="education-card-main">
          <div class="education-card-heading">
            <div><h3>${esc(e.degree||e.title||'')}</h3><p class="education-institution">${esc(e.institution||e.place||'')}</p></div>
            <div class="badge education-year">${uiIcon('calendar')}<span>${esc(e.period||e.year||'')}</span></div>
          </div>
          <div class="education-detail-list education-detail-list-inline">
            <div class="education-detail-row">${uiIcon('credits')}<div><span>Academic record</span><strong>${esc(e.detail||e.description||e.cgpa||'')}</strong></div></div>
            ${e.board?`<div class="education-detail-row">${uiIcon('board')}<div><span>Education Board</span><strong>${esc(e.board)}</strong></div></div>`:''}
            ${e.moi?`<div class="education-detail-row education-moi-row">${uiIcon('language')}<div><span>Medium of Instruction (MOI)</span><strong>${esc(e.moi.replace('Medium of Instruction (MOI): ','')||e.moi)}</strong></div></div>`:''}
          </div>
          ${e.evidenceHref?`<a class="credential-inline-link education-evidence-link" href="${esc(e.evidenceHref)}">${esc(e.evidenceLabel||'View MOI evidence')} →</a>`:''}
        </div>
      </div>
    </article>`;
  }

  function academicMetric(icon,value,label,detail){
    return `<article class="card metric academic-metric-card"><div class="academic-metric-icon">${uiIcon(icon)}</div><strong>${esc(value)}</strong><span>${esc(label)}</span><small>${esc(detail)}</small></article>`;
  }

  function academicJourneyIntro(){
    return `<div class="academic-journey-intro" aria-labelledby="academic-journey-title">
      <div class="academic-journey-visual" aria-hidden="true">
        <div class="academic-journey-icons">
          <span class="academic-journey-icon academic-journey-icon-left">${uiIcon('publication')}</span>
          <span class="academic-journey-icon academic-journey-icon-main">${uiIcon('graduation')}</span>
          <span class="academic-journey-icon academic-journey-icon-right">${uiIcon('school')}</span>
        </div>
      </div>
      <div class="academic-journey-copy">
        <div class="academic-journey-pill"><span class="academic-journey-pulse"></span><span>Academic journey</span></div>
        <h2 id="academic-journey-title">Education</h2>
        <p>Formal academic training from secondary science to postgraduate statistics.</p>
      </div>
    </div>`;
  }

  function techBrandIcon(item){
    const name=(item.name||item.short||'').trim();
    const key=name.toLowerCase();
    const fallback=esc((item.short||item.name||'?').split(/\s+/).map(x=>x[0]).join('').slice(0,4).toUpperCase());

    const deviconBase='https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/';
    const customAssets={
      'ibm spss statistics':'assets/academic/logos/vendor/spss.png',
      'statsmodels':'assets/academic/logos/vendor/statsmodels.svg',
      'lightgbm':'assets/academic/logos/vendor/lightgbm.svg',
      'catboost':'assets/academic/logos/vendor/catboost.png',
      'shap':'assets/academic/logos/vendor/shap.png',
      'seaborn':'assets/academic/logos/vendor/seaborn.svg',
      'librosa':'assets/academic/logos/vendor/librosa.svg',
      'pingouin':'assets/academic/logos/vendor/pingouin.svg',
      'rstudio':'assets/academic/logos/vendor/rstudio.svg',
      'mir_eval':'assets/academic/logos/mir-eval-digital.svg',
      'pyreadstat':'assets/academic/logos/pyreadstat-digital.svg',
      'soundfile / pysoundfile':'assets/academic/logos/soundfile-digital.svg',
      'xgboost':'assets/academic/logos/vendor/xgboost.png',
      'scipy':'assets/academic/logos/vendor/scipy.svg',
      'jupyter notebook':'assets/academic/logos/vendor/jupyter.jpg',
      'microsoft 365 / office':'assets/academic/logos/vendor/microsoft365.svg',
      'microsoft office':'assets/academic/logos/vendor/microsoft365.svg',
      'google workspace':'assets/academic/logos/vendor/google-g.svg',
      'chatgpt':'assets/academic/logos/vendor/chatgpt.png',
      'meta ai':'https://meta.ai/images/meta-ai-orbit-logo-gradient-3d_light.svg',
      'claude':'assets/academic/logos/vendor/claude.png',
      'gemini':'assets/academic/logos/vendor/gemini.svg',
      'deepseek':'assets/academic/logos/vendor/deepseek.png',
      'grok':'assets/academic/logos/vendor/grok.png',
      'perplexity':'assets/academic/logos/vendor/perplexity.svg',
      'gemini notebook':'assets/academic/logos/gemini-notebook-logo.png',
      'microsoft copilot':'assets/academic/logos/vendor/copilot.png',
      'quillbot':'https://www.google.com/s2/favicons?sz=128&domain=quillbot.com',
      'c':'https://skillicons.dev/icons?i=c&theme=light',
      'graphviz':'assets/academic/logos/vendor/graphviz-digital.svg',
      'grammarly':'assets/academic/logos/vendor/grammarly.svg'
    };
    const horizontalLogoKeys=new Set(['xgboost']);
    const devicons={
      'python':'python/python-original.svg',
      'r':'r/r-original.svg',
      'html':'html5/html5-original.svg',
      'html5':'html5/html5-original.svg',
      'javascript':'javascript/javascript-original.svg',
      'css':'css3/css3-original.svg',
      'css3':'css3/css3-original.svg',
      'flask':'flask/flask-original.svg',
      'visual studio code':'vscode/vscode-original.svg',
      'visual studio build tools':'visualstudio/visualstudio-plain.svg',
      'anaconda':'anaconda/anaconda-original.svg',
      'kaggle':'kaggle/kaggle-original.svg',
      'google colab':'googlecolab/googlecolab-original.svg',
      'windows 10 / windows 11':'windows11/windows11-original.svg',
      'git':'git/git-original.svg',
      'github':'github/github-original.svg',
      'pandas':'pandas/pandas-original.svg',
      'numpy':'numpy/numpy-original.svg',
      'scikit-learn':'scikitlearn/scikitlearn-original.svg',
      'pytorch':'pytorch/pytorch-original.svg',
      'torchvision':'pytorch/pytorch-original.svg',
      'opencv':'opencv/opencv-original.svg',
      'matplotlib':'matplotlib/matplotlib-original.svg',
      'minitab':'minitab/minitab-original.svg'
    };

    const simpleSlug={
      'streamlit':'streamlit',
      'nvidia cuda / cudnn':'nvidia',
      'ultralytics':'ultralytics',
      'geopandas':'geopandas',
      'mendeley':'mendeley',
      'diagrams.net':'diagramsdotnet',
    };

    if(customAssets[key]){
      const horizontal=horizontalLogoKeys.has(key)?' tech-logo-horizontal':'';
      const assetSrc=/^(?:https?:|data:|blob:)/i.test(customAssets[key])?customAssets[key]:versionedAsset(customAssets[key]);
      return `<span class="tech-logo tech-logo-digital tech-logo-custom${horizontal}"><img src="${esc(assetSrc)}" alt="" loading="lazy" decoding="async" data-tech-fallback="${fallback}"></span>`;
    }

    if(key==='tensorflow / keras'){
      return `<span class="tech-logo tech-logo-pair" aria-hidden="true">
        <img src="${deviconBase}tensorflow/tensorflow-original.svg" alt="" loading="lazy" decoding="async">
        <img src="${deviconBase}keras/keras-original.svg" alt="" loading="lazy" decoding="async">
      </span>`;
    }

    if(devicons[key]){
      const url=deviconBase+devicons[key];
      return `<span class="tech-logo tech-logo-digital"><img src="${url}" alt="" loading="lazy" decoding="async" data-tech-fallback="${fallback}"></span>`;
    }

    const slug=simpleSlug[key]||(item.brand||'').trim();
    if(slug){
      const url=`https://cdn.simpleicons.org/${encodeURIComponent(slug)}`;
      return `<span class="tech-logo tech-logo-digital"><img src="${url}" alt="" loading="lazy" decoding="async" data-tech-fallback="${fallback}"></span>`;
    }

    return `<span class="tech-logo-fallback tech-logo-fallback-digital" aria-hidden="true"><span>${fallback}</span></span>`;
  }

  function scholarlyBrandIcon(type,label=''){
    const map={
      wiley:{slug:'wiley',label:'Wiley'},
      scopus:{slug:'scopus',label:'Scopus'},
      clarivate:{slug:'clarivate',label:'Clarivate'},
      creativecommons:{slug:'creativecommons',label:'Creative Commons'},
      banglajol:{slug:'',label:'BanglaJOL'},
      scimago:{slug:'',label:'SCImago'},
      ici:{slug:'',label:'ICI'},
      esji:{slug:'',label:'ESJI'},
      bansdoc:{slug:'',label:'BANSDOC'}
    };
    if(type==='doi'){
      return `<span class="scholar-brand-icon doi-brand-mark" aria-hidden="true"><img class="doi-logo-img" src="assets/academic/logos/vendor/doi-user.png" alt="" loading="lazy" decoding="async"></span>`;
    }
    if(type==='scopus'){
      return `<span class="scholar-brand-icon scholar-brand-scopus"><img src="assets/academic/logos/scopus-circle.png" alt="" loading="lazy" decoding="async"><span>${esc(label||'Scopus')}</span></span>`;
    }
    const x=map[type]||{slug:'',label:label||type};
    if(x.slug){
      return `<span class="scholar-brand-icon"><img src="https://cdn.simpleicons.org/${encodeURIComponent(x.slug)}" alt="" loading="lazy" decoding="async"><span>${esc(label||x.label)}</span></span>`;
    }
    return `<span class="scholar-brand-icon scholar-brand-word"><span>${esc(label||x.label)}</span></span>`;
  }

  function academicBrandAsset(src,label,cls=''){
    return `<span class="academic-brand-asset ${cls}"><img src="${esc(src)}" alt="" loading="lazy" decoding="async"><span>${esc(label)}</span></span>`;
  }

  function technicalSkillCard(x){
    return `<article class="card technical-skill-card ${x.featured?'technical-skill-featured':''}">
      <div class="technical-skill-head">
        <span class="technical-skill-icon">${uiIcon(x.icon||'analysis')}</span>
        <div>
          ${x.eyebrow?`<div class="technical-skill-eyebrow">${esc(x.eyebrow)}</div>`:''}
          <h3>${esc(x.title||'')}</h3>
          <p>${esc(x.summary||'')}</p>
        </div>
      </div>
      <div class="technical-skill-tags">${(x.items||[]).map(item=>`<span>${esc(item)}</span>`).join('')}</div>
      ${(x.platforms||[]).length?`<div class="ai-platform-panel">
        <div class="ai-platform-label">AI platforms & research assistants</div>
        <div class="ai-platforms">${(x.platforms||[]).map(p=>`<div class="ai-platform">${techBrandIcon(p)}<span>${esc(p.name)}</span></div>`).join('')}</div>
      </div>`:''}
      ${x.principle?`<div class="ai-research-principle"><strong>Research-use principle</strong><p>${esc(x.principle)}</p></div>`:''}
      ${x.note?`<p class="technical-skill-note">${esc(x.note)}</p>`:''}
    </article>`;
  }

  function toolGroupCard(g){
    return `<article class="card tool-group tool-group-modern">
      <div class="tool-group-head"><span class="tool-group-icon">${uiIcon(g.icon||'analysis')}</span><h3>${esc(g.group)}</h3></div>
      <div class="tool-items-modern">${(g.items||[]).map(i=>`<div class="tool-item-modern">${techBrandIcon(i)}<div><strong>${esc(i.name)}</strong><p>${esc(i.detail)}</p>${i.url?`<a class="tool-profile-link" href="${esc(i.url)}" target="_blank" rel="noopener noreferrer">View profile ↗</a>`:''}</div></div>`).join('')}</div>
    </article>`;
  }

  function researchToolLayout(){
    const groups=D.tools||[];
    const pick=name=>groups.find(g=>g.group===name);
    const primary=[
      pick('Statistical & Analytical Software'),
      pick('Programming & Statistical Computing'),
      pick('Web, Backend & Research Prototype Development')
    ].filter(Boolean);
    const libs=pick('Python, ML & Scientific Libraries');
    const env=pick('Research Computing, Development & System Tools');
    const version=pick('Version Control & Reproducibility');
    const productivity=pick('Productivity & Collaboration');
    const writing=pick('Writing & Research Tools');
    const reference=pick('Reference & Research Management');

    return `<div class="tool-layout tool-layout-balanced">
      <div class="grid grid-3 tool-grid-modern tool-grid-primary">${primary.map(toolGroupCard).join('')}</div>
      ${libs?`<div class="tool-category-wide tool-category-libraries">${toolGroupCard(libs)}</div>`:''}
      ${env?`<div class="tool-category-wide tool-category-system">${toolGroupCard(env)}</div>`:''}
      <div class="tool-bottom-grid tool-bottom-grid-balanced">
        ${version?toolGroupCard(version):''}
        ${productivity?toolGroupCard(productivity):''}
        ${writing?toolGroupCard(writing):''}
        ${reference?toolGroupCard(reference):''}
      </div>
    </div>`;
  }

  function computationalEnvironmentPanel(){
    const items=D.computationalEnvironments||[];
    if(!items.length) return '';
    return `<div class="compute-environments">
      <div class="compute-environments-head">
        <div><span class="section-kicker">Computational environment & reproducibility</span><h3>Verified research environments</h3></div>
        <p>Version snapshots are reported by project because software stacks differ across analyses. Exact versions are shown where they were captured; verified dependencies without a recorded version are listed by name.</p>
      </div>
      <div class="compute-environment-list">
        ${items.map((x,i)=>`<details class="compute-environment-card" ${i===0?'open':''}>
          <summary>
            <div><strong>${esc(x.title||'Research environment')}</strong><span>${esc(x.context||'')}</span></div>
            <span class="compute-toggle">+</span>
          </summary>
          <div class="compute-environment-body">
            <p class="compute-system">${esc(x.system||'')}</p>
            <div class="compute-stack">${(x.stack||[]).map(v=>`<span>${esc(v)}</span>`).join('')}</div>
          </div>
        </details>`).join('')}
      </div>
    </div>`;
  }

  function techMarquee(){
    const items=(D.tools||[]).flatMap(g=>g.items||[]);
    if(!items.length) return '';
    const track=[...items,...items];
    return `<div class="tech-marquee-wrap" aria-label="Technologies and software I work with">
      <div class="tech-marquee-title"><span class="section-kicker">Research technology stack</span><h3>Technologies I Work With</h3><p>Statistical computing, scientific programming, machine learning, reproducible research, prototyping, diagramming and collaborative research tools.</p></div>
      <div class="tech-marquee" tabindex="0">
        <div class="tech-marquee-track" style="--ticker-duration:${Math.max(38,items.length*2.2)}s">${track.map((i,idx)=>`<div class="tech-marquee-item" ${idx>=items.length?'aria-hidden="true"':''}>${techBrandIcon(i)}<span>${esc(i.short||i.name)}</span></div>`).join('')}</div>
      </div>
    </div>`;
  }

  function languagePanel(compact=false){
    const lp=D.languageProfile||{};
    return `<div class="language-suite ${compact?'compact':''}">
      <div class="language-statement-card">
        <div class="language-statement-icon">${uiIcon('graduation')}</div>
        <div><div class="section-kicker">Language & scholarly communication</div><h3>Academic communication profile</h3><p>${esc(lp.statement||'')}</p></div>
      </div>
      <div class="grid grid-2 language-grid">${(D.languages||[]).map(languageCard).join('')}</div>
      <div class="moi-panel">
        <div class="moi-main"><div class="moi-icon">${uiIcon('graduation')}</div><div><div class="section-kicker">Formal education language record</div><h3>${esc(lp.moi?.title||'Medium of Instruction')}</h3><p>${esc(lp.moi?.summary||'')}</p></div></div>
        <div class="moi-degrees">${(lp.moi?.degrees||[]).map(x=>`<div class="moi-degree"><div><span>${esc(x.label)}</span>${x.stage?`<small>${esc(x.stage)}</small>`:''}</div><strong>${esc(x.value)}</strong></div>`).join('')}${(lp.moi?.documents||[]).length?`<div class="moi-document-links">${(lp.moi.documents||[]).map(d=>`<a class="credential-inline-link" href="${esc(versionedAsset(d.href||d.asset||''))}" target="_blank" rel="noopener noreferrer">${esc(d.label||'Official MOI document')} →</a>`).join('')}</div>`:''}</div>
      </div>
      ${compact?'':`<div class="grid grid-2 language-evidence-grid">${(lp.evidence||[]).map(languageEvidenceCard).join('')}</div>`}
    </div>`;
  }

  function selectedWorkCard(p,index){
    const id=(p.id||'').toLowerCase();
    const map={
      fastica:{title:'FastICA Audio Source Separation',category:'Signal Processing',detail:'Published in Engineering Reports: reproducible blind-source separation with FastICA, PCA and NMF benchmarking.'},
      ckd:{title:'CKD Risk Factors & Stacking ML',category:'Biomedical Data Science',detail:'Published in International Journal of Statistical Sciences: risk-factor analysis and stacked machine-learning prediction.'},
      dib:{title:'PUST Cafeteria Food Image Dataset',category:'Food Computing',detail:'Published in Data in Brief: a real-world Bangladeshi meal-platter image resource with detection and segmentation annotations.'},
      dr:{title:'Diabetic Retinopathy Grading',category:'Medical AI',detail:'Deep-handcrafted feature fusion with DenseNet121, SIFT-BoVW, XGBoost and Grad-CAM++.'},
      'dengue-forecast':{title:'Nationwide Dengue Forecasting',category:'Public Health AI',detail:'District-informed one-week-ahead forecasting of dengue hospital admissions across Bangladesh.'}
    };
    const m=map[id]||{title:p.title||'Research work',category:(p.tags||[])[0]||'Research',detail:p.summary||''};
    const status=p.bucket==='accepted'?'accepted':p.bucket==='under-review'?'under-review':'published';
    return `<a class="card feature-work-card ${index===0?'feature-work-card-primary':''}" href="publications.html?status=${esc(status)}#output-${esc(id)}">
      <div class="feature-work-index">0${index+1}</div>
      <div class="feature-work-copy">
        <div class="feature-work-kicker">${esc(m.category)}</div>
        <h3>${esc(m.title)}</h3>
        <p>${esc(m.detail)}</p>
      </div>
      <div class="feature-work-footer"><span>${esc(m.category)}</span><span class="feature-work-arrow" aria-hidden="true">↗</span></div>
    </a>`;
  }

  function compactResearchOutputCard(x){
    const id=(x.id||'').toLowerCase();
    const status=x.outputKind==='dataset'||x.type==='Dataset'?'dataset':x.bucket==='accepted'?'accepted':x.bucket==='under-review'?'under-review':'published';
    return `<a class="compact-output-card" href="publications.html?status=${esc(status)}#output-${esc(id)}">
      <div class="compact-output-top"><span class="compact-output-status">${esc(x.status||x.bucket||'Research')}</span><span class="compact-output-arrow" aria-hidden="true">↗</span></div>
      <h4>${esc(x.title||'Untitled research output')}</h4>
      <p>${esc(x.journal||x.venue||'')}${x.bucket==='under-review'&&x.publisher?` <span class="compact-output-publisher">· ${esc(x.publisher)}</span>`:''}</p>
    </a>`;
  }


  function homeAcademicNetwork(){
    // The canonical Network directory owns both ordering and relationship metadata.
    const all=(D.people||[]).filter(p=>p&&p.id!=='rezwan-babu'&&String(p.name||'').trim().toLowerCase()!=='rezwan babu');
    if(!all.length)return '';
    const featured=all.slice(0,4);
    const secondary=all.slice(4);
    const groups=new Set(all.map(p=>p.group).filter(Boolean));
    const shortGroup={
      'Academic Guidance & Advisors':'Academic guidance',
      'International Research Collaborators':'International collaboration',
      'Departmental Seniors & Senior Collaborators':'Senior research collaborators',
      'Peer & Batchmate Research Collaborators':'Peer research collaborators',
      'Junior Collaborators & Mentees':'Junior collaborators'
    };
    const institution=affiliation=>{
      const s=String(affiliation||'');
      if(s.includes('Pabna University of Science and Technology'))return 'Pabna University of Science and Technology';
      if(s.includes('University of Rajshahi'))return 'University of Rajshahi';
      if(s.includes('Sunway University'))return 'Sunway University, Malaysia';
      if(s.includes('Xavier University of Louisiana'))return 'Xavier University of Louisiana, USA';
      if(s.includes('Metropolitan University'))return 'Metropolitan University';
      if(s.includes('Khulna University'))return 'Khulna University';
      return s.split(',').slice(0,2).join(',').trim()||'Academic research network';
    };
    const role=p=>{
      const roles=p.roles||[];
      const has=value=>roles.some(r=>String(r).toLowerCase().includes(value));
      if(has('primary research supervisor'))return 'Primary research supervisor';
      if(has('external research mentor'))return 'External research mentor';
      if(has('co-author')&&has('research collaborator'))return 'Research collaborator · Co-author';
      if(has('research mentor'))return 'Research mentor';
      if(has('academic mentor'))return 'Academic mentor';
      if(has('research collaborator'))return 'Research collaborator';
      if(has('co-author'))return 'Co-author';
      return roles[0]||'Academic collaborator';
    };
    const portrait=p=>{
      const position=/^\d{1,3}%\s+\d{1,3}%$/.test(p.cardPortraitPosition||'')
        ?' style="object-position:'+esc(p.cardPortraitPosition)+'"':'';
      return '<span class="academic-network-photo">'+
        '<img class="academic-network-photo-img safe-img" src="'+esc(p.portrait||'')+'" alt="'+esc(p.name||'Academic collaborator')+' portrait" loading="lazy" decoding="async"'+position+' data-safe-fallback="Portrait of '+esc(p.name||'research collaborator')+'"></span>';
    };
    const link=p=>/^network-[a-z0-9-]+\.html$/.test(p.profilePage||'')?p.profilePage:'network.html';
    const card=(p,index,isFeatured)=>{
      const href=esc(link(p));
      const group=esc(shortGroup[p.group]||p.group||'Academic network');
      const name=esc(p.name||'Research collaborator');
      const institutionName=esc(institution(p.affiliation));
      const profession=esc(role(p));
      if(isFeatured)return '<a class="academic-network-feature-card" href="'+href+'" aria-label="View network profile of '+name+'">'+
        '<div class="academic-network-feature-top"><span class="academic-network-eyebrow">'+group+'</span><span class="academic-network-number" aria-hidden="true">'+String(index+1).padStart(2,'0')+'</span></div>'+
        '<div class="academic-network-feature-person">'+portrait(p)+'<div class="academic-network-feature-identity"><h4>'+name+'</h4><p>'+profession+'</p></div></div>'+
        '<div class="academic-network-feature-foot"><span title="'+esc(p.affiliation||institutionName)+'">'+institutionName+'</span><span class="academic-network-arrow" aria-hidden="true">↗</span></div>'+
        '</a>';
      return '<a class="academic-network-compact-card" href="'+href+'" aria-label="View network profile of '+name+'">'+
        portrait(p)+'<span class="academic-network-compact-copy"><span class="academic-network-compact-group">'+group+'</span><strong>'+name+'</strong>'+
        '<span class="academic-network-compact-role">'+profession+'</span>'+
        '<span class="academic-network-compact-institution" title="'+esc(p.affiliation||institutionName)+'">'+institutionName+'</span></span>'+
        '<span class="academic-network-compact-arrow" aria-hidden="true">↗</span></a>';
    };
    return '<div class="academic-network-home" id="research-collaborators">'+
      '<div class="academic-network-home-intro"><div><div class="academic-network-label">PEOPLE BEHIND THE RESEARCH</div>'+
      '<p>Academic guidance, co-authorship and research partnerships—presented in the same order as the full Network directory.</p></div>'+
      '<div class="academic-network-stats" aria-label="Academic network overview"><span><strong>'+all.length+'</strong> profiles</span><span><strong>'+groups.size+'</strong> groups</span></div></div>'+
      '<div class="academic-network-tier-heading"><div><span class="academic-network-tier-mark"></span><h3>Featured academic guidance</h3></div><span>Mentors &amp; advisors</span></div>'+
      '<div class="academic-network-featured-grid">'+featured.map((p,i)=>card(p,i,true)).join('')+'</div>'+
      (secondary.length?'<div class="academic-network-tier-heading academic-network-secondary-heading"><div><span class="academic-network-tier-mark"></span><h3>Research connections</h3></div><span>Additional advisors, collaborators &amp; co-authors</span></div>'+
      '<div class="academic-network-compact-grid">'+secondary.map((p,i)=>card(p,i+featured.length,false)).join('')+'</div>':'')+
      '<div class="academic-network-footer"><span>Profiles and academic relationships are maintained in the complete Network directory.</span>'+
      '<a class="academic-network-all-link" href="network.html">Explore the full research network <span aria-hidden="true">↗</span></a></div>'+
      '</div>';
  }

  function homeNetworkMiniCard(x){
    const roles=(x.roles||[]).slice(0,2);
    return `<a class="home-network-mini" href="network.html">
      <div class="home-network-mini-media">${safeImg(x.portrait,x.name,'home-network-mini-avatar')}</div>
      <div class="home-network-mini-copy">
        <h4>${esc(x.name||'')}</h4>
        ${roles.length?`<p>${roles.map(esc).join(' · ')}</p>`:''}
        <span>${esc((x.affiliation||'').split(',')[0])}</span>
      </div>
      <b aria-hidden="true">↗</b>
    </a>`;
  }


  // One public activity feed powers both the six-item homepage preview and the complete archive.
  function activityCategory(item){
    const type=String(item.type||'').toLowerCase();
    if(type.includes('scholarly service')||type.includes('peer review'))return 'Scholarly Service';
    if(type.includes('conference'))return 'Conferences';
    if(type.includes('media coverage'))return 'Media Coverage';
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
  // Historical snapshot: journal counts are those recorded when review 50 was reached.
  function peerReviewMilestoneCard(){
    const m=D.peerReviewMilestone;
    if(!m||!Array.isArray(m.journals)||!m.journals.length)return "";
    const total=m.journals.reduce((s,j)=>s+Number(j.reviews||0),0);
    if(total!==Number(m.count)||m.journals.length!==Number(m.journalCount))return "";
    return `<section class="section peer-review-milestone-section" id="peer-review-50-milestone" aria-labelledby="peer-review-milestone-heading">
      <div class="container"><article class="peer-review-milestone-card">
        <div class="peer-review-milestone-copy">
          <p class="peer-review-milestone-eyebrow">Scholarly service milestone <span aria-hidden="true">·</span> ${esc(m.achieved)}</p>
          <h2 id="peer-review-milestone-heading">${esc(m.title)}</h2>
          <p class="peer-review-milestone-description">${esc(m.description)}</p>
          <p class="peer-review-milestone-label">Journal-wise record at this milestone</p>
          <ul class="peer-review-milestone-journals">${m.journals.map(j=>`<li><strong>${esc(j.reviews)}</strong><span>${esc(j.name)}</span></li>`).join("")}</ul>
          <div class="peer-review-milestone-actions">
            <a class="btn primary" href="experience.html#editorial-peer-review">View reviewing record <span aria-hidden="true">↗</span></a>
            <a class="peer-review-milestone-text-link" href="gallery.html#bspc-reviewing-certificate-2026">BSPC reviewing certificate <span aria-hidden="true">↗</span></a>
            <a class="peer-review-milestone-text-link" href="latest-activity.html#activity-16-nov-2026-50-completed-peer-reviews-scholarly-service-milestone">Milestone archive <span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <div class="peer-review-milestone-emblem" aria-label="${esc(m.count)} completed invited reviews across ${esc(m.journalCount)} international journals">
          <span class="peer-review-milestone-emblem-top">SCHOLARLY SERVICE</span>
          <strong>${esc(m.count)}</strong>
          <span class="peer-review-milestone-emblem-caption">COMPLETED REVIEWS</span>
          <span class="peer-review-milestone-emblem-bottom">${esc(m.journalCount)} international journals</span>
        </div>
      </article></div>
    </section>`;
  }

  function latestActivity(){
    const updates=activityFeed();
    const kinds=['Publications','Media Coverage','Manuscripts','Conferences','Datasets','Scholarly Service','Other Updates'];
    const categories=[['All Activities',updates.length],...kinds.map(name=>[name,updates.filter(x=>activityCategory(x)===name).length]).filter(x=>x[1]>0)];
    const published=(D.outputs||[]).filter(x=>x.bucket==='published'&&x.outputKind!=='dataset'&&x.type!=='Dataset').length;
    const reviews=(D.service||[]).reduce((n,x)=>n+Number(x.reviews||0),0);
    const conferenceCount=(D.upcomingConferenceSubmissions||[]).filter(p=>/accepted for oral presentation/i.test(String(p.decisionStatus||p.status||''))).length;
    const featured=updates.find(x=>activityCategory(x)==='Publications');
    const cards=featured?[featured,...updates.filter(x=>x!==featured)]:updates;
    return `${pageHero('Latest Activity','Selected research achievements, scholarly contributions and academic milestones.')}
    <section class="section milestone-showcase"><div class="container">
      <div class="milestone-intro"><div><span class="section-kicker">Research in progress and impact</span><h2>Academic highlights</h2><p>Publications, scientific dissemination and contributions to the research community.</p></div><div class="milestone-impact"><a href="publications.html?status=published"><strong>${published}</strong><span>Journal articles</span></a><a href="experience.html#editorial-peer-review"><strong>${reviews}</strong><span>Peer reviews</span></a><a href="conferences.html#conference-upcoming-icps-2026"><strong>${conferenceCount}</strong><span>Accepted oral abstracts</span></a></div></div>
      <div class="milestone-toolbar"><div class="activity-filter-list" role="group" aria-label="Filter milestones by category">${categories.map(([name,count])=>`<button type="button" class="activity-filter${name==='All Activities'?' is-active':''}" data-activity-filter="${esc(name)}" aria-pressed="${name==='All Activities'?'true':'false'}">${esc(name==='All Activities'?'All milestones':name)}</button>`).join('')}</div><div class="milestone-search"><label class="activity-search-label" for="activitySearch">Search milestones</label><input type="search" class="search-input" id="activitySearch" placeholder="Search milestones…" autocomplete="off"></div></div>
      <div class="activity-results-row milestone-results"><p id="activityCount" aria-live="polite">Showing ${updates.length} milestones</p><button type="button" class="activity-clear" id="activityReset">Clear filters</button></div>
      <div class="activity-timeline milestone-grid" id="activityTimeline">${cards.map(item=>activityCard(item,item===featured)).join('')}</div>
      <p class="activity-empty" id="activityEmpty" hidden>No matching milestones. Try another keyword or category.</p>
      <details class="milestone-archive"><summary>Explore the complete academic record <span aria-hidden="true">+</span></summary><div>${academicRecordTimeline()}</div></details>
    </div></section>`;
  }

  const acceptedConferenceAbstracts=()=> (D.upcomingConferenceSubmissions||[]).filter(p=>/^accepted for oral presentation$/i.test(String(p.decisionStatus||p.status||'').trim()));
  const priorConferencePapers=()=> (D.conferences||[]).flatMap(g=>g.papers||g.items||[]);
  const totalConferenceContributions=()=>priorConferencePapers().length+acceptedConferenceAbstracts().length;
  function academicIdentityCards(){
    const papers=(D.conferences||[]).flatMap(event=>event.papers||[]);
    const outputs=D.outputs||[];
    const metrics=[
      {label:'Published journal articles',value:outputs.filter(x=>x.bucket==='published'&&x.outputKind!=='dataset'&&x.type!=='Dataset').length,href:'publications.html?status=published',mark:'01'},
      {label:'Completed peer reviews',value:(D.service||[]).reduce((n,x)=>n+Number(x.reviews||0),0),href:'experience.html#editorial-peer-review',mark:'02'},
      {label:'Documented certificates',value:(D.gallery||[]).filter(g=>g.verified&&g.evidenceType==='Certificate').length,href:'recognition.html#recognition-credentials',mark:'03'},
      {label:'Public research datasets',value:(D.datasets||[]).length,href:'publications.html?status=dataset',mark:'04'},
      {label:'Conference contributions (incl. accepted abstracts)',value:totalConferenceContributions(),href:'conferences.html',mark:'05'},
      {label:'Conference presentations',value:papers.filter(p=>p.presentedBy==='Md. Razu Ahmed').length,href:'conferences.html',mark:'06'},
      {label:'Accepted / forthcoming',value:outputs.filter(x=>x.bucket==='accepted').length,href:'publications.html?status=accepted',mark:'07'},
      {label:'JSR research award',value:(D.gallery||[]).filter(g=>g.verified&&g.id==='icasds-2025-jsr-award-certificate').length,href:'gallery.html#icasds-2025-jsr-award-certificate',mark:'08'}
    ];
    return `<div class="identity-metrics-grid">${metrics.map(m=>`<a class="identity-metric-card" href="${esc(m.href)}"><span class="identity-metric-top"><span>${esc(m.mark)} / RECORD</span><span aria-hidden="true">↗</span></span><strong>${esc(m.value)}</strong><span class="identity-metric-label">${esc(m.label)}</span></a>`).join('')}</div>`;
  }
  function leadershipInnovation(compact=false){
    const records=D.leadership||[];
    if(!records.length)return '';
    return `<section class="section leadership-innovation-section" id="${compact?'home-leadership':'leadership-innovation'}"><div class="container">
      ${sectionHead('Leadership & innovation',compact?'Research beyond publications':'Leading, representing and building','A connected record of team leadership, academic representation and collaborative applied innovation.')}
      <div class="leadership-innovation-grid">${records.slice(0,compact?2:records.length).map((r,i)=>`<article class="leadership-innovation-card"><div class="leadership-card-top"><span class="leadership-index">${String(i+1).padStart(2,'0')}</span><span>${esc(r.period)}</span></div><h3>${esc(r.role)}</h3><p class="leadership-organization">${esc(r.organization)}</p><p>${highlightRazuName(r.description)}</p><div class="leadership-evidence-note">${esc(r.evidenceNote)}</div><div class="leadership-actions"><a class="section-text-link" href="${esc(r.href)}">${esc(r.linkLabel)} ↗</a>${r.secondaryHref?`<a class="section-text-link" href="${esc(r.secondaryHref)}">${esc(r.secondaryLabel)} ↗</a>`:''}</div></article>`).join('')}</div>
      ${compact?'<div class="leadership-more"><a class="btn ghost" href="profile.html#leadership-innovation">Explore all leadership records →</a></div>':''}
    </div></section>`;
  }

  function home(){
    const p=D.profile||{};
    const outputs=D.outputs||[];
    const publishedIds=['fastica','ckd','dib','dengue-forecast'];
    const selected=publishedIds.map(id=>outputs.find(x=>x.id===id&&x.bucket==='published')).filter(Boolean);
    const publishedDataset=outputs.find(x=>x.outputKind==='dataset'||x.type==='Dataset');
    const acceptedOutputs=outputs.filter(x=>x.bucket==='accepted');
    const reviewPriority=['dr','dengue-forecast','hcv','beyond-burden'];
    const reviewOutputs=reviewPriority.map(id=>outputs.find(x=>x.id===id&&x.bucket==='under-review')).filter(Boolean);
    return `<section class="hero hero-home" id="homeHero">
      <div class="container hero-container">
        <div class="hero-shell">
          <div class="hero-grid hero-grid-premium">
            <div class="hero-copy">
              <div class="hero-domain-eyebrow" aria-label="Primary academic domains">
                <span>Statistics</span><i>·</i><span>Data Science</span><i>·</i><span>Artificial Intelligence</span><i>·</i><span>Research</span>
              </div>
              <h1 class="hero-title hero-name">
                <span class="hero-name-primary">Md. Razu</span>
                <span class="hero-name-accent">Ahmed</span>
              </h1>
              <div class="hero-subline hero-role-line">Statistician <span>·</span> Data Scientist <span>·</span> Researcher <span>·</span> Peer Reviewer</div>
              <p class="hero-intro">I am a statistician, data scientist, and interdisciplinary data researcher working across statistical learning, artificial intelligence, public health, and biomedical data science. My work develops rigorous, reproducible, and interpretable analytical workflows that combine statistical methodology with machine learning to address real-world research questions.</p>
              <div class="hero-status-line"><span class="live-dot"></span><strong>Portfolio online</strong><span class="clock" data-clock>Dhaka · UTC+06:00</span></div>
              <div class="hero-opportunity"><span class="hero-collab-dot"></span><strong>Open to PhD opportunities</strong><span>Research collaborations · academic partnerships</span></div>
              <div class="cta-row hero-actions"><a class="btn primary hero-primary" href="research.html">Explore Research <span aria-hidden="true">↗</span></a><a class="btn" href="cv.html">View CV</a><a class="btn hero-collab" href="contact.html">Collaborate</a></div>
              <div class="hero-secondary-links"><a href="ask-razu.html">Ask Razu AI</a><span>·</span><a href="dashboard-live.html?v=20260923-dashboardlive56">Research Dashboard</a><span>·</span><a href="experience.html#dslr-lab-research-assistant">DSLR Lab</a><span>·</span><a href="experience.html#ircb-research-assistant">Research Experience</a></div>
              <div class="hero-impact" aria-label="Research profile highlights">
                <div class="impact-chip"><strong>${outputs.filter(x=>x.bucket==='published'&&x.outputKind!=='dataset'&&x.type!=='Dataset').length}</strong><span>Published / Online</span></div>
                <div class="impact-chip"><strong>${acceptedOutputs.length}</strong><span>Accepted / Forthcoming</span></div>
                <div class="impact-chip"><strong>${(D.service||[]).reduce((sum,item)=>sum+Number(item.reviews||0),0)}</strong><span>Peer Reviews</span></div>
                <div class="impact-chip"><strong>${totalConferenceContributions()}</strong><span>Conference Contributions</span></div>
              </div>
            </div>
            <div class="portrait-stage portrait-stage-editorial" id="heroPortraitStage">
              <div class="portrait-aura" aria-hidden="true"></div>
              <div class="portrait-accent-orb portrait-accent-orb-a" aria-hidden="true"></div>
              <div class="portrait-accent-orb portrait-accent-orb-b" aria-hidden="true"></div>
              <div class="portrait-backplate portrait-backplate-a" aria-hidden="true"></div>
              <div class="portrait-backplate portrait-backplate-b" aria-hidden="true"></div>
              <div class="portrait-float portrait-float-editorial">
                <div class="portrait-frame portrait-frame-editorial">
                  <div class="portrait-frame-inner portrait-frame-inner-editorial">
                    ${safeImg('assets/optimized/razu-portrait-640.webp','Md. Razu Ahmed','portrait hero-portrait')}
                    <div class="portrait-shine" aria-hidden="true"></div>
                  </div>
                </div>
              </div>
              <div class="portrait-caption portrait-caption-editorial"><span class="hero-name-node small" aria-hidden="true"></span><span>MRA Research Intelligence</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    ${peerReviewMilestoneCard()}

    <section class="section home-metrics-section"><div class="container">
      ${sectionHead('Research identity','Academic identity at a glance','Counts calculated from the current public research, service, conference and certificate records. Select any metric to explore its evidence.')}
      ${academicIdentityCards()}
    </div></section>

    ${leadershipInnovation(true)}

    <section class="section alt selected-works-section home-published-work"><div class="container">
      <div class="selected-works-head">${sectionHead('Published research','Selected Published Works','Peer-reviewed journal articles are shown here separately from accepted and submitted manuscripts.')}<a class="section-text-link" href="publications.html?status=published">View published record ↗</a></div>
      <div class="selected-works-grid">${selected.map(selectedWorkCard).join('')}</div>
      ${publishedDataset?`<div class="more-outputs-wrap home-published-dataset">
        <div class="more-outputs-head"><span>Published research data</span><a href="publications.html?status=dataset">View dataset ↗</a></div>
        <div class="more-outputs-grid">${compactResearchOutputCard(publishedDataset)}</div>
      </div>`:''}
    </div></section>

    ${acceptedOutputs.length?`<section class="section home-accepted-work"><div class="container">
      ${sectionHead('Accepted / forthcoming','Accepted scholarly work','Accepted work is presented separately from both published outputs and manuscripts still under review.')}
      <div class="more-outputs-grid home-status-output-grid">${acceptedOutputs.map(compactResearchOutputCard).join('')}</div>
      <div class="section-action"><a class="section-text-link" href="publications.html?status=accepted">View accepted record ↗</a></div>
    </div></section>`:''}

    ${reviewOutputs.length?`<section class="section alt home-under-review-work"><div class="container">
      ${sectionHead('Editorial process','Current manuscript pipeline','Current journal-workflow states are shown explicitly, and these manuscripts remain separate from published and accepted outputs.')}
      <div class="more-outputs-grid home-status-output-grid">${reviewOutputs.map(compactResearchOutputCard).join('')}</div>
      <div class="section-action"><a class="section-text-link" href="publications.html?status=under-review">View editorial-process manuscripts ↗</a></div>
    </div></section>`:''}

    <section class="section"><div class="container">
      ${sectionHead('Research identity','Statistics, AI & decision-relevant evidence','Methodological rigor first; predictive flexibility second; interpretation, reproducibility and real-world usefulness throughout.')}
      <div class="feature-band editorial-feature-band"><article class="card quote-card editorial-card"><div class="section-kicker">Research statement</div><p>${esc(D.research?.statement||'')}</p></article><div class="grid">${(D.research?.principles||[]).map(x=>`<article class="card editorial-card"><h3>${esc(x.title)}</h3><p>${esc(x.detail)}</p></article>`).join('')}</div></div>
    </div></section>

    <section class="section alt home-research-themes"><div class="container">
      ${sectionHead('Research themes','Methods & application domains','A concise map of the methodological areas and application contexts that define my current research profile.')}
      <div class="research-theme-matrix">
        <article class="research-theme-column">
          <div class="research-theme-label"><span>01</span><div><small>Methodological core</small><h3>Methods</h3></div></div>
          <div class="research-theme-tags">${(D.research?.methods||[]).map((x,i)=>`<span><b>${String(i+1).padStart(2,'0')}</b>${esc(x)}</span>`).join('')}</div>
        </article>
        <article class="research-theme-column">
          <div class="research-theme-label"><span>02</span><div><small>Application context</small><h3>Domains</h3></div></div>
          <div class="research-theme-tags">${(D.research?.applications||[]).map((x,i)=>`<span><b>${String(i+1).padStart(2,'0')}</b>${esc(x)}</span>`).join('')}</div>
        </article>
      </div>
      <div class="section-action"><a class="section-text-link" href="research.html#research-statement">Research statement ↗</a> · <a class="section-text-link" href="research.html#research-methods-explorer">Methods explorer ↗</a> · <a class="section-text-link" href="resources.html#open-science">Open science ↗</a> · <a class="section-text-link" href="resources.html#research-media">Media &amp; press ↗</a></div>
    </div></section>

    <section class="section alt"><div class="container">
      ${sectionHead('Portfolio compass','Explore the research ecosystem','A concise route into research, academic development, networks, evidence and tools.')}
      <div class="grid grid-3 portfolio-compass-v3">${(D.compass||[]).map(c=>`<a class="card compass-card editorial-card" href="${c.href}"><div><h3>${esc(c.title)}</h3><p>${esc(c.detail)}</p></div><span class="arrow">Explore <b>↗</b></span></a>`).join('')}</div>
    </div></section>

    <section class="section home-research-evolution"><div class="container">
      ${sectionHead('Research evolution','From statistical foundations to decision-focused AI','A chronological view of how my work has expanded from statistical learning and signal processing toward biomedical AI, forecasting, explainability and decision-relevant research.')}
      <div class="research-evolution-track">
        ${(D.research?.evolution||[]).map((x,i)=>`<article class="research-evolution-step">
          <div class="evolution-marker"><span>${String(i+1).padStart(2,'0')}</span></div>
          <div class="evolution-copy"><small>${esc(x.year||'')}</small><h3>${esc(x.title||'')}</h3><p>${esc(x.detail||'')}</p></div>
        </article>`).join('')}
      </div>
      <div class="section-action"><a class="section-text-link" href="research.html">View full research direction ↗</a></div>
    </div></section>

    <section class="section"><div class="container">
      ${sectionHead('Academic research & fieldwork','Statistical Field Survey','A supervised B.Sc. field-research component that progressed to an oral conference presentation and a published first-author journal article.')}
      ${fieldSurveyCard()}
    </div></section>

    <section class="section alt academic-network-section"><div class="container">
      ${sectionHead('Academic network','Research guidance & collaboration','The people and academic relationships contributing to research, mentorship and interdisciplinary work.')}
      ${homeAcademicNetwork()}
    </div></section>

    <section class="section alt knowledge-home-section" id="knowledge-studio"><div class="container">
      ${sectionHead('Knowledge studio','Research writing & study notes','A connected library of research case studies, methodological explanations and statistical learning notes drawn from documented portfolio projects.')}
      <div class="knowledge-hub-grid">
        <a class="knowledge-hub-card" href="blogs.html"><span class="knowledge-hub-symbol" aria-hidden="true">✒</span><h3>Research Blog</h3><p>Project-linked writing on dengue, CKD, HCV, FastICA, clinical AI, datasets, survey research and responsible AI.</p><span class="knowledge-hub-cta">Read research articles ↗</span></a>
        <a class="knowledge-hub-card" href="notes.html"><span class="knowledge-hub-symbol" aria-hidden="true">▤</span><h3>Academic Notes</h3><p>Detailed notes covering statistical evaluation, imputation, sampling, signal processing, model validation and applied AI.</p><span class="knowledge-hub-cta">Explore study notes ↗</span></a>
      </div>
    </div></section>

    <section class="section"><div class="container">
      ${sectionHead('Scholarly service','Peer review & academic contribution','Invited peer-review activity across international journals.')}
      <div class="editorial-research-total card metric metric-card"><strong>${(D.service||[]).reduce((sum,x)=>sum+Number(x.reviews||0),0)}</strong><span>Completed invited reviews across ${(D.service||[]).length} journals</span></div>
      <div class="grid grid-4 service-grid-v3">
        ${(D.service||[]).map(record=>`<article class="card editorial-card"><h3>${esc(record.journal||'Journal')}</h3><p>${esc(record.reviews||0)} completed ${Number(record.reviews)===1?'review':'reviews'}</p>${record.evidenceHref?`<a class="credential-inline-link" href="${esc(record.evidenceHref)}">View reviewing certificate →</a>`:''}</article>`).join('')}
      </div>
      <div class="section-action"><a class="section-text-link" href="experience.html#editorial-peer-review">Explore editorial appointments, journal details &amp; review certificates ↗</a></div>
    </div></section>

    <section class="section" id="research-in-the-news"><div class="container">
      ${sectionHead('Research in the news','International online science-media coverage','Research-news reporting, related syndication, and verified publisher-platform discovery.')}
      <article class="card editorial-card" style="padding:22px;display:grid;gap:13px">
        <div class="section-kicker">10 November 2026 · Scienmag</div>
        <h3 style="margin:0">District-Informed Modeling Evaluated for Dengue Hospital Admission Forecasting in Bangladesh</h3>
        <p style="margin:0">A third-party online science-news summary of our nationwide dengue forecasting research published in <em>BMC Public Health</em>. The coverage describes the district-informed framework, observed findings and methodological limitations.</p>
        <div style="display:flex;flex-wrap:wrap;gap:16px">
          <a class="section-text-link" href="https://scienmag.com/district-informed-modeling-evaluated-for-dengue-hospital-admission-forecasting-in-bangladesh/" target="_blank" rel="noopener noreferrer">Read Scienmag coverage ↗</a>
          <a class="section-text-link" href="https://bioengineer.org/district-informed-modeling-evaluated-for-dengue-hospital-admission-forecasting-in-bangladesh/" target="_blank" rel="noopener noreferrer">Bioengineer.org syndication ↗</a>
          <a class="section-text-link" href="https://www.springermedicine.com/nationwide-evaluation-of-district-informed-bottom-up-and-direct-/53959062" target="_blank" rel="noopener noreferrer">Springer Medicine listing ↗</a>
          <a class="section-text-link" href="projects.html#dng-media-coverage">Research project and coverage →</a>
        </div>
        <p class="tiny" style="margin:0">Bioengineer.org credits Scienmag as its news source; the Global Incident Tracker entry is automated monitoring, not separate press coverage. Springer Medicine is a publisher-affiliated article listing.</p>
      </article>
    </div></section>

    <section class="section alt"><div class="container">
      ${sectionHead('Latest activity','Academic highlights','Selected publications, research achievements and scholarly contributions.')}
      <div class="milestone-grid milestone-home-grid">${activityFeed().slice(0,3).map(item=>activityCard(item)).join('')}</div><div class="section-action"><a class="section-text-link" href="latest-activity.html">View all ${activityFeed().length} activities →</a></div>
    </div></section>

    <section class="section"><div class="container">
      ${sectionHead('Research intelligence','Ask Razu AI','Explore the public portfolio through evidence-grounded research intelligence.')}
      <article class="card editorial-card research-intelligence-cta"><div><div class="section-kicker">Portfolio assistant</div><h3>Ask about research, methods, coursework, conferences, collaborators and public scholarly records.</h3></div><a class="btn primary" href="ask-razu.html">Open Ask Razu AI ↗</a></article>
    </div></section>`;
  }

  function datasetOutputCard(p){
    const id=(p.id||'pust-cafeteria-dataset').toLowerCase();
    const linkObj=D.publicationLinks?.[id]||p.links||{};
    return `<article class="card output-card editorial-card dataset-output-card" id="output-${esc(id)}" data-output-bucket="published" data-output-kind="dataset">
      <div class="dataset-card-head">
        <div class="dataset-brand-lockup">
          <span class="dataset-mendeley-mark" aria-hidden="true"><img src="https://cdn.simpleicons.org/mendeley" alt="" loading="lazy" decoding="async"></span>
          <div><div class="dataset-eyebrow">Published Dataset</div><strong>${esc(p.repository||'Mendeley Data')}</strong></div>
        </div>
        <div class="meta dataset-card-meta"><span class="badge">Published</span><span class="badge">Version ${esc(p.version||'2')}</span>${p.role?`<span class="badge">${esc(p.role)}</span>`:''}</div>
      </div>

      <h3>${esc(p.title||'Published dataset')}</h3>
      <p class="dataset-summary">${esc(p.summary||'')}</p>

      <div class="dataset-fact-strip">
        <div><strong>${esc(p.originalImages||'')}</strong><span>Original images</span></div>
        <div><strong>${esc(p.processedImages||'')}</strong><span>Processed images</span></div>
        <div><strong>${esc(p.annotatedInstances||'')}</strong><span>Annotated instances</span></div>
        <div><strong>${esc(p.classes||'')}</strong><span>Food classes</span></div>
      </div>

      <div class="dataset-meta-grid">
        ${p.publishedDate?`<div><span>Published</span><strong>${esc(p.publishedDate)}</strong></div>`:''}
        ${p.license?`<div><span>License</span><strong>${esc(p.license)}</strong></div>`:''}
        ${p.split?`<div><span>Final split</span><strong>${esc(p.split)}</strong></div>`:''}
        ${p.imageSize?`<div><span>Image size</span><strong>${esc(p.imageSize)}</strong></div>`:''}
      </div>

      ${(p.publicationAuthors||[]).length?outputAuthorship(p):(p.contributors?`<div class="dataset-contributors"><span>Contributors</span><p>${highlightCitationAuthor(p.contributors,'full')}</p></div>`:'')}

      ${(p.annotationFormats||[]).length?`<div class="dataset-format-row"><span class="dataset-format-label">Released annotation formats</span><div class="project-tags">${(p.annotationFormats||[]).map(x=>`<span>${esc(x)}</span>`).join('')}</div></div>`:''}

      ${(p.citationAPA||p.citationIEEE)?`<div class="publication-citation-block dataset-citation-block"><div class="publication-citation-label">Cite the dataset</div>${dualAcademicCitation(p.citationAPA,p.citationIEEE)}</div>`:''}

      <div class="dataset-related-row">
        <div><span>Related peer-reviewed article</span><strong>Data in Brief · Volume 69 · Article 113262</strong></div>
        ${p.relatedArticle?`<a href="${esc(p.relatedArticle)}" target="_blank" rel="noopener noreferrer">Open article ↗</a>`:''}
      </div>

      <div class="dataset-impact-row">
        <div><span>Impact tracking</span><strong>Mendeley Data reuse metrics · PlumX Metrics altmetrics</strong></div>
        <div class="dataset-impact-brands" aria-label="Dataset impact sources">
          ${publicationBrandLink({label:'Mendeley Data',url:'https://data.mendeley.com/datasets/fn6yhzjz83/2'})}
          ${publicationBrandLink({label:'PlumX Metrics',url:'https://plu.mx/plum/a/?doi=10.17632/fn6yhzjz83&theme=plum-bigben-theme'})}
        </div>
      </div>

      <div class="link-row publication-link-row dataset-link-row" aria-label="Dataset links">${publicationBrandLinks(linkObj)}</div>
      <p><a class="btn ghost" href="projects.html#dib-food-dataset-project">Explore the complete dataset project &amp; research figures ↗</a></p>
    </article>`;
  }

  function compactDatasetResearchCard(p){
    if(!p)return '';
    return `<article class="card research-dataset-card">
      <div class="research-dataset-brand">
        <span class="dataset-mendeley-mark" aria-hidden="true"><img src="https://cdn.simpleicons.org/mendeley" alt="" loading="lazy" decoding="async"></span>
        <div><span class="section-kicker">Open research data</span><h3>Published on ${esc(p.repository||'Mendeley Data')}</h3></div>
        <span class="badge">V${esc(p.version||'2')}</span>
      </div>
      <h4>${esc(p.title||'')}</h4>
      <p>${esc(p.summary||'')}</p>
      <div class="research-dataset-stats">
        <span><strong>${esc(p.processedImages||'')}</strong> images</span>
        <span><strong>${esc(p.annotatedInstances||'')}</strong> instances</span>
        <span><strong>${esc(p.classes||'')}</strong> classes</span>
        <span><strong>${esc(p.license||'')}</strong> license</span>
      </div>
      <div class="research-dataset-actions"><a class="btn small primary" href="publications.html#output-${esc((p.id||'').toLowerCase())}">View dataset record</a><a class="btn small ghost" href="${esc(p.doi||'#')}" target="_blank" rel="noopener noreferrer">Dataset DOI ↗</a></div>
    </article>`;
  }

  function outputAuthorship(p={}){
    const authors=Array.isArray(p.publicationAuthors)?p.publicationAuthors:(Array.isArray(p.authors)?p.authors:[]);
    if(!authors.length)return '';
    const affiliations=Array.isArray(p.authorAffiliations)?p.authorAffiliations:[];
    // Keep affiliation and corresponding-author metadata in the record, but
    // show a clean, publication-style byline without superscripts or asterisks.
    const byline=authors.map(a=>{
      const name=String(a.name||'');
      const owner=name==='Md. Razu Ahmed'?' is-portfolio-owner':'';
      const orcidId=String(a.orcid||'').trim().replace(/^https:\/\/orcid\.org\//i,'');
      const orcidLink=/^(?:\d{4}-){3}[\dX]{4}$/.test(orcidId)
        ? `<a class="publication-author-orcid-link" href="https://orcid.org/${esc(orcidId)}" target="_blank" rel="noopener noreferrer" aria-label="Open ORCID profile for ${esc(name)}" title="ORCID: ${esc(orcidId)}"><img src="assets/academic/logos/contact/orcid.svg" alt="" width="15" height="15" loading="lazy" decoding="async"></a>`
        : '';
      return `<span class="publication-author${owner}">${esc(name)}${orcidLink}</span>`;
    }).join('<span class="publication-author-separator">, </span>');
    const affiliationRows=affiliations.map(affiliation=>`<li>${esc(affiliation)}</li>`).join('');
    return `<section class="publication-authorship" aria-label="Publication authors and affiliations">
      <div class="publication-author-overview"><span class="publication-author-kicker">Authors</span><p class="publication-author-byline">${byline}</p></div>
      <details class="publication-author-details"><summary>View institutional affiliations</summary>
        <div class="publication-author-details-content">
          ${affiliationRows?`<h4>Institutional affiliations</h4><ul class="publication-affiliation-list">${affiliationRows}</ul>`:''}
        </div>
      </details>
    </section>`;
  }

  function publicationPublisherBrands(links=[]){
    if(!Array.isArray(links)||!links.length)return '';
    return `<nav class="publication-publisher-brands" aria-label="Journal and publisher official links">${links.map(item=>{
      const label=String(item.label||'Publisher');
      const detail=String(item.detail||label);
      const brand=String(item.brand||'').replace(/[^a-z0-9-]/gi,'');
      return `<a class="publication-publisher-brand is-${esc(brand)}" href="${esc(item.url||'#')}" target="_blank" rel="noopener noreferrer" title="Visit ${esc(detail)}" aria-label="Visit ${esc(detail)} website">
        <span class="publication-publisher-logo"><img src="${esc(item.logo||'')}" alt="${esc(label)} logo" loading="lazy" decoding="async"></span>
        <span class="publication-publisher-label">${esc(label)}</span>
      </a>`;
    }).join('')}</nav>`;
  }

  function outputCard(p){
    if(p.outputKind==='dataset'||p.type==='Dataset')return datasetOutputCard(p);
    const id=(p.id||'').toLowerCase();
    const linkObj=D.publicationLinks?.[id]||p.links||{};
    const js=p.journalStanding||null;
    return `<article class="card output-card editorial-card" id="output-${esc(id)}" data-output-bucket="${esc(p.bucket||'')}" data-output-kind="${esc((p.type||'article').toLowerCase())}">
      <div class="meta"><span class="badge">${esc(p.status||p.bucket||'Research')}</span>${p.role?`<span class="badge">${esc(p.role)}</span>`:''}</div>
      <h3>${esc(p.title||'Untitled')}</h3>
      ${outputAuthorship(p)}
      ${p.correspondingAuthorNote?`<p class="output-author-note">${esc(p.correspondingAuthorNote)}</p>`:''}
      ${p.bucket==='under-review'
        ? `<div class="editorial-journal-info">
            <div class="editorial-journal-main"><span>Journal</span><strong>${esc(p.journal||p.venue||'')}</strong></div>
            ${p.publisher?`<div class="editorial-publisher"><span>Publisher</span><strong>${esc(p.publisher)}</strong></div>`:''}
          </div>`
        : `<p>${esc(p.journal||p.venue||p.summary||p.description||'')}</p>`}
      ${publicationPublisherBrands(p.publisherBrandLinks)}
      ${(p.citationAPA||p.citationIEEE)
        ? `<div class="publication-citation-block"><div class="publication-citation-label">APA & IEEE citations</div>${dualAcademicCitation(p.citationAPA,p.citationIEEE)}</div>`
        : (p.citation? `<p class="output-citation">${esc(p.citation)}</p>` : '')}
      ${p.codeRepository?.url?`<div class="publication-code-deposit"><span class="publication-code-label">Analysis code</span><a href="${esc(p.codeRepository.url)}" target="_blank" rel="noopener noreferrer" title="Zenodo · Version ${esc(p.codeRepository.version||'1.0.0')} · DOI ${esc(p.codeRepository.doi||'')}" aria-label="Open Zenodo analysis code · DOI ${esc(p.codeRepository.doi||'')}"><img class="publication-zenodo-inline" src="https://www.google.com/s2/favicons?sz=128&domain=zenodo.org" alt="" loading="lazy" width="18" height="18">Zenodo · v${esc(p.codeRepository.version||'1.0.0')} <span aria-hidden="true">↗</span></a></div>`:''}
      ${js?`<div class="output-standing">
        ${js.jif2025?`<span><strong>${esc(js.jif2025)}</strong>JIF</span>`:''}
        ${js.citeScore2025?`<span><strong>${esc(js.citeScore2025)}</strong>CiteScore</span>`:''}
        ${js.quartile?`<span><strong>${esc(js.quartile)}</strong>Quartile</span>`:''}
        ${js.snip2025?`<span><strong>${esc(js.snip2025)}</strong>SNIP</span>`:''}
        ${js.sjr2025?`<span><strong>${esc(js.sjr2025)}</strong>SJR</span>`:''}
        ${js.hIndex?`<span><strong>${esc(js.hIndex)}</strong>H-index</span>`:''}
        ${js.jci2025?`<span><strong>${esc(js.jci2025)}</strong>JCI</span>`:''}
        <small>${esc([js.publisher,js.onlineIssn?`Online ISSN: ${js.onlineIssn}`:'',js.indexing].filter(Boolean).join(' · '))}</small>
      </div>`:''}
      ${(p.indexingDiscovery||[]).length?`<div class="publication-indexing-panel">
        <div class="publication-indexing-label">Indexing & discovery</div>
        <div class="scholarly-brand-row scholarly-brand-row-indexing publication-indexing-brands">
          ${academicBrandAsset('assets/academic/journals/ijss/banglajol.png','BanglaJOL','is-wide')}
          ${scholarlyBrandIcon('ici','ICI')}
          ${scholarlyBrandIcon('esji','ESJI')}
          ${scholarlyBrandIcon('bansdoc','BANSDOC')}
        </div>
        <div class="journal-indexing publication-indexing-list">${(p.indexingDiscovery||[]).map(x=>`<span>${esc(x)}</span>`).join('')}</div>
      </div>`:''}
      <div class="link-row publication-link-row" role="group" aria-label="Publication links">${publicationBrandLinks(linkObj)}</div>
      ${id==='dib'?'<p><a class="btn ghost" href="projects.html#dib-food-dataset-project">View dataset research project &amp; seven figures ↗</a></p>':''}
      ${id==='bs-ccfs-heart-disease'?'<p><a class="btn ghost" href="projects.html#heart-bsccfs-project">Explore BS-CCFS research project &amp; figure gallery ↗</a></p>':''}
    </article>`;
  }
  function personCard(x){return `<article class="card person-card">${safeImg(x.portrait,x.name,'avatar')}<h3>${esc(x.name)}</h3><div class="meta">${(x.roles||[]).map(r=>`<span class="badge">${esc(r)}</span>`).join('')}</div><p><strong>${esc(x.affiliation||'')}</strong></p><p>${esc(x.description||'')}</p><div class="link-row">${(x.links||[]).map(l=>ext(l.url,l.label)).join(' · ')}</div></article>`;}
  function academicGradeBadge(grade='A+',compact=false){
    const g=esc(grade||'A+');
    return `<span class="academic-grade-badge ${compact?'is-compact':''}" role="img" aria-label="${g} academic grade">
      <span class="academic-grade-badge-medal" aria-hidden="true">
        <svg viewBox="0 0 64 72" focusable="false">
          <path class="grade-ribbon grade-ribbon-left" d="M19 46 12 69l14-6 6 8 4-23z"/>
          <path class="grade-ribbon grade-ribbon-right" d="m45 46 7 23-14-6-6 8-4-23z"/>
          <circle class="grade-medal-outer" cx="32" cy="27" r="23"/>
          <circle class="grade-medal-ring" cx="32" cy="27" r="18.5"/>
          <circle class="grade-medal-inner" cx="32" cy="27" r="15.5"/>
        </svg>
        <strong>${g}</strong>
      </span>
    </span>`;
  }

  function highlightCitationAuthor(citation,style='apa'){
    let out=esc(citation||'');
    const names=style==='ieee'
      ? ['M. R. Ahmed','Md. Razu Ahmed']
      : ['Ahmed, M. R.','Md. Razu Ahmed'];
    names.forEach(name=>{
      const safe=esc(name);
      out=out.split(safe).join(`<strong class="citation-self">${safe}</strong>`);
    });
    return out;
  }

  function dualAcademicCitation(apa='',ieee=''){
    if(!apa&&!ieee)return '';
    return `<div class="dual-citation" aria-label="APA and IEEE citation formats">
      ${apa?`<div class="citation-format citation-format-apa"><span class="citation-style-label">APA</span><p>${highlightCitationAuthor(apa,'apa')}</p></div>`:''}
      ${ieee?`<div class="citation-format citation-format-ieee"><span class="citation-style-label">IEEE</span><p>${highlightCitationAuthor(ieee,'ieee')}</p></div>`:''}
    </div>`;
  }

  /* A single, source-backed citation panel reused by published case studies.
     Metadata and journal author order come from the canonical publication records. */
  function publishedProjectCitationPanel(id){
    const p=(D.outputs||[]).find(x=>x.id===id&&x.bucket==='published');
    if(!p||(!p.citationAPA&&!p.citationIEEE))return '';
    const doi=p.doi||'';
    return `<section class="published-project-citation" aria-label="How to cite this published research">
      <div class="published-project-citation-head">
        <div><span class="published-project-citation-kicker">CITATION &amp; PERMANENT RESEARCH RECORD</span>
          <h4>Cite the published article</h4>
          <p>Verified journal reference · Author order, year and article details retained.</p></div>
        ${doi?`<a href="${esc(doi)}" target="_blank" rel="noopener noreferrer">Official publication DOI <span aria-hidden="true">↗</span></a>`:''}
      </div>
      ${dualAcademicCitation(p.citationAPA,p.citationIEEE)}
      ${publicationBrandLinks({discovery:(outputDiscoveryLinks(id).discovery||[]).filter(l=>l.label==='Scilit'||l.label==='SciProfiles')})}
    </section>`;
  }

  function conferenceJournalProgression(id,compact=false){
    const p=(D.outputs||[]).find(x=>x.id===id&&x.bucket==='published');
    if(!p)return '';
    return `<section class="journal-progression" aria-label="Related published journal article"><div class="section-kicker">Research progression · Published journal article</div><p><strong>${esc(p.title)}</strong></p><p>${esc(p.venue||p.journal||'')} · ${esc(p.role||'')} · Published online ${esc(p.publishedDate||'')}</p><p>The conference abstract and subsequent journal article are distinct records of the same research progression.</p><div class="link-row publication-link-row" role="group" aria-label="Related journal publication links">${publicationBrandLinks(outputDiscoveryLinks(id))}</div><div class="link-row"><a href="publications.html#output-${esc(id)}">Full journal record ↗</a> · <a href="academic.html#academic-fieldwork">Statistical Field Survey ↗</a> · <a href="projects.html#field-survey-project">Research project ↗</a></div>${compact?'':`<details class="citation-details"><summary>Journal article · APA & IEEE citation</summary>${dualAcademicCitation(p.citationAPA,p.citationIEEE)}</details>`}</section>`;
  }

  function fieldSurveyCard(){
    const f=D.fieldSurvey||{}, c=f.conference||{};
    const academicCitationMode=page==='academic';
    return `<article class="card field-survey-card">
      <div class="meta">
        <span class="badge">${esc(f.courseCode||'')}</span>
        <span class="badge">${esc(f.degree||'')}</span>
        <span class="badge">${esc(f.credits||'')} credits</span>
        ${f.grade?`<span class="academic-grade-pill">${academicGradeBadge(f.grade,true)}<small>${esc(f.gradeLabel||'Grade')}</small></span>`:''}
      </div>
      <h3>${esc(f.study||f.title||'')}</h3>
      <div class="field-survey-topline">
        <p><strong>Supervisor:</strong> ${esc(f.supervisor||'')}</p>
        <p><strong>Research team:</strong> ${esc((f.team||[]).join(' · '))}</p>
      </div>

      <div class="field-survey-facts">
        <div><strong>${esc(f.population||'')}</strong><span>Study frame</span></div>
        <div><strong>${esc(f.sample||'')}</strong><span>Analytical sample</span></div>
        <div><strong>${esc(f.variables||'')}</strong><span>Study variables</span></div>
        <div><strong>${esc(f.design||'')}</strong><span>Design & data collection</span></div>
      </div>

      ${f.workflowAsset?`<figure class="field-survey-workflow">
        <div class="workflow-titlebar"><span class="workflow-title-icon">${uiIcon('field')}</span><div><span class="section-kicker">Methodological workflow</span><strong>B.Sc. Statistical Field Survey Workflow</strong></div></div>
        <div class="workflow-frame workflow-frame-light">
          <a href="${esc(f.workflowAsset)}" target="_blank" rel="noopener noreferrer" aria-label="Open original field survey workflow"><img src="assets/optimized/ai-employment-workflow-1000.webp" alt="Workflow of the statistical field survey on attitudes toward AI and the job market" loading="lazy" decoding="async"></a>
        </div>
        <figcaption><strong>Workflow.</strong> ${esc(f.workflowCaption||'Field-survey methodology workflow.')}</figcaption>
      </figure>`:''}

      ${(f.keywords||[]).length?`<div class="field-survey-keywords"><div class="project-block-label">Keywords</div><div class="project-tags">${(f.keywords||[]).map(x=>`<span>${esc(x)}</span>`).join('')}</div></div>`:''}

      <div class="progression progression-3">${(f.progression||[]).map(x=>`<div class="step">${esc(x)}</div>`).join('')}</div>

      <div class="field-survey-conference-bridge">
        <div class="field-survey-conference-head">
          <img class="conference-brand-logo-exact" src="assets/academic/conferences/icrast-2025-faculty-science-logo-original.jpeg?v=20260919-icrast-logo25" alt="Faculty of Science, University of Rajshahi logo" loading="eager" decoding="async">
          <div><div class="section-kicker">Conference progression</div><h4>${esc(c.fullName||c.shortName||'Conference presentation')}</h4><p>${esc(c.organizer||c.host||'')} · ${esc(c.date||'')}</p></div>
          <span class="badge">${esc(c.presentation||'Presentation')}</span>
        </div>
        ${c.summary?`<p class="field-survey-conference-summary">${esc(c.summary)}</p>`:''}
        <div class="field-survey-conference-facts">
          <div><span>Paper ID</span><strong>${esc(c.paperId||'440')}</strong></div>
          <div><span>Role</span><strong>${esc(c.role||'Presenting Author')}</strong></div>
          <div><span>Record</span><strong>${esc(c.source||'Book of Abstracts')}${c.page?` · ${esc(c.page)}`:''}</strong></div>
        </div>
        <div class="academic-progression-line" aria-label="Academic research progression"><span>Field Survey</span><i aria-hidden="true">→</i><span>ICRAST Presentation</span><i aria-hidden="true">→</i><span>Published Journal Article</span></div>
        <div class="field-survey-conference-actions">
          <a class="btn small" href="conferences.html?v=20260919-logosvg17#icrast-2025">View Full Conference Profile</a>
          <a class="btn small ghost academic-certificate-link" href="assets/academic/conferences/icrast-2025/icrast-2025-paper-440-certificate.pdf" target="_blank" rel="noopener noreferrer">Certificate PDF ↗</a>
          <a class="btn small ghost" href="assets/academic/conferences/icrast-2025-documents/icrast-2025-paper-440-proceedings.pdf" target="_blank" rel="noopener noreferrer">Proceedings PDF ↗</a>
          <a class="btn small ghost" href="assets/academic/conferences/icrast-2025-documents/icrast-2025-paper-440-presentation.pdf" target="_blank" rel="noopener noreferrer">Presentation PDF ↗</a>
        </div>
      </div>

      ${f.article?`<div class="journal-progression journal-progression-rich">
        <div class="journal-progression-head">
          <div>
            <div class="section-kicker">Journal progression</div>
            <h4>${esc(f.article.title||'')}</h4>
            <p class="journal-name"><strong>${esc(f.article.journal||'')}</strong></p>
          </div>
          <span class="badge journal-status">${esc(f.article.status||'')} · ${esc(f.article.role||'First Author')}</span>
        </div>
        <div class="journal-identity-panel journal-identity-ijss">
          <div class="journal-cover-shell">
            <img class="journal-cover-thumb" src="assets/academic/journals/ijss/cover.webp" alt="International Journal of Statistical Sciences cover" loading="lazy" decoding="async">
          </div>
          <div class="journal-identity-main">
            <div class="journal-identity-label">Journal & institutional identity</div>
            <div class="institution-logo-row">
              ${academicBrandAsset('assets/academic/journals/ijss/department-statistics-data-science-ru.webp?v=20260919-deptlogo2','Department of Statistics and Data Science, University of Rajshahi','is-square is-department')}
              ${academicBrandAsset('assets/academic/journals/ijss/ru-logo.webp','University of Rajshahi','is-square')}
              ${academicBrandAsset('assets/academic/journals/ijss/banglajol.png','BanglaJOL','is-wide')}
            </div>
            <p class="journal-identity-note">Published by the Department of Statistics and Data Science, University of Rajshahi, and hosted on Bangladesh Journals Online (BanglaJOL).</p>
          </div>
        </div>
        <div class="journal-meta-strip">
          ${f.article.receivedDate?`<span><strong>Received</strong>${esc(f.article.receivedDate)}</span>`:'' }
          ${f.article.acceptedDate?`<span><strong>Accepted</strong>${esc(f.article.acceptedDate)}</span>`:''}
          ${f.article.publishedDate?`<span><strong>Published online</strong>${esc(f.article.publishedDate)}</span>`:''}
          ${f.article.issue?`<span><strong>Issue</strong>${esc(f.article.issue)}</span>`:''}
          ${f.article.issn?`<span><strong>ISSN</strong>${esc(f.article.issn)}</span>`:''}
          ${f.article.abbreviatedJournal?`<span><strong>Abbrev.</strong>${esc(f.article.abbreviatedJournal)}</span>`:''}
        </div>
        <div class="link-row publication-link-row" role="group" aria-label="Field survey journal publication links">${publicationBrandLinks(outputDiscoveryLinks('ai-employment'))}</div>
        <div class="journal-links"><a href="publications.html#output-ai-employment">Full publication record ↗</a> · <a href="projects.html#field-survey-project">Research project ↗</a> · ${(f.article.links||[]).filter(x=>x.label==='BanglaJOL Host Page').map(x=>ext(x.url,x.label)).join(' · ')}</div>
        <details class="journal-details">
          <summary>Publication record & journal profile</summary>
          ${f.article.citation?`<div class="journal-detail-block"><span class="detail-label">${academicCitationMode?'Citation formats':'Reference'}</span>${academicCitationMode?dualAcademicCitation(f.article.citation,f.article.citationIEEE):`<p>${esc(f.article.citation)}</p>`}</div>`:''}
          ${f.article.publisher?`<div class="journal-detail-block"><span class="detail-label">Publisher</span><p>${esc(f.article.publisher)}</p></div>`:''}
          ${f.article.publicationModel?`<div class="journal-detail-block"><span class="detail-label">Journal model</span><p>${esc(f.article.publicationModel)}</p></div>`:''}
          ${f.article.journalSince?`<div class="journal-detail-block"><span class="detail-label">Journal history</span><p>${esc(f.article.journalSince)}. ${esc(f.article.hosting||'')}</p></div>`:''}
          ${f.article.license?`<div class="journal-detail-block"><span class="detail-label">License</span><div class="journal-license-row">${scholarlyBrandIcon('creativecommons','CC BY-NC-SA 4.0')}<p>${esc(f.article.license)}</p></div></div>`:''}
          ${(f.article.indexing||[]).length?`<div class="journal-detail-block"><span class="detail-label">Indexing & discovery</span>
            <div class="scholarly-brand-row scholarly-brand-row-indexing">
              ${academicBrandAsset('assets/academic/journals/ijss/banglajol.png','BanglaJOL','is-wide')}
              ${scholarlyBrandIcon('ici','ICI')}
              ${scholarlyBrandIcon('esji','ESJI')}
              ${scholarlyBrandIcon('bansdoc','BANSDOC')}
            </div>
            <div class="journal-indexing">${(f.article.indexing||[]).map(x=>`<span>${esc(x)}</span>`).join('')}</div>
          </div>`:''}
          ${f.article.contact?.office?`<div class="journal-detail-block"><span class="detail-label">Official journal address</span><p>${esc(f.article.contact.office)}${f.article.contact.email?` · ${ext('mailto:'+f.article.contact.email,f.article.contact.email)}`:''}</p></div>`:''}
        </details>
      </div>`:''}
    </article>`;
  }

  function curriculumDomainCard(g){
    const courses=g.courses||[];
    const groups=g.groups||[];
    const items=g.items||[];
    const courseCount=courses.length+groups.reduce((n,x)=>n+(x.courses||[]).length,0);
    const meta=items.length?`${items.length} research / assessment components`:`${courseCount} courses`;
    const body=groups.length
      ? groups.map(gr=>`<div class="curriculum-subgroup"><strong>${esc(gr.label||'')}</strong>${tags(gr.courses||[])}</div>`).join('')
      : items.length
        ? `<div class="curriculum-components">${items.map(x=>`<div class="curriculum-component"><strong>${esc(x.title)}</strong><span>${esc(x.credits)} credits</span><p>${esc(x.detail||'')}</p></div>`).join('')}</div>`
        : tags(courses);
    return `<article class="card curriculum-domain" data-search="${esc((g.name+' '+g.description+' '+courses.join(' ')+' '+groups.map(x=>(x.courses||[]).join(' ')).join(' ')+' '+items.map(x=>x.title).join(' ')).toLowerCase())}">
      <div class="curriculum-domain-head"><span class="domain-index">${esc(String((D.coursework?.categories||[]).indexOf(g)+1).padStart(2,'0'))}</span><div><h3>${esc(g.name||'Academic domain')}</h3><p>${esc(g.description||'')}</p></div></div>
      <div class="curriculum-domain-meta">${esc(meta)}</div>
      <details><summary>View coursework & components</summary><div class="curriculum-domain-body">${body}</div></details>
    </article>`;
  }

  function academicProjectCard(p){
    const isEngineeringReports=(p.journal?.name||'').toLowerCase()==='engineering reports';
    return `<article class="card academic-project-card academic-project-rich">
      <div class="academic-project-head">
        <div>
          <div class="meta"><span class="badge">${esc(p.level||'')}</span><span class="badge">${esc(p.credits||'')} credits</span>${p.type?`<span class="badge">${esc(p.type)}</span>`:''}${p.grade?`<span class="academic-grade-pill">${academicGradeBadge(p.grade,true)}<small>${esc(p.gradeLabel||'Grade')}</small></span>`:''}</div>
          <div class="tiny project-course">${esc(p.course||'')}</div>
          <h3>${esc(p.title||'')}</h3>
        </div>
      </div>

      ${p.focus?`<p class="project-focus"><strong>Research focus:</strong> ${esc(p.focus)}</p>`:''}
      <p class="project-summary">${esc(p.summary||p.outcome||'')}</p>

      ${(p.metrics||[]).length?`<div class="project-metrics">${(p.metrics||[]).map(m=>`<div><strong>${esc(m.value||'')}</strong><span>${esc(m.label||'')}</span></div>`).join('')}</div>`:''}

      ${p.benchmark?`<div class="project-benchmark"><strong>Comparative result</strong><p>${esc(p.benchmark)}</p></div>`:''}

      ${(p.methods||[]).length?`<div class="project-block"><div class="project-block-label">Methods & techniques</div><div class="project-tags">${(p.methods||[]).map(x=>`<span>${esc(x)}</span>`).join('')}</div></div>`:''}

      ${p.figure?`<figure class="project-figure research-figure-card">
        <div class="research-figure-frame">
          <img class="project-figure-img" src="${esc(p.figure)}" alt="${esc(p.figureAlt||p.figureCaption||p.title||'Academic project figure')}" loading="lazy" decoding="async">
        </div>
        <figcaption><strong>Figure.</strong> ${esc(p.figureCaption||'Academic project figure.')}</figcaption>
      </figure>`:''}

      ${(p.keywords||[]).length?`<div class="project-block project-keywords"><div class="project-block-label">Keywords</div><div class="project-tags">${(p.keywords||[]).map(x=>`<span>${esc(x)}</span>`).join('')}</div></div>`:''}

      ${p.journal?`<div class="project-journal-card">
        <div class="project-journal-head">
          <div><span class="section-kicker">Journal standing & citation impact</span><h4>${esc(p.journal.name||'')}</h4></div>
          ${p.outputUrl?`<a class="doi-icon-link doi-icon-link-modern" href="${esc(p.outputUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Open DOI ${esc(p.doi||'')}" title="Open DOI: ${esc(p.doi||'')}">${scholarlyBrandIcon('doi')}<span class="doi-link-text">${esc(p.doi||'Open DOI')}</span></a>`:''}
        </div>
        ${isEngineeringReports?`<div class="journal-identity-panel journal-identity-engineering">
          <div class="journal-cover-shell">
            <img class="journal-cover-thumb" src="assets/academic/journals/engineering-reports/cover.webp" alt="Engineering Reports Volume 8 Number 1 January 2026 cover" loading="lazy" decoding="async">
          </div>
          <div class="journal-identity-main journal-identity-main-engineering">
            <div class="journal-identity-brand">
              <img class="journal-title-logo" src="assets/academic/journals/engineering-reports/logo.webp" alt="Engineering Reports" loading="lazy" decoding="async">
              <div class="publisher-logo-row">
                <span class="publisher-logo-card"><img src="assets/academic/journals/engineering-reports/wiley-wordmark.webp" alt="Wiley" loading="lazy" decoding="async"></span>
              </div>
              ${p.journal.officialUrl?`<a class="journal-library-link journal-library-link-wiley" href="${esc(p.journal.officialUrl)}" target="_blank" rel="noopener noreferrer"><span class="journal-library-logo-shell"><img src="assets/academic/journals/engineering-reports/wiley-online-library.webp" alt="Wiley Online Library" loading="lazy" decoding="async"></span><span class="journal-library-copy"><small>Publisher platform</small><strong>Official journal page ↗</strong></span></a>`:''}
            </div>
            <div class="journal-identity-discovery">
              <div class="journal-identity-label">Indexing & visibility</div>
              <div class="indexing-logo-row">
                ${academicBrandAsset('assets/academic/journals/engineering-reports/web-of-science.webp','Web of Science','is-square')}
                ${academicBrandAsset('assets/academic/journals/engineering-reports/scimago.webp','SCImago','is-square')}
                ${scholarlyBrandIcon('scopus')}
              </div>
              <div class="journal-quick-meta">
                ${p.journal.publisher?`<span><strong>Publisher</strong>${esc(p.journal.publisher)}</span>`:''}
                ${p.journal.onlineIssn?`<span><strong>Online ISSN</strong>${esc(p.journal.onlineIssn)}</span>`:''}
              </div>
              ${p.journal.standing?`<p class="journal-standing-inline">${esc(p.journal.standing)}</p>`:''}
            </div>
          </div>
        </div>`:''}
        ${p.journal.citation?`<div class="project-journal-citation-block"><div class="detail-label">APA & IEEE citations</div>${dualAcademicCitation(p.journal.citation,p.journal.citationIEEE)}</div>`:''}
        ${(p.journal.metrics||[]).length?`<div class="project-journal-metrics">${p.journal.metrics.map(m=>`<div><strong>${esc(m.value||'')}</strong><span>${esc(m.label||'')}</span><small>${esc(m.source||'')}</small></div>`).join('')}</div>`:''}
        ${!isEngineeringReports?`<div class="scholarly-brand-row scholarly-brand-row-project">
          ${scholarlyBrandIcon('wiley')}
          ${scholarlyBrandIcon('scopus')}
          ${scholarlyBrandIcon('clarivate')}
          ${scholarlyBrandIcon('scimago','SCImago')}
        </div>`:''}
        ${!isEngineeringReports?`<div class="project-journal-meta">
          ${p.journal.publisher?`<span><strong>Publisher</strong>${esc(p.journal.publisher)}</span>`:''}
          ${p.journal.onlineIssn?`<span><strong>Online ISSN</strong>${esc(p.journal.onlineIssn)}</span>`:''}
        </div>`:''}
        ${p.journal.standing&&!isEngineeringReports?`<p class="project-journal-standing">${esc(p.journal.standing)}</p>`:''}
        ${p.journal.officialUrl&&!isEngineeringReports?`<a class="journal-home-link" href="${esc(p.journal.officialUrl)}" target="_blank" rel="noopener noreferrer">Official journal page ↗</a>`:''}
      </div>`:''}

      <div class="project-footer">
        <p><strong>Supervisor:</strong> ${esc(p.supervisor||'')}</p>
        <p><strong>Outcome:</strong> ${esc(p.outcome||'')}</p>
        ${p.outputUrl&&!p.journal?`<a class="btn small" href="${esc(p.outputUrl)}" target="_blank" rel="noopener noreferrer">${esc(p.outputLabel||'View related output')}</a>`:''}
        ${isEngineeringReports?`<a class="btn small" href="https://github.com/beingrazuahmed/fastica-audio-source-separation" target="_blank" rel="noopener noreferrer">Source code &amp; reproducibility ↗</a>`:''}
      </div>
    </article>`;
  }

  function instructorCard(i){
    return `<article class="card instructor-card instructor-profile-card">
      <div class="instructor-portrait-wrap">
        ${i.portrait?`<img class="instructor-portrait" src="${esc(i.portrait)}" alt="${esc(i.instructor||'Instructor')} portrait" loading="lazy" decoding="async">`:''}
        <span class="instructor-portrait-fallback" aria-hidden="true">${uiIcon('graduation')}</span>
      </div>
      <div class="instructor-profile-head">
        <div>
          <h3>${esc(i.instructor||'')}</h3>
          <div class="instructor-position">${esc(i.position||'')}</div>
          <div class="tiny instructor-role">${esc(i.role||'')}</div>
        </div>
      </div>
      ${i.department||i.institution?`<div class="instructor-affiliation">${i.department?`<strong>${esc(i.department)}</strong>`:''}${i.institution?`<span>${esc(i.institution)}</span>`:''}</div>`:''}
      ${(i.leadership||[]).length?`<div class="instructor-leadership">${(i.leadership||[]).map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}
      ${(i.credentials||[]).length?`<details class="instructor-credentials"><summary>Academic credentials</summary><ul>${(i.credentials||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`:''}
      <div class="instructor-course-label">Selected instructor-course links</div>
      <div class="instructor-courses">${(i.courses||[]).map(c=>`<span class="tag">${esc(c)}</span>`).join('')}</div>
    </article>`;
  }

  function profile(){
    const profile=D.profile||{};
    const principles=D.research?.principles||[];
    const language=D.languageProfile||{};
    const evidence=(D.engagements||[]).filter(item=>item.evidenceAsset);
    const featured=evidence.find(item=>item.role==='Course Ambassador')||evidence[0];
    const archive=evidence.filter(item=>item!==featured);
    const engagement=D.engagement||[];
    const roles=engagement.filter(item=>/^(Team Leader|Course Ambassador|Campus Ambassador|Affiliate Partner|Competitor)\b/i.test(item));
    const memberships=engagement.filter(item=>/^Member\b/i.test(item));
    const participation=engagement.filter(item=>!roles.includes(item)&&!memberships.includes(item));
    const entry=(item)=>{
      const parts=String(item).split(' · ');
      return `<li class="dossier-ledger-item"><strong>${esc(parts[0])}</strong>${parts.length>1?`<span>${esc(parts.slice(1).join(' · '))}</span>`:''}</li>`;
    };
    const evidenceLink=item=>`<a class="dossier-evidence-mini" href="${esc(item.evidenceHref||versionedAsset(item.evidenceAsset))}">
      <img src="${esc(versionedAsset(item.evidenceAsset))}" alt="" loading="lazy" decoding="async">
      <span><strong>${esc(item.title||'Engagement record')}</strong><small>${esc(item.evidenceLabel||item.role||'View supporting evidence')}</small></span>
      <span aria-hidden="true" class="dossier-evidence-chevron">↗</span>
    </a>`;
    return `<section class="dossier-opening" id="profile-top"><div class="container">
      <div class="dossier-masthead"><span><span class="dossier-masthead-dot" aria-hidden="true"></span> Academic profile</span><span>Statistics / Data Science / Research</span></div>
      <div class="dossier-hero">
        <div class="dossier-hero-copy">
          <p class="dossier-eyebrow">MD. RAZU AHMED · RESEARCHER DOSSIER</p>
          <h1>${esc(profile.name||D.brand?.name||'Md. Razu Ahmed')}</h1>
          <p class="dossier-hero-roles">${esc(D.brand?.headline||'Statistician · Data Scientist · Researcher')}</p>
          <p class="dossier-hero-manifesto">${esc(D.brand?.tagline||'')}</p>
          <p class="dossier-hero-focus">${esc(profile.focus||'')}</p>
          <div class="dossier-hero-actions"><a href="#profile-identity" class="btn primary">Read my profile <span aria-hidden="true">↘</span></a><a href="contact.html" class="btn ghost">Academic enquiries <span aria-hidden="true">↗</span></a></div>
          <div class="dossier-hero-affiliation"><span>Research affiliation</span><p>${esc(profile.affiliation||'')}</p></div>
        </div>
        ${profile.image?`<figure class="dossier-portrait">
          <div class="dossier-portrait-photo"><img src="${esc(profile.image)}" alt="Portrait of ${esc(profile.name||'Md. Razu Ahmed')}" fetchpriority="high" decoding="async"></div>
          <figcaption><span>Md. Razu Ahmed</span><span>Research • Statistics</span></figcaption>
        </figure>`:''}
      </div>
    </div></section>
    <nav class="dossier-section-nav" aria-label="Navigate profile"><div class="container dossier-section-nav-inner">
      <a href="#profile-identity">Research identity</a><a href="#profile-strengths">Working approach</a><a href="#profile-communication">Communication</a><a href="#leadership-innovation">Leadership &amp; innovation</a><a href="#profile-engagement">Engagement</a><a href="#profile-interests">Interests</a><a href="recognition.html#recognition-training">Training &amp; certifications</a>
    </div></nav>
    <section class="section dossier-section dossier-identity" id="profile-identity"><div class="container">
      <header class="dossier-section-heading"><div><span class="dossier-kicker">01 / RESEARCH PROFILE</span><h2>The research behind the profile.</h2></div><p>Statistical methodology, applied machine learning and interpretable evidence.</p></header>
      <div class="dossier-research-layout">
        <article class="dossier-research-story">
          <span class="dossier-minor-label">RESEARCH IDENTITY</span>
          <p class="dossier-intro-paragraph">${esc(profile.intro||D.research?.identity||'')}</p>
          <div class="dossier-story-foot"><span>My approach</span><p>${esc(profile.principle||'')}</p></div>
          <div class="dossier-role-line" aria-label="Research and professional roles">${(profile.roles||[]).map(role=>`<span>${esc(role)}</span>`).join('')}</div>
        </article>
        <aside class="dossier-methods" aria-labelledby="dossier-methods-title">
          <span class="dossier-minor-label">THE METHODOLOGICAL FOUNDATION</span>
          <h3 id="dossier-methods-title">Three principles, one standard.</h3>
          <ol>${principles.map((principle,i)=>`<li><span>${String(i+1).padStart(2,'0')}</span><div><h4>${esc(principle.title||'')}</h4><p>${esc(principle.detail||'')}</p></div></li>`).join('')}</ol>
        </aside>
      </div>
    </div></section>
    <section class="section alt dossier-section dossier-practice" id="profile-strengths"><div class="container">
      <header class="dossier-section-heading"><div><span class="dossier-kicker">02 / RESEARCH PRACTICE</span><h2>How I work.</h2></div><p>Qualities that support collaboration, methodological depth and sustained research.</p></header>
      <div class="dossier-strength-list">${(D.strengths||[]).map((strength,i)=>`<article class="dossier-strength"><span class="dossier-strength-index">${String(i+1).padStart(2,'0')}</span><div><h3>${esc(strength.title||'')}</h3><p>${esc(strength.detail||'')}</p></div></article>`).join('')}</div>
    </div></section>
    <section class="section dossier-section dossier-communication" id="profile-communication"><div class="container">
      <header class="dossier-section-heading"><div><span class="dossier-kicker">03 / ACADEMIC COMMUNICATION</span><h2>Communication across disciplines.</h2></div><p>Bangla for local academic engagement and English for university research and scholarly exchange.</p></header>
      <div class="dossier-language-overview">
        <div class="dossier-language-statement"><span class="dossier-minor-label">LANGUAGE PROFILE</span><p>${esc(language.statement||'')}</p><a href="languages.html">Full language and MOI record <span aria-hidden="true">↗</span></a></div>
        <div class="dossier-language-highlights">
          ${(D.languages||[]).map(item=>`<div><span>${esc(item.name||'')}</span><strong>${esc(item.level||item.proficiency||'')}</strong></div>`).join('')}
          <div class="dossier-micro-moi"><span>Medium of instruction</span><p>${esc(language.moi?.summary||'')}</p></div>
        </div>
      </div>
      <details class="dossier-language-details"><summary><span>View detailed language proficiency and MOI documents</span><span aria-hidden="true">＋</span></summary><div class="dossier-language-expanded">${languagePanel(true)}</div></details>
    </div></section>
    ${leadershipInnovation()}
    <section class="section alt dossier-section dossier-engagement" id="profile-engagement"><div class="container">
      <header class="dossier-section-heading"><div><span class="dossier-kicker">04 / PROFESSIONAL & COMMUNITY ENGAGEMENT</span><h2>Beyond the research desk.</h2></div><p>Documented appointments, memberships, academic service and wider participation.</p></header>
      <div class="dossier-engagement-primary">
        <div class="dossier-ledger">
          <div class="dossier-ledger-head"><h3>Leadership & appointed roles</h3><span>${roles.length} records</span></div>
          <ul>${roles.map(entry).join('')}</ul>
        </div>
        ${featured?`<article class="dossier-feature">
          <div class="dossier-feature-label"><span>FEATURED ENGAGEMENT</span><span>Original announcement</span></div>
          <a href="${esc(versionedAsset(featured.evidenceAsset))}" class="dossier-feature-image" target="_blank" rel="noopener noreferrer" aria-label="Open the original ${esc(featured.evidenceLabel||'engagement poster')}">
            <img src="${esc(versionedAsset(featured.evidenceAsset))}" alt="${esc(featured.evidenceLabel||featured.title||'Engagement evidence')}" loading="lazy" decoding="async">
          </a>
          <div class="dossier-feature-info"><strong>${esc(featured.role||'Engagement')}</strong><p>${esc(featured.title||'')}</p><a href="${esc(featured.evidenceHref||'gallery.html')}">View verified gallery record <span aria-hidden="true">↗</span></a></div>
        </article>`:''}
      </div>
      <div class="dossier-engagement-secondary">
        <section class="dossier-ledger dossier-ledger-secondary"><div class="dossier-ledger-head"><h3>Memberships</h3><span>${memberships.length} records</span></div><ul>${memberships.map(entry).join('')}</ul></section>
        <section class="dossier-ledger dossier-ledger-secondary"><div class="dossier-ledger-head"><h3>Participation & community activities</h3><span>${participation.length} records</span></div><ul>${participation.map(entry).join('')}</ul></section>
      </div>
      ${archive.length?`<div class="dossier-evidence-strip"><div class="dossier-evidence-heading"><div><span class="dossier-minor-label">EVIDENCE ARCHIVE</span><h3>Supporting documents & engagement records</h3></div><a href="gallery.html#gallery-group-service-leadership">All gallery records ↗</a></div><div class="dossier-evidence-grid">${archive.map(evidenceLink).join('')}</div></div>`:''}
    </div></section>
    <section class="section dossier-interests" id="profile-interests"><div class="container"><div class="dossier-interests-row"><div><span class="dossier-kicker">05 / PERSONAL PERSPECTIVE</span><h2>Beyond the page.</h2></div><ul>${(D.personalInterests||[]).map(item=>`<li>${esc(item)}</li>`).join('')}</ul></div></div></section>
    <section class="dossier-closing"><div class="container dossier-closing-inner"><div><span class="dossier-kicker">ACADEMIC COLLABORATION</span><h2>Open to meaningful research conversations.</h2><p>${esc(profile.availability||'')}</p></div><a href="contact.html" class="btn primary">Start a conversation <span aria-hidden="true">↗</span></a></div></section>`;
  }

  function languages(){const lp=D.languageProfile||{};return `${pageHero('Languages & Academic Communication','Native Bangla proficiency, English-medium university education, and evidence-backed scholarly communication across research, conferences and peer review.')}
    <section class="section language-page-intro"><div class="container">
      ${sectionHead('Communication profile','Academic language identity','A research-focused presentation of language proficiency and academic communication, without overstating formal certification.')}
      ${languagePanel(false)}
    </div></section>
    <section class="section alt"><div class="container">
      ${sectionHead('Communication in practice','How language supports the research workflow','English anchors formal academic work; Bangla supports local, field and community-facing communication.')}
      <div class="language-practice-strip">
        <div><span class="practice-icon">${uiIcon('publication')}</span><strong>Research writing</strong><p>Journal manuscripts, technical documentation and scholarly correspondence.</p></div>
        <div><span class="practice-icon">${uiIcon('conference')}</span><strong>Research dissemination</strong><p>Oral/poster presentations and multidisciplinary academic communication.</p></div>
        <div><span class="practice-icon">${uiIcon('review')}</span><strong>Peer review</strong><p>Critical reading and written reviewer feedback across 61 completed invited reviews.</p></div>
        <div><span class="practice-icon">${uiIcon('field')}</span><strong>Field communication</strong><p>Bangla for participant-facing and local academic communication in Bangladesh.</p></div>
      </div>
      <div class="language-links"><a class="btn primary" href="academic.html">Academic Record</a><a class="btn" href="conferences.html">Conference Record</a><a class="btn" href="publications.html">Research Outputs</a></div>
    </div></section>`;}

  function researchStatementPanel(){
    const r=D.research?.fullStatement||{};
    return `<article class="research-statement-panel"><div class="research-statement-main"><span class="section-kicker">Research identity · Md. Razu Ahmed</span><h3>${esc(r.title||'')}</h3>${(r.paragraphs||[]).map(p=>`<p>${esc(p)}</p>`).join('')}<div class="research-hub-actions"><a class="btn primary" href="publications.html?status=published">Published research ↗</a><a class="btn ghost" href="contact.html">Discuss collaboration ↗</a></div></div><aside class="research-statement-aside"><span class="section-kicker">Research questions</span>${(r.questions||[]).map((q,i)=>`<div class="research-question"><span>${String(i+1).padStart(2,'0')}</span><div><h4>${esc(q.title)}</h4><p>${esc(q.detail)}</p></div></div>`).join('')}</aside></article>`;
  }
  function methodExplorer(){
    const records=D.research?.methodExplorer||[],groups=[...new Set(records.map(r=>r.group))];
    const outputs=D.outputs||[];
    return `<section class="section alt" id="research-methods-explorer"><div class="container">
      ${sectionHead('Methods explorer','From methodology to research evidence','Explore methods through the documented research projects. Publication and editorial status are taken from the current portfolio record.')}
      <div class="research-filter-bar"><label for="methodGroup">Method family</label><select id="methodGroup"><option value="">All methods</option>${groups.map(g=>`<option value="${esc(g)}">${esc(g)}</option>`).join('')}</select><label for="methodQuery">Search</label><input id="methodQuery" type="search" placeholder="e.g. MICE, LightGBM, PCA" autocomplete="off"><span id="methodResultsCount" role="status" aria-live="polite">${records.length} methods</span></div>
      <div class="research-hub-grid" id="methodExplorerGrid">${records.map(r=>{const o=outputs.find(x=>x.id===r.output)||{};return `<article class="research-hub-card" data-method-group="${esc(r.group)}" data-method-search="${esc([r.title,r.detail,r.group,...r.tags,o.title,o.status].join(' ').toLowerCase())}"><div class="research-hub-card-meta"><span>${esc(r.group)}</span><span class="research-hub-status">${esc(o.status||'Documented project')}</span></div><h3>${esc(r.title)}</h3><p>${esc(r.detail)}</p><div class="research-hub-tags">${r.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div><div class="research-hub-record"><small>Related research</small><a href="publications.html#output-${esc(r.output)}">${esc(o.title||r.title)}</a></div><a class="section-text-link" href="${esc(r.href)}">Explore research case ↗</a></article>`;}).join('')}</div>
      <p id="methodEmpty" hidden class="research-hub-note">No matching methods. Try a different keyword or method family.</p>
    </div></section>`;
  }
  function openScienceHub(){
    const records=D.research?.openResources||[],outputs=D.outputs||[];
    return `<section class="section open-science-section" id="open-science"><div class="container">
      ${sectionHead('Open science & reproducibility','Access research. Understand its boundaries.','A directory of public code, data, archived research resources and interactive demonstrations already documented in the portfolio.')}
      <div class="open-science-summary">${['Code & notebooks','Archived code','Open dataset','Demonstration'].map(k=>`<div><strong>${records.filter(r=>r.kind===k).length}</strong><span>${esc(k)}</span></div>`).join('')}</div>
      <div class="research-hub-grid open-science-grid">${records.map(r=>{const o=outputs.find(x=>x.id===r.output)||{};return `<article class="research-hub-card"><div class="research-hub-card-meta"><span>${esc(r.kind)}</span><span class="research-hub-status">${esc(o.status||'Prototype')}</span></div><h3>${esc(r.title)}</h3><p>${esc(r.description)}</p><div class="research-hub-record"><small>Scope & access conditions</small><p>${esc(r.scope)}</p></div><div class="research-hub-actions">${r.links.map(l=>/^https:\/\//i.test(l.url)?ext(l.url,l.label+' ↗'):`<a href="${esc(l.url)}">${esc(l.label)} ↗</a>`).join('')}${o.doi?`<a href="${esc(o.doi)}" target="_blank" rel="noopener noreferrer">Citable DOI ↗</a>`:''}</div></article>`;}).join('')}</div>
      <aside class="research-hub-note"><strong>Research integrity & reuse</strong><p>Consult each repository's license, access terms, documentation and original citation. Public code is not equivalent to full independent reproduction; restricted participant records and confidential editorial materials are not released here. Studies without a documented public resource are not presented as open releases.</p></aside>
    </div></section>`;
  }

  function research(){return `${pageHero('Research','Rigorous, interpretable and reproducible data-driven research.')}
    <nav class="academic-jump-nav sectional-jump-nav" data-section-jump-nav aria-label="Research page sections"><div class="container academic-jump-nav-inner">
      <a href="#research-statement">Overview</a>
      <a href="#research-philosophy">Philosophy</a>
      <a href="#research-map">Methods &amp; Applications</a><a href="#research-methods-explorer">Methods Explorer</a><a href="resources.html#open-science">Open Science</a>
      <a href="#research-dataset">Open Dataset</a>
      <a href="#research-evolution">Evolution</a>
      <a href="#research-directions">Current Directions</a>
    </div></nav>
    <section class="section" id="research-statement"><div class="container">${sectionHead('Research statement','Methodological foundation')}${researchStatementPanel()}</div></section>
    <section class="section alt" id="research-philosophy"><div class="container">${sectionHead('Research philosophy','How I evaluate scientific usefulness')}<div class="grid grid-3">${(D.research?.principles||[]).map(x=>`<article class="card"><h3>${esc(x.title)}</h3><p>${esc(x.detail)}</p></article>`).join('')}</div></div></section>
    <section class="section" id="research-map"><div class="container">${sectionHead('Research map','Methods × applications')}<div class="grid grid-2"><article class="card"><h3>Methods</h3>${tags(D.research?.methods)}</article><article class="card"><h3>Applications</h3>${tags(D.research?.applications)}</article></div></div></section>
    ${methodExplorer()}
    <section class="section alt research-open-data-section" id="research-dataset"><div class="container">${sectionHead('Published dataset','Open research data','A citable public data release connected to the peer-reviewed Data in Brief article.')}${compactDatasetResearchCard((D.datasets||[])[0])}</div></section>
    <section class="section" id="research-evolution"><div class="container">${sectionHead('Evolution','Research trajectory')}<div class="timeline">${(D.research?.evolution||[]).map(e=>`<div class="timeline-item"><strong>${esc(e.period||e.year||'')}</strong><h3>${esc(e.title||'')}</h3><p>${esc(e.detail||e.description||'')}</p></div>`).join('')}</div></div></section>
    <section class="section" id="research-directions"><div class="container">${sectionHead('Current directions','Ongoing & in preparation')}<div class="grid grid-3">${(D.ongoing||[]).map(x=>`<article class="card"><div class="badge">In preparation</div><h3>${esc(x.title)}</h3><p>${esc(x.objective||x.summary||x.description||'')}</p>${tags(x.methods||x.tags||[])}</article>`).join('')}</div></div></section>`;}

  function citationExportPanel(){
    return `<section class="section" id="citation-export"><div class="container">
      ${sectionHead('Citation export centre','Cite published research and data','Export recorded APA and IEEE citations, or generate BibTeX and RIS from published bibliographic records. Accepted and editorial-stage manuscripts are excluded.')}
      <div class="ri-controls"><label for="citationRecord" class="ri-grow">Research record<select id="citationRecord"></select></label><label for="citationFormat">Citation format<select id="citationFormat"><option>APA</option><option>IEEE</option><option>BibTeX</option><option>RIS</option></select></label><button class="btn" id="citationCopy" type="button">Copy</button><button class="btn primary" id="citationDownload" type="button">Export file ↓</button></div>
      <label for="citationPreview" class="section-kicker">Citation preview</label><textarea class="ri-preview" id="citationPreview" readonly aria-label="Citation text"></textarea><p id="citationMessage" class="ri-note" role="status"></p><p class="ri-note">Machine-readable exports use available recorded fields; unassigned bibliographic fields are omitted. Consult the DOI for final publisher metadata.</p>
    </div></section>`;
  }
  function academicRecordTimeline(){
    return `<section class="section alt" id="academic-record-timeline"><div class="container">${sectionHead('Academic record timeline','Explore the documented trajectory','Browse certificates, research outputs, conferences and leadership records by year and category. Year grouping uses the recorded year or the end year of a date range; this is not a daily chronology.')}
    <div class="ri-controls"><label for="riYear">Year<select id="riYear"></select></label><label for="riCategory">Category<select id="riCategory"></select></label><span id="riTimelineCount" class="ri-note" role="status" aria-live="polite"></span></div><div id="riTimelineRows"></div></div></section>`;
  }
  function publications(){
    const all=D.outputs||[];
    const publishedArticles=all.filter(x=>x.bucket==='published'&&!(x.outputKind==='dataset'||x.type==='Dataset'));
    const datasets=all.filter(x=>x.outputKind==='dataset'||x.type==='Dataset');
    const accepted=all.filter(x=>x.bucket==='accepted');
    const reviewing=all.filter(x=>x.bucket==='under-review');
    return `${pageHero('Publications & Research Outputs','Scroll through the complete scholarly record. Published articles, published data, accepted work and manuscripts in the editorial process remain clearly separated in dedicated sections.')}
    <section class="section publication-directory"><div class="container">
      <div class="publication-controls">
        <div class="search-wrap"><input class="search-input" id="pubSearch" placeholder="Search title, journal, publisher, method or topic…"></div>
        <nav class="publication-section-nav" data-section-jump-nav id="pubSectionNav" aria-label="Publication sections">
          <a href="#published-articles" data-publication-jump="published">Published Articles</a>
          <a href="#published-dataset" data-publication-jump="dataset">Published Dataset</a>
          <a href="#accepted-forthcoming" data-publication-jump="accepted">Accepted / Forthcoming</a>
          <a href="#editorial-process" data-publication-jump="under-review">Editorial Process</a><a href="#citation-export">Citation Export</a>
        </nav>
      </div>

      <section class="publication-status-group publication-status-published" id="published-articles" data-publication-group="published">
        ${sectionHead('Published articles','Peer-reviewed journal publications','Final published journal articles with bibliographic, journal-metric and discovery information.')}
        <div class="grid grid-2 publication-group-grid">${publishedArticles.map(outputCard).join('')}</div>
      </section>

      <section class="publication-status-group publication-status-dataset" id="published-dataset" data-publication-group="dataset">
        ${sectionHead('Published dataset','Open research data','A citable public data release presented separately from journal articles and manuscript records.')}
        <div class="grid publication-group-grid publication-dataset-grid">${datasets.map(outputCard).join('')}</div>
      </section>

      <section class="publication-status-group publication-status-accepted" id="accepted-forthcoming" data-publication-group="accepted">
        ${sectionHead('Accepted / forthcoming','Accepted scholarly output','Accepted work awaiting final issue publication or complete bibliographic assignment.')}
        <div class="grid grid-2 publication-group-grid">${accepted.map(outputCard).join('')}</div>
      </section>

      <section class="publication-status-group publication-status-reviewing" id="editorial-process" data-publication-group="under-review">
        ${sectionHead('Editorial status','Manuscripts in the editorial process','These manuscripts are not published outputs. Current workflow states such as With Editor, Under Review, Under Revision and Awaiting Admin Processing are shown on each record.')}
        <div class="grid grid-2 publication-group-grid">${reviewing.map(outputCard).join('')}</div>
      </section>
    </div></section>
    ${citationExportPanel()}`;
  }

  function academic(){
    const cw=D.coursework||{};
    const domains=cw.categories||[];
    const conferenceGroups=D.conferences||[];
    const acceptedAbstracts=acceptedConferenceAbstracts();
    const upcomingGroups=[...acceptedAbstracts.reduce((map,p)=>{
      const key=String(p.event||p.full||p.id||'').trim().toLowerCase();
      if(!map.has(key))map.set(key,{event:p.event,date:p.date,accepted:true,papers:[]});
      map.get(key).papers.push(p);return map;
    },new Map()).values()];
    const listedConferenceGroups=[...upcomingGroups,...conferenceGroups];
    const conferencePapers=conferenceGroups.flatMap(g=>g.papers||g.items||[]);
    const conferencePresentations=conferencePapers.filter(p=>(p.role||'').includes('Presenting Author')||p.presentedBy==='Md. Razu Ahmed');
    return `${pageHero('Academic','Education, curriculum, fieldwork, supervised projects and research training.')}
    <nav class="academic-jump-nav" data-section-jump-nav aria-label="Academic page sections"><div class="container academic-jump-nav-inner">
      <a href="#academic-education">Education</a>
      <a href="#academic-curriculum">Curriculum</a>
      <a href="#academic-achievement">A+ Research</a>
      <a href="#academic-projects">Projects</a>
      <a href="#academic-fieldwork">Fieldwork</a>
      <a href="#academic-teaching">Teaching</a>
      <a href="#academic-conferences">Conferences</a>
      <a href="#academic-languages">Languages</a>
      <a href="#academic-skills">Skills & Tools</a>
    </div></nav>
    <section class="section academic-education-section" id="academic-education"><div class="container">
      ${academicJourneyIntro()}
      <div class="education-timeline">${(D.education||[]).map(educationCard).join('')}</div>
    </div></section>

    <section class="section alt" id="academic-curriculum"><div class="container">
      ${sectionHead('Academic curriculum','200-credit quantitative foundation','B.Sc. 160 credits + M.S. 40 credits, including 40 laboratory/applied credits across 20 courses, 2 credits of statistical fieldwork, 7 credits of supervised projects and 20 credits of viva-voce assessment.')}
      <div class="grid academic-credit-grid">
        ${academicMetric('credits',cw.summary?.totalCredits ?? 200,'Total university credits',`B.Sc. ${cw.summary?.bscCredits ?? 160} + M.S. ${cw.summary?.msCredits ?? 40}`)}
        ${academicMetric('lab',cw.summary?.laboratoryCredits ?? 40,'Laboratory / applied credits',`${cw.summary?.laboratoryCourses ?? 20} applied courses`)}
        ${academicMetric('field',cw.summary?.fieldSurveyCredits ?? 2,'Field-survey credits','Statistical fieldwork')}
        ${academicMetric('project',cw.summary?.projectCredits ?? 7,'Supervised-project credits','B.Sc. 3 + M.S. 4')}
        ${academicMetric('viva',cw.summary?.vivaCredits ?? 20,'Viva-voce credits','B.Sc. 16 + M.S. 4')}
      </div>
      <div class="curriculum-map-head">
        <div><div class="section-kicker">Curriculum map</div><h3>Six academic domains</h3></div>
        <div class="search-wrap curriculum-search"><input class="search-input" id="courseSearch" aria-label="Search academic curriculum" placeholder="Search a course, method or domain…"></div>
      </div>
      <div class="grid curriculum-domain-grid" id="curriculumGrid">${domains.map(curriculumDomainCard).join('')}</div>
    </div></section>

    <section class="section academic-achievement-section" id="academic-achievement"><div class="container">
      ${sectionHead('Academic achievement','A+ in fieldwork & supervised research','The three formal research-intensive academic components were each completed with an A+ grade.')}
      <div class="academic-grade-showcase">
        <article class="card academic-grade-showcase-card">
          <span class="academic-grade-emblem">${academicGradeBadge(D.fieldSurvey?.grade||'A+')}</span>
          <div><strong>Statistical Field Survey</strong><span>${esc(D.fieldSurvey?.courseCode||'STAT-4110')} · ${esc(D.fieldSurvey?.credits||2)} credits</span></div>
        </article>
        ${(D.academicProjects||[]).map(p=>`<article class="card academic-grade-showcase-card">
          <span class="academic-grade-emblem">${academicGradeBadge(p.grade||'A+')}</span>
          <div><strong>${esc((p.course||'').includes('4210')?'B.Sc. Statistical Project':'M.S. Project')}</strong><span>${esc(p.course||'')} · ${esc(p.credits||'')} credits</span></div>
        </article>`).join('')}
      </div>
    </div></section>

    <section class="section" id="academic-projects"><div class="container">
      ${sectionHead('Supervised research','B.Sc. and M.S. academic projects','Two project-based research components connecting formal coursework to peer-reviewed and applied research outputs.')}
      <div class="academic-project-grid">${(D.academicProjects||[]).map(academicProjectCard).join('')}</div>
    </div></section>

    <section class="section alt" id="academic-fieldwork"><div class="container">
      ${sectionHead('Academic research & fieldwork','B.Sc. Statistical Field Survey','A supervised B.Sc. fieldwork component developed into an ICRAST 2025 oral presentation and a first-author journal publication.')}
      ${fieldSurveyCard()}
    </div></section>

    <section class="section" id="academic-teaching"><div class="container">
      ${sectionHead('Teaching network','Selected instructor-course links','Academic teachers and guest teachers connected to major B.Sc. and M.S. coursework, presented with their academic roles, leadership appointments and qualifications.')}
      <div class="grid grid-2 teaching-network">${(D.instructorLinks||[]).map(instructorCard).join('')}</div>
    </div></section>

    <section class="section alt academic-conference-section" id="academic-conferences"><div class="container">
      ${sectionHead('Scholarly communication','Conference activity','A concise academic snapshot of research dissemination. The dedicated conference profile contains the complete event record, source documents, presentation roles and citations.')}
      <div class="academic-conference-panel">
        <div class="academic-conference-metrics">
          <div><strong>${listedConferenceGroups.length}</strong><span>Events</span></div>
          <div><strong>${totalConferenceContributions()}</strong><span>Contributions</span></div>
          <div><strong>${conferencePresentations.length}</strong><span>Presented works</span></div>
          <div><strong>1</strong><span>Conference award</span></div>
        </div>
        <div class="academic-conference-list">
          ${listedConferenceGroups.map((g,i)=>`<article><span class="academic-conference-index">${String(i+1).padStart(2,'0')}</span><div><strong>${esc(g.event||g.full||'Conference')}</strong><p>${esc(g.date||'')} · ${(g.papers||g.items||[]).length} ${g.accepted?'accepted oral abstract':'contribution'}${(g.papers||g.items||[]).length===1?'':'s'}</p></div></article>`).join('')}
        </div>
      </div>
      <div class="language-cta academic-conference-cta"><a class="btn" href="conferences.html">View Full Conference Profile</a></div>
    </div></section>

    <section class="section" id="academic-languages"><div class="container">
      ${sectionHead('Languages & academic communication','Communication profile & Medium of Instruction (MOI)','A professional language record linking proficiency, formal Medium of Instruction and evidence from research, peer review, conferences and field communication.')}
      ${languagePanel(true)}
      <div class="language-cta"><a class="btn" href="languages.html">View Full Language Profile</a></div>
    </div></section>

    <section class="section alt" id="academic-skills"><div class="container">
      ${sectionHead('Technical & analytical skills','Evidence-linked research capability','Methods and technical capabilities grounded in published work, active manuscripts, academic projects, coursework, research software and professional training.')}
      <div class="grid grid-2 technical-skills-grid">${(D.technicalSkills||[]).map(technicalSkillCard).join('')}</div>

      <div class="skills-stack-head">
        <div><div class="section-kicker">Research software & technology stack</div><h3>Tools, libraries, development environments & system tools</h3></div>
        <p>Methods are separated from implementation tools. Libraries, development environments and reproducibility infrastructure are shown as an evidence-backed research stack rather than proficiency scores.</p>
      </div>
      ${researchToolLayout()}
      ${techMarquee()}
      ${computationalEnvironmentPanel()}
    </div></section>`;
  }

  function experience(){
    const support=D.mentorshipSupport||{};
    const juniors=(D.people||[]).filter(x=>x.group==='Junior Collaborators & Mentees');
    const reviewerProfiles=(D.profiles||[]).filter(x=>x.label==='ORCID'||x.label==='Web of Science');
    const peerReviewCourses=['elsevier-certified-peer-reviewer-2026','elsevier-becoming-peer-reviewer-2026','nature-focus-on-peer-review-2026']
      .map(id=>(D.gallery||[]).find(x=>x.id===id)).filter(Boolean);
    const supportIcon=name=>{
      const paths={
        formulation:'<path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/><path d="m15.5 16.5 3-3"/>',
        analysis:'<path d="M4 19V9M10 19V5M16 19v-8M22 19H2"/><path d="m4 8 6-4 6 6 5-4"/>',
        writing:'<path d="M5 4h10l4 4v12H5z"/><path d="M15 4v5h5M8 13h8M8 16h6"/>',
        discussion:'<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'
      };
      return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths[name]||paths.formulation}</svg>`;
    };
    const journeyStages=Array.isArray(support.workflow)?support.workflow:[];
    const journeyIcon=key=>{
      const icons={
        target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
        book:'<path d="M12 6c-2.5-1.6-5.7-2-9-1v14c3.3-1 6.5-.6 9 1 2.5-1.6 5.7-2 9-1V5c-3.3-1-6.5-.6-9 1Z"/><path d="M12 6v14"/>',
        blueprint:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 4v16m-4-8h16M12 8h4m-4 8h16"/>',
        chart:'<path d="M4 19h16M5 16l4-5 4 3 6-8"/><path d="M5 16V5"/>',
        document:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 12h6m-6 4h6"/>',
        check:'<path d="M12 3l8 4v5c0 4.5-3 7-8 9-5-2-8-4.5-8-9V7z"/><path d="m8 12 3 3 5-6"/>'
      };
      return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(icons[key]||icons.target)+'</svg>';
    };
    const journeyCard=(stage,index)=>'<article class="mentor-journey-card" id="mentor-stage-'+esc(stage.id||String(index+1))+'">'
      +'<div class="mentor-journey-card-top"><span class="mentor-journey-card-icon">'+journeyIcon(stage.icon)+'</span>'
      +'<span class="mentor-journey-card-number">STAGE '+String(index+1).padStart(2,'0')+'</span></div>'
      +'<h4>'+esc(stage.title||'Research stage')+'</h4>'
      +'<p>'+esc(stage.description||'')+'</p>'
      +'<div class="mentor-journey-card-output"><span class="mentor-journey-output-marker" aria-hidden="true">✓</span>'
      +'<div><small>Key outcome</small><strong>'+esc(stage.outcome||'Research guidance')+'</strong></div></div></article>';
    return `${pageHero('Experience','Research roles, mentorship and collaborative support.')}
      <nav class="academic-jump-nav experience-jump-nav" data-section-jump-nav aria-label="Experience page sections"><div class="container academic-jump-nav-inner">
        <a href="#experience-roles">Research Roles</a>
        <a href="#dslr-lab-research-assistant">DSLR Lab</a>
        <a href="#ircb-research-assistant">IRCB</a>
        <a href="#editorial-peer-review">Peer Review</a>
        <a href="#reviewer-credentials">Reviewer Training</a>
        <a href="#research-mentorship-support">Mentorship</a>
        <a href="#mentorship-workflow">Support Journey</a>
        <a href="#junior-research-network">Research Network</a>
      </div></nav>
      <section class="section" id="experience-roles"><div class="container">
        ${sectionHead('Research experience','Roles & contribution')}
        <div class="timeline experience-timeline">${(D.experience||[]).map(x=>`<div class="timeline-item">
        <article class="experience-role-card" id="${esc(x.id||'')}">
          <div class="experience-role-head">
            ${x.logo?`<div class="experience-logo-frame${x.logoKind==='institution'?' is-institution':x.logoKind==='plaque'?' is-plaque':''}"><img src="${esc(x.logo)}" alt="${esc(x.imageAlt||((x.organization||x.institution||'')+' logo'))}" loading="lazy" decoding="async"></div>`:''}
            <div class="experience-role-identity">
              <span class="experience-role-eyebrow">Research &amp; Professional Experience</span>
              <h3>${esc(x.title||x.role||'')}</h3>
              <p class="experience-organization">${esc(x.organization||x.institution||'')}</p>
              ${x.affiliation?`<p class="experience-affiliation">${esc(x.affiliation)}</p>`:''}
            </div>
            <div class="experience-date">${x.periodContext?`<small class="experience-period-context">${esc(x.periodContext)}</small>`:''}<span>${esc(x.period||x.date||'')}</span>${x.ongoing?'<span class="experience-ongoing">Ongoing</span>':''}</div>
          </div>
          <div class="experience-role-body">
            <div class="experience-role-intro${x.supportingImage?' has-supporting-image':''}">
              ${x.description||x.detail?`<p class="experience-role-summary">${esc(x.description||x.detail)}</p>`:''}
              ${x.supportingImage?`<figure class="experience-supporting-figure">
                <a class="experience-supporting-link" href="${esc(x.supportingImage)}" target="_blank" rel="noopener noreferrer" aria-label="View full-size DSLR Lab plaque image">
                  <img src="${esc(x.supportingImage)}" alt="${esc(x.supportingImageAlt||'Research laboratory photograph')}" loading="lazy" decoding="async">
                </a>
                <figcaption><span class="experience-supporting-caption-kicker">Lab plaque · HD</span><span>${esc(x.supportingImageCaption||'Research laboratory')}</span></figcaption>
              </figure>`:''}
            </div>
            ${Array.isArray(x.appointments)&&x.appointments.length?`<section class="experience-appointments" aria-label="DSLR Lab research appointment progression">
              <div class="experience-appointments-heading">
                <h4>Research appointment progression</h4>
                <p>Three appointments at the DSLR Lab</p>
              </div>
              <ol class="experience-appointment-list">
                ${x.appointments.map(a=>`<li class="experience-appointment${a.current?' is-current':''}">
                  <span class="experience-appointment-marker" aria-hidden="true"></span>
                  <div class="experience-appointment-details">
                    <div class="experience-appointment-top"><strong>${esc(a.title||'')}</strong>
                    ${a.current?'<span class="experience-appointment-current">Current appointment</span>':''}</div>
                    <p class="experience-appointment-dates"><time datetime="${esc(a.startDate||'')}">${esc(a.startLabel||a.startDate||'')}</time>
                      <span aria-hidden="true">–</span>
                      ${a.endDate?`<time datetime="${esc(a.endDate)}">${esc(a.endLabel||a.endDate)}</time>`:`<span>${esc(a.endLabel||'Present')}</span>`}
                    </p>
                  </div>
                </li>`).join('')}
              </ol>
            </section>`:''}
            ${Array.isArray(x.responsibilities)&&x.responsibilities.length?`<div class="experience-responsibilities-heading"><h4>Key responsibilities</h4></div>
              <ol class="experience-responsibilities">${x.responsibilities.map((item,i)=>`<li>
                <span class="experience-duty-index" aria-hidden="true">${String(i+1).padStart(2,'0')}</span>
                <div class="experience-duty-content">
                  ${x.responsibilityLabels&&x.responsibilityLabels[i]?`<h5>${esc(x.responsibilityLabels[i])}</h5>`:''}
                  <p>${esc(item)}</p>
                </div>
              </li>`).join('')}</ol>`:''}
          </div>
        </article>
      </div>`).join('')}</div>
      </div></section>
      <section class="section editorial-service-section" id="editorial-peer-review" aria-labelledby="editorial-service-title"><div class="container">
        <div class="editorial-service-intro">
          <div class="editorial-service-heading">
            <span class="section-kicker">Editorial service · since March 2026</span>
            <h2 id="editorial-service-title">Editorial &amp; Peer Review Service</h2>
            <p>Invited peer-review service across five international journals, with review activity, journal details, and available certificates. Individual completed reviews are distinguished from ongoing reviewer appointments.</p>
          </div>
          <div class="editorial-service-overview" aria-label="Scholarly reviewing summary">
            <div><strong>${(D.service||[]).reduce((sum,x)=>sum+Number(x.reviews||0),0)}</strong><span>Completed reviews</span></div>
            <div><strong>${(D.service||[]).length}</strong><span>Journals served</span></div>
          </div>
        </div>
        <div class="editorial-journal-grid editorial-journal-grid--five">
          ${(D.service||[]).map((record,index)=>`
            <article class="editorial-journal-card" id="reviewer-${esc(record.id||index)}">
              <div class="editorial-journal-head">
                <a class="editorial-journal-artwork editorial-journal-artwork--${esc(record.artworkType||'cover')}" href="${esc(record.journalUrl||'#editorial-peer-review')}" target="_blank" rel="noopener noreferrer" aria-label="Open the ${esc(record.journal||'journal')} website">
                  ${record.artwork?`<img src="${esc(record.artwork)}" alt="${esc(record.journal||'Journal')} ${record.artworkType==='logo'?'logo':'cover'}" loading="lazy" decoding="async" width="105" height="140">`:`<span class="editorial-journal-artwork-fallback">${esc(record.initials||record.label||'J')}</span>`}
                </a>
                <div class="editorial-journal-identity">
                  <span class="editorial-journal-index">0${index+1} · Editorial service</span>
                  <h3>${esc(record.journal||'Academic Journal')}</h3>
                  <div class="editorial-journal-publisher-line">
                    ${record.publisherLogo?`<span class="editorial-journal-publisher-logo ${record.publisher==='Elsevier'?'is-elsevier':'is-plos'}"><img src="${esc(record.publisherLogo)}" alt="${esc(record.publisher||'Publisher')} logo" loading="lazy" decoding="async" width="90" height="40"></span>`:''}
                    <span class="editorial-journal-publisher">${esc(record.publisher||'')}</span>
                  </div>
                </div>
              </div>
              <div class="editorial-journal-position">
                <div><strong>${esc(record.role||'Peer Reviewer')}</strong><span><time datetime="${esc(record.startDate||'')}">${esc(record.startLabel||record.since||'')}</time>${record.ongoing===false?' · Completed':' – Present'}</span></div>
                <span class="editorial-journal-current${record.ongoing===false?' is-completed':''}"><span aria-hidden="true">●</span> ${record.ongoing===false?'Completed':'Ongoing'}</span>
              </div>
              <p class="editorial-journal-scope">${esc(record.scope||'Invited manuscript review and scholarly evaluation.')}</p>
              ${record.recognition&&record.evidenceHref?`<p class="editorial-journal-recognition">${uiIcon('review')}<span>${esc(record.recognition)}</span></p>`:''}
              ${reviewerProfiles.length?`<div class="editorial-reviewer-record-links" aria-label="Researcher profile links for ${esc(record.journal||'journal')}">
                <span class="editorial-reviewer-record-label">Reviewer recognition profiles</span>
                <div class="editorial-reviewer-record-actions">
                  ${reviewerProfiles.map(profile=>`<a href="${esc(profile.url)}" target="_blank" rel="noopener noreferrer" title="Researcher profile; specific journal review credits depend on public visibility" aria-label="Open ${esc(profile.label)} researcher profile">
                    <img src="${profile.label==='ORCID'?'assets/academic/logos/contact/orcid.svg':'assets/academic/journals/engineering-reports/web-of-science.webp'}" alt="" width="19" height="19" loading="lazy" decoding="async">
                    <span>${esc(profile.label)}</span><span aria-hidden="true">↗</span>
                  </a>`).join('')}
                </div>
              </div>`:''}
              <div class="editorial-journal-footer">
                <dl class="editorial-journal-facts"><div><dt>ISSN</dt><dd>${esc(record.issn||'')}</dd></div><div><dt>Completed</dt><dd><strong>${esc(record.reviews||0)}</strong> ${Number(record.reviews)===1?'review':'reviews'}</dd></div></dl>
                <div class="editorial-journal-actions">
                  ${record.journalUrl?`<a class="editorial-journal-action journal-site" href="${esc(record.journalUrl)}" target="_blank" rel="noopener noreferrer">Journal website <span aria-hidden="true">↗</span></a>`:''}
                  ${record.evidenceHref?`<a class="editorial-journal-action" href="${esc(record.evidenceHref)}">Certificate <span aria-hidden="true">↗</span></a>`:''}
                </div>
              </div>
            </article>
          `).join('')}
        </div>
        <section class="editorial-credentials-section" id="reviewer-credentials" aria-labelledby="editorial-credentials-heading">
          <div class="editorial-credentials-heading">
            <span class="section-kicker">Public profiles &amp; continuing development</span>
            <h3 id="editorial-credentials-heading">Reviewer identity &amp; peer-review training</h3>
            <p>Find my public scholarly profiles and completed peer-review training. Course completion is distinct from journal reviewer appointments and the review counts above.</p>
          </div>
          <div class="editorial-reviewer-identity" aria-label="Public reviewer and researcher profiles">
            <div class="editorial-reviewer-identity-label"><strong>Scholarly profiles</strong><span>ORCID &amp; Web of Science</span></div>
            <div class="editorial-reviewer-links">
              ${reviewerProfiles.map(profile=>`<a class="editorial-reviewer-profile" href="${esc(profile.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open Md. Razu Ahmed's ${esc(profile.label)} profile">
                <span class="editorial-reviewer-brand ${profile.label==='Web of Science'?'is-web-of-science':''}"><img src="${profile.label==='ORCID'?'assets/academic/logos/contact/orcid.svg':'assets/academic/journals/engineering-reports/web-of-science.webp'}" alt="" loading="lazy" decoding="async" width="34" height="34"></span>
                <span><strong>${esc(profile.label)}</strong><small>View public profile ↗</small></span>
              </a>`).join('')}
            </div>
          </div>
          <div class="editorial-course-list">
            ${peerReviewCourses.map(course=>`<article class="editorial-course-card">
              <a class="editorial-course-media" href="${esc(course.href)}" target="_blank" rel="noopener noreferrer" aria-label="Open original PDF: ${esc(course.title)}">
                <img src="${esc(versionedAsset(course.asset))}" alt="Preview of ${esc(course.title)}" loading="lazy" decoding="async">
                <span>View official PDF ↗</span>
              </a>
              <div class="editorial-course-content">
                <span class="editorial-course-type">Peer-review training · Certificate</span>
                <h4>${esc(course.title)}</h4>
                <p class="editorial-course-issuer">${esc(course.issuer)}</p>
                <p class="editorial-course-date">Issued ${esc(course.date)}</p>
                <div class="editorial-course-actions">
                  <a class="editorial-course-pdf" href="${esc(course.href)}" target="_blank" rel="noopener noreferrer">Open original PDF ↗</a>
                  <a href="gallery.html#${esc(course.id)}">Evidence record →</a>
                </div>
              </div>
            </article>`).join('')}
          </div>
        </section>
        <div class="editorial-service-note">
          <div><strong>Scholarly service is independent of publication status.</strong><p>Review counts reflect completed invited reviews, not editorial-board membership or the number of manuscripts under review. Certificate links are shown only where supporting documents are available.</p></div>
          <a href="recognition.html">See verified certificates <span aria-hidden="true">↗</span></a>
        </div>
      </div></section>
      <section class="section alt mentorship-role-section" id="research-mentorship-support"><div class="container">
        <div class="mentorship-role-hero">
          <div class="mentorship-role-copy">
            <span class="section-kicker">Collaborative research role</span>
            <h2>${esc(support.title||'Research Mentorship & Collaborative Support')}</h2>
            <p>${esc(support.summary||'')}</p>
            <div class="mentorship-role-badges">
              <span>Junior researchers</span><span>Early-career collaborators</span><span>Methods + writing</span><span>Publication readiness</span>
            </div>
          </div>
          <div class="mentorship-role-metrics" aria-label="Research mentorship summary">
            <div><strong>${juniors.length}</strong><span>Junior collaborators & mentees</span></div>
            <div><strong>${(support.areas||[]).length}</strong><span>Core support domains</span></div>
            <div><strong>${(support.workflow||[]).length}</strong><span>Research workflow stages</span></div>
          </div>
        </div>

        <div class="mentorship-support-grid">
          ${(support.areas||[]).map((area,i)=>`<article class="card mentorship-support-card">
            <div class="mentorship-support-card-top"><span class="mentorship-support-icon">${supportIcon(area.icon)}</span><span class="mentorship-support-index">${String(i+1).padStart(2,'0')}</span></div>
            <h3>${esc(area.title||'')}</h3>
            <p>${esc(area.detail||'')}</p>
            <div class="mentorship-support-tags">${(area.tags||[]).map(x=>`<span>${esc(x)}</span>`).join('')}</div>
          </article>`).join('')}
        </div>


        <section class="mentor-journey" id="mentorship-workflow" aria-labelledby="mentor-journey-title">
          <div class="mentor-journey-intro">
            <div class="mentor-journey-intro-main">
              <div class="mentor-journey-eyebrow"><span class="mentor-journey-eyebrow-mark" aria-hidden="true"></span> RESEARCH MENTORSHIP FRAMEWORK</div>
              <h3 id="mentor-journey-title">Research Support <span>Journey</span></h3>
              <p>From shaping a meaningful research question to developing rigorous, clearly communicated, submission-ready work. Each stage emphasizes collaborative guidance, methodological clarity and research independence.</p>
            </div>
            <div class="mentor-journey-counter" aria-label="${journeyStages.length} stages in the research support journey">
              <strong>${String(journeyStages.length).padStart(2,'0')}</strong>
              <span>CONNECTED STAGES</span>
              <div class="mentor-journey-counter-line" aria-hidden="true"><span></span></div>
            </div>
          </div>
          <div class="mentor-journey-phase" aria-label="Phase 1: Research foundations">
            <div class="mentor-journey-phase-header">
              <div class="mentor-journey-phase-index">01<span class="mentor-journey-phase-connector" aria-hidden="true"></span></div>
              <div class="mentor-journey-phase-heading"><small>PHASE ONE</small><h4>Research foundations</h4><p>Discover, evaluate and design a defensible study.</p></div>
            </div>
            <div class="mentor-journey-grid">
              ${journeyStages.slice(0,3).map((stage,index)=>journeyCard(stage,index)).join('')}
            </div>
          </div>
          <div class="mentor-journey-bridge" aria-hidden="true"><span></span><i>↓</i><span></span></div>
          <div class="mentor-journey-phase" aria-label="Phase 2: Analysis and dissemination">
            <div class="mentor-journey-phase-header">
              <div class="mentor-journey-phase-index">02<span class="mentor-journey-phase-connector" aria-hidden="true"></span></div>
              <div class="mentor-journey-phase-heading"><small>PHASE TWO</small><h4>Analysis & dissemination</h4><p>Execute, interpret and prepare credible research outputs.</p></div>
            </div>
            <div class="mentor-journey-grid">
              ${journeyStages.slice(3,6).map((stage,index)=>journeyCard(stage,index+3)).join('')}
            </div>
          </div>
          <div class="mentor-journey-footer">
            <div class="mentor-journey-footnote"><span class="mentor-journey-loop-icon" aria-hidden="true">↻</span><p><strong>Iterative by design.</strong> The stages may overlap or be revisited as questions, data and research findings evolve.</p></div>
            <a class="mentor-journey-network-link" href="#junior-research-network">Meet junior collaborators <span aria-hidden="true">↗</span></a>
          </div>
        </section>

        <div class="mentorship-principles">
          <div><span class="section-kicker">Working principles</span><h3>Responsible collaborative support</h3></div>
          <ul>${(support.principles||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
        </div>
      </div></section>
      <section class="section mentorship-people-section" id="junior-research-network"><div class="container">
        ${sectionHead('Junior research network','Collaborators connected to this support role','Selected junior researchers and early-career collaborators are shown here with links to their full academic-network profiles.')}
        <div class="grid grid-3 mentorship-people-grid">${juniors.map(personCard).join('')}</div>
        <div class="section-action"><a class="section-text-link" href="network.html">Explore the full research network ↗</a></div>
      </div></section>`;
  }

  function workshops(){
    const records=D.workshopsAndSeminars||[];
    const workshops=records.filter(x=>String(x.type||'').toLowerCase().includes('workshop'));
    const seminars=records.filter(x=>!String(x.type||'').toLowerCase().includes('workshop'));
    const eventLogo=workshops.find(x=>x.eventLogo)?.eventLogo||'';
    const hostLogo=workshops.find(x=>x.hostLogo)?.hostLogo||'';
    const resourceList=w=>(w.resourcePersons||[]).length
      ? `<div class="workshop-resource-list">${w.resourcePersons.map(r=>`<div><strong>${esc(r.name||'')}</strong>${r.role?`<span>${esc(r.role)}</span>`:''}${r.affiliation?`<small>${esc(r.affiliation)}</small>`:''}</div>`).join('')}</div>`
      : '';
    const evidenceLinks=w=>`<div class="workshop-actions">
      ${w.certificateHref?`<a class="btn small" href="${esc(versionedAsset(w.certificateHref))}" target="_blank" rel="noopener noreferrer">Workshop Certificate ↗</a>`:''}
      ${w.handoverPhoto?`<a class="btn small ghost" href="${esc(versionedAsset(w.handoverPhoto))}" target="_blank" rel="noopener noreferrer">Certificate Handover Photo ↗</a>`:''}
      ${w.flyerAsset?`<a class="btn small ghost" href="${esc(versionedAsset(w.flyerAsset))}" target="_blank" rel="noopener noreferrer">Official Event Flyer ↗</a>`:''}
      ${w.handoverGalleryHref||w.certificateGalleryHref||w.flyerGalleryHref?`<a class="workshop-gallery-link" href="${esc(w.handoverGalleryHref||w.certificateGalleryHref||w.flyerGalleryHref)}">Gallery evidence →</a>`:''}
    </div>`;
    const workshopCard=w=>`<article class="card workshop-card" id="${esc(w.id||'')}">
      <div class="workshop-card-topline"><span class="badge">${esc(w.session||w.type||'Workshop')}</span><span>${esc([w.date,w.time].filter(Boolean).join(' · '))}</span></div>
      <h3>${esc(w.title||'')}</h3>
      <p class="workshop-host"><strong>Host:</strong> ${esc(w.host||'')}</p>
      ${resourceList(w)}
      <p class="workshop-description">${esc(w.description||'')}</p>
      ${tags(w.skills||[])}
      ${w.evidenceNote?`<p class="workshop-evidence-note"><span aria-hidden="true">✓</span>${esc(w.evidenceNote)}</p>`:''}
      <div class="workshop-evidence-preview">
        ${w.certificateAsset?`<a href="${esc(versionedAsset(w.certificateHref||w.certificateAsset))}" target="_blank" rel="noopener noreferrer" data-evidence-lightbox="${esc(versionedAsset(w.certificateAsset))}" data-evidence-original="${esc(versionedAsset(w.certificateHref||w.certificateAsset))}" data-evidence-title="${esc(w.title||'Workshop certificate')}" data-evidence-meta="${esc([w.event,w.date].filter(Boolean).join(' · '))}"><img src="${esc(versionedAsset(w.certificateAsset))}" alt="${esc((w.title||'Workshop')+' certificate')}" loading="lazy" decoding="async"><span>Certificate</span></a>`:''}
        ${w.handoverPhoto?`<a href="${esc(versionedAsset(w.handoverPhoto))}" target="_blank" rel="noopener noreferrer" data-evidence-lightbox="${esc(versionedAsset(w.handoverPhoto))}" data-evidence-original="${esc(versionedAsset(w.handoverPhoto))}" data-evidence-title="${esc((w.session||'Workshop')+' certificate handover')}" data-evidence-meta="${esc([w.event,w.date].filter(Boolean).join(' · '))}"><img src="${esc(versionedAsset(w.handoverPhoto))}" alt="${esc((w.session||'Workshop')+' certificate handover photo')}" loading="lazy" decoding="async"><span>Handover</span></a>`:''}
      </div>
      ${evidenceLinks(w)}
    </article>`;
    const seminarCard=w=>`<article class="card seminar-card" id="${esc(w.id||'')}">
      <div class="workshop-card-topline"><span class="badge">${esc(w.type||'Seminar')}</span><span>${esc(w.date||'')}</span></div>
      <h3>${esc(w.title||'')}</h3>
      <p class="workshop-host"><strong>Organized with:</strong> ${esc(w.host||'')}</p>
      ${w.venue?`<p class="workshop-venue"><strong>Venue:</strong> ${esc(w.venue)}</p>`:''}
      <p class="workshop-description">${esc(w.description||'')}</p>
      ${tags(w.skills||[])}
      ${w.evidenceNote?`<p class="workshop-evidence-note"><span aria-hidden="true">✓</span>${esc(w.evidenceNote)}</p>`:''}
      <div class="workshop-evidence-preview seminar-evidence-preview">
        ${w.flyerAsset?`<a href="${esc(versionedAsset(w.flyerAsset))}" target="_blank" rel="noopener noreferrer" data-evidence-lightbox="${esc(versionedAsset(w.flyerAsset))}" data-evidence-original="${esc(versionedAsset(w.flyerAsset))}" data-evidence-title="${esc(w.title||'Event flyer')}" data-evidence-meta="${esc([w.host,w.date].filter(Boolean).join(' · '))}"><img src="${esc(versionedAsset(w.flyerAsset))}" alt="${esc((w.title||'Seminar')+' event flyer')}" loading="lazy" decoding="async"><span>Official flyer</span></a>`:''}
        ${w.certificateAsset?`<a href="${esc(versionedAsset(w.certificateHref||w.certificateAsset))}" target="_blank" rel="noopener noreferrer" data-evidence-lightbox="${esc(versionedAsset(w.certificateAsset))}" data-evidence-original="${esc(versionedAsset(w.certificateHref||w.certificateAsset))}" data-evidence-title="${esc((w.title||'Seminar')+' participation certificate')}" data-evidence-meta="${esc([w.host,w.date].filter(Boolean).join(' · '))}"><img src="${esc(versionedAsset(w.certificateAsset))}" alt="${esc((w.title||'Seminar')+' participation certificate')}" loading="lazy" decoding="async"><span>Certificate</span></a>`:''}
      </div>
      ${evidenceLinks(w)}
    </article>`;
    return `${pageHero('Workshops & Seminars','Evidence-linked professional development, methodological workshops and scientific engagement.')}
      <section class="section workshop-overview-section"><div class="container">
        ${sectionHead('Professional development','ICASDS 2025 Pre-Conference Workshops','Two intensive pre-conference sessions at the University of Dhaka, presented with resource-person details, learning focus and documentary evidence.')}
        <div class="workshop-event-strip">
          <div class="workshop-event-logos">
            ${eventLogo?`<img src="${esc(versionedAsset(eventLogo))}" alt="ICASDS 2025 logo" loading="eager" decoding="async">`:''}
            ${hostLogo?`<img src="${esc(versionedAsset(hostLogo))}" alt="University of Dhaka logo" loading="eager" decoding="async">`:''}
          </div>
          <div><span class="section-kicker">27 December 2025 · University of Dhaka</span><h2>ICASDS 2025 Pre-Conference Workshops</h2><p>Hosted by the Institute of Statistical Research and Training (ISRT; now IASDS), University of Dhaka.</p></div>
          <a class="btn ghost" href="conferences.html#icasds-2025">View ICASDS conference record →</a>
        </div>
        <div class="workshop-grid">${workshops.map(workshopCard).join('')}</div>
      </div></section>
      <section class="section alt seminar-section"><div class="container">
        ${sectionHead('Seminars & scientific discussions','Public-facing scientific engagement','Selected seminars and public discussions are separated from formal training while retaining direct evidence links.')}
        <div class="seminar-grid">${seminars.map(seminarCard).join('')}</div>
      </div></section>
      ${evidenceLightbox()}`;
  }

  function conferences(){
    const groups=D.conferences||[];
    const upcomingSubmissions=D.upcomingConferenceSubmissions||[];
    // Group ICPS 2026 abstracts and decisions in a single upcoming-conference card.
    // Individual abstract IDs retain their original deep links.
    const upcomingConferenceGroups=[...upcomingSubmissions.reduce((map,submission)=>{
      const key=String(submission.event||submission.full||submission.id||'').trim().toLowerCase();
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(submission);
      return map;
    },new Map()).values()];
    const conferencePapers=groups.flatMap(g=>g.papers||g.items||[]);
    const acceptedUpcoming=upcomingSubmissions.filter(p=>/^accepted for oral presentation$/i.test(String(p.decisionStatus||p.status||'').trim()));
    const conferenceEventCount=groups.length+upcomingConferenceGroups.length;
    const conferenceContributionCount=conferencePapers.length+acceptedUpcoming.length;
    const presentedWorks=conferencePapers.filter(p=>(p.role||'').includes('Presenting Author')||p.presentedBy==='Md. Razu Ahmed');
    const conferenceAwards=conferencePapers.filter(p=>(p.role||'').includes('Award')).length;
    const authorLine=s=>esc(s||'').split('Md. Razu Ahmed').join('<strong class="conference-self-author">Md. Razu Ahmed</strong>');
    const conferenceEvidenceItem=ev=>{
      const asset=String(ev.asset||'').trim();
      const href=String(ev.href||'').trim();
      const dual=/certificate/i.test(String(ev.type||''))&&asset&&href&&asset!==href;
      if(dual){
        return `<span class="conference-evidence-link-wrap conference-evidence-unified"><strong>${esc(ev.label||ev.type||'Certificate')}</strong><span class="conference-evidence-versions"><a href="${esc(asset)}" target="_blank" rel="noopener noreferrer">Image ↗</a><a href="${esc(href)}" target="_blank" rel="noopener noreferrer">PDF ↗</a>${ev.galleryHref?`<a class="is-gallery-link" href="${esc(ev.galleryHref)}">Gallery →</a>`:''}</span></span>`;
      }
      const target=href||asset||'#';
      return `<span class="conference-evidence-link-wrap"><a href="${esc(target)}" ${target!=='#'?'target="_blank" rel="noopener noreferrer"':''}>${esc(ev.label||ev.type||'Evidence')} ↗</a></span>`;
    };
    const icasdsWorkshops=(D.workshopsAndSeminars||[]).filter(w=>String(w.id||'').startsWith('icasds-2025-workshop-'));
    return `${pageHero('Conferences','Research dissemination, conference publications, presentations and documentary evidence.')}
    <nav class="academic-jump-nav sectional-jump-nav" data-section-jump-nav aria-label="Conference page sections"><div class="container academic-jump-nav-inner">
      ${upcomingSubmissions.length?`<a href="#conference-upcoming">Upcoming &amp; Decisions</a>`:''}
      <a href="#conference-overview">Completed Conferences</a>
      ${groups.map((g,gi)=>`<a href="#${esc(g.id||'conference-'+gi)}">${esc(g.event||g.full||'Conference '+(gi+1))}</a>`).join('')}
    </div></nav>
      ${upcomingSubmissions.length?`<section class="section conference-upcoming-section" id="conference-upcoming" aria-label="Upcoming conferences and submitted abstracts"><div class="container">
        ${sectionHead('Upcoming & decisions','Upcoming conference abstracts & decisions','Accepted oral abstracts are recorded here before the conference takes place. They are not counted as completed presentations or published proceedings.')}
        <div class="conference-submission-grid">
          ${upcomingConferenceGroups.map((submissions,gi)=>{
            const submission=submissions[0];
            const oralAccepted=submissions.filter(p=>/accepted for oral presentation/i.test(String(p.decisionStatus||p.status||''))).length;
            const waitlisted=submissions.filter(p=>/waitlist|waiting list/i.test(String(p.decisionStatus||p.status||''))).length;
            const statusSummary=[oralAccepted?`${oralAccepted} oral acceptance${oralAccepted===1?'':'s'}`:'',waitlisted?`${waitlisted} waitlisted`:''].filter(Boolean).join(' · ')||'Decisions pending';
            return `<article class="card conference-submission-card" id="conference-upcoming-${esc((submission.event||submission.full||'conference').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''))}">
            <span class="conference-record-number" aria-hidden="true">${String(gi+1).padStart(2,'0')}</span>
            <div class="conference-submission-head">
              <div class="conference-submission-brands" aria-label="Conference and host institution logos">
                ${submission.eventLogo?`<span class="conference-submission-logo-frame conference-submission-logo-event"><img src="${esc(versionedAsset(submission.eventLogo))}" alt="${esc(submission.event||'Conference')} official logo" loading="eager" decoding="async"></span>`:`<span class="conference-submission-mark" aria-hidden="true">${esc(submission.event||'ICPS')}</span>`}
                ${submission.hostLogo?`<span class="conference-submission-logo-frame conference-submission-logo-host"><img src="${esc(versionedAsset(submission.hostLogo))}" alt="Shahjalal University of Science and Technology (SUST) official logo" loading="eager" decoding="async"></span>`:''}
              </div>
              <div class="conference-submission-heading">
                <span class="section-kicker">${esc(submission.event||'Upcoming conference')}</span>
                <h3>${esc(submission.full||'Conference')}</h3>
                <p>${esc(submission.theme||'')}</p>
              </div>
              <span class="conference-submission-status">${submissions.length} ${submissions.length===1?'abstract':'abstracts'} · ${esc(statusSummary)}</span>
            </div>
            <div class="conference-submission-meta">
              <div><span>Dates</span><strong>${esc(submission.date||'')}</strong></div>
              <div><span>Venue</span><strong>${esc(submission.venue||'')}</strong></div>
              <div><span>Organized by</span><strong>${esc(submission.organizer||'')}</strong></div>
              <div><span>Format</span><strong>${esc(submission.format||'')}</strong></div>
            </div>
            <div class="conference-submission-abstracts" aria-label="Research abstracts and decisions">
              <div class="conference-submission-abstracts-heading"><strong>Research abstracts &amp; current decisions</strong><span>${esc(statusSummary)}</span></div>
              ${submissions.map((paper,index)=>`<section class="conference-submission-abstract" id="${esc(paper.id||'upcoming-submission-'+index)}" aria-label="Paper ID ${esc(paper.paperId||String(index+1))}">
                <div class="conference-submission-chips"><span class="paper-id-chip">Paper ID ${esc(paper.paperId||'')}</span><span class="badge">${esc(paper.role||'Co-author')}</span><span class="badge">${esc(paper.decisionStatus||paper.status||'Decision Pending')}</span></div>
                <h4>${esc(paper.title||'Submitted abstract')}</h4>
                <p class="conference-authors">${authorLine(paper.authors)}</p>
                <div class="conference-submission-affiliations">${(paper.affiliations||[]).map(aff=>`<p>${esc(aff)}</p>`).join('')}</div>
                ${(paper.authorEmails||[]).length?`<p class="conference-submission-correspondence"><strong>Author emails:</strong> ${paper.authorEmails.map(author=>`<a href="mailto:${esc(author.email||'')}">${esc(author.name||'Author')}: ${esc(author.email||'')}</a>`).join(' · ')}</p>`:''}
                ${paper.correspondingAuthor?`<p class="conference-submission-correspondence"><strong>Corresponding author:</strong> ${esc(paper.correspondingAuthor)}${paper.correspondingEmail?` · <a href="mailto:${esc(paper.correspondingEmail)}">${esc(paper.correspondingEmail)}</a>`:''}</p>`:''}
                ${paper.submittedDate?`<p class="conference-submission-paper-date"><strong>Submitted:</strong> ${esc(paper.submittedDate)}</p>`:''}
                <p class="conference-submission-paper-note">${esc(paper.note||'Abstract status to be confirmed.')}</p>
                ${paper.presentationHref?`<div class="icps-deck-preview"><div class="icps-deck-head"><div><span class="section-kicker">Presentation deck · Paper ${esc(paper.paperId||'')}</span><h5>Research presentation</h5></div><a class="btn small ghost" href="${esc(paper.presentationHref)}" target="_blank" rel="noopener noreferrer" aria-label="Open full presentation PDF for Paper ${esc(paper.paperId||'')}">Open presentation ↗</a></div><div class="efast-presentation-frame-wrap icps-deck-frame"><object class="efast-presentation-frame" data="${esc(paper.presentationHref)}#page=1&view=FitH" type="application/pdf" aria-label="Presentation preview for Paper ${esc(paper.paperId||'')}"><div class="icps-deck-fallback"><strong>Presentation PDF</strong><p>Open the full deck if your browser does not support embedded PDF viewing.</p><a class="btn small" href="${esc(paper.presentationHref)}" target="_blank" rel="noopener noreferrer">View PDF ↗</a></div></object></div><p class="icps-deck-caption">Prepared presentation deck · Accepted for oral presentation</p></div>`:''}
              </section>`).join('')}
            </div>
            ${submission.flyerAsset?`<section class="conference-submission-flyer" aria-label="Official conference flyer">
              <a class="conference-submission-flyer-preview" href="${esc(versionedAsset(submission.flyerAsset))}" target="_blank" rel="noopener noreferrer" aria-label="Open full official ICPS 2026 conference flyer">
                <img src="${esc(versionedAsset(submission.flyerAsset))}" alt="Official ICPS 2026 conference flyer showing conference dates, venue, submission schedule, and research themes" loading="lazy" decoding="async">
              </a>
              <div class="conference-submission-flyer-info">
                <span class="section-kicker">Official conference document</span>
                <h4>${esc(submission.flyerLabel||'Conference flyer')}</h4>
                <p>Conference dates, venue, important deadlines and thematic areas from the organizing committee. This flyer is conference information, not evidence of abstract acceptance.</p>
                <a class="btn small ghost" href="${esc(versionedAsset(submission.flyerAsset))}" target="_blank" rel="noopener noreferrer">View full flyer ↗</a>
              </div>
            </section>`:''}
            <div class="conference-submission-footer">
              <span><strong>Portfolio status updated:</strong> ${esc(submission.statusUpdated||'Not specified')}</span>
              ${submission.officialUrl?`<a class="btn small" href="${esc(submission.officialUrl)}" target="_blank" rel="noopener noreferrer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="vertical-align:-3px"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg> Official conference website ↗</a>`:''}
            </div>
          </article>`}).join('')}
        </div>
      </div></section>`:''}
      <section class="section conference-profile-section" id="conference-overview"><div class="container">
        ${sectionHead('Conference portfolio','Research dissemination & scholarly communication','Conference activity is organized by event, authorship role and source evidence so each contribution remains easy to verify and explore.')}
        <div class="conference-profile-stats" aria-label="Conference portfolio summary">
          <article><strong>${conferenceEventCount}</strong><span>Conference events</span><small>${groups.length} completed · ${upcomingConferenceGroups.length} upcoming</small></article>
          <article><strong>${conferenceContributionCount}</strong><span>Contributions</span><small>${conferencePapers.length} prior · ${acceptedUpcoming.length} accepted abstracts</small></article>
          <article><strong>${presentedWorks.length}</strong><span>Presented works</span><small>Completed · presenting author</small></article>
          <article><strong>${conferenceAwards}</strong><span>Conference award</span><small>JSR poster recognition</small></article>
        </div>
        <div class="conference-groups conference-groups-professional">
          ${groups.map((g,gi)=>`<article class="card conference-group-card ${['efast-2026','icrast-2025','icasds-2025'].includes(g.id)?'conference-group-featured':''}" id="${esc(g.id||'conference-'+gi)}"><span class="conference-record-number" aria-hidden="true">${String(upcomingConferenceGroups.length+gi+1).padStart(2,'0')}</span>
            <div class="conference-group-head">
              <div class="conference-group-identity">${g.eventLogo?`<img class="conference-event-logo" src="${esc(versionedAsset(g.eventLogo))}" alt="${esc(g.event||'Conference')} logo" loading="eager" decoding="async">${g.hostLogo?`<img class="conference-brand-logo-exact" src="${esc(versionedAsset(g.hostLogo))}" alt="${esc(g.organizer||g.host||'Host institution')} logo" loading="eager" decoding="async">`:''}${g.partnerLogo?`<img class="conference-brand-logo-exact" src="${esc(versionedAsset(g.partnerLogo))}" alt="Partner institution logo" loading="eager" decoding="async">`:''}`:g.id==='icrast-2025'?'<img class="conference-event-logo" src="assets/academic/conferences/icrast-2025-faculty-science-logo-original.jpeg?v=20260919-icrast-logo25" alt="Faculty of Science, University of Rajshahi logo" loading="eager" decoding="async">':`<span class="conference-event-monogram" aria-hidden="true">${esc((g.event||'CONF').replace(/\s+\d{4}$/,''))}</span>`}<div><div class="section-kicker">${esc(g.event||'Conference')}</div><h3>${esc(g.full||g.event||'')}</h3>${g.theme?`<p class="conference-group-theme">${esc(g.theme)}</p>`:''}</div></div>
              <div class="conference-group-actions">
                ${g.url?`<a class="btn small" href="${esc(g.url)}" target="_blank" rel="noopener noreferrer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="vertical-align:-3px"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg> Official conference website ↗</a>`:''}
                ${g.flyerUrl?`<a class="btn small ghost" href="${esc(g.flyerUrl)}" target="_blank" rel="noopener noreferrer">Official flyer / CFP ↗</a>`:''}
                ${g.handoverPhoto?`<a class="btn small ghost" href="${esc(g.handoverPhoto)}" target="_blank" rel="noopener noreferrer">${esc(g.handoverPhotoLabel||'Conference Photo')} ↗</a>`:''}
                ${g.proceedingsEbookUrl?`<a class="btn small ghost conference-drive-link" href="${esc(g.proceedingsEbookUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(g.proceedingsEbookLabel||'Conference proceedings e-book')} on Google Drive"><svg class="conference-drive-logo" viewBox="0 0 192 192" fill="none" aria-hidden="true" focusable="false"><mask id="efast-gdrive26-mask" width="168" height="154" x="12" y="18" maskUnits="userSpaceOnUse" style="mask-type:alpha"><path fill="#b43333" d="M63.09 37c14.626-25.333 51.193-25.334 65.819 0l45.033 78c14.626 25.334-3.657 57.001-32.91 57.001H50.967c-29.253 0-47.536-31.667-32.91-57.001z"/></mask><g mask="url(#efast-gdrive26-mask)"><path fill="url(#efast-gdrive26-yellow)" d="M206.905 172.02h-91.888l-19.015-32.934 45.944-79.578z"/><path fill="url(#efast-gdrive26-blue)" d="M-14.919 172.006 50.04 59.494v.002L31.032 92.422h38.02L115 172.004l-129.918.001z"/><path fill="url(#efast-gdrive26-green)" d="M96.007-20.085 141.954 59.5l-19.011 32.928H31.048z"/></g><defs><linearGradient id="efast-gdrive26-yellow" x1="193.6" x2="103.09" y1="165.6" y2="111.21" gradientUnits="userSpaceOnUse"><stop offset=".09" stop-color="#ffe921"/><stop offset="1" stop-color="#fec700"/></linearGradient><linearGradient id="efast-gdrive26-blue" x1="114.4" x2="15.53" y1="181.61" y2="121.8" gradientUnits="userSpaceOnUse"><stop offset=".15" stop-color="#a9a8ff"/><stop offset=".33" stop-color="#6d97ff"/><stop offset=".48" stop-color="#3186ff"/></linearGradient><linearGradient id="efast-gdrive26-green" x1="128.88" x2="28.7" y1="37.88" y2="84.64" gradientUnits="userSpaceOnUse"><stop offset=".55" stop-color="#0ebc5f"/><stop offset=".85" stop-color="#78c9ff"/></linearGradient></defs></svg><span>${esc(g.proceedingsEbookLabel||'Conference Proceedings E-Book')}</span><span aria-hidden="true">↗</span></a>`:''}
              </div>
            </div>
            <div class="conference-group-meta conference-group-meta-rich">
              <span><strong>Host</strong>${esc(g.organizer||g.host||'')}</span>
              <span><strong>Date</strong>${esc(g.date||'')}</span>
              ${g.venue?`<span><strong>Venue</strong>${esc(g.venue)}</span>`:''}
              <span><strong>Record</strong>${esc(g.meta||'')}</span>
            </div>
            <div class="conference-paper-list">
              ${(g.papers||g.items||[]).map(p=>`<article class="conference-paper-item ${['440','341','108'].includes(String(p.paperId||''))?'is-presented-paper':''}">
                <div class="conference-paper-meta">
                  ${p.paperId?`<span class="paper-id-chip">Paper ID ${esc(p.paperId)}</span>`:''}
                  ${p.presentation?`<span class="badge">${esc(p.presentation)}</span>`:''}
                  ${p.role?`<span class="badge">${esc(p.role)}</span>`:''}
                  ${p.page?`<span class="badge">${esc(p.page)}</span>`:''}
                </div>
                <h4>${esc(p.title||'')}</h4>
                <p class="conference-authors">${authorLine(p.authors)}</p>
                ${p.presentedBy?`<p class="conference-presented-by"><strong>Presented by:</strong> ${esc(p.presentedBy)}</p>`:''}
                ${(p.evidence||[]).length?`<div class="conference-paper-evidence-links">${p.evidence.map(conferenceEvidenceItem).join('')}${p.evidence.filter(ev=>ev.galleryHref&&!(/certificate/i.test(String(ev.type||''))&&ev.asset&&ev.href&&ev.asset!==ev.href)).map(ev=>`<a class="is-gallery-link" href="${esc(ev.galleryHref)}">Gallery evidence →</a>`).join('')}${p.evidence.filter(ev=>ev.officialHref).map(ev=>`<a class="is-official-link" href="${esc(ev.officialHref)}" target="_blank" rel="noopener noreferrer">Official source ↗</a>`).join('')}</div>`:''}
                ${p.citation&&p.citationIEEE?`<details class="citation-details conference-list-citation"><summary>APA & IEEE citation</summary>${dualAcademicCitation(p.citation,p.citationIEEE)}</details>`:''}
                ${p.relatedOutputId?conferenceJournalProgression(p.relatedOutputId):''}
              </article>`).join('')}
            </div>
            ${g.id==='efast-2026'?`<section class='efast-presentation-showcase' aria-label='EFAST 2026 presentation highlights'>
              <div class='efast-presentation-showcase-head'>
                <div><div class='section-kicker'>Presentation decks</div><h4>EFAST 2026 Research Presentations</h4><p>All four uploaded presentation decks are connected below. Paper 108 is highlighted as Md. Razu Ahmed’s oral presentation.</p></div>
                <span class='paper-id-chip'>4 presentation decks</span>
              </div>
              <div class='efast-presentation-grid'>
                <article class='efast-presentation-card is-featured'>
                  <div class='efast-presentation-card-head'><div><span class='paper-id-chip'>Paper ID 108</span><span class='badge'>Oral Presentation</span><span class='badge'>Presenting Author</span></div><strong>Featured presentation</strong></div>
                  <div class='efast-presentation-frame-wrap'><object class='efast-presentation-frame' data='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-108-presentation.pdf#page=1&view=FitH' type='application/pdf' aria-label='Preview of EFAST 2026 Paper 108 presentation'><a href='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-108-presentation.pdf' target='_blank' rel='noopener noreferrer'>Open Paper 108 presentation PDF ↗</a></object></div>
                  <div class='efast-presentation-card-body'><h5>Automated Five-Stage Diabetic Retinopathy Grading Using a Leak-Safe and Explainable Deep-Handcrafted Fusion Framework</h5><p><strong>Md. Razu Ahmed</strong>, Jannatul Mauya, Md. Shamim Reza · p. 173</p><div class='efast-presentation-actions'><a class='btn small' href='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-108-presentation.pdf' target='_blank' rel='noopener noreferrer'>Open Presentation ↗</a><a class='btn small ghost' href='assets/academic/conferences/efast-2026/proceedings/efast-2026-paper-108-proceedings.pdf' target='_blank' rel='noopener noreferrer'>Proceedings ↗</a><a class='btn small ghost' href='assets/academic/conferences/efast-2026-paper-108-oral-presentation-certificate.pdf' target='_blank' rel='noopener noreferrer'>Certificate PDF ↗</a></div></div>
                </article>
                <article class='efast-presentation-card'>
                  <div class='efast-presentation-card-head'><div><span class='paper-id-chip'>Paper ID 107</span><span class='badge'>Co-author</span></div><strong>Presentation deck</strong></div>
                  <div class='efast-presentation-frame-wrap'><object class='efast-presentation-frame' data='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-107-presentation.pdf#page=1&view=FitH' type='application/pdf' aria-label='Preview of EFAST 2026 Paper 107 presentation'><a href='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-107-presentation.pdf' target='_blank' rel='noopener noreferrer'>Open Paper 107 presentation PDF ↗</a></object></div>
                  <div class='efast-presentation-card-body'><h5>A Multi-Scale Attention-Based Dense Residual Network for Sugarcane Leaf Disease Detection Using BSRI Data</h5><p>Jannatul Mauya, <strong>Md. Razu Ahmed</strong>, Sabba Ruhi, Md. Shamim Reza · p. 172</p><div class='efast-presentation-actions'><a class='btn small' href='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-107-presentation.pdf' target='_blank' rel='noopener noreferrer'>Open Presentation ↗</a><a class='btn small ghost' href='assets/academic/conferences/efast-2026/proceedings/efast-2026-paper-107-proceedings.pdf' target='_blank' rel='noopener noreferrer'>Proceedings ↗</a></div></div>
                </article>
                <article class='efast-presentation-card'>
                  <div class='efast-presentation-card-head'><div><span class='paper-id-chip'>Paper ID 115</span><span class='badge'>Co-author</span></div><strong>Presentation deck</strong></div>
                  <div class='efast-presentation-frame-wrap'><object class='efast-presentation-frame' data='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-115-presentation.pdf#page=1&view=FitH' type='application/pdf' aria-label='Preview of EFAST 2026 Paper 115 presentation'><a href='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-115-presentation.pdf' target='_blank' rel='noopener noreferrer'>Open Paper 115 presentation PDF ↗</a></object></div>
                  <div class='efast-presentation-card-body'><h5>Comparative Analysis of Missing Value Imputation Methods with a Hybrid Approach for HCV Prediction Using Machine Learning</h5><p>Farzana Mehedi Moly, <strong>Md. Razu Ahmed</strong>, Jannatul Mauya, Md. Shamim Reza · p. 174</p><div class='efast-presentation-actions'><a class='btn small' href='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-115-presentation.pdf' target='_blank' rel='noopener noreferrer'>Open Presentation ↗</a><a class='btn small ghost' href='assets/academic/conferences/efast-2026/proceedings/efast-2026-paper-115-proceedings.pdf' target='_blank' rel='noopener noreferrer'>Proceedings ↗</a></div></div>
                </article>
                <article class='efast-presentation-card'>
                  <div class='efast-presentation-card-head'><div><span class='paper-id-chip'>Paper ID 238</span><span class='badge'>Co-author</span></div><strong>Presentation deck</strong></div>
                  <div class='efast-presentation-frame-wrap'><object class='efast-presentation-frame' data='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-238-presentation.pdf#page=1&view=FitH' type='application/pdf' aria-label='Preview of EFAST 2026 Paper 238 presentation'><a href='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-238-presentation.pdf' target='_blank' rel='noopener noreferrer'>Open Paper 238 presentation PDF ↗</a></object></div>
                  <div class='efast-presentation-card-body'><h5>Socioeconomic Determinants of Cesarean Section Delivery in Bangladesh: A Survey-Weighted Statistical and Explainable Machine Learning Analysis</h5><p>Md. Obaidul Islam, <strong>Md. Razu Ahmed</strong>, Sabba Ruhi · p. 298</p><div class='efast-presentation-actions'><a class='btn small' href='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-238-presentation.pdf' target='_blank' rel='noopener noreferrer'>Open Presentation ↗</a><a class='btn small ghost' href='assets/academic/conferences/efast-2026/proceedings/efast-2026-paper-238-proceedings.pdf' target='_blank' rel='noopener noreferrer'>Proceedings ↗</a></div></div>
                </article>
              </div>
            </section>
            <section class='conference-source-hub efast-source-hub' aria-label='EFAST 2026 source documents'>
              <div class='conference-source-hub-head'>
                <div><div class='section-kicker'>Source documents</div><h4>EFAST 2026 evidence library</h4><p>The official flyer, proceedings cover, four paper-specific proceedings records, four presentation decks, the Paper 108 oral-presentation certificate, and the certificate-handover group photograph are connected here.</p></div>
                <span class='paper-id-chip'>4 papers · 12 source records</span>
              </div>
              <div class='conference-source-grid'>
                <article class='conference-source-card source-visual source-brochure'><a href='assets/academic/conferences/efast-2026/media/efast-2026-flyer.jpeg' target='_blank' rel='noopener noreferrer'><span class='conference-source-preview'><img src='assets/academic/conferences/efast-2026/media/efast-2026-flyer.jpeg' alt='EFAST 2026 conference flyer' loading='lazy' decoding='async'></span><span class='conference-source-copy'><small>Conference document</small><strong>EFAST 2026 Flyer</strong><span>PUST · UniMAP · 27–28 June 2026</span></span></a></article>
                <article class='conference-source-card source-visual source-certificate is-verified-document conference-source-paired'>${verifiedCornerRibbon()}<div class='conference-source-unified'><a class='conference-source-preview' href='assets/academic/conferences/efast-2026-paper-108-oral-presentation-certificate.jpg' target='_blank' rel='noopener noreferrer' aria-label='Open EFAST 2026 Paper 108 certificate image'><img src='assets/academic/conferences/efast-2026-paper-108-oral-presentation-certificate.jpg' alt='EFAST 2026 Paper 108 oral presentation certificate' loading='lazy' decoding='async'></a><span class='conference-source-copy'><small>Certificate · Paper 108</small><strong>Oral Presentation Certificate</strong><span>One verified record · image preview + original PDF</span><span class='conference-version-actions'><a href='assets/academic/conferences/efast-2026-paper-108-oral-presentation-certificate.jpg' target='_blank' rel='noopener noreferrer'>View image ↗</a><a href='assets/academic/conferences/efast-2026-paper-108-oral-presentation-certificate.pdf' target='_blank' rel='noopener noreferrer'>Open PDF ↗</a></span></span></div></article>
                <article class='conference-source-card source-visual source-photo is-verified-document'><a href='assets/academic/conferences/efast-2026/media/efast-2026-certificate-handover-group-photo.jpg' target='_blank' rel='noopener noreferrer'><span class='conference-source-preview'><img src='assets/academic/conferences/efast-2026/media/efast-2026-certificate-handover-group-photo.jpg' alt='EFAST 2026 certificate handover group photograph' loading='lazy' decoding='async'></span><span class='conference-source-copy'><small>Conference photograph</small><strong>Certificate Handover Group Photograph</strong><span>EFAST 2026 · PUST</span></span></a></article>
                <article class='conference-source-card source-pdf'><a href='assets/academic/conferences/efast-2026/media/efast-2026-cover.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-pdfmark'>PDF</span><span class='conference-source-copy'><small>Proceedings document</small><strong>EFAST 2026 Cover</strong><span>Conference proceedings · ISBN 978-984-37-0635-5</span></span></a></article>
                <article class='conference-source-card source-pdf'><a href='assets/academic/conferences/efast-2026/proceedings/efast-2026-paper-108-proceedings.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-pdfmark'>PDF</span><span class='conference-source-copy'><small>Proceedings · Paper 108</small><strong>Conference Proceedings</strong><span>Paper ID 108 · p. 173</span></span></a></article>
                <article class='conference-source-card source-pdf'><a href='assets/academic/conferences/efast-2026/proceedings/efast-2026-paper-107-proceedings.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-pdfmark'>PDF</span><span class='conference-source-copy'><small>Proceedings · Paper 107</small><strong>Conference Proceedings</strong><span>Paper ID 107 · p. 172</span></span></a></article>
                <article class='conference-source-card source-pdf'><a href='assets/academic/conferences/efast-2026/proceedings/efast-2026-paper-115-proceedings.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-pdfmark'>PDF</span><span class='conference-source-copy'><small>Proceedings · Paper 115</small><strong>Conference Proceedings</strong><span>Paper ID 115 · p. 174</span></span></a></article>
                <article class='conference-source-card source-pdf'><a href='assets/academic/conferences/efast-2026/proceedings/efast-2026-paper-238-proceedings.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-pdfmark'>PDF</span><span class='conference-source-copy'><small>Proceedings · Paper 238</small><strong>Conference Proceedings</strong><span>Paper ID 238 · p. 298</span></span></a></article>
                <article class='conference-source-card source-pdf'><a href='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-108-presentation.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-pdfmark'>PDF</span><span class='conference-source-copy'><small>Presentation · Paper 108</small><strong>Presentation Deck</strong><span>Oral presentation · Presenting Author</span></span></a></article>
                <article class='conference-source-card source-pdf'><a href='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-107-presentation.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-pdfmark'>PDF</span><span class='conference-source-copy'><small>Presentation · Paper 107</small><strong>Presentation Deck</strong><span>Sugarcane leaf disease study</span></span></a></article>
                <article class='conference-source-card source-pdf'><a href='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-115-presentation.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-pdfmark'>PDF</span><span class='conference-source-copy'><small>Presentation · Paper 115</small><strong>Presentation Deck</strong><span>HCV missing-data study</span></span></a></article>
                <article class='conference-source-card source-pdf'><a href='assets/academic/conferences/efast-2026/presentations/efast-2026-paper-238-presentation.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-pdfmark'>PDF</span><span class='conference-source-copy'><small>Presentation · Paper 238</small><strong>Presentation Deck</strong><span>Cesarean-delivery determinants study</span></span></a></article>
              </div>
            </section>`:''}
            ${g.id==='icasds-2025'&&icasdsWorkshops.length?`<section class="conference-workshop-links" aria-label="ICASDS 2025 associated pre-conference workshops">
              <div><div class="section-kicker">Associated professional development</div><h4>Pre-Conference Workshops · 27 December 2025</h4><p>Full workshop details, resource persons, learning topics and certificate-handover evidence are available in the dedicated Workshops & Seminars section.</p></div>
              <div class="conference-workshop-link-grid">${icasdsWorkshops.map(w=>`<a href="workshops.html#${esc(w.id||'')}"><span>${esc(w.session||'Workshop')}</span><strong>${esc(w.title||'')}</strong><small>Open workshop record →</small></a>`).join('')}</div>
            </section>`:''}
            ${g.id==='icasds-2025'?`<section class='conference-source-hub' aria-label='ICASDS 2025 source documents'>
              <div class='conference-source-hub-head'>
                <div><div class='section-kicker'>Source documents</div><h4>ICASDS 2025 evidence library</h4><p>The official flyer, both paper-specific proceedings records, both conference posters, the Paper 341 presentation and JSR award certificates, and the Paper 341 poster-presentation photograph are linked directly here.</p></div>
                <span class='paper-id-chip'>2 papers · 8 source records</span>
              </div>
              <section class='icasds-poster-showcase' aria-label='ICASDS 2025 poster highlights'>
                <div class='icasds-poster-showcase-head'>
                  <div><div class='section-kicker'>Poster highlights</div><h4>ICASDS 2025 Conference Posters</h4><p>Both conference posters are previewed directly from the uploaded PDF files. Open either poster for the full-resolution document.</p></div>
                  <span class='paper-id-chip'>2 poster contributions</span>
                </div>
                <div class='icasds-poster-grid'>
                  <article class='icasds-poster-card is-featured'>
                    <div class='icasds-poster-card-head'><div><span class='paper-id-chip'>Paper ID 341</span><span class='badge'>Poster Presentation</span><span class='badge'>Presenting Author</span><span class='badge'>JSR Award</span></div><strong>Featured poster</strong></div>
                    <div class='icasds-poster-frame-wrap'><object class='icasds-poster-frame' data='assets/academic/conferences/icasds-2025/documents/icasds-2025-poster-341.pdf#page=1&view=FitH' type='application/pdf' aria-label='Preview of ICASDS 2025 Paper 341 poster'><a href='assets/academic/conferences/icasds-2025/documents/icasds-2025-poster-341.pdf' target='_blank' rel='noopener noreferrer'>Open Paper 341 poster PDF ↗</a></object></div>
                    <div class='icasds-poster-card-body'><h5>A Deep Learning and Handcrafted Feature Fusion Framework for Automated Diabetic Retinopathy Grading from Retinal Fundus Images</h5><p><strong>Md. Razu Ahmed</strong>, Md. Shamim Reza · p. 200</p><div class='icasds-poster-actions'><a class='btn small' href='assets/academic/conferences/icasds-2025/documents/icasds-2025-poster-341.pdf' target='_blank' rel='noopener noreferrer'>Open Poster PDF ↗</a><a class='btn small ghost' href='assets/academic/conferences/icasds-2025/documents/icasds-2025-paper-341-proceedings.pdf' target='_blank' rel='noopener noreferrer'>Proceedings ↗</a><a class='btn small ghost' href='assets/academic/conferences/icasds-2025-poster-presentation-certificate.pdf' target='_blank' rel='noopener noreferrer'>Certificate ↗</a><a class='btn small ghost' href='assets/recognition/jsr-award-icasds-2025.pdf' target='_blank' rel='noopener noreferrer'>JSR Award ↗</a><a class='btn small ghost' href='assets/academic/conferences/icasds-2025/media/icasds-2025-paper-341-poster-presentation-photo.jpg' target='_blank' rel='noopener noreferrer'>Presentation Photo ↗</a></div></div>
                  </article>
                  <article class='icasds-poster-card'>
                    <div class='icasds-poster-card-head'><div><span class='paper-id-chip'>Paper ID 315</span><span class='badge'>Poster</span><span class='badge'>Co-author</span></div><strong>Co-authored poster</strong></div>
                    <div class='icasds-poster-frame-wrap'><object class='icasds-poster-frame' data='assets/academic/conferences/icasds-2025/documents/icasds-2025-poster-315.pdf#page=1&view=FitH' type='application/pdf' aria-label='Preview of ICASDS 2025 Paper 315 poster'><a href='assets/academic/conferences/icasds-2025/documents/icasds-2025-poster-315.pdf' target='_blank' rel='noopener noreferrer'>Open Paper 315 poster PDF ↗</a></object></div>
                    <div class='icasds-poster-card-body'><h5>Predisposing Factor Identification and Multi-Class Grading of Diabetes Mellitus Using Machine Learning</h5><p>Mimosa Saha, <strong>Md. Razu Ahmed</strong>, Md. Shamim Reza · p. 199</p><div class='icasds-poster-actions'><a class='btn small' href='assets/academic/conferences/icasds-2025/documents/icasds-2025-poster-315.pdf' target='_blank' rel='noopener noreferrer'>Open Poster PDF ↗</a><a class='btn small ghost' href='assets/academic/conferences/icasds-2025/documents/icasds-2025-paper-315-proceedings.pdf' target='_blank' rel='noopener noreferrer'>Proceedings ↗</a></div></div>
                  </article>
                </div>
              </section>
              <div class='conference-source-grid'>
                <article class='conference-source-card source-visual source-brochure'>
                  <a href='assets/academic/conferences/icasds-2025/documents/icasds-2025-flyer.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-preview'><img src='assets/academic/conferences/icasds-2025/media/icasds-2025-flyer.jpg' alt='ICASDS 2025 official conference flyer' loading='lazy' decoding='async'></span><span class='conference-source-copy'><small>Conference document</small><strong>ICASDS 2025 Official Flyer</strong><span>University of Dhaka · 28–29 December 2025</span></span></a>
                </article>
                <article class='conference-source-card source-visual source-certificate is-verified-document'>
                  ${verifiedCornerRibbon()}
                  <a href='assets/academic/conferences/icasds-2025-poster-presentation-certificate.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-preview'><img src='assets/gallery/icasds-2025-poster-presentation-certificate.webp' alt='ICASDS 2025 Paper 341 poster presentation certificate' loading='lazy' decoding='async'></span><span class='conference-source-copy'><small>Certificate · Paper 341</small><strong>Poster Presentation Certificate</strong><span>Md. Razu Ahmed · Presenting Author</span></span></a>
                </article>
                <article class='conference-source-card source-visual source-photo is-verified-document'>
                  <a href='assets/academic/conferences/icasds-2025/media/icasds-2025-paper-341-poster-presentation-photo.jpg' target='_blank' rel='noopener noreferrer'><span class='conference-source-preview'><img src='assets/academic/conferences/icasds-2025/media/icasds-2025-paper-341-poster-presentation-photo.jpg' alt='Md. Razu Ahmed standing with the ICASDS 2025 Paper 341 poster' loading='lazy' decoding='async'></span><span class='conference-source-copy'><small>Presentation photograph · Paper 341</small><strong>With the Conference Poster</strong><span>Md. Razu Ahmed · ICASDS 2025</span></span></a>
                </article>
                <article class='conference-source-card source-visual source-certificate is-verified-document'>
                  ${verifiedCornerRibbon()}
                  <a href='assets/recognition/jsr-award-icasds-2025.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-preview'><img src='assets/gallery/icasds-2025-jsr-poster-award-certificate.webp' alt='ICASDS 2025 JSR poster competition award certificate' loading='lazy' decoding='async'></span><span class='conference-source-copy'><small>Award certificate · Paper 341</small><strong>JSR Poster Competition Award</strong><span>Paper ID 341 · Certificate ID ICASDS-253411</span></span></a>
                </article>
                <article class='conference-source-card source-pdf'>
                  <a href='assets/academic/conferences/icasds-2025/documents/icasds-2025-paper-341-proceedings.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-pdfmark'>PDF</span><span class='conference-source-copy'><small>Proceedings · Paper 341</small><strong>Programme & Abstract Book</strong><span>Paper ID 341 · p. 200</span></span></a>
                </article>
                <article class='conference-source-card source-pdf'>
                  <a href='assets/academic/conferences/icasds-2025/documents/icasds-2025-poster-341.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-pdfmark'>PDF</span><span class='conference-source-copy'><small>Poster · Paper 341</small><strong>Conference Poster</strong><span>Diabetic-retinopathy grading study</span></span></a>
                </article>
                <article class='conference-source-card source-pdf'>
                  <a href='assets/academic/conferences/icasds-2025/documents/icasds-2025-paper-315-proceedings.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-pdfmark'>PDF</span><span class='conference-source-copy'><small>Proceedings · Paper 315</small><strong>Programme & Abstract Book</strong><span>Paper ID 315 · p. 199</span></span></a>
                </article>
                <article class='conference-source-card source-pdf'>
                  <a href='assets/academic/conferences/icasds-2025/documents/icasds-2025-poster-315.pdf' target='_blank' rel='noopener noreferrer'><span class='conference-source-pdfmark'>PDF</span><span class='conference-source-copy'><small>Poster · Paper 315</small><strong>Conference Poster</strong><span>Diabetes-mellitus grading study</span></span></a>
                </article>
              </div>
              <div class='conference-source-actions'><a class='btn small ghost' href='gallery.html#jsr-award-icasds-2025-evidence'>View JSR awardees-list evidence →</a></div>
            </section>`:''}
                        ${g.id==='icrast-2025'?`<section class='icrast-presentation-showcase' aria-label='ICRAST 2025 presentation highlights'>
              <div class='icrast-presentation-showcase-head'>
                <div><div class='section-kicker'>Presentation highlight</div><h4>ICRAST 2025 Research Presentation</h4><p>Paper 440 is previewed directly from the original presentation PDF and connected to its subsequent published IJSS journal article. Its proceedings and certificate remain distinct from the co-authored Paper 461 contribution.</p></div>
                <span class='paper-id-chip'>2 conference contributions</span>
              </div>
              <div class='icrast-presentation-grid'>
                <article class='icrast-presentation-card is-featured'>
                  <div class='icrast-presentation-card-head'><div><span class='paper-id-chip'>Paper ID 440</span><span class='badge'>Oral Presentation</span><span class='badge'>Presenting Author</span></div><strong>Featured presentation</strong></div>
                  <div class='icrast-presentation-frame-wrap'><object class='icrast-presentation-frame' data='assets/academic/conferences/icrast-2025-documents/icrast-2025-paper-440-presentation.pdf#page=1&view=FitH' type='application/pdf' aria-label='Preview of ICRAST 2025 Paper 440 presentation'><a href='assets/academic/conferences/icrast-2025-documents/icrast-2025-paper-440-presentation.pdf' target='_blank' rel='noopener noreferrer'>Open Paper 440 presentation PDF ↗</a></object></div>
                  <div class='icrast-presentation-card-body'><h5>Measuring Attitudes toward AI’s Impact on the Job Market in Bangladesh: A Study at Pabna University of Science and Technology</h5><p><strong>Md. Razu Ahmed</strong>, Md. Abdur Rakib, Abu Bakar Shiddik, Md. Shamim Reza · p. 120</p><div class='icrast-presentation-actions'><a class='btn small' href='assets/academic/conferences/icrast-2025-documents/icrast-2025-paper-440-presentation.pdf' target='_blank' rel='noopener noreferrer'>Open Presentation ↗</a><a class='btn small ghost' href='assets/academic/conferences/icrast-2025-documents/icrast-2025-paper-440-proceedings.pdf' target='_blank' rel='noopener noreferrer'>Proceedings ↗</a><a class='btn small ghost' href='assets/academic/conferences/icrast-2025/icrast-2025-paper-440-certificate.pdf' target='_blank' rel='noopener noreferrer'>Certificate ↗</a><a class='btn small ghost' href='assets/academic/conferences/icrast-2025/icrast-2025-paper-440-certificate-handover.jpg' target='_blank' rel='noopener noreferrer'>Handover Photo ↗</a></div>${conferenceJournalProgression('ai-employment',true)}</div>
                </article>
                <article class='icrast-presentation-card'>
                  <div class='icrast-presentation-card-head'><div><span class='paper-id-chip'>Paper ID 461</span><span class='badge'>Oral Presentation</span><span class='badge'>Co-author</span></div><strong>Co-authored contribution</strong></div>
                  <div class='icrast-presentation-frame-wrap'><object class='icrast-presentation-frame' data='assets/academic/conferences/icrast-2025-documents/icrast-2025-paper-461-proceedings.pdf#page=1&view=FitH' type='application/pdf' aria-label='Preview of ICRAST 2025 Paper 461 proceedings'><a href='assets/academic/conferences/icrast-2025-documents/icrast-2025-paper-461-proceedings.pdf' target='_blank' rel='noopener noreferrer'>Open Paper 461 proceedings PDF ↗</a></object></div>
                  <div class='icrast-presentation-card-body'><h5>Facial Emotion Recognition with Dimensionality Reduction: A Comparative Study of PCA, FA, and Combined PCA–FA with a CNN Baseline</h5><p>Md. Abdur Rakib, <strong>Md. Razu Ahmed</strong>, Abu Bakar Shiddik, Md. Shamim Reza · p. 126 · Presented by Md. Abdur Rakib</p><div class='icrast-presentation-actions'><a class='btn small' href='assets/academic/conferences/icrast-2025-documents/icrast-2025-paper-461-proceedings.pdf' target='_blank' rel='noopener noreferrer'>Open Proceedings ↗</a><a class='btn small ghost' href='assets/academic/conferences/icrast-2025-brochure.jpg' target='_blank' rel='noopener noreferrer'>Conference Brochure ↗</a></div></div>
                </article>
              </div>
            </section>`:''}
${g.id==='icrast-2025'?`<section class="conference-source-hub" aria-label="ICRAST 2025 source documents">
              <div class="conference-source-hub-head">
                <div><div class="section-kicker">Source documents</div><h4>ICRAST 2025 evidence library</h4><p>Paper 440 and Paper 461 remain separate verified records. The Paper 440 presentation deck is previewed above, while the certificate, certificate-handover photograph, brochure and paper-specific proceedings files are linked below.</p></div>
                <span class="paper-id-chip">2 papers · 6 source records</span>
              </div>
              <div class="conference-source-grid">
                <article class="conference-source-card source-visual source-certificate is-verified-document">
                  ${verifiedCornerRibbon()}
                  <a href="assets/academic/conferences/icrast-2025/icrast-2025-paper-440-certificate.pdf" target="_blank" rel="noopener noreferrer" aria-label="Open verified ICRAST 2025 Paper 440 certificate PDF"><span class="conference-source-preview"><img src="assets/academic/conferences/icrast-2025/icrast-2025-paper-440-certificate.png" alt="ICRAST 2025 Paper 440 certificate" loading="lazy" decoding="async"></span><span class="conference-source-copy"><small>Certificate · Paper 440</small><strong>Certificate of Achievement</strong><span>Md. Razu Ahmed · Presenting Author</span></span></a>
                </article>
                <article class="conference-source-card source-visual source-photo is-verified-document">
                  <a href="assets/academic/conferences/icrast-2025/icrast-2025-paper-440-certificate-handover.jpg" target="_blank" rel="noopener noreferrer"><span class="conference-source-preview"><img src="assets/academic/conferences/icrast-2025/icrast-2025-paper-440-certificate-handover.jpg" alt="ICRAST 2025 Paper 440 certificate handover photograph" loading="lazy" decoding="async"></span><span class="conference-source-copy"><small>Conference photograph · Paper 440</small><strong>Certificate Handover</strong><span>ICRAST 2025 · University of Rajshahi</span></span></a>
                </article>
                <article class="conference-source-card source-pdf">
                  <a href="assets/academic/conferences/icrast-2025-documents/icrast-2025-paper-440-proceedings.pdf" target="_blank" rel="noopener noreferrer"><span class="conference-source-pdfmark">PDF</span><span class="conference-source-copy"><small>Proceedings · Paper 440</small><strong>Book of Abstracts</strong><span>Paper ID 440 · p. 120</span></span></a>
                </article>
                <article class="conference-source-card source-pdf">
                  <a href="assets/academic/conferences/icrast-2025-documents/icrast-2025-paper-461-proceedings.pdf" target="_blank" rel="noopener noreferrer"><span class="conference-source-pdfmark">PDF</span><span class="conference-source-copy"><small>Proceedings · Paper 461</small><strong>Book of Abstracts</strong><span>Paper ID 461 · p. 126</span></span></a>
                </article>
                <article class="conference-source-card source-pdf">
                  <a href="assets/academic/conferences/icrast-2025-documents/icrast-2025-paper-440-presentation.pdf" target="_blank" rel="noopener noreferrer"><span class="conference-source-pdfmark">PDF</span><span class="conference-source-copy"><small>Presentation · Paper 440</small><strong>Presentation Deck</strong><span>Md. Razu Ahmed · 14 November 2025</span></span></a>
                </article>
                <article class="conference-source-card source-visual source-brochure">
                  <a href="assets/academic/conferences/icrast-2025-brochure.jpg" target="_blank" rel="noopener noreferrer"><span class="conference-source-preview"><img src="assets/academic/conferences/icrast-2025-brochure.jpg" alt="ICRAST 2025 conference brochure" loading="lazy" decoding="async"></span><span class="conference-source-copy"><small>Conference document</small><strong>ICRAST 2025 Brochure</strong><span>Faculty of Science · University of Rajshahi</span></span></a>
                </article>
              </div>
            </section>`:''}
          </article>`).join('')}
        </div>
      </div></section>`;
  }

  function evidenceLightbox(){
    return `<div class="evidence-lightbox" id="evidenceLightbox" hidden aria-hidden="true">
      <div class="evidence-lightbox-backdrop" data-evidence-close></div>
      <div class="evidence-lightbox-dialog" role="dialog" aria-modal="true" aria-labelledby="evidenceLightboxTitle">
        <div class="evidence-lightbox-head">
          <div><span class="section-kicker">Verified visual evidence</span><h2 id="evidenceLightboxTitle">Credential preview</h2><p id="evidenceLightboxMeta"></p></div>
          <button type="button" class="evidence-lightbox-close" data-evidence-close aria-label="Close evidence viewer">×</button>
        </div>
        <div class="evidence-lightbox-stage"><img id="evidenceLightboxImage" alt=""></div>
        <div class="evidence-lightbox-actions"><a id="evidenceLightboxOpen" class="btn primary" href="#" target="_blank" rel="noopener noreferrer">Open original ↗</a><button type="button" class="btn" data-evidence-close>Close</button></div>
      </div>
    </div>`;
  }

  function recognition(){
    // Ambassador announcements are engagement evidence, not awards or certificates.
    const ambassadorEngagements=(D.engagements||[]).filter(e=>
      e.role==='Course Ambassador' && e.evidenceAsset
    );
    const verifiedCredentials=(D.gallery||[]).filter(g=>g.verified&&/certificate/i.test(String(g.evidenceType||'')));
    const credentialCount=verifiedCredentials.length;
    const awardCredentials=verifiedCredentials.filter(g=>g.category==='Award').length;
    const professionalCredentials=verifiedCredentials.filter(g=>g.category==='Professional Development').length;
    const academicCredentials=verifiedCredentials.filter(g=>g.category==='Conference'||g.category==='Scientific Engagement').length;
    return `${pageHero('Recognition','Verified credentials, awards and professional development.')}
    <nav class="academic-jump-nav sectional-jump-nav" data-section-jump-nav aria-label="Recognition page sections"><div class="container academic-jump-nav-inner">
      <a href="#recognition-credentials">Verified Credentials</a>
      <a href="#recognition-awards">Awards</a>
      ${ambassadorEngagements.length?'<a href="#recognition-ambassadors">Ambassador Engagement</a>':''}
      <a href="#recognition-training">Training & Certifications</a>
    </div></nav>
      <section class="section recognition-credentials-section" id="recognition-credentials"><div class="container">
        <div class="credential-section-heading">
          <div>${sectionHead('Verified credentials',`${credentialCount} evidence-backed credentials`,'Certificates are presented as credentials first: clear preview, issuer, issue date, category and direct access to the original evidence.')}</div>
          <a class="credential-archive-link" href="gallery.html">Open complete evidence archive <span aria-hidden="true">→</span></a>
        </div>
        <div class="credential-summary-strip" aria-label="Credential summary">
          <div><strong>${credentialCount}</strong><span>Verified credentials</span></div>
          <div><strong>${professionalCredentials}</strong><span>Professional development</span></div>
          <div><strong>${academicCredentials}</strong><span>Academic / scientific</span></div><div><strong>${verifiedCredentials.filter(g=>g.category==='Scholarly Service').length}</strong><span>Scholarly service</span></div>
          <div><strong>${awardCredentials}</strong><span>Award certificates</span></div>
        </div>
        <div class="credential-showcase-grid">
          ${verifiedCredentials.map(g=>`<article class="credential-card" data-credential-id="${esc(g.id||'')}" data-credential-category="${esc(g.category||'Credential')}">
            <div class="credential-media-wrap">
              <button type="button" class="credential-preview" data-evidence-lightbox="${esc(versionedAsset(g.asset||''))}" data-evidence-original="${esc(versionedAsset(g.href||g.asset||''))}" data-evidence-title="${esc(g.title||'Verified credential')}" data-evidence-meta="${esc([g.issuer,g.date].filter(Boolean).join(' · '))}" aria-label="Preview ${esc(g.title||'credential')}">
                <img src="${esc(versionedAsset(g.asset||''))}" alt="${esc(g.title||'Verified credential')}" loading="lazy" decoding="async">
                <span class="credential-preview-action">View full credential</span>
              </button>
              <span class="credential-verified-ribbon">Verified</span>
            </div>
            <div class="credential-card-body">
              <div class="credential-card-topline">
                <span class="credential-type">${esc(g.evidenceType||'Certificate')}</span>
                ${g.paperId?`<span class="credential-paper-id">Paper ID ${esc(g.paperId)}</span>`:''}
              </div>
              <h3>${esc(g.title||'')}</h3>
              <dl class="credential-meta-list">
                <div><dt>Issuer</dt><dd>${esc(g.issuer||'Verified issuer')}</dd></div>
                <div><dt>Issued</dt><dd>${esc(g.date||'Date recorded')}</dd></div>
              </dl>
              <div class="credential-tags"><span>${esc(g.category||'Credential')}</span><span>${esc(g.evidenceType||'Certificate')}</span>${g.fileType?`<span>${esc(g.fileType)}</span>`:''}${g.documentPages&&g.documentPages>1?`<span>${esc(g.documentPages)} pages</span>`:''}</div>
              <div class="credential-card-actions">
                <a class="credential-action-primary" href="${esc(versionedAsset(g.href||g.asset||'#'))}" target="_blank" rel="noopener noreferrer">${String(g.fileType||'').toUpperCase()==='PDF'?'View Official PDF ↗':'View Credential ↗'}</a>
                <a href="gallery.html#${esc(g.id||'')}">Evidence record →</a>
              </div>
            </div>
          </article>`).join('')}
        </div>
      </div></section>

      <section class="section alt recognition-awards-section" id="recognition-awards"><div class="container">
        ${sectionHead('Honors & distinctions','Awards & recognition','Competitive and academic distinctions are separated from course and workshop certificates.')}
        <div class="grid grid-3 recognition-award-grid">${(D.awards||[]).map(a=>`<article class="card recognition-award-card">
          <div class="recognition-card-eyebrow"><span>Award / distinction</span><span>${esc(a.date||'')}</span></div>
          <h3>${esc(a.title||a.name||'')}</h3>
          <p class="recognition-card-issuer">${esc(a.issuer||a.organization||'')}</p>
          <p>${esc(a.description||a.detail||'')}</p>
          ${a.evidenceHref?`<a class="credential-inline-link" href="${esc(a.evidenceHref)}">${esc(a.evidenceLabel||'View evidence')} →</a>`:''}
        </article>`).join('')}</div>
      </div></section>

      ${ambassadorEngagements.length?`<section class="section alt recognition-ambassador-section" id="recognition-ambassadors"><div class="container">
        ${sectionHead('Leadership & community engagement','Course Ambassador','Documented ambassador appointment announcements are shown separately from awards and formal certificates.')}
        <div class="recognition-ambassador-grid">
          ${ambassadorEngagements.map(e=>`<article class="card recognition-ambassador-card">
            <a class="recognition-ambassador-poster" href="${esc(versionedAsset(e.evidenceAsset))}" target="_blank" rel="noopener noreferrer" aria-label="Open original ${esc(e.evidenceLabel||'ambassador poster')}">
              <img src="${esc(versionedAsset(e.evidenceAsset))}" alt="${esc(e.evidenceLabel||e.title||'Course Ambassador announcement')}" loading="lazy" decoding="async">
            </a>
            <div class="recognition-ambassador-copy">
              <span class="section-kicker">Appointment announcement</span>
              <h3>${esc(e.role||'Course Ambassador')}</h3>
              <p class="recognition-ambassador-organization">${esc(e.title||'')}</p>
              <p>The supplied announcement poster identifies Md. Razu Ahmed as Course Ambassador. This is a leadership and outreach engagement record, not an award or course-completion certificate.</p>
              <div class="recognition-ambassador-actions">
                <a class="btn primary" href="${esc(versionedAsset(e.evidenceAsset))}" target="_blank" rel="noopener noreferrer">View original poster ↗</a>
                <a class="btn ghost" href="${esc(e.evidenceHref||'gallery.html')}">View Gallery record →</a>
              </div>
            </div>
          </article>`).join('')}
        </div>
      </div></section>`:''}

      <section class="section recognition-training-section" id="recognition-training"><div class="container">
        ${sectionHead('Professional development','Training & certifications','A compact record of research-methods, scholarly-practice, technical and workshop training.')}
        <div class="grid grid-3 recognition-training-grid">${(D.training||[]).map(t=>`<article class="card recognition-training-card">
          <div class="recognition-card-eyebrow"><span>${esc(t.group||'Professional development')}</span><span>${esc(t.date||t.year||'')}</span></div>
          <h3>${esc(t.title||t.name||'')}</h3>
          <p class="recognition-card-issuer">${esc(t.provider||t.issuer||'')}</p>
          <p>${esc(t.duration||t.detail||t.description||'')}</p>
          ${t.evidenceHref?`<a class="credential-inline-link" href="${esc(t.evidenceHref)}">${esc(t.evidenceLabel||'View certificate')} →</a>`:''}
        </article>`).join('')}</div>
      </div></section>
      ${evidenceLightbox()}`;
  }

  function highlightRazuName(text=''){
    return esc(text).replace(/Md\. Razu Ahmed|Ahmed, M\. R\.|Razu/g,match=>`<strong class="razu-name">${match}</strong>`);
  }

  function networkBadgeIcon(link={}) {
  const key=String(link.label||'Profile').trim().toLowerCase();
  const brands={
    'email':'assets/academic/logos/contact/gmail.svg',
    'gmail':'assets/academic/logos/contact/gmail.svg',
    'personal email':'assets/academic/logos/vendor/personal-email-blue.png',
    'google scholar':'assets/academic/logos/contact/google-scholar.svg',
    'orcid':'assets/academic/logos/contact/orcid.svg',
    'scopus':'assets/academic/logos/scopus-circle.png',
    'researchgate':'assets/academic/logos/contact/researchgate-teal-brand-v2.svg',
    'linkedin':'assets/academic/logos/contact/linkedin.svg',
    'sciprofiles':'assets/academic/logos/contact/sciprofiles-logo.jpg',
    'semantic scholar':'assets/academic/logos/contact/semantic-scholar.svg',
    'github':'assets/academic/logos/contact/github.svg',
    'academia.edu':'assets/academic/logos/contact/academia.svg',
    'kaggle':'assets/academic/logos/contact/kaggle.svg',
    'ad scientific index':'assets/academic/logos/contact/ad-scientific-index.svg'
  };
  const institutions={
    'pust profile':'assets/academic/education/pust-logo.png',
    'ru profile':'assets/academic/journals/ijss/ru-logo.webp',
    'metropolitan university':'assets/institutions/metropolitan-university.webp',
    'banglajol host page':'assets/academic/journals/ijss/banglajol.png'
  };
  // Brand labels always use the same site-owned asset; custom logos remain
  // supported for institutional links supplied in individual profile records.
  const source=brands[key]||String(link.icon||institutions[key]||'').trim();
  if(source){
    const crest=!!(link.icon||institutions[key])&&!brands[key];
    const kind=key==='scopus'?' is-scopus':key==='ad scientific index'?' is-ad-scientific':key==='email'||key==='gmail'?' is-gmail':key==='personal email'?' is-personal-email':'';
    return {
      cls:(crest?'network-icon-crest':'network-icon-brand')+kind,
      markup:`<img src="${esc(source)}" alt="" width="26" height="26" loading="lazy" decoding="async">`
    };
  }
  const isUniversity=key==='khulna university'||key.includes('university')||key.includes('institution');
  const isPublication=key.includes('journal')||key.includes('blog')||key.includes('publication');
  const icon=isUniversity
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9 12 4l9 5M4.5 10h15M5 20h14M7 11v7M12 11v7M17 11v7"/></svg>'
    :isPublication
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5c2.4-.8 5.1-.8 8 .5 2.9-1.3 5.6-1.3 8-.5V19c-2.4-.8-5.1-.8-8 .5-2.9-1.3-5.6-1.3-8-.5zM12 6v13.5"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>';
  return {cls:'network-icon-generic',markup:icon};
}

  function mentorProfileLink(link={}) {
  const href=String(link.url||'').trim();
  if(!href)return '';
  const label=String(link.label||'Academic profile').trim();
  const badge=networkBadgeIcon(link);
  const isEmail=/^mailto:/i.test(href);
  const attrs=isEmail?'':' target="_blank" rel="noopener noreferrer"';
  return `<a class="mentor-profile-link network-brand-link" href="${esc(href)}"${attrs} title="${esc(label)}" aria-label="${esc(isEmail?'Compose email: '+label:'Open '+label)}">
    <span class="mentor-profile-link-icon ${esc(badge.cls)}" aria-hidden="true">${badge.markup}</span>
    <span class="network-brand-label">${esc(label)}</span>
  </a>`;
}

  function mentorDoiLink(url=''){
    if(!url)return '';
    return `<a class="mentor-doi-link mentor-doi-link-icononly" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Open DOI" title="Open DOI">
      <span class="mentor-doi-icon"><img src="assets/academic/logos/vendor/doi-user.png" alt="" loading="lazy" decoding="async"></span>
    </a>`;
  }

  function mentorWorkList(items=[],kind='publication'){
    if(!items.length)return '';
    return `<div class="mentor-work-list mentor-work-list-compact">${items.map(item=>`<article class="mentor-work-item mentor-work-item-compact">
      <div class="mentor-work-copy">
        <h5>${esc(item.title||'')}</h5>
        ${item.venue?`<p>${esc(item.venue)}</p>`:''}
        ${item.journal?`<p><strong>${esc(item.journal)}</strong>${item.publisher?` · ${esc(item.publisher)}`:''}</p>`:''}
        ${item.detail?`<small>${highlightRazuName(item.detail)}</small>`:''}
      </div>
      <div class="mentor-work-actions">
        ${item.doi?mentorDoiLink(item.doi):''}
        ${item.scopus?`<a class="mentor-doi-link mentor-doi-link-icononly" href="${esc(item.scopus)}" target="_blank" rel="noopener noreferrer" aria-label="Open Scopus record" title="Open Scopus record"><span class="mentor-doi-icon"><img src="assets/academic/logos/scopus-circle.png" alt="" loading="lazy" decoding="async"></span></a>`:''}
      </div>
    </article>`).join('')}</div>`;
  }

  function mentorAccordion(title,kicker,content,meta=''){
    return `<details class="mentor-accordion">
      <summary>
        <div><span class="section-kicker">${esc(kicker)}</span><strong>${esc(title)}</strong>${meta?`<small>${esc(meta)}</small>`:''}</div>
        <span class="mentor-record-toggle">+</span>
      </summary>
      <div class="mentor-accordion-body">${content}</div>
    </details>`;
  }

  function featuredMentorSummaryCard(x){
    if(!x)return '';
    const stats=x.collaborationStats||[];
    const profileLinks=[...(x.email?[{label:'Email',url:`mailto:${x.email}`}]:[]),...(x.links||[])];
    return `<section class="section network-featured-summary"><div class="container">
      <article class="network-premium-card">
        <div class="network-premium-accent" aria-hidden="true"></div>
        <div class="network-premium-top">
          <div class="network-premium-photo">${x.portrait?`<img src="${esc(x.portrait)}" alt="${esc(x.name||'Academic mentor')} portrait" loading="eager" decoding="async">`:''}</div>
          <div class="network-premium-identity">
            <div class="network-premium-eyebrow"><span class="section-kicker">Featured Academic Mentor</span><span class="network-featured-status">Primary Research Supervisor</span></div>
            <h2>${esc(x.name||'')}</h2>
            ${x.headline?`<p class="network-premium-headline">${esc(x.headline)}</p>`:''}
            ${x.affiliation?`<p class="network-premium-affiliation">${esc(x.affiliation)}</p>`:''}
            <div class="network-premium-relationship">
              <div><span>Academic relationship</span><strong>${esc(x.relationship?.title||'Research supervision')}</strong></div>
              <p>B.Sc. Field Survey <i>→</i> B.Sc. Statistical Project <i>→</i> M.S. Project <i>→</i> Continuing research collaboration</p>
            </div>
            <a class="btn primary network-profile-cta" href="network-shamim-reza.html">View Full Profile <span aria-hidden="true">→</span></a>
          </div>
          <aside class="network-premium-leadership">
            <span class="section-kicker">Academic Leadership</span>
            <div class="network-premium-rolelist">${(x.currentPositions||[]).slice(0,4).map((role,i)=>`<div><span>0${i+1}</span><p>${esc(role)}</p></div>`).join('')}</div>
          </aside>
        </div>
        <div class="network-premium-profiles" aria-label="Academic and professional profiles">
          <div class="network-premium-profiles-label"><span class="section-kicker">Academic identity</span><strong>Profiles & contact</strong></div>
          <div class="network-premium-profilelinks">${profileLinks.map(mentorProfileLink).join('')}</div>
        </div>
        <footer class="network-premium-record">
          <div class="network-premium-record-label"><span class="section-kicker">Shared Scholarly Record</span><strong>Research collaboration with Razu</strong></div>
          <div class="network-premium-stats">${stats.map(s=>`<div><strong>${esc(s.value)}</strong><span>${esc(s.label)}</span></div>`).join('')}</div>
        </footer>
      </article>
    </div></section>`;
  }

  function networkProfile(){
    const personId=document.body.dataset.person||'shamim-reza';
    const x=(D.people||[]).find(p=>p.id===personId);
    if(!x)return `${pageHero('Academic Network Profile','Profile information is currently unavailable.')}<section class="section"><div class="container"><a class="btn ghost" href="network.html">← Back to Network</a></div></section>`;

    const supervisionPath=x.relationshipPath||['B.Sc. Statistical Field Survey','B.Sc. Statistical Project','M.S. Project','Continuing Research Collaboration'];
    const hasSharedRecord=['sharedPublications','sharedAccepted','sharedDataset','sharedEditorial','sharedInPreparation','sharedFieldwork'].some(k=>(x[k]||[]).length);
    const hasTeachingLab=(x.taughtCourses||[]).length||x.labProfile;
    const hasUpcomingAbstracts=(x.sharedConferences||[]).some(group=>/ICPS 2026/.test(group.event||''));
    const hasWorkshops=(x.sharedConferences||[]).some(group=>/workshop/i.test(group.event||''));
    const conferenceSectionTitle=hasUpcomingAbstracts?'Conference records & abstract decisions'
      :hasWorkshops?'Conference contributions & workshops':'Shared conference contributions';

    return `<section class="section network-profile-page">
        <div class="container">
          <div class="network-profile-breadcrumb"><a href="network.html">Network & Impact</a><span>›</span><strong>${esc(x.name||'')}</strong></div>

          <article class="network-profile-hero network-profile-hero-premium">
            <div class="network-profile-photo">${x.portrait?`<img src="${esc(x.portrait)}" alt="${esc(x.name||'Academic mentor')} portrait" loading="eager" decoding="async"${x.profilePortraitPosition?` style="object-position:${esc(x.profilePortraitPosition)}"`:''}>`:''}</div>
            <div class="network-profile-identity">
              <div class="network-profile-eyebrow">${(x.profileBadges||x.roles?.slice(0,2)||[]).map(b=>`<span>${esc(b)}</span>`).join('')}</div>
              <h1>${esc(x.name||'')}</h1>
              ${x.headline?`<p class="network-profile-headline">${esc(x.headline)}</p>`:''}
              ${x.affiliation?`<p class="network-profile-affiliation">${esc(x.affiliation)}</p>`:''}
              <p class="network-profile-bio-intro">${highlightRazuName(x.description||'')}</p>
              ${x.heroNote && x.showHeroNote !== false?`<div class="network-profile-hero-note"><span>Academic relationship</span><p>${highlightRazuName(x.heroNote)}</p></div>`:''}
            </div>
            <aside class="network-profile-leadership">
              <span class="section-kicker">${esc(x.currentRoleLabel||'Current leadership')}</span>
              ${(x.currentPositions||[]).map((role,i)=>`<div class="network-profile-role"><span>0${i+1}</span><p>${esc(role)}</p></div>`).join('')}
            </aside>
          </article>
          <div class="network-profile-linkrail">
            <div class="network-profile-linkrail-label"><span class="section-kicker">Academic identity</span><strong>Profiles & contact</strong></div>
            <div class="network-profile-links network-profile-links-premium">
              ${x.email?mentorProfileLink({label:'Email',url:`mailto:${x.email}`}):''}
              ${x.additionalEmail?mentorProfileLink({label:'Personal Email',url:`mailto:${x.additionalEmail}`}):''}
              ${(x.links||[]).map(mentorProfileLink).join('')}
            </div>
          </div>

          <nav class="network-profile-nav" data-section-jump-nav aria-label="Profile sections">
            <a href="#overview">Overview</a>
            <a href="#academic-profile">Academic Profile</a>
            ${(x.careerTimeline||[]).length?'<a href="#career">Career</a>':''}
            ${hasTeachingLab?'<a href="#teaching-lab">Teaching & Lab</a>':''}
            ${hasSharedRecord?'<a href="#collaboration">Research Collaboration</a>':''}
            ${(x.sharedConferences||[]).length?'<a href="#conferences">Conferences</a>':''}
            <a href="#recognition">Recognition</a>
          </nav>

          <section class="network-profile-section" id="overview">
            <div class="network-profile-section-head"><div><span class="section-kicker">Overview</span><h2>Academic relationship & profile</h2></div></div>
            <div class="network-overview-grid">
              <article class="network-profile-panel network-profile-panel-lead">
                <h3>Profile</h3>
                ${(x.biographyParagraphs||[x.biography||x.description||'']).map(paragraph=>`<p>${highlightRazuName(paragraph)}</p>`).join('')}
                <div class="mentor-interest-list compact">${(x.researchInterests||[]).map(r=>`<span>${esc(r)}</span>`).join('')}</div>
              </article>
              <article class="network-profile-panel">
                <h3>Relationship with ${highlightRazuName('Razu')}</h3>
                <p>${highlightRazuName(x.relationship?.detail||'')}</p>
                <div class="network-supervision-path">${supervisionPath.map((step,i)=>`<div><span>${String(i+1).padStart(2,'0')}</span><strong>${esc(step)}</strong></div>`).join('')}</div>
              </article>
            </div>
          </section>

          <section class="network-profile-section" id="academic-profile">
            <div class="network-profile-section-head"><div><span class="section-kicker">Academic profile</span><h2>Education & appointments</h2></div></div>
            <div class="network-overview-grid">
              <article class="network-profile-panel">
                <h3>Education</h3>
                <div class="mentor-timeline compact">${(x.education||[]).map(e=>`<div class="mentor-timeline-item"><span>${esc(e.year||'')}</span><div><strong>${esc(e.degree||'')}</strong>${e.institution?`<p>${esc(e.institution)}</p>`:''}${e.detail?`<small>${esc(e.detail)}</small>`:''}</div></div>`).join('')}</div>
              </article>
              <article class="network-profile-panel">
                ${(x.researchTraining||[]).length?`<h3>Postdoctoral research</h3><div class="mentor-timeline compact">${x.researchTraining.map(e=>`<div class="mentor-timeline-item"><span>${esc(e.year||'')}</span><div><strong>${esc(e.degree||'')}</strong><p>${esc(e.institution||'')}</p>${e.detail?`<small>${esc(e.detail)}</small>`:''}</div></div>`).join('')}</div>`:`<h3>Current appointments</h3><ul class="mentor-clean-list">${(x.currentPositions||[]).map(v=>`<li>${esc(v)}</li>`).join('')}</ul>`}
              </article>
            </div>
            ${(x.careerHistory||[]).length?`<div class="network-profile-record-block"><div class="mentor-record-heading"><h3>Teaching & research experience</h3></div><ul class="mentor-clean-list">${x.careerHistory.map(v=>`<li>${esc(v)}</li>`).join('')}</ul></div>`:''}
          </section>

          ${(x.careerTimeline||[]).length?`<section class="network-profile-section" id="career">
            <div class="network-profile-section-head"><div><span class="section-kicker">Professional experience</span><h2>Teaching, research & academic leadership</h2></div></div>
            <ol class="network-career-timeline">${x.careerTimeline.map(role=>`<li><div class="network-career-period">${esc(role.period)}</div><div class="network-career-copy"><h3>${esc(role.title)}</h3><p class="network-career-institution">${esc(role.institution)}</p>${role.location?`<p class="network-career-location">${esc(role.location)}</p>`:''}${role.detail?`<p>${esc(role.detail)}</p>`:''}</div></li>`).join('')}</ol>
          </section>`:''}

          ${hasTeachingLab?`<section class="network-profile-section" id="teaching-lab">
            <div class="network-profile-section-head"><div><span class="section-kicker">Teaching & research environment</span><h2>Courses, laboratory & interdisciplinary work</h2></div></div>
            <div class="network-overview-grid ${!x.labProfile||!(x.taughtCourses||[]).length?'is-single':''}">
              ${(x.taughtCourses||[]).length?`<article class="network-profile-panel"><h3>Taught courses</h3><ul class="mentor-clean-list">${x.taughtCourses.map(v=>`<li>${esc(v)}</li>`).join('')}</ul></article>`:''}
              ${x.labProfile?`<article class="network-profile-panel"><h3>${esc(x.labProfile.name||'Research laboratory')}</h3>${x.labProfile.established?`<p><strong>${esc(x.labProfile.established)}</strong></p>`:''}<p>${esc(x.labProfile.summary||'')}</p><div class="mentor-interest-list compact">${(x.labProfile.areas||[]).map(v=>`<span>${esc(v)}</span>`).join('')}</div></article>`:''}
            </div>
          </section>`:''}

          ${hasSharedRecord?`<section class="network-profile-section" id="collaboration">
            <div class="network-profile-section-head"><div><span class="section-kicker">Research collaboration</span><h2>Shared scholarly record with ${highlightRazuName('Razu')}</h2></div></div>
            ${(x.collaborationStats||[]).length?`<div class="network-profile-statbar">${(x.collaborationStats||[]).map(s=>`<div><strong>${esc(s.value)}</strong><span>${esc(s.label)}</span></div>`).join('')}</div>`:''}
            ${(x.collaborationOverview||x.relationship?.detail)?`<div class="network-profile-record-block network-profile-collab-summary"><div class="mentor-record-heading"><h3>Research focus of the collaboration</h3></div><p>${highlightRazuName(x.collaborationOverview||x.relationship.detail)}</p></div>`:''}
            ${(x.sharedPublications||[]).length?`<div class="network-profile-record-block"><div class="mentor-record-heading"><h3>Peer-reviewed journal publications</h3><span>${x.sharedPublications.length}</span></div>${mentorWorkList(x.sharedPublications)}</div>`:''}
            ${(x.sharedAccepted||[]).length||(x.sharedDataset||[]).length?`<div class="network-profile-two-col">
              ${(x.sharedAccepted||[]).length?`<div class="network-profile-record-block"><div class="mentor-record-heading"><h3>Accepted / forthcoming</h3><span>${x.sharedAccepted.length}</span></div>${mentorWorkList(x.sharedAccepted)}</div>`:''}
              ${(x.sharedDataset||[]).length?`<div class="network-profile-record-block"><div class="mentor-record-heading"><h3>Public research dataset</h3><span>${x.sharedDataset.length}</span></div>${mentorWorkList(x.sharedDataset)}</div>`:''}
            </div>`:''}
            ${(x.sharedFieldwork||[]).length?`<div class="network-profile-record-block"><div class="mentor-record-heading"><h3>Joint academic fieldwork</h3><span>${x.sharedFieldwork.length}</span></div><ul class="mentor-clean-list">${x.sharedFieldwork.map(activity=>`<li>${highlightRazuName(activity)}</li>`).join('')}</ul></div>`:''}
            ${(x.sharedEditorial||[]).length?`<div class="network-profile-record-block"><div class="mentor-record-heading"><h3>Manuscripts in the editorial process</h3><span>${x.sharedEditorial.length}</span></div><p class="mentor-record-note">Shown for collaboration context only; these records are not presented as published outputs.</p>${mentorWorkList(x.sharedEditorial,'editorial')}</div>`:''}
            ${(x.sharedInPreparation||[]).length?`<div class="network-profile-record-block network-preparation-record"><div class="mentor-record-heading"><h3>In preparation</h3><span>${x.sharedInPreparation.length} ${x.sharedInPreparation.length===1?'paper':'papers'}</span></div>${mentorWorkList(x.sharedInPreparation,'preparation')}</div>`:''}
            ${['abdur-rakib','abu-bakar-shiddik','marufa-yeasmin','ziaul-haque'].includes(x.id)&&(x.shared||[]).length?`<div class="network-profile-record-block"><div class="mentor-record-heading"><h3>Additional collaborative activities</h3><span>${x.shared.length}</span></div><ul class="mentor-clean-list">${x.shared.map(activity=>`<li>${highlightRazuName(activity)}</li>`).join('')}</ul>${x.id==='ziaul-haque'?'<div class="pill-row"><a class="btn ghost" href="projects.html#bazarbondhu-ai">View joint Team SocioNova capstone →</a><a class="btn ghost" href="gallery.html#ai-navigator-2026-certificate">View Razu’s AI Navigator certificate →</a></div>':''}</div>`:''}
          </section>`:''}

          ${(x.sharedConferences||[]).length?`<section class="network-profile-section" id="conferences">
            <div class="network-profile-section-head"><div><span class="section-kicker">Conference record</span><h2>${esc(conferenceSectionTitle)}</h2></div></div>
            <div class="mentor-conference-groups compact">${(x.sharedConferences||[]).map(g=>`<article><h3>${esc(g.event||'')}</h3><p>${esc(g.venue||'')}</p><ol>${(g.items||[]).map(i=>`<li>${highlightRazuName(i)}</li>`).join('')}</ol></article>`).join('')}</div>
          </section>`:''}

          <section class="network-profile-section" id="recognition">
            <div class="network-profile-section-head"><div><span class="section-kicker">Recognition & service</span><h2>Academic recognition, affiliations & application status</h2></div></div>
            <div class="network-overview-grid ${[x.awards?.length,x.externalAffiliations?.length,x.applications?.length].filter(Boolean).length<=1?'is-single':''}">
              ${(x.awards||[]).length?`<article class="network-profile-panel"><h3>Awards & recognition</h3><ul class="mentor-clean-list">${x.awards.map(v=>`<li>${esc(v)}</li>`).join('')}</ul></article>`:''}
              ${(x.externalAffiliations||[]).length?`<article class="network-profile-panel"><h3>External affiliations</h3><ul class="mentor-clean-list">${x.externalAffiliations.map(v=>`<li>${esc(v)}</li>`).join('')}</ul></article>`:''}
              ${(x.applications||[]).length?`<article class="network-profile-panel"><h3>Applications · decision pending</h3><ul class="mentor-clean-list">${x.applications.map(v=>`<li>${esc(v)}</li>`).join('')}</ul></article>`:''}
            </div>
          </section>

          <div class="network-profile-footer-actions"><a class="btn ghost" href="network.html">← Back to Network</a><a class="btn primary" href="#page-content">Back to Top ↑</a></div>
        </div>
      </section>`;
  }

  function networkPersonCard(x){
    const roles=x.roles||[];
    const leadRoles=roles.slice(0,2);
    const supportingRoles=roles.slice(2);
    const conferenceSummary=(group,item)=>{
      const itemText=String(item||'');
      const event=String(group.event||'Conference');
      const shortEvent=event.match(/\b(?:ICPS|EFAST|ICRAST|ICASDS)\s*20\d{2}/i)?.[0]||event;
      const paperId=itemText.match(/Paper ID\s*(\d+)/i)?.[1];
      const status=/waiting list|waitlist/i.test(itemText)?' · Waitlisted abstract (not accepted)'
        :/accepted for oral presentation/i.test(itemText)?' · Accepted for oral presentation (not yet presented)':'';
      if(paperId)return shortEvent+' · Paper '+paperId+status;
      return /workshop/i.test(event)?shortEvent+' workshop · '+itemText.replace(/[.]$/,''):
        shortEvent+' · '+itemText.replace(/[.]$/,'');
    };
    const sharedSummary=[
      ...(x.sharedPublications||[]).map(w=>w.title+' · Published journal article'),
      ...(x.sharedAccepted||[]).map(w=>w.title+' · Accepted / forthcoming'),
      ...(x.sharedDataset||[]).map(w=>w.title+' · Public dataset'),
      ...(x.sharedEditorial||[]).map(w=>w.title+' · Editorial process'),
      ...(x.sharedInPreparation||[]).map(w=>w.title+' · In preparation'),
      ...(x.sharedConferences||[]).flatMap(g=>(g.items||[]).map(item=>conferenceSummary(g,item))),
      ...(x.sharedFieldwork||[]),
      ...(x.shared||[])
    ];
    const uniqueSummary=[...new Set(sharedSummary)];
    return `<article class="network-person-card">
      <div class="network-person-media">
        ${x.portrait?`<img class="network-person-portrait" src="${esc(x.portrait)}" alt="${esc(x.name||'Academic collaborator')} portrait" loading="lazy" decoding="async"${x.cardPortraitPosition?` style="object-position:${esc(x.cardPortraitPosition)}"`:''}>`:''}
        <div class="network-person-fallback" aria-hidden="true">${uiIcon('graduation')}</div>
      </div>
      <div class="network-person-body">
        ${leadRoles.length?`<div class="network-roleline">${leadRoles.map(r=>esc(r)).join(' · ')}</div>`:''}
        <h3>${esc(x.name||'')}</h3>
        ${supportingRoles.length?`<div class="network-role-chips">${supportingRoles.map(r=>`<span>${esc(r)}</span>`).join('')}</div>`:''}
        ${x.affiliation?`<p class="network-affiliation">${esc(x.affiliation)}</p>`:''}
        ${x.description?`<p class="network-description">${highlightRazuName(x.description)}</p>`:''}
        ${x.heroNote && x.showCardNote !== false?`<div class="network-person-relationship-note"><span>Academic relationship</span><p>${highlightRazuName(x.heroNote)}</p></div>`:''}
        ${uniqueSummary.length?`<details class="network-shared"><summary>Shared work &amp; activities <span>${uniqueSummary.length}</span></summary><ul>${uniqueSummary.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></details>`:''}
        ${x.profilePage?`<div class="network-person-profile-action"><a class="btn ghost" href="${esc(x.profilePage)}">View Full Profile →</a></div>`:(x.links||[]).length?`<div class="network-card-profile-links" aria-label="Academic and professional links">${(x.links||[]).map(mentorProfileLink).join('')}</div>`:''}
      </div>
    </article>`;
  }

  function network(){
    // Exclude former network-only entry even when older collaborator data is cached.
    // Authorship in the conference records remains unchanged.
    const people=(D.people||[]).filter(person=>
      person.id!=='rezwan-babu' && String(person.name||'').trim().toLowerCase()!=='rezwan babu'
    );
    const groups=[...new Set(people.map(x=>x.group))];
    return `${pageHero('Network & Impact','Mentors, advisors, collaborators & mentees — with shared works and relationship context.')}
      <section class="section network-section"><div class="container">
        ${groups.map((g,idx)=>`<div class="network-group ${idx===0?'network-group-featured':''}">
          <div class="network-group-head">
            ${sectionHead('Academic network',g)}
            <div class="network-group-count">${people.filter(x=>x.group===g).length} people</div>
          </div>
          <div class="network-board">${people.filter(x=>x.group===g).map(networkPersonCard).join('')}</div>
        </div>`).join('')}
      </div></section>`;
  }

  function researchMediaCentre(){
    const rows=D.mediaCoverage||[],groups=[...new Set(rows.map(x=>x.group))];
    return `<section class="section alt" id="research-media"><div class="container">
      ${sectionHead('Research visibility','Media & press centre','Documented public appearances of research, separated by source type. Coverage is not a scholarly citation or a separate publication.')}
      <div class="open-science-summary">${groups.map(g=>`<div><strong>${rows.filter(x=>x.group===g).length}</strong><span>${esc(g)}</span></div>`).join('')}</div>
      <div class="research-hub-grid">${rows.map(x=>`<article class="research-hub-card"><div class="research-hub-card-meta"><span>${esc(x.source)}</span><span class="research-hub-status">${esc(x.group)}</span></div><h3>${esc(x.title)}</h3>${x.date?`<p>${esc(x.date)}</p>`:''}<p>${esc(x.detail)}</p><div class="research-hub-record"><small>Related published study</small><a href="publications.html#output-dengue-forecast">BMC Public Health · nationwide dengue forecasting</a></div>${ext(x.url,'Open source record ↗')}</article>`).join('')}</div>
      <aside class="research-hub-note"><strong>Coverage accounting</strong><p>One original science-news report, one syndicated appearance, one automated monitoring record and one publisher-affiliated listing are documented here. These categories must not be added to citation or publication counts.</p><p><a href="projects.html#dng-media-coverage">Original research case and provenance ↗</a> · <a href="contact.html">Academic and media inquiries ↗</a></p></aside>
    </div></section>`;
  }
  function resources(){return `${pageHero('Resources','Research toolkit, scholarly articles and freely readable academic notes.')}
    <nav class="academic-jump-nav sectional-jump-nav" data-section-jump-nav aria-label="Resources page sections"><div class="container academic-jump-nav-inner">
      <a href="#knowledge-library">Blog & Notes</a>
      <a href="#research-learning-paths">Learning Paths</a>
      <a href="#open-science">Open Science</a><a href="#research-media">Media &amp; Press</a><a href="#research-toolkit">Research Toolkit</a>
      <a href="#resource-latest-notes">Latest Notes</a>
    </div></nav>
    <section class="section knowledge-resource-hub" id="knowledge-library"><div class="container">
      <div class="knowledge-hub-heading"><div><div class="section-kicker">Knowledge library</div><h2>Research Blog & Academic Notes</h2><p>Read original research-methods commentary and exam-friendly learning materials. Browse a topic, then open its full reading page.</p></div></div>
      <div class="knowledge-hub-grid">
        <a class="knowledge-hub-card" href="blogs.html"><span class="knowledge-hub-symbol" aria-hidden="true">✒</span><h3>Research Blog</h3><p>Project-based articles on clinical prediction, forecasting, datasets, survey research, sound validation and responsible AI.</p><span class="knowledge-hub-cta">Explore articles ↗</span></a>
        <a class="knowledge-hub-card" href="notes.html"><span class="knowledge-hub-symbol" aria-hidden="true">▤</span><h3>Academic Notes</h3><p>Step-by-step notes on predictive evaluation, MICE, FastICA, image labels, sampling and optimization, printable as PDF.</p><span class="knowledge-hub-cta">Browse study notes ↗</span></a>
      </div>
    </div></section>
    <section class="section knowledge-path-section" id="research-learning-paths"><div class="container">
      <div class="knowledge-path-section-head"><div><div class="section-kicker">Learn from the research</div><h2>Project-based learning paths</h2><p>Move from documented research cases to original methodology articles and academic notes. Publication and manuscript status are preserved.</p></div><a href="projects.html#project-learning-paths">Explore project cases ↗</a></div>
      ${window.MRA_KNOWLEDGE?window.MRA_KNOWLEDGE.tracks():''}
    </div></section>
    ${openScienceHub()}
    ${researchMediaCentre()}
    <section class="section alt" id="research-toolkit"><div class="container">${sectionHead('Research toolkit','Software, writing tools & environments','A structured view of the software, libraries, writing tools and reproducibility environments used across research workflows.')}${researchToolLayout()}${techMarquee()}${computationalEnvironmentPanel()}</div></section>
    <section class="section knowledge-preview-section" id="resource-latest-notes"><div class="container">${sectionHead('Learning resources','Recently added academic notes','Study the key concepts and open the complete explanations.')}${window.MRA_KNOWLEDGE?window.MRA_KNOWLEDGE.preview('note',3):''}<div class="knowledge-section-links"><a href="notes.html">Browse all academic notes ↗</a></div></div></section>`;}

  function gallery(){
    const records=D.gallery||[];
    const verifiedCount=records.filter(g=>g.verified).length;
    const groups=[
      {
        id:'conferences',
        kicker:'Research dissemination',
        title:'Conferences & Presentations',
        description:'Presentation certificates, conference photographs, flyers and other event-specific evidence are kept together here.',
        categories:['Conference']
      },
      {
        id:'training',
        kicker:'Professional development',
        title:'Training, Workshops & Certifications',
        description:'Courses, technical training, workshops and structured professional-development credentials.',
        categories:['Professional Development','Workshops & Seminars']
      },
      {
        id:'awards',
        kicker:'Recognition',
        title:'Awards & Academic Recognition',
        description:'Awards, competition recognition, academic-performance crests and other formal recognition records.',
        categories:['Award']
      },
      {
        id:'academic-engagement',
        kicker:'Academic record',
        title:'Academic & Scientific Engagement',
        description:'Academic documentation, public scientific activities, olympiad participation and related evidence.',
        categories:['Academic Documentation','Scientific Engagement']
      },
      {
        id:'service-leadership',
        kicker:'Service & engagement',
        title:'Scholarly Service & Leadership',
        description:'Peer-review service, organizational participation, leadership and community-facing academic engagement.',
        categories:['Scholarly Service','Leadership & Engagement']
      }
    ];
    const recordsFor=group=>records.filter(item=>group.categories.includes(item.category));
    const galleryCard=g=>`<article class="card gallery-evidence-card ${g.verified&&['Certificate','Poster','Workshop','Recognition'].includes(g.evidenceType)?'is-verified-certificate is-verified-document':''}" ${g.id?`id="${esc(g.id)}"`:''} data-gallery-category="${esc(g.category||'')}" data-evidence-type="${esc(g.evidenceType||'')}">
      ${g.asset?`<a class="gallery-evidence-media" href="${esc(versionedAsset(g.asset))}" target="_blank" rel="noopener noreferrer" data-evidence-lightbox="${esc(versionedAsset(g.asset))}" data-evidence-original="${esc(versionedAsset(g.asset))}" data-evidence-title="${esc(g.title||'Academic evidence')}" data-evidence-meta="${esc([g.issuer,g.date].filter(Boolean).join(' · '))}"><img src="${esc(versionedAsset(g.asset))}" alt="${esc(g.title||'Academic evidence')}" loading="lazy" decoding="async">${g.verified?`<span class="gallery-verified-ribbon">Verified</span>`:''}</a>`:`<div class="portrait-placeholder">${esc(g.title||g.category||'Verified visual evidence')}</div>`}
      <div class="gallery-evidence-meta"><span class="badge">${esc(g.category||'Evidence')}</span>${g.evidenceType?`<span class="badge gallery-evidence-type">${esc(g.evidenceType)}</span>`:''}${g.paperId?`<span class="paper-id-chip">Paper ID ${esc(g.paperId)}</span>`:''}${g.fileType?`<span class="paper-id-chip">${esc(g.fileType)}${g.documentPages&&g.documentPages>1?` · ${esc(g.documentPages)} pages`:''}</span>`:''}</div>
      ${g.issuer||g.date?`<div class="gallery-evidence-context">${g.issuer?`<span>${esc(g.issuer)}</span>`:''}${g.date?`<span>${esc(g.date)}</span>`:''}</div>`:''}
      <h3>${esc(g.title||g.category||'')}</h3><p>${esc(g.caption||g.description||'')}</p>
      
      <div class="gallery-card-actions">${g.asset&&g.href&&g.asset!==g.href?`<span class="gallery-version-group"><a href="${esc(versionedAsset(g.asset))}" target="_blank" rel="noopener noreferrer">${g.evidenceType==='Certificate'?'View certificate ↗':'View image ↗'}</a><a href="${esc(versionedAsset(g.href))}" target="_blank" rel="noopener noreferrer">${String(g.fileType||'').toUpperCase()==='PDF'?'Open PDF ↗':'Open document ↗'}</a></span>`:(g.href||g.asset)?`<a href="${esc(versionedAsset(g.href||g.asset))}" target="_blank" rel="noopener noreferrer">${String(g.fileType||'').toUpperCase()==='PDF'?'Open PDF ↗':'Open original ↗'}</a>`:''}${g.related?`<a href="${esc(g.related)}">Related record →</a>`:''}</div>
    </article>`;
    const groupSection=(group,index)=>{
      const items=recordsFor(group);
      if(!items.length)return '';
      return `<section class="section gallery-collection-section ${index%2?'alt':''}" id="gallery-group-${esc(group.id)}"><div class="container">
        <div class="gallery-collection-head">
          <div><span class="section-kicker">${esc(group.kicker)}</span><h2>${esc(group.title)}</h2><p>${esc(group.description)}</p></div>
          <div class="gallery-collection-meta"><strong>${items.length}</strong><span>verified records</span></div>
        </div>
        <div class="gallery-subcategory-row">${group.categories.map(cat=>`<span>${esc(cat)} · ${records.filter(x=>x.category===cat).length}</span>`).join('')}</div>
        <div class="grid grid-3 gallery-evidence-grid">${items.map(galleryCard).join('')}</div>
      </div></section>`;
    };
    return `${pageHero('Gallery & Evidence','A structured documentary archive of verified conference records, credentials, awards, academic documents and scholarly engagement.')}
      <section class="section gallery-archive-section"><div class="container">
        <div class="gallery-archive-head">
          <div>
            <span class="section-kicker">Documentary archive</span>
            <h2>${verifiedCount} verified evidence records</h2>
            <p>Explore documented academic achievements, research presentations, scholarly service, professional development and institutional recognition. Each record links to its supporting credential or primary document.</p>
          </div>
          <a class="credential-archive-link" href="recognition.html">View credential showcase <span aria-hidden="true">→</span></a>
        </div>
        <nav class="gallery-collection-index" data-section-jump-nav aria-label="Gallery collections">
          ${groups.map(group=>{const count=recordsFor(group).length;return count?`<a href="#gallery-group-${esc(group.id)}"><span>${esc(group.kicker)}</span><strong>${esc(group.title)}</strong><small>${count} records</small><i aria-hidden="true">↓</i></a>`:''}).join('')}
        </nav>
      </div></section>
      <div class="gallery-group-stack">${groups.map(groupSection).join('')}</div>
      ${evidenceLightbox()}`;
  }

  function dashboardMetricSource(m={}){
    const profileUrl=(label)=>{
      const match=(D.profiles||[]).find(p=>String(p.label||'').toLowerCase()===String(label||'').toLowerCase());
      return match?.url||'';
    };
    const sources=[];
    const source=String(m.source||'').trim();

    if(source==='Google Scholar'){
      sources.push({label:'Google Scholar',url:profileUrl('Google Scholar')});
    }else if(source==='ResearchGate'){
      sources.push({label:'ResearchGate',url:profileUrl('ResearchGate')});
    }else if(source==='Google Scholar / ResearchGate'){
      sources.push({label:'Google Scholar',url:profileUrl('Google Scholar')});
      sources.push({label:'ResearchGate',url:profileUrl('ResearchGate')});
    }else if(source==='Mendeley Data'){
      sources.push({label:'Mendeley Data',url:'https://data.mendeley.com/datasets/fn6yhzjz83/2'});
    }else if(source){
      sources.push({label:source,url:''});
    }

    const sourceHtml=sources.map(s=>{
      const meta=publicationBrandMeta(s.label);
      // Dashboard research sources use crisp, local academic identity vectors
      // rather than small remotely supplied site favicons.
      const academicLogo={
        'Google Scholar':'assets/academic/logos/contact/google-scholar.svg',
        'ResearchGate':'assets/academic/logos/contact/researchgate-teal-brand-v2.svg'
      }[s.label];
      const iconSrc=academicLogo||meta.src;
      const icon=`<span class="dashboard-source-icon ${esc(meta.cls||'')}"><img src="${esc(iconSrc)}" alt="" width="22" height="22" loading="lazy" decoding="async"></span>`;
      return s.url
        ? `<a class="dashboard-source-link" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="Open ${esc(s.label)} profile">${icon}<span>${esc(s.label)}</span></a>`
        : `<span class="dashboard-source-link is-static">${icon}<span>${esc(s.label)}</span></span>`;
    }).join('<span class="dashboard-source-separator">+</span>');

    return `<small class="dashboard-metric-meta dashboard-source-row">${sourceHtml}${m.date?`<span class="dashboard-source-date">· ${esc(m.date)}</span>`:''}</small>`;
  }

  function dashboard(){
    const outputs=D.outputs||[];
    const publishedArticles=outputs.filter(x=>x.bucket==='published'&&!(x.outputKind==='dataset'||x.type==='Dataset')).length;
    const publishedDatasets=outputs.filter(x=>x.outputKind==='dataset'||x.type==='Dataset').length;
    const accepted=outputs.filter(x=>x.bucket==='accepted').length;
    const editorial=outputs.filter(x=>x.bucket==='under-review').length;
    const preparing=(D.ongoing||[]).length;
    return `${pageHero('Research & Impact Dashboard','Interactive academic metrics with source-aware interpretation.')}<section class="section"><div class="container">${sectionHead('Verified metrics','Current scholarly indicators','ResearchGate and Mendeley Data indicators are shown with source and verification date.')}<div class="grid grid-4">${(D.impactMetrics||[]).map(m=>`<article class="card metric dashboard-metric-card"><strong class="dashboard-metric-value">${esc(m.value)}</strong><span class="dashboard-metric-label">${esc(m.label)}</span>${dashboardMetricSource(m)}${m.source==='Mendeley Data'&&['Usage','Views','Downloads'].includes(m.label)?`<small class="dashboard-impact-system"><span>Related impact</span><a class="dashboard-plumx-system-link" href="${esc('https://plu.mx/plum/a/?doi=10.17632/fn6yhzjz83&theme=plum-bigben-theme')}" target="_blank" rel="noopener noreferrer" aria-label="Open PlumX Metrics for PUST Cafeteria dataset"><img src="assets/academic/logos/plumx-metrics.svg" alt="" loading="lazy" decoding="async"><strong>PlumX Metrics</strong></a><span class="dashboard-impact-category">Usage category</span></small>`:''}</article>`).join('')}</div><aside class="dashboard-impact-provenance"><div><span class="section-kicker">Dataset impact provenance</span><strong>Mendeley Data + PlumX Metrics</strong></div><p>Usage, Views and Downloads are attributed to Mendeley Data. PlumX is shown as the broader impact system for dataset-level engagement and alternative-impact signals.</p><div class="dashboard-impact-links dashboard-impact-brand-links">
          ${publicationBrandLink({label:'Mendeley Data',url:'https://data.mendeley.com/datasets/fn6yhzjz83/2'})}
          ${publicationBrandLink({label:'PlumX Metrics',url:'https://plu.mx/plum/a/?doi=10.17632/fn6yhzjz83&theme=plum-bigben-theme'})}
          <a class="dashboard-plumx-detail" href="${esc('https://plu.mx/plum/a/?doi=10.17632/fn6yhzjz83&theme=plum-bigben-theme')}" target="_blank" rel="noopener noreferrer" aria-label="Explore the PUST Cafeteria dataset on PlumX Metrics">View PlumX impact record <span aria-hidden="true">↗</span></a>
        </div></aside></div></section><section class="section alt"><div class="container">${sectionHead('Portfolio analytics','Research distribution')}<div class="grid grid-3"><article class="card"><h3>Publication status</h3><p>${publishedArticles} published articles · ${publishedDatasets} published dataset · ${accepted} accepted/forthcoming · ${editorial} in the editorial process${preparing?` · ${preparing} in preparation`:''}.</p></article><article class="card"><h3>Conference record</h3><p>${totalConferenceContributions()} contributions (${priorConferencePapers().length} prior + ${acceptedConferenceAbstracts().length} accepted abstracts) · ${(D.conferences||[]).flatMap(e=>e.papers||[]).filter(p=>p.presentedBy==='Md. Razu Ahmed').length} presentations · ${(D.gallery||[]).filter(g=>g.verified&&g.id==='icasds-2025-jsr-award-certificate').length} JSR Award.</p></article><article class="card"><h3>Scholarly service</h3><p>${(D.service||[]).reduce((n,x)=>n+Number(x.reviews||0),0)} completed invited reviews across ${(D.service||[]).length} journals.</p></article><article class="card"><h3>Professional development</h3><p>${(D.training||[]).length} training records · ${(D.gallery||[]).filter(g=>g.verified&&g.evidenceType==='Certificate').length} documented certificates.</p><a href="recognition.html#recognition-training">Explore training &amp; certifications →</a></article></div>${academicIdentityCards()}<div class="section-action"><a class="section-text-link" href="latest-activity.html#academic-record-timeline">Explore academic record timeline ↗</a> · <a class="section-text-link" href="publications.html#citation-export">Citation export centre ↗</a></div></div></section>`;
  }

  function askRazu(){if(typeof window.MRA_ASK_APP==='function')return window.MRA_ASK_APP();return `${pageHero('Ask Razu AI','Research Intelligence for My Academic Portfolio')}<section class="section"><div class="container"><article class="card"><h3>Hi, I’m Ask Razu AI.</h3><p>I can help you explore Md. Razu Ahmed’s research, publications, datasets, methodologies, academic background, peer-review service, conference work, collaborations and current research directions. My answers are grounded in the verified information available in this portfolio.</p><div class="search-wrap"><input class="search-input" id="askInput" placeholder="Ask about research, methods, coursework, conferences or collaborators…"></div><div class="pill-row" style="margin-top:14px">${['Research','Publications','Methods','Experience','Collaborators','Metrics','Coursework','Conferences','Training'].map(x=>`<button class="filter askPrompt" data-q="${x}">${x}</button>`).join('')}</div><div id="askAnswer" class="card" style="margin-top:18px"><strong>Try:</strong> “Which studies used SHAP?”, “Show first-author papers”, “What machine-learning coursework did Razu take?”, or “Who collaborated on dengue?”</div></article></div></section>`;}


  function fasticaPortfolioEvidence(){
    const base='https://raw.githubusercontent.com/beingrazuahmed/fastica-audio-source-separation/main/figures/';
    const browse='https://github.com/beingrazuahmed/fastica-audio-source-separation/blob/main/figures/';
    const primary=[
      ['fig09-bss-comparison.png','Figure 9','BSS Eval benchmark','Published SDR, SIR and SAR comparison of FastICA, PCA and NMF.'],
      ['fig05-spectrogram-male-male.png','Figure 5','Male + male','Original recording and corresponding separated-source spectrogram.'],
      ['fig06-spectrogram-female-female.png','Figure 6','Female + female','Original recording and corresponding separated-source spectrogram.'],
      ['fig07-spectrogram-male-female.png','Figure 7','Male + female','Original recording and corresponding separated-source spectrogram.']
    ];
    const extra=[
      ['fig02-waveform-male-male.png','Figure 2','Male + male waveforms','Original recording and aligned separated-source waveform.'],
      ['fig03-waveform-female-female.png','Figure 3','Female + female waveforms','Original recording and aligned separated-source waveform.'],
      ['fig04-waveform-male-female.png','Figure 4','Male + female waveforms','Original recording and aligned separated-source waveform.'],
      ['fig08-mixed-audio.png','Figure 8','Mixed audio diagnostics','Waveform and spectrogram of the mixed audio signal.']
    ];
    const card=(item,index)=>`<a class="fastica-figure-link${index===0?' fastica-figure-link--hero':''}" href="${browse+item[0]}" target="_blank" rel="noopener noreferrer" aria-label="View full-resolution ${esc(item[1])}: ${esc(item[2])}"><figure>
      <div class="fastica-figure-image"><img src="${base+item[0]}" alt="${esc(item[3])}" loading="lazy" decoding="async"></div>
      <figcaption><small>${esc(item[1])} · PUBLISHED FIGURE</small><strong>${esc(item[2])}</strong><span>${esc(item[3])}</span></figcaption>
    </figure></a>`;
    return `<section class="fastica-gallery" aria-labelledby="fastica-gallery-title">
      <div class="fastica-panel-head"><div><p class="fastica-eyebrow">PUBLISHED FIGURES · AUDIO SIGNAL ANALYSIS</p><h4 id="fastica-gallery-title">Separation results, visualized</h4>
      <p>Explore the quantitative benchmark and the three original-versus-separated recording comparisons. Open any figure at full resolution.</p></div>
      <a class="fastica-panel-cta" target="_blank" rel="noopener noreferrer" href="https://github.com/beingrazuahmed/fastica-audio-source-separation/tree/main/figures">All 9 figures ↗</a></div>
      <div class="fastica-gallery-grid">${primary.map(card).join('')}</div>
      <details class="fastica-gallery-details"><summary><span>Additional waveform and mixed-audio figures</span><span>Figures 2–4 &amp; 8 · Expand +</span></summary>
        <div class="fastica-gallery-extra">${extra.map((f)=>card(f,1)).join('')}</div>
      </details>
      <p class="fastica-credit">Image credit: Ahmed, Mauya, Reza &amp; Amin (2026), <em>Engineering Reports</em>. Original participant audio is not publicly distributed.</p>
    </section>`;
  }

  function fasticaPortfolioReproducibility(){
    return `<section class="fastica-research-panel" aria-labelledby="fastica-results-title">
      <div class="fastica-panel-head"><div><p class="fastica-eyebrow">PUBLISHED EVALUATION · COMPARATIVE EXPERIMENT</p>
      <h4 id="fastica-results-title">Blind source separation performance</h4>
      <p>Mean ± standard deviation across ten repeated runs in the published, fixed three-source mixing experiment.</p></div>
      <a class="fastica-panel-cta" href="https://github.com/beingrazuahmed/fastica-audio-source-separation" target="_blank" rel="noopener noreferrer">Source code ↗</a></div>
      <div class="fastica-table-wrap" tabindex="0" role="region" aria-label="Scrollable FastICA results table"><table class="fastica-table">
        <caption>Published BSS Eval scores in dB</caption>
        <thead><tr><th scope="col">Algorithm</th><th scope="col">SDR (dB)</th><th scope="col">SIR (dB)</th><th scope="col">SAR (dB)</th></tr></thead>
        <tbody><tr class="fastica-primary-method"><th scope="row">FastICA <span>Primary model</span></th><td>53.51 ± 0.07</td><td>53.52 ± 0.07</td><td>79.58 ± 0.00</td></tr>
        <tr><th scope="row">PCA <span>Baseline</span></th><td>2.79 ± 0.00</td><td>2.79 ± 0.00</td><td>80.64 ± 0.00</td></tr>
        <tr><th scope="row">NMF <span>Baseline</span></th><td>−2.26 ± 0.00</td><td>0.41 ± 0.00</td><td>4.80 ± 0.00</td></tr></tbody>
      </table></div>
      <p class="fastica-table-note">Paper-reported outcomes are specific to the original recordings and defined mixing experiment. SAR alone does not determine overall separation performance.</p>
      <div class="fastica-repro">
        <h4>Run the research workflow</h4><p>Open Python research code with documentation for different authorized audio sources.</p>
        <div class="fastica-run-modes">
          <div><small>01 · ORIGINAL STUDY</small><strong>Authorized recordings</strong><p>Repeat the original experiment with permission to access the private source recordings.</p></div>
          <div><small>02 · CUSTOM AUDIO</small><strong>Your own recordings</strong><p>Supply three local audio files; follow the same computational procedure with new results.</p></div>
          <div><small>03 · SYNTHETIC DEMO</small><strong>Without private data</strong><p>Test the implemented workflow using generated demonstration signals.</p></div>
        </div>
        <nav class="fastica-code-actions" aria-label="FastICA code and documentation">
          <a href="https://github.com/beingrazuahmed/fastica-audio-source-separation/blob/main/notebooks/FastICA_Audio_Source_Separation.ipynb" target="_blank" rel="noopener noreferrer">Jupyter notebook ↗</a>
          <a href="https://github.com/beingrazuahmed/fastica-audio-source-separation/blob/main/REPRODUCIBILITY.md" target="_blank" rel="noopener noreferrer">Reproducibility guide ↗</a>
          <a href="https://github.com/beingrazuahmed/fastica-audio-source-separation/blob/main/DATA_AVAILABILITY.md" target="_blank" rel="noopener noreferrer">Data permissions ↗</a>
        </nav>
        <p class="fastica-privacy"><strong>Research ethics:</strong> Code and publication figures are publicly shared; participant recordings are restricted. Results on replacement audio will differ from the paper.</p>
      </div>
    </section>`;
  }

  function portfolioAcademicCase(p={},index=0){
    // Render the dedicated, prototype-featured retinopathy case as part of
    // the normal page render, instead of replacing it after DOM insertion.
    if(String(p.course||'').includes('M.STAT-5110')&&typeof window.MRA_DR_CASE==='function')
      return window.MRA_DR_CASE(p);
    const isFastica=String(p.course||'').includes('STAT-4210');
    const id=isFastica?'fastica-audio-project':'dr-grading-project';
    const degree=isFastica?'B.Sc. research project':'M.S. research project';
    const standing=isFastica?'Published research · Engineering Reports':'Research prototype · non-clinical';
    const steps=isFastica?[
      ['01 / PREPARE','Three audio sources','Standardize recordings and build a specified 3 × 3 mixture'],
      ['02 / COMPARE','FastICA · PCA · NMF','Separate the mixtures using three contrasting approaches'],
      ['03 / EVALUATE','SDR · SIR · SAR','Evaluate reconstructed signals with aligned BSS Eval metrics']
    ]:[
      ['01 / PREPARE','APTOS 2019 + IDRiD','Harmonize five DR grades while retaining the official IDRiD test split'],
      ['02 / MODEL','DenseNet121 + SIFT-BoVW','Compare staged deep, handcrafted and fused feature models'],
      ['03 / EXPLAIN','XGBoost + Grad-CAM++','Evaluate held-out grades and display visual explanations']
    ];
    const limitation=isFastica
      ?'The reported separation scores belong to the specified experimental recordings and mixing design, not an uncontrolled real-world audio benchmark.'
      :'This is a research and screening-oriented demonstration, not clinical diagnostic software. Its test-set metrics do not establish readiness for patient care.';
    const metricCards=(p.metrics||[]).map(m=>`<div class="academic-showcase-metric"><strong>${esc(m.value||'')}</strong><span>${esc(m.label||'')}</span></div>`).join('');
    const stages=steps.map(s=>`<div class="academic-showcase-stage"><small>${esc(s[0])}</small><strong>${esc(s[1])}</strong><span>${esc(s[2])}</span></div>`).join('');
    return `<article class="academic-showcase-case" id="${id}" aria-labelledby="${id}-title">
      <div class="academic-showcase-heading">
        <div class="academic-showcase-titles">
          <div class="academic-showcase-eyebrow"><span>${esc(degree)}</span><span>${esc(standing)}</span><span>${esc(p.grade||'')} academic grade</span></div>
          <h3 id="${id}-title">${esc(p.title||'Academic research project')}</h3>
          <p class="academic-showcase-course">${esc(p.course||'')} · ${esc(p.credits||'')} credits · ${esc(p.level||'')}</p>
        </div>
        <span class="academic-showcase-number" aria-hidden="true">0${index+1}</span>
      </div>
      <div class="academic-showcase-main">
        <div class="academic-showcase-story">
          ${p.focus?`<p class="academic-showcase-focus"><strong>Research focus</strong> ${esc(p.focus)}</p>`:''}
          <p class="academic-showcase-summary">${esc(p.summary||'')}</p>
          <div class="academic-showcase-steps" aria-label="Project methodology">${stages}</div>
        </div>
        ${p.figure?`<figure class="academic-showcase-figure">
          <div class="academic-showcase-image-frame"><img src="${esc(p.figure)}" alt="${esc(p.figureAlt||p.title||'Project figure')}" loading="lazy" decoding="async"></div>
          <figcaption>${esc(p.figureCaption||'Project research visual.')}</figcaption>
        </figure>`:''}
      </div>
      ${metricCards?`<div class="academic-showcase-metrics" aria-label="Reported project evaluation results">${metricCards}</div>`:''}
      <div class="academic-showcase-details">
        <div class="academic-showcase-methods">
          <h4>Methods &amp; techniques</h4>
          <div class="academic-showcase-tags">${(p.methods||[]).map(x=>`<span>${esc(x)}</span>`).join('')}</div>
        </div>
        <div class="academic-showcase-outcome">
          <h4>Research outcome</h4>
          <p>${esc(p.outcome||'')}</p>
          ${p.benchmark?`<p class="academic-showcase-benchmark"><strong>Comparative finding:</strong> ${esc(p.benchmark)}</p>`:''}
          <p class="academic-showcase-limitation"><strong>Scope:</strong> ${esc(limitation)}</p>
        </div>
      </div>
      ${isFastica?fasticaPortfolioReproducibility():''}
      ${isFastica?fasticaPortfolioEvidence():''}
      ${isFastica?publishedProjectCitationPanel('fastica'):''}
      <footer class="academic-showcase-footer">
        <div class="academic-showcase-supervision"><span>Academic supervisor</span><strong>${esc(p.supervisor||'')}</strong></div>
        <div class="academic-showcase-actions">
          <a href="academic.html#academic-projects" class="btn ghost">Full academic record <span aria-hidden="true">↗</span></a>
          ${p.outputUrl?`<a href="${esc(p.outputUrl)}" class="btn primary" target="_blank" rel="noopener noreferrer">Published article · DOI <span aria-hidden="true">↗</span></a>`:''}
          ${isFastica?`<a href="https://github.com/beingrazuahmed/fastica-audio-source-separation" class="btn ghost" target="_blank" rel="noopener noreferrer">Research code &amp; notebook <span aria-hidden="true">↗</span></a>`:''}
        </div>
      </footer>
    </article>`;
  }


  function aiSurveyResearchGallery(){
    const folder='assets/academic/field-survey/ai-survey-figures/';
    const figures=[
      {number:'02',name:'fig02-participant-demographics.webp',title:'Who participated?',alt:'Figure 2: bar charts of 274 male and 96 female respondents and the distribution of urban, rural, and suburban residence',summary:'Respondent gender and residence distributions, with counts and sample percentages.',wide:true},
      {number:'03',name:'fig03-correspondence-analysis.webp',title:'Correspondence analysis',alt:'Figure 3: five panels of correspondence-analysis category maps and biplot-style associations',summary:'Five categorical association maps; exploratory relationships are not causal effects.'},
      {number:'04',name:'fig04-pca-scree-plot.webp',title:'PCA scree plot',alt:'Figure 4: scree plot showing eigenvalues across 33 principal components',summary:'Eigenvalue profile of the 33-variable measurement space.'},
      {number:'05',name:'fig05-retained-component-variables.webp',title:'Retained component themes',alt:'Figure 5: horizontal bar chart of the number of associated variables across nine retained PCA components',summary:'Variables grouped into nine reported component themes.'},
      {number:'06',name:'fig06-dominant-rotated-loadings.webp',title:'Dominant rotated loadings',alt:'Figure 6: horizontal bar chart of highest contributing variable for each retained PCA component',summary:'Leading rotated loading within each retained component.'}
    ];
    const cards=figures.map(f=>`<figure class="survey-evidence-card${f.wide?' survey-evidence-card--wide':''}">
      <a class="survey-evidence-image-link" href="${folder+f.name}" target="_blank" rel="noopener noreferrer" aria-label="Open original-study Figure ${esc(f.number)}: ${esc(f.title)}">
        <img src="${folder+f.name}" loading="lazy" decoding="async" alt="${esc(f.alt)}" onerror="this.parentElement.hidden=true;this.parentElement.nextElementSibling.hidden=false">
      </a>
      <div class="survey-evidence-image-pending" hidden><span>Figure temporarily unavailable. <a href="https://github.com/beingrazuahmed/beingrazuahmed.github.io/tree/main/assets/academic/field-survey/ai-survey-figures" target="_blank" rel="noopener noreferrer">Open gallery on GitHub ↗</a></span></div>
      <figcaption><small>FIGURE ${esc(f.number)} · RESEARCH VISUAL</small><strong>${esc(f.title)}</strong><span>${esc(f.summary)}</span></figcaption>
    </figure>`).join('');
    return `<section class="survey-evidence-section" id="ai-survey-figures" aria-labelledby="survey-evidence-title">
      <header class="survey-evidence-head">
        <div><p class="survey-evidence-kicker">RESEARCH EVIDENCE · SIX ORIGINAL FIGURES</p>
          <h4 id="survey-evidence-title">Understanding AI and employment perceptions</h4>
          <p>Figure 1 documents the study workflow above. The five additional visuals describe the survey cohort and the correspondence-analysis and PCA results. Select a figure for its full web-resolution image.</p>
        </div>
        <a class="survey-evidence-source" href="https://github.com/beingrazuahmed/beingrazuahmed.github.io/tree/main/assets/academic/field-survey/ai-survey-figures" target="_blank" rel="noopener noreferrer">View all figure files ↗</a>
      </header>
      <div class="survey-evidence-highlights" aria-label="Descriptive survey findings">
        <div><small>RESPONDENT PROFILE</small><strong>370</strong><span>Survey participants at PUST</span></div>
        <div><small>GENDER DISTRIBUTION</small><strong>74.1%</strong><span>Male respondents (274 of 370)</span></div>
        <div><small>RESIDENCE</small><strong>55.7%</strong><span>Urban respondents (206 of 370)</span></div>
        <div><small>COMPONENT THEMES</small><strong>9</strong><span>Retained themes displayed in Figure 5</span></div>
      </div>
      <div class="survey-evidence-grid">${cards}</div>
      <p class="survey-evidence-disclaimer"><strong>Interpretation:</strong> These graphics document descriptive and multivariate analysis of respondents at one university; they do not establish nationally representative patterns or causal employment effects. Figure attribution: Ahmed and study collaborators, AI-employment research, 2026. No respondent-level records are published here.</p>
    </section>`;
  }

  function fieldSurveyProjectCase(){
    const f=D.fieldSurvey||{}, conf=f.conference||{}, article=f.article||{};
    const evidence=(conf.contributions||[]).find(item=>String(item.paperId||'')===String(conf.paperId||''))?.evidence||[];
    const link=(type,label)=>{
      const entry=evidence.find(item=>item.type===type && item.href);
      return entry?`<a href="${esc(entry.href)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`:'';
    };
    return `<section class="section field-survey-project-section" id="field-survey-project"><div class="container">
      <header class="survey-project-head">
        <div><span class="section-kicker">STATISTICAL FIELD SURVEY · FIRST-AUTHOR PUBLISHED RESEARCH</span>
          <h2>${esc(article.title||'Perceptions of Artificial Intelligence and Its Implications for Employment in Bangladesh')}</h2>
          <p class="survey-project-official-note"><strong>Official published journal article title.</strong> Developed from a supervised B.Sc. statistical field survey, presented at ICRAST 2025 and accepted by the <em>International Journal of Statistical Sciences</em> on 2 September 2026; published online 6 December 2026.</p>
        </div>
        <a class="btn ghost" href="academic.html#academic-fieldwork">Full academic record <span aria-hidden="true">↗</span></a>
      </header>
      <article class="survey-project-case" aria-labelledby="survey-project-title">
        <div class="survey-project-main">
          <div>
            <div class="survey-project-eyebrow">
              <span>${esc(f.courseCode||'STAT-4110')}</span><span>${esc(f.credits||2)} credits</span><span>Grade ${esc(f.grade||'')}</span><span>Primary field-survey data</span>
            </div>
            <h3 id="survey-project-title">Study design, sampling and statistical analysis</h3>
            <p>This collaborative B.Sc. field survey investigated perceptions of how artificial intelligence may affect employment and the labour market. The project combined a structured questionnaire with proportionate stratified random sampling and statistical analysis of respondent attitudes.</p>
            <p>Participants were surveyed using a five-point Likert instrument. The work included socio-demographic and attitudinal variables and explored relationships using methods including correspondence analysis and principal component analysis.</p>
            <div class="survey-project-info">
              <p><strong>Research team:</strong> ${esc((f.team||[]).join(' · '))}</p>
              <p><strong>Academic supervisor:</strong> ${esc(f.supervisor||'')}</p>
              <p><strong>Study design:</strong> ${esc(f.design||'')}</p>
            </div>
          </div>
          ${f.workflowAsset?`<figure class="survey-project-figure">
            <div class="survey-project-figure-top">Research methodology · Survey workflow</div>
            <div class="survey-project-image"><img src="${esc(f.workflowAsset)}" alt="Workflow diagram of the PUST statistical field survey on AI and employment perceptions" loading="lazy" decoding="async"></div>
            <figcaption>${esc(f.workflowCaption||'Survey data-collection and analysis workflow.')}</figcaption>
          </figure>`:''}
        </div>
        <div class="survey-project-metrics" aria-label="Field survey study design statistics">
          <div><strong>4,795</strong><span>Target population at PUST</span></div>
          <div><strong>370</strong><span>Survey participants</span></div>
          <div><strong>33</strong><span>Variables · 8 socio-demographic + 25 attitudinal</span></div>
        </div>
        ${aiSurveyResearchGallery()}
        <div class="survey-project-bottom-grid">
          <div>
            <h4>Research &amp; statistical methods</h4>
            <ul>
              <li>Proportionate stratified random sampling</li>
              <li>Questionnaire survey and interviews</li>
              <li>Five-point Likert-scale measurement</li>
              <li>Correspondence analysis and PCA</li>
            </ul>
          </div>
          <div>
            <h4>Conference dissemination</h4>
            <p><strong>${esc(conf.shortName||'ICRAST 2025')}</strong> · ${esc(conf.date||'')}</p>
            <p>${esc(conf.presentation||'Oral Presentation')} · ${esc(conf.role||'Presenting Author')} · Paper ${esc(conf.paperId||'440')}${conf.page?` · ${esc(conf.page)}`:''}</p>
            <div class="survey-project-links">
              ${link('certificate','Certificate')}
              ${link('proceedings','Book of Abstracts')}
              ${link('slides','Presentation slides')}
            </div>
          </div>
          <div>
            <h4>Published journal article</h4>
            <p><span class="badge">${esc(article.status||'Published')} · ${esc(article.role||'First Author')}</span></p>
            <p><strong>${esc(article.title||'')}</strong></p>
            <p>${esc(article.journal||'')}${article.acceptedDate?` · Accepted ${esc(article.acceptedDate)}`:''}</p>
            <p>Published online ${esc(article.publishedDate||'')}. ${esc(article.issue||'')}. This is the final journal article title; the earlier field-survey and ICRAST presentation were stages of the same research programme.</p>
            <div class="link-row publication-link-row" role="group" aria-label="Field survey journal publication links">${publicationBrandLinks(outputDiscoveryLinks('ai-employment'))}</div>
            <div class="survey-project-links"><a href="publications.html#output-ai-employment">Full publication record ↗</a></div>
          </div>
        </div>
        ${publishedProjectCitationPanel('ai-employment')}
        <footer class="survey-project-footer">
          <p><strong>Research progression:</strong> Undergraduate statistical field survey → ICRAST 2025 oral presentation → published peer-reviewed article. Descriptive sample statistics are presented as documented study characteristics, not as nationally representative estimates.</p>
          <a class="btn primary" href="academic.html#academic-fieldwork">View complete survey evidence <span aria-hidden="true">↗</span></a>
        </footer>
      </article>
    </div></section>`;
  }


  function ckdProjectExtras(){
    const root='https://github.com/beingrazuahmed/ckd-risk-factors-stacking-ml';
    const figs=[
      {n:11,file:'fig11-uci-accuracy.webp',group:'UCI CKD · BENCHMARK',title:'Model accuracy comparison',detail:'Published accuracy across methods on the UCI CKD dataset.'},
      {n:21,file:'fig21-simulated-accuracy.webp',group:'SYNTHETIC · BENCHMARK',title:'Synthetic study performance',detail:'Published accuracy on the simulated 1,000-record dataset.'},
      {n:16,file:'fig16-uci-bootstrap-accuracy.webp',group:'UCI CKD · BOOTSTRAP',title:'UCI accuracy and 95% CI',detail:'Bootstrap confidence intervals for UCI CKD test accuracy.'},
      {n:26,file:'fig26-simulated-bootstrap-accuracy.webp',group:'SYNTHETIC · BOOTSTRAP',title:'Synthetic accuracy and 95% CI',detail:'Bootstrap confidence intervals for synthetic CKD accuracy.'},
      {n:2,file:'fig02-class-distribution.webp',group:'DATA PREPARATION',title:'Class balance & SMOTE',detail:'Class distributions including outer-training SMOTE.'},
      {n:3,file:'fig03-correlation-heatmap.webp',group:'EXPLORATORY ANALYSIS',title:'Numerical correlation heatmap',detail:'Study-variable correlations; not causal estimates.'},
      {n:4,file:'fig04-feature-importance.webp',group:'PREDICTOR ANALYSIS',title:'Feature importance',detail:'Random Forest predictor-importance ranking.'},
      {n:6,file:'fig06-train-test-accuracy.webp',group:'UCI CKD · DIAGNOSTICS',title:'Train vs test accuracy',detail:'Model-level training and testing accuracy comparisons.'}
    ];
    const preview='https://raw.githubusercontent.com/beingrazuahmed/ckd-risk-factors-stacking-ml/main/figures/';
    const card=f=>`<a class="ckdx-image-card" href="${root}/blob/main/figures/${f.file}" target="_blank" rel="noopener noreferrer" aria-label="Open publication Figure ${f.n}: ${esc(f.title)}"><figure>
        <div class="ckdx-figure-view"><img src="${preview+f.file}" alt="${esc(f.detail)}" loading="lazy" decoding="async" onerror="this.hidden=true;this.nextElementSibling.hidden=false">
          <span class="ckdx-image-pending" hidden>Figure preview unavailable. Select the card to view the original figure on GitHub.</span></div>
        <figcaption><small>FIGURE ${f.n} · ${esc(f.group)}</small><strong>${esc(f.title)}</strong><span>${esc(f.detail)}</span></figcaption>
      </figure></a>`;
    return `<section class="ckdx-section ckdx-section--methods" aria-labelledby="ckdx-code-title">
      <div class="ckdx-head"><div><p class="ckdx-kicker">REPRODUCIBLE RESEARCH · PYTHON</p>
        <h4 id="ckdx-code-title">Explore the complete research methodology</h4>
        <p>Three open Jupyter notebooks—including the complete published research workflow—plus source-code checks, data provenance, and transparent scientific limitations.</p></div>
        <a href="${root}" target="_blank" rel="noopener noreferrer">Open GitHub repository ↗</a>
      </div>
      <div class="ckdx-modes">
        <div><small>01 · PUBLIC BENCHMARK</small><strong>400 UCI CKD records</strong><p>Fetch the official data and run the published UCI benchmark code.</p></div>
        <div><small>02 · REPRODUCIBLE SIMULATION</small><strong>1,000 synthetic records</strong><p>Generate research-specific synthetic data and run the companion analysis.</p></div>
        <div><small>03 · INTERPRETATION</small><strong>Bootstrap &amp; model audit</strong><p>Review selected features, stacking metrics, 95% intervals and validation caveats.</p></div>
      </div>
      <div class="ckdx-links">
        <a href="${root}/blob/main/notebooks/CKD_Full_Research_Workflow.ipynb" target="_blank" rel="noopener noreferrer">Full research workflow ↗</a>
        <a href="${root}/blob/main/notebooks/CKD_UCI_Benchmark.ipynb" target="_blank" rel="noopener noreferrer">UCI notebook ↗</a>
        <a href="${root}/blob/main/notebooks/CKD_Synthetic_Study.ipynb" target="_blank" rel="noopener noreferrer">Synthetic notebook ↗</a>
        <a href="${root}/blob/main/REPRODUCIBILITY.md" target="_blank" rel="noopener noreferrer">Reproducibility guide ↗</a>
        <a href="${root}/blob/main/METHODS_AND_LIMITATIONS.md" target="_blank" rel="noopener noreferrer">Limitations ↗</a>
        <a href="${root}/actions/workflows/quality.yml" target="_blank" rel="noopener noreferrer">Automated code checks ↗</a>
        <a href="${root}/blob/main/figures/FIGURE_RIGHTS.md" target="_blank" rel="noopener noreferrer">Figure rights ↗</a>
        <a href="https://archive.ics.uci.edu/dataset/336/chronic+kidney+disease" target="_blank" rel="noopener noreferrer">Official UCI data ↗</a>
      </div>
      <p class="ckdx-note"><strong>Research scope:</strong> The published article reports 100.0% UCI and 96.7% synthetic accuracy. Automated repository checks passed on 5 November 2026, but these tests do not independently reproduce the paper’s numerical results or establish clinical validity. The original stacking implementation has documented preprocessing and internal-validation limitations. Not for clinical diagnosis.</p>
    </section>
    <section class="ckdx-section" id="ckd-research-figures" aria-labelledby="ckdx-fig-title">
      <div class="ckdx-head"><div><p class="ckdx-kicker">ORIGINAL RESEARCH FIGURES · PERFORMANCE &amp; UNCERTAINTY</p>
        <h4 id="ckdx-fig-title">Real benchmark vs synthetic study</h4>
        <p>Compare published accuracy and bootstrap confidence intervals across both study branches. Open the full-resolution figure by selecting its card.</p></div>
        <a href="${root}/tree/main/figures" target="_blank" rel="noopener noreferrer">All 9 figures ↗</a>
      </div>
      <figure class="ckdx-kdigo-card" id="ckd-figure-1" aria-labelledby="ckdx-fig01-title">
        <figcaption class="ckdx-kdigo-heading">
          <span class="ckdx-reference-number" aria-hidden="true">01</span>
          <span class="ckdx-reference-content">
            <small>FIGURE 1 · KDIGO 2024 · RISK STRATIFICATION</small>
            <strong id="ckdx-fig01-title">Prognosis of CKD by GFR and albuminuria categories</strong>
            <span>GFR categories G1–G5 across albuminuria groups A1–A3, directly visualized from the KDIGO 2024 risk classifications.</span>
          </span>
        </figcaption>
        <div class="ckdx-kdigo-chart">
          <div class="ckdx-kdigo-chart-title">KDIGO: Prognosis of CKD by GFR and albuminuria categories</div>
          <div class="ckdx-kdigo-chart-scroll" role="region" aria-label="Figure 1: KDIGO 2024 risk classification matrix; scroll horizontally on small screens" tabindex="0">
            <table class="ckdx-kdigo-risk-table">
              <caption>Color-coded CKD prognosis risk by GFR stage and albuminuria category, following KDIGO 2024.</caption>
              <colgroup><col class="ckdx-kdigo-col-stage"><col class="ckdx-kdigo-col-desc"><col class="ckdx-kdigo-col-range"><col class="ckdx-kdigo-col-risk"><col class="ckdx-kdigo-col-risk"><col class="ckdx-kdigo-col-risk"></colgroup>
              <thead>
                <tr><th scope="colgroup" colspan="3">GFR categories (mL/min/1.73 m²)</th><th scope="colgroup" colspan="3">Persistent albuminuria categories · Description and range</th></tr>
                <tr class="ckdx-kdigo-subheaders">
                  <th scope="col">Category</th><th scope="col">Description</th><th scope="col">GFR</th>
                  <th scope="col"><strong>A1</strong><span>Normal to mildly increased</span><em>&lt;30 mg/g<br>&lt;3 mg/mmol</em></th>
                  <th scope="col"><strong>A2</strong><span>Moderately increased</span><em>30–300 mg/g<br>3–30 mg/mmol</em></th>
                  <th scope="col"><strong>A3</strong><span>Severely increased</span><em>&gt;300 mg/g<br>&gt;30 mg/mmol</em></th>
                </tr>
              </thead>
              <tbody>
                <tr><th scope="row">G1</th><td>Normal or high</td><td>≥90</td><td class="ckdx-risk-low">Low risk</td><td class="ckdx-risk-moderate">Moderately increased</td><td class="ckdx-risk-high">High risk</td></tr>
                <tr><th scope="row">G2</th><td>Mildly decreased</td><td>60–89</td><td class="ckdx-risk-low">Low risk</td><td class="ckdx-risk-moderate">Moderately increased</td><td class="ckdx-risk-high">High risk</td></tr>
                <tr><th scope="row">G3a</th><td>Mildly to moderately decreased</td><td>45–59</td><td class="ckdx-risk-moderate">Moderately increased</td><td class="ckdx-risk-high">High risk</td><td class="ckdx-risk-very-high">Very high risk</td></tr>
                <tr><th scope="row">G3b</th><td>Moderately to severely decreased</td><td>30–44</td><td class="ckdx-risk-high">High risk</td><td class="ckdx-risk-very-high">Very high risk</td><td class="ckdx-risk-very-high">Very high risk</td></tr>
                <tr><th scope="row">G4</th><td>Severely decreased</td><td>15–29</td><td class="ckdx-risk-very-high">Very high risk</td><td class="ckdx-risk-very-high">Very high risk</td><td class="ckdx-risk-very-high">Very high risk</td></tr>
                <tr><th scope="row">G5</th><td>Kidney failure</td><td>&lt;15</td><td class="ckdx-risk-very-high">Very high risk</td><td class="ckdx-risk-very-high">Very high risk</td><td class="ckdx-risk-very-high">Very high risk</td></tr>
              </tbody>
            </table>
          </div>
          <div class="ckdx-kdigo-legend" aria-label="Risk color legend">
            <span><i class="ckdx-risk-low" aria-hidden="true"></i>Low risk*</span>
            <span><i class="ckdx-risk-moderate" aria-hidden="true"></i>Moderately increased risk</span>
            <span><i class="ckdx-risk-high" aria-hidden="true"></i>High risk</span>
            <span><i class="ckdx-risk-very-high" aria-hidden="true"></i>Very high risk</span>
          </div>
          <p class="ckdx-kdigo-legend-note">* If no other markers of kidney disease are present, G1/A1 or G2/A1 does not itself indicate CKD. This grid summarizes population-level prognosis categories and is not an individual clinical assessment.</p>
        </div>
        <div class="ckdx-kdigo-footer">
          <span><strong>Source: KDIGO (2024).</strong> Risk categories independently formatted as an accessible web chart based on <em>KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease</em>. The guideline artwork is not copied or rehosted.</span>
          <a href="https://kdigo.org/guidelines/ckd-evaluation-and-management/" target="_blank" rel="noopener noreferrer">View official KDIGO source ↗</a>
        </div>
      </figure>
      <div class="ckdx-grid">${figs.slice(0,4).map(card).join('')}</div>
      <details class="ckdx-details"><summary><span>Explore other preprocessing and diagnostic figures</span><span>Figures 2–4 &amp; 6 · Expand +</span></summary>
        <div class="ckdx-grid">${figs.slice(4).map(card).join('')}</div></details>
      <p class="ckdx-note"><strong>Figure attribution:</strong> Figures 2–6, 11, 16, 21 and 26: Ahmed, Rakib, Shiddik &amp; Reza (2025), <em>International Journal of Statistical Sciences</em>. Figure 1: CKD risk classification categories from KDIGO (2024), redrawn as an accessible web chart with source credit; no KDIGO source artwork is redistributed by this website. The MIT software license does not cover article figures.</p>
    </section>`;
  }

  function ckdProjectCase(){
    const p=(D.outputs||[]).find(x=>x.id==='ckd')||{};
    const authors=(p.publicationAuthors||[]).map(x=>x.name).filter(Boolean).join(' · ');
    const articleUrl=p.doi||'https://doi.org/10.3329/ijss.v25i2.85732';
    const figure=p.visual||'https://raw.githubusercontent.com/beingrazuahmed/ckd-risk-factors-stacking-ml/main/figures/fig05-methodology-workflow.webp';
    return `<section class="section alt ckd-project-section" id="ckd-prediction-project"><div class="container">
      <header class="ckd-project-head">
        <div>
          <span class="section-kicker">Published biomedical data science · First-author research</span>
          <h2>Chronic Kidney Disease <span>— Risk factors &amp; stacking machine learning</span></h2>
          <p>A published statistical-learning study examining predictive CKD indicators, complementary feature-selection approaches, and stacked classification models across a benchmark and a simulated dataset.</p>
        </div>
        <a class="btn ghost" href="${esc(articleUrl)}" target="_blank" rel="noopener noreferrer">Read published paper <span aria-hidden="true">↗</span></a>
      </header>
      <article class="ckd-case" aria-labelledby="ckd-project-title">
        <div class="ckd-main">
          <div>
            <div class="ckd-tags">
              <span>First author</span><span>Peer-reviewed publication · 2025</span><span>Biomedical machine learning</span><span>Feature-selection consensus</span>
            </div>
            <h3 id="ckd-project-title">${esc(p.title||'Identification of Predisposing Risk Factors for Chronic Kidney Disease and Optimizing Disease Prediction Using a Stacking Machine Learning Algorithm')}</h3>
            <p>The study combined statistical feature analysis with predictive machine learning to identify informative CKD-associated variables and compare classification performance. It evaluated a 400-record UCI clinical benchmark with 24 predictor features, alongside 1,000 synthetically simulated observations.</p>
            <p>Six feature-selection approaches informed a majority-vote consensus. A stacking ensemble was then evaluated alongside individual learning algorithms, supported by data-preprocessing safeguards and bootstrap confidence intervals.</p>
            <div class="ckd-pipeline" aria-label="CKD project analysis pipeline">
              <div class="ckd-stage"><small>01 · PREPARE</small><strong>Clean &amp; rebalance</strong><span>Imputation · outlier handling · scaling · training-only SMOTE</span></div>
              <div class="ckd-stage"><small>02 · SELECT</small><strong>Consensus features</strong><span>LR · RFE · RF · mutual information · χ² · PCA</span></div>
              <div class="ckd-stage"><small>03 · EVALUATE</small><strong>Stacking + benchmarks</strong><span>Classification metrics · bootstrap confidence intervals</span></div>
            </div>
            <div class="ckd-actions">
              <a class="btn primary" href="${esc(articleUrl)}" target="_blank" rel="noopener noreferrer">Published article · DOI <span aria-hidden="true">↗</span></a>
              <a class="btn ghost" href="https://github.com/beingrazuahmed/ckd-risk-factors-stacking-ml" target="_blank" rel="noopener noreferrer">Research code &amp; notebooks <span aria-hidden="true">↗</span></a><a class="btn ghost" href="publications.html#output-ckd">Publication record <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          <figure class="ckd-figure">
            <div class="ckd-figure-top">Featured research visualization · Figure 5 · Methodology workflow</div>
            <a class="ckd-figure-frame ckd-figure-frame-link" href="https://github.com/beingrazuahmed/ckd-risk-factors-stacking-ml/blob/main/figures/fig05-methodology-workflow.webp" target="_blank" rel="noopener noreferrer" aria-label="Open original published Figure 5: complete CKD methodology workflow"><img src="${esc(figure)}" alt="Published Figure 5: methodological workflow for CKD analysis, feature selection, model evaluation and stacking machine learning" loading="lazy" decoding="async"></a>
            <figcaption><strong>Figure 5 — Complete methodology workflow.</strong> A visual overview of CKD data preparation, feature selection, classification and stacking evaluation. Select the image to open the full-resolution figure.</figcaption>
          </figure>
        </div>
        <div class="ckd-evidence-strip" aria-label="Published study datasets and reported test accuracy">
          <div><strong>400</strong><span>UCI CKD benchmark records</span></div>
          <div><strong>1,000</strong><span>Synthetically simulated records</span></div>
          <div><strong>100.0%</strong><span>Reported accuracy · UCI CKD data</span></div>
          <div><strong>96.7%</strong><span>Reported accuracy · simulated data</span></div>
        </div>
        <div class="ckd-detail-grid">
          <div>
            <h4>Predictive variables</h4>
            <p>Frequently selected variables in the UCI analysis included serum creatinine, hemoglobin, packed cell volume, red blood cell count, specific gravity, albumin, hypertension, diabetes, sugar and appetite.</p>
            <p>These are model-selected indicators, not causal-effect estimates.</p>
          </div>
          <div>
            <h4>Methods &amp; validation</h4>
            <ul>
              <li>Median/mode imputation and Z-score outlier capping</li>
              <li>Min–max scaling and training-only SMOTE</li>
              <li>Six feature selectors with majority-vote consensus</li>
              <li>Stacking ensemble and individual classifier comparisons</li>
              <li>Bootstrap 95% confidence intervals</li>
            </ul>
          </div>
          <div>
            <h4>Published outcome</h4>
            <p><strong>${esc(p.venue||'International Journal of Statistical Sciences')}</strong></p>
            <p>${esc(p.citation||'Vol. 25(2), pp. 1–32, 2025')} · ${esc(p.role||'First Author')}</p>
            ${authors?`<p><strong>Authors:</strong> ${esc(authors)}</p>`:''}
            <p>The research offers a reproducible comparative framework for analysing CKD-associated predictors and evaluating stacking-based prediction.</p>
          </div>
        </div>
        ${ckdProjectExtras()}
        ${publishedProjectCitationPanel('ckd')}
        <footer class="ckd-bottom">
          <p><strong>Interpretation &amp; limitations:</strong> Results are specific to the UCI benchmark and a synthetic dataset; the simulated sample is not an independent external clinical cohort. High test accuracy does not establish clinical deployment readiness, and broader external or prospective validation would be necessary.</p>
          <a class="btn ghost" href="${esc(articleUrl)}" target="_blank" rel="noopener noreferrer">Open journal DOI <span aria-hidden="true">↗</span></a>
        </footer>
      </article>
    </div></section>`;
  }

  function projects(){return `${typeof window.MRA_PROJECT_HUB_RENDER==='function' ? window.MRA_PROJECT_HUB_RENDER() : pageHero('Projects & Prototypes','Research prototypes, analytical projects and reproducible workflows.')}
      <div class="project-index-bar" id="project-index-bar"><div class="container project-index-shell">
        <button class="project-index-arrow" id="projectIndexPrev" type="button" aria-label="Scroll project submenu left" aria-controls="projectPortfolioIndex">‹</button>
        <nav class="project-portfolio-index" id="projectPortfolioIndex" data-project-jump-nav aria-label="Explore project collections">
        <a href="#projects-overview"><strong>00</strong> Overview</a>
        <a href="#bazarbondhu-ai"><strong>01</strong> BazarBondhu AI</a>
        <a href="#ask-razu-ai-project"><strong>02</strong> Ask Razu AI</a>
        <a href="#field-survey-project" title="Perceptions of Artificial Intelligence and Its Implications for Employment in Bangladesh"><strong>03</strong> AI &amp; Employment · Field Survey</a>
        <a href="#ckd-prediction-project"><strong>04</strong> CKD · Stacking ML</a>
        <a href="#hcv-mice-median-project" title="Comparative Evaluation of Hybrid MICE–Median Missing-Value Reconstruction and Downstream Hepatitis C Prediction Using Machine Learning"><strong>05</strong> HCV · Hybrid MICE–Median</a>
        <a href="#heart-bsccfs-project"><strong>06</strong> Heart Disease · BS-CCFS</a>
        <a href="#dib-food-dataset-project" title="PUST Cafeteria Food Image Dataset: Real-World Bangladeshi Meal-Platter Images with Bounding-Box and Polygon Annotations" aria-label="PUST Cafeteria Food Image Dataset project"><strong>07</strong> PUST Cafeteria Food Image Dataset</a>
        <a href="#fastica-audio-project"><strong>08</strong> FastICA · Published</a>
        <a href="#dr-grading-project" title="A Deep Learning and Handcrafted Feature Fusion Framework for Automated Diabetic Retinopathy Grading from Retinal Fundus Images"><strong>09</strong> Diabetic Retinopathy · Fusion</a>
        <a href="#dengue-bmc-project" title="Nationwide Evaluation of District-Informed Bottom-Up and Direct National Approaches for One-Week-Ahead Forecasting of Dengue Hospital Admissions in Bangladesh"><strong>10</strong> Dengue · BMC Public Health</a>
        <a href="#project-learning-paths"><strong>11</strong> Learning paths</a>
        <a href="#active-project-directions"><strong>12</strong> Current directions</a>
        </nav>
        <button class="project-index-arrow" id="projectIndexNext" type="button" aria-label="Scroll project submenu right" aria-controls="projectPortfolioIndex">›</button>
      </div></div>
      <div class="prh-dossiers-intro" id="prh-dossiers"><div class="container"><div><small>IN-DEPTH PROJECT CASE STUDIES</small><h2>Methods, results and original evidence</h2><p>Explore the complete studies and working prototypes below. The portfolio directory above provides a faster way to navigate directly to any project.</p></div></div></div>
      <section class="section bazarbondhu-project-section" id="bazarbondhu-ai"><div class="container">
        <div class="bazarbondhu-case-heading">
          <span class="section-kicker">Featured applied AI · Public interactive demo</span>
          <h2>BazarBondhu AI <span>— Budget-aware grocery planning for Bangladesh</span></h2>
          <p>Team SocioNova · <strong>Md. Razu Ahmed</strong> (Team Leader &amp; Co-developer) · <a href="network-ziaul-haque.html"><strong>Muhammad Ziaul Haque</strong></a> (Co-developer &amp; Course Partner) · AI Navigator Autumn Cohort 2026 capstone · Working demonstration prototype</p>
        </div>
        <article class="bazarbondhu-case">
          <div class="bazarbondhu-case-main">
            <div class="bazarbondhu-case-meta"><span>Household affordability</span><span>Explainable decision support</span><span>Privacy-aware local prototype</span></div>
            <h3>An Explainable, Budget-Constrained Grocery Planning Assistant for Bangladeshi Households</h3>
            <p>Co-developed by AI Navigator course partners Md. Razu Ahmed (Team Leader) and Muhammad Ziaul Haque under Team SocioNova (Autumn Cohort 2026; Batch/Group AU26SA2), BazarBondhu AI demonstrates how a household can explore grocery quantities within a limited budget, compare hypothetical prices, and examine price-increase scenarios through clear, inspectable calculations.</p>
            <div class="bazarbondhu-method-flow" aria-label="BazarBondhu AI workflow">
              <div><small>01 · INPUT</small><strong>Budget, item prices & quantities</strong></div>
              <span aria-hidden="true">→</span>
              <div><small>02 · PROCESS</small><strong>Bounded allocation + TF-IDF intents</strong></div>
              <span aria-hidden="true">→</span>
              <div><small>03 · OUTPUT</small><strong>Planning scenarios & CSV export</strong></div>
            </div>
            <div class="bazarbondhu-case-actions"><a class="btn primary" href="bazarbondhu-ai/" target="_blank" rel="noopener noreferrer">Open live prototype <span aria-hidden="true">↗</span></a><a class="btn ghost" href="#bazarbondhu-methods">Methods & ethical safeguards <span aria-hidden="true">↗</span></a><a class="btn ghost" href="gallery.html#ai-navigator-2026-certificate">Razu’s programme certificate <span aria-hidden="true">↗</span></a></div>
          </div>
          <aside class="bazarbondhu-case-side" id="bazarbondhu-methods">
            <div class="bazarbondhu-case-brand"><strong>BB<span>AI</span></strong><small>TEAM SOCIONOVA</small></div>
            <div class="bazarbondhu-case-capabilities"><h4>Demonstrated capabilities</h4><ul><li>Editable household grocery budgets</li><li>Explainable constrained planning</li><li>Illustrative seller-price comparison</li><li>Hypothetical price-increase simulation</li><li>Limited offline English/Bangla assistant</li><li>Price evidence log & CSV export</li></ul></div>
            <p class="bazarbondhu-case-disclaimer"><strong>Prototype disclosure.</strong> Starter prices are illustrative, not live verified market prices. The limited TF-IDF assistant is not a generative language model. Local user-entered evidence is not independently verified; nutrition recommendations are not medical advice.</p>
          </aside>
        </article>
        <section class="bazarbondhu-gallery" aria-labelledby="bazarbondhu-visuals-title">
          <div class="bazarbondhu-gallery-heading">
            <div><span class="section-kicker">Prototype walkthrough · Actual interface captures</span>
              <h3 id="bazarbondhu-visuals-title">Inside BazarBondhu AI</h3>
              <p>Four real screens from the interactive Team SocioNova demonstration, showing the calculation workflow rather than a concept mock-up.</p>
            </div>
            <a class="btn ghost" href="bazarbondhu-ai/" target="_blank" rel="noopener noreferrer">Explore the complete application <span aria-hidden="true">↗</span></a>
          </div>
          <div class="bazarbondhu-gallery-grid">
            <figure class="bazarbondhu-visual-card bazarbondhu-visual-featured">
              <a href="bazarbondhu-ai/?view=overview" target="_blank" rel="noopener noreferrer" aria-label="Explore BazarBondhu AI dashboard"><img src="assets/academic/projects/bazarbondhu/dashboard.png" alt="BazarBondhu AI dashboard with monthly budget summary, grocery spending indicators and household expense controls." width="1440" height="900" loading="lazy" decoding="async"></a>
              <figcaption><span>01 / Dashboard</span><strong>Household affordability at a glance</strong><small>Income, grocery allowance, basket cost, and spending summaries</small></figcaption>
            </figure>
            <figure class="bazarbondhu-visual-card">
              <a href="bazarbondhu-ai/?view=basket" target="_blank" rel="noopener noreferrer" aria-label="Explore BazarBondhu grocery planner"><img src="assets/academic/projects/bazarbondhu/grocery-planner.png" alt="BazarBondhu AI grocery planner showing editable sample item prices, quantities and budget-constrained basket planning." width="1440" height="900" loading="lazy" decoding="async"></a>
              <figcaption><span>02 / Grocery planner</span><strong>Build a budget-aware basket</strong><small>Adjust illustrative prices, quantities, and item priorities</small></figcaption>
            </figure>
            <figure class="bazarbondhu-visual-card">
              <a href="bazarbondhu-ai/?view=insights" target="_blank" rel="noopener noreferrer" aria-label="Explore BazarBondhu price scenarios"><img src="assets/academic/projects/bazarbondhu/price-scenarios.png" alt="BazarBondhu AI hypothetical grocery-price increase scenario showing recalculated cost, spending gap and category chart." width="1440" height="900" loading="lazy" decoding="async"></a>
              <figcaption><span>03 / Price scenarios</span><strong>Stress-test household affordability</strong><small>See the impact of a hypothetical 25% price increase</small></figcaption>
            </figure>
            <figure class="bazarbondhu-visual-card">
              <a href="bazarbondhu-ai/?view=assistant" target="_blank" rel="noopener noreferrer" aria-label="Explore BazarBondhu assistant"><img src="assets/academic/projects/bazarbondhu/ai-assistant.png" alt="BazarBondhu AI limited offline natural-language assistant answering an illustrative budget and price-increase question." width="1440" height="900" loading="lazy" decoding="async"></a>
              <figcaption><span>04 / AI assistant</span><strong>Explain the calculations in plain language</strong><small>Bounded, offline answers based on the application state</small></figcaption>
            </figure>
          </div>
          <p class="bazarbondhu-gallery-note">Captured from the working demonstration. All starter grocery prices are illustrative rather than verified live market quotations; the assistant is a limited intent-matching tool, not a generative chatbot.</p>
        </section>
      </div></section>
      ${typeof window.MRA_ASK_PROJECT==='function'?window.MRA_ASK_PROJECT():''}
      ${fieldSurveyProjectCase()}
      ${ckdProjectCase()}
      ${typeof window.MRA_HCV_CASE==='function'?window.MRA_HCV_CASE():''}
      ${typeof window.MRA_HEART_CASE==='function'?window.MRA_HEART_CASE():''}
      ${typeof window.MRA_DIB_CASE==='function'?window.MRA_DIB_CASE():''}
      <section class="section academic-showcase-section" id="supervised-projects"><div class="container">
        <div class="academic-showcase-intro">
          <div><span class="section-kicker">Supervised academic research · Evidence and outcomes</span>
          <h2>From statistical projects to reproducible research</h2>
          <p>Two supervised research projects from the B.Sc. and M.S. programmes at Pabna University of Science and Technology—presented with their documented workflows, research figures, evaluation results and outcomes.</p></div>
          <a class="btn ghost" href="academic.html#academic-projects">Explore the Academic section <span aria-hidden="true">↗</span></a>
        </div>
        <nav class="academic-showcase-jump" data-section-jump-nav aria-label="Academic project quick links">
          <a href="#fastica-audio-project">B.Sc. · Audio separation</a>
          <a href="#dr-grading-project" title="A Deep Learning and Handcrafted Feature Fusion Framework for Automated Diabetic Retinopathy Grading from Retinal Fundus Images">M.S. · Diabetic Retinopathy</a>
        </nav>
        <div class="academic-showcase-stack">${(D.academicProjects||[]).map(portfolioAcademicCase).join('')}</div>
      </div></section>
      ${typeof window.MRA_DENGUE_CASE==='function'?window.MRA_DENGUE_CASE():''}
      <section class="section knowledge-path-section" id="project-learning-paths"><div class="container">
        <div class="knowledge-path-section-head"><div><div class="section-kicker">FROM PROJECTS TO LEARNING</div><h2>Research articles &amp; academic notes</h2><p>Explore methods, assumptions and statistical interpretation connected to the documented case studies. Unpublished work is identified by its actual status.</p></div><a href="resources.html#research-learning-paths">Explore learning library ↗</a></div>
        ${window.MRA_KNOWLEDGE?window.MRA_KNOWLEDGE.tracks():''}
      </div></section>
      <section class="section alt" id="active-project-directions"><div class="container">${sectionHead('Active projects','Current directions','Selected public-safe ongoing research directions, distinct from completed academic coursework projects.')}<div class="grid grid-3">${(D.ongoing||[]).map(x=>`<article class="card"><span class="badge">${esc(x.status||'In progress')}</span><h3>${esc(x.title)}</h3><p>${esc(x.objective||x.summary||x.description||'')}</p>${tags(x.methods||x.tags||[])}</article>`).join('')}</div></div></section>`;}

  function contact(){
  const email=D.profile?.email||'razuahmed038@gmail.com',affiliation=D.profile?.affiliation||'Department of Statistics and Data Science, Pabna University of Science and Technology (PUST)',portrait=D.profile?.image||'assets/profile/razu-portrait.JPG';
  const brands={'Google Scholar':'google-scholar','ORCID':'orcid','Scopus':'scopus','Web of Science':'web-of-science','ResearchGate':'researchgate','Semantic Scholar':'semantic-scholar','SciProfiles':'sciprofiles','Scilit':'scilit','LinkedIn':'linkedin','GitHub':'github','Kaggle':'kaggle','Academia.edu':'academia','X':'x','Instagram':'instagram','Facebook':'facebook'};
  // Match Academic and Network profile logos. Prefer shared local assets and
  // the same brand favicons already used by the portfolio's scholarly profiles.
  // Use crisp local brand vectors. Shared academic assets stay consistent.
  const academicShared={'Scopus':'assets/academic/logos/scopus-circle.png','Web of Science':'assets/academic/journals/engineering-reports/web-of-science.webp','SciProfiles':'assets/academic/logos/contact/sciprofiles-logo.jpg','Scilit':'assets/academic/logos/contact/scilit-official-icon.ico','ResearchGate':'assets/academic/logos/contact/researchgate-teal-brand-v2.svg'};
  const icon=name=>{
    const id=brands[name];
    const brandSrc=academicShared[name]||(id?'assets/academic/logos/contact/'+id+'.svg':'');
    const src=id==='instagram'?brandSrc+'?v=20261009-instagram-gradient1':brandSrc;
    return src?'<span class="contact-brand-mark contact-brand-'+esc(id||'default')+'"><img src="'+esc(src)+'" alt="" aria-hidden="true" width="30" height="30" loading="lazy" decoding="async"></span>':'<span class="contact-brand-mark contact-brand-fallback" aria-hidden="true">'+esc(String(name||'?').slice(0,2).toUpperCase())+'</span>';
  };
  const lineIcon=kind=>{const paths={mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',location:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',stats:'<path d="M4 20V11m6 9V5m6 15v-8m5 8H3"/><path d="m4 8 6-4 6 5 4-3"/>',health:'<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l8.13 8.13a1 1 0 0 0 1.42 0l8.13-8.13a5.5 5.5 0 0 0 0-7.78Z"/><path d="M5 12h4l2-3 2 6 2-3h4"/>',partnership:'<circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><path d="M2 20v-2a5 5 0 0 1 10 0v2m0 0v-2a5 5 0 0 1 10 0v2"/><path d="M10 12h4"/>'};return '<svg class="contact-line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65" aria-hidden="true" focusable="false">'+(paths[kind]||paths.mail)+'</svg>';};
  const groups=[
    {type:'academic',num:'01',title:'Scholarly profiles',desc:'Public research identifiers, indexes and discovery services.'},
    {type:'professional',num:'02',title:'Professional network',desc:'Research code, technical projects and professional connections.'},
    {type:'social',num:'03',title:'Social platforms',desc:'Additional channels for following and connecting.'}
  ];
  const platformCards=groups.map(g=>{
    const links=(D.profiles||[]).filter(p=>p.type===g.type&&p.url).map(p=>{
      const label=p.label||p.name||'Profile';
      const host=String(p.url).replace(/^https?:\/\//i,'').replace(/^www\./i,'').split('/')[0];
      return '<a class="contact-platform-link" href="'+esc(p.url)+'" target="_blank" rel="noopener noreferrer">'+icon(label)+'<span class="contact-platform-identity"><strong>'+esc(label)+'</strong><small>'+esc(host)+'</small></span><span class="contact-platform-arrow" aria-hidden="true">↗</span></a>';
    }).join('');
    return `<article class="contact-platform-card"><div class="contact-platform-card-head"><span class="contact-platform-index">${g.num}</span><h3>${esc(g.title)}</h3><p>${esc(g.desc)}</p></div><div class="contact-platform-links">${links||'<p>No public links listed.</p>'}</div></article>`;
  }).join('');
  const pathways=[
    {n:'01',category:'METHODS',title:'Statistics & research methodology',desc:'Study design, statistical modelling and rigorous analytical workflows for interdisciplinary questions.',topics:['Statistical inference','Survey & observational data','Time-series modelling']},
    {n:'02',category:'APPLICATIONS',title:'Biomedical & public-health AI',desc:'Interpretable machine learning for health data, medical imaging and data-driven public-health questions.',topics:['Explainable AI','Predictive modelling','Medical image analysis']},
    {n:'03',category:'PARTNERSHIPS',title:'Reproducible research partnerships',desc:'Joint projects with clear research questions, appropriate validation and transparent scientific reporting.',topics:['Collaborative research','Research software','PhD & academic opportunities']}
  ];
  const pathwayCards=pathways.map(p=>`<article class="contact-focus-card"><div class="contact-focus-top"><span class="contact-focus-index" aria-hidden="true">${lineIcon(p.n==='01'?'stats':p.n==='02'?'health':'partnership')}</span><span class="contact-focus-category">${esc(p.category)}</span></div><h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p><ul class="contact-focus-tags">${p.topics.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></article>`).join('');
  return `<div class="contact-page">
    <section class="contact-intro" aria-labelledby="contact-title"><div class="container contact-intro-grid">
      <div class="contact-intro-copy">
        <span class="contact-eyebrow"><span class="contact-eyebrow-line"></span> ACADEMIC CONTACT &amp; COLLABORATION</span>
        <h1 id="contact-title">Advancing research through <em>collaboration.</em></h1>
        <p class="contact-intro-lede">I welcome research partnerships, doctoral opportunities and interdisciplinary projects at the intersection of statistics, machine learning and explainable AI. I value rigorous methods, transparent analysis and meaningful scientific outcomes.</p>
        <div class="contact-intro-actions"><a class="btn primary contact-action-primary" href="#contactEnquiryForm">${lineIcon('mail')} Send an enquiry <span aria-hidden="true">↗</span></a><a class="btn ghost contact-action-secondary" href="mailto:${esc(email)}?subject=Research%20collaboration%20enquiry">${lineIcon('mail')} Open email app <span aria-hidden="true">↗</span></a></div>
        <nav class="contact-reference-rail" aria-label="Research contact quick links">
          <a href="#collaboration-areas">Collaboration areas <span aria-hidden="true">↓</span></a><a href="#academic-profiles">Scholarly profiles <span aria-hidden="true">↗</span></a>
          <a href="publications.html">Publications <span aria-hidden="true">↗</span></a>
          <a href="cv.html">Academic CV <span aria-hidden="true">↗</span></a>
        </nav>
        <div class="contact-intro-meta"><span class="contact-location-meta">${lineIcon('location')} DHAKA, BANGLADESH</span><span aria-hidden="true" class="contact-meta-separator"></span><span>RESEARCH-FOCUSED ENQUIRIES</span></div>
      </div>
      <aside class="contact-direct-card" aria-label="Direct academic contact">
        <div class="contact-direct-card-top"><span>DIRECT CONTACT</span><span class="contact-direct-identity">ACADEMIC ENQUIRIES</span></div>
        <div class="contact-person"><img src="${esc(portrait)}" alt="Portrait of Md. Razu Ahmed" loading="eager" decoding="async"><div><strong>Md. Razu Ahmed</strong><span>Statistician · Data Scientist · Researcher</span></div></div>
        <div class="contact-detail-item"><span class="contact-detail-label">DIRECT EMAIL</span><a class="contact-email-address" href="mailto:${esc(email)}">${esc(email)} <span aria-hidden="true">↗</span></a><p>For formal correspondence, attachments, and follow-up discussions.</p><div class="contact-email-tools"><a class="contact-email-compose" href="mailto:${esc(email)}?subject=Academic%20enquiry">Compose email ↗</a><button id="contactCopyEmail" class="contact-email-copy" data-email="${esc(email)}" type="button">Copy address</button></div><p id="contactCopyStatus" class="contact-copy-status" role="status" aria-live="polite" hidden></p></div>
        <div class="contact-detail-item contact-detail-affiliation"><span class="contact-detail-label">RESEARCH AFFILIATION</span><div class="contact-affiliation-row"><img src="assets/academic/education/pust-logo.png" alt="" loading="lazy" decoding="async"><p>${esc(affiliation)}</p></div></div>
        <div class="contact-direct-foot"><span class="contact-direct-dot" aria-hidden="true"></span> Open selectively to relevant research partnerships</div>
      </aside>
    </div></section>
    <section class="contact-focus-section" id="collaboration-areas" aria-labelledby="contact-focus-heading"><div class="container">
      <div class="contact-section-heading"><div><span class="contact-section-kicker">01 / AREAS OF INTEREST</span><h2 id="contact-focus-heading">Opportunities for collaboration.</h2></div><p>Areas where statistical methodology and responsible AI can support well-defined scientific questions.</p></div>
      <div class="contact-focus-grid">${pathwayCards}</div>
    </div></section>
    <section class="contact-presence-section" id="academic-profiles" aria-labelledby="contact-presence-heading"><div class="container">
      <div class="contact-section-heading"><div><span class="contact-section-kicker">02 / ACADEMIC PRESENCE</span><h2 id="contact-presence-heading">Research profiles &amp; academic identity.</h2></div><p>Scholar identifiers, scholarly discovery services, professional platforms and public channels in one place.</p></div>
      <div class="contact-platform-grid">${platformCards}</div>
    </div></section>
    <section class="contact-next-section" aria-labelledby="contact-next-heading"><div class="container contact-next-grid">
      <div class="contact-next-copy"><span class="contact-section-kicker">03 / STARTING A CONVERSATION</span><h2 id="contact-next-heading">A clear first message makes collaboration easier.</h2><p>A brief outline is enough to begin. It helps to include:</p>
        <ol class="contact-brief-list"><li><span>01</span><p><strong>Research question</strong><small>The scientific problem and why it matters.</small></p></li><li><span>02</span><p><strong>Proposed collaboration</strong><small>The expertise, contribution or partnership you have in mind.</small></p></li><li><span>03</span><p><strong>Context &amp; timeline</strong><small>Any relevant background, scope, intended outputs or deadlines.</small></p></li></ol>
      </div>
      <aside class="contact-invitation contact-enquiry-card">
<div class="contact-enquiry-heading"><span class="contact-invitation-kicker">MESSAGE VIA WEBSITE</span><h3>Send an academic enquiry.</h3><p>Complete the form without leaving the site. Alternatively, use your preferred email app for formal correspondence or attachments.</p></div>
<form id="contactEnquiryForm" class="contact-enquiry-form" aria-label="Send an academic enquiry" action="https://formsubmit.co/razuahmed038@gmail.com" method="POST">
<div class="contact-form-row"><label>Full name <span aria-hidden="true">*</span><input name="name" type="text" autocomplete="name" placeholder="Your name" maxlength="100" required></label>
<label>Email address <span aria-hidden="true">*</span><input name="email" type="email" autocomplete="email" placeholder="you@institution.edu" maxlength="150" required></label></div>
<label>Enquiry topic <span aria-hidden="true">*</span><select name="topic" required><option value="">Choose a topic</option><option value="Research collaboration">Research collaboration</option><option value="PhD or academic opportunity">PhD or academic opportunity</option><option value="Interdisciplinary project">Interdisciplinary project</option><option value="Publication or dataset enquiry">Publication or dataset enquiry</option><option value="Other academic enquiry">Other academic enquiry</option></select></label>
<label>Brief message <span aria-hidden="true">*</span><textarea name="message" rows="4" minlength="15" maxlength="2000" placeholder="Share your research idea, collaboration scope and any relevant timeline…" required></textarea></label>
<div class="contact-anti-bot" aria-hidden="true"><label>Leave this field blank<input type="text" name="_honey" autocomplete="off" tabindex="-1"></label></div><button class="contact-invitation-button" type="submit">${lineIcon('mail')} Send enquiry <span aria-hidden="true">↗</span></button><div class="contact-email-alternative"><span>Prefer your email application?</span><a href="mailto:${esc(email)}?subject=Academic%20enquiry">Compose an email instead ↗</a></div><p id="contactSubmissionStatus" class="contact-submission-status" role="status" aria-live="polite" hidden></p>
<p class="contact-form-note">Enquiries are handled by FormSubmit.co, an external delivery service. This portfolio does not store form submissions. Please avoid sharing confidential or sensitive research data. <a href="privacy.html">Privacy information ↗</a></p></form>
<div class="contact-invitation-links"><a href="cv.html">Academic CV ↗</a><a href="publications.html">Research publications ↗</a></div></aside>
    </div></section>
  </div>`;
}

  function copyrightPage(){return `${pageHero('Copyright & Reuse','Responsible reuse of portfolio content, research figures and evidence.')}<section class="section"><div class="container"><article class="card"><h3>Portfolio content</h3><p>Unless an individual publication, dataset, image or certificate states otherwise, portfolio text and original interface design are © 2026 Md. Razu Ahmed. Published articles and datasets retain the licenses specified by their publishers or repositories.</p><h3>Research figures</h3><p>Reuse should follow the license and attribution requirements of the associated publication. Do not detach figures from their scientific context.</p><h3>Certificates & third-party materials</h3><p>Certificates, journal logos, institutional logos and event materials remain the property of their respective issuers and are displayed as academic evidence.</p></article></div></section>`;}

  // Research Constellation 2.0: a composed research map, not a random particle field.
  // The SVG is deliberately confined to the page hero and does not require
  // animation frames, pointer listeners, or a continuously running canvas.
  function initResearchConstellation(){
    if(document.getElementById('mraResearchConstellation'))return;
    const host=document.body;
    const root=document.documentElement;
    const page=host.dataset.page||'home';
    const mobileQuery=window.matchMedia(['home','publications','dashboard'].includes(page)?'(max-width: 1080px)':'(max-width: 720px)');
    const reducedQuery=window.matchMedia('(prefers-reduced-motion: reduce)');
    const canvas=document.createElement('canvas');
    canvas.id='mraResearchConstellation';
    canvas.className='mra-constellation mra-constellation-global';
    canvas.setAttribute('aria-hidden','true');
    canvas.setAttribute('role','presentation');
    host.classList.add('has-mra-constellation');
    host.prepend(canvas);
    const ctx=canvas.getContext('2d',{alpha:true,desynchronized:true});
    if(!ctx){canvas.remove();host.classList.remove('has-mra-constellation');return;}
  
    let w=1,h=1,dpr=1,points=[],links=[],raf=0,last=0,resizeTimer=0;
    let visible=!document.hidden;
    const cursor={x:-1000,y:-1000,active:false};
    const still=()=>mobileQuery.matches||reducedQuery.matches||root.dataset.motion==='reduced'||root.dataset.motion==='off';
    const rgba=(rgb,a)=>'rgba('+rgb.join(',')+','+Math.max(0,Math.min(1,a)).toFixed(3)+')';
    const mix=(a,b,t)=>a.map((v,i)=>Math.round(v*(1-t)+b[i]*t));
    function token(name,fallback){
      const s=getComputedStyle(root).getPropertyValue(name).trim();
      if(/^#[0-9a-f]{6}$/i.test(s))return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
      if(/^#[0-9a-f]{3}$/i.test(s))return [1,2,3].map(i=>parseInt(s[i]+s[i],16));
      const m=s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
      return m?[+m[1],+m[2],+m[3]]:fallback;
    }
    function colors(){
      const dark=root.dataset.mode==='dark';
      const main=token('--accent',dark?[89,194,255]:[28,143,210]);
      const second=token('--accent-2',dark?[183,228,255]:[18,88,143]);
      return {
        line:mix(main,second,dark?.28:.43),
        point:mix(main,second,.20),
        core:mix(second,dark?[255,255,255]:[10,49,81],.12),
        dark
      };
    }
    // Stable jittered lattice prevents clumping and broken-looking random strands.
    function seed(){
      const count=w<720?22:w<1100?38:page==='home'?68:['research','network'].includes(page)?62:51;
      const cols=Math.max(4,Math.ceil(Math.sqrt(count*w/h)));
      const rows=Math.ceil(count/cols);
      let randomState=83117;
      const rand=()=>{randomState=(1664525*randomState+1013904223)>>>0;return randomState/4294967296;};
      points=[];
      for(let i=0;i<count;i++){
        const col=i%cols,row=Math.floor(i/cols);
        const x=(col+.5+(rand()-.5)*.62)*(w/cols);
        const y=(row+.5+(rand()-.5)*.66)*(h/rows);
        const hub=i%12===0;
        points.push({
          x:Math.max(10,Math.min(w-10,x)),
          y:Math.max(10,Math.min(h-10,y)),
          vx:(rand()-.5)*(hub?.115:.22),
          vy:(rand()-.5)*(hub?.09:.17),
          radius:hub?2.35:0.95+rand()*.62,
          hub,phase:rand()*Math.PI*2
        });
      }
      const cutoff=Math.max(118,Math.min(205,(w/cols)*1.92));
      // Link only each node's nearest neighbors to avoid a tangled spiderweb.
      const made=new Set();links=[];
      for(let i=0;i<points.length;i++){
        const nearest=[];
        for(let j=0;j<points.length;j++){
          if(j===i)continue;
          const dx=points[i].x-points[j].x,dy=points[i].y-points[j].y;
          const d=Math.hypot(dx,dy);
          if(d<cutoff)nearest.push({j,d});
        }
        nearest.sort((a,b)=>a.d-b.d);
        for(const n of nearest.slice(0,3)){
          const a=Math.min(i,n.j),b=Math.max(i,n.j),key=a+':'+b;
          if(!made.has(key)){links.push({a,b,d:n.d});made.add(key);}
        }
      }
    }
    function resize(){
      dpr=Math.min(window.devicePixelRatio||1,1.6);
      w=Math.max(1,window.innerWidth);
      h=Math.max(1,window.innerHeight);
      canvas.width=Math.round(w*dpr);
      canvas.height=Math.round(h*dpr);
      canvas.style.width=w+'px';
      canvas.style.height=h+'px';
      ctx.setTransform(dpr,0,0,dpr,0,0);
      seed();
    }
    function draw(time){
      const paint=colors();
      ctx.clearRect(0,0,w,h);
      for(const l of links){
        const a=points[l.a],b=points[l.b];
        const length=Math.hypot(a.x-b.x,a.y-b.y);
        const limit=Math.max(118,Math.min(205,w/Math.max(4,Math.ceil(Math.sqrt(points.length*w/h)))*1.92));
        if(length>limit*1.1)continue;
        const strength=Math.max(0,1-length/(limit*1.15));
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
        ctx.strokeStyle=rgba(paint.line,(paint.dark?.34:.27)*(.25+.75*strength));
        ctx.lineWidth=a.hub||b.hub?.78:.58;
        ctx.stroke();
      }
      for(const p of points){
        const breathe=still()?1:1+Math.sin(time*.0006+p.phase)*.08;
        if(p.hub){
          ctx.beginPath();ctx.arc(p.x,p.y,7.8*breathe,0,Math.PI*2);
          ctx.fillStyle=rgba(paint.point,paint.dark?.058:.047);ctx.fill();
          ctx.beginPath();ctx.arc(p.x,p.y,4.2*breathe,0,Math.PI*2);
          ctx.strokeStyle=rgba(paint.point,paint.dark?.21:.16);ctx.lineWidth=.85;ctx.stroke();
        }
        ctx.beginPath();ctx.arc(p.x,p.y,p.radius*breathe,0,Math.PI*2);
        ctx.fillStyle=rgba(p.hub?paint.core:paint.point,p.hub?(paint.dark?.78:.67):(paint.dark?.57:.51));
        ctx.fill();
      }
      // Fine web response near the pointer without large glowing cursor halos.
      if(cursor.active&&!still()){
        for(const p of points){
          const dist=Math.hypot(p.x-cursor.x,p.y-cursor.y);
          if(dist>122)continue;
          ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(cursor.x,cursor.y);
          ctx.strokeStyle=rgba(paint.line,(paint.dark?.14:.115)*(1-dist/122));
          ctx.lineWidth=.55;ctx.stroke();
        }
      }
    }
    function advance(step){
      for(const p of points){
        p.x+=p.vx*step;p.y+=p.vy*step;
        if(p.x<5||p.x>w-5)p.vx*=-1;
        if(p.y<5||p.y>h-5)p.vy*=-1;
        p.x=Math.max(5,Math.min(w-5,p.x));
        p.y=Math.max(5,Math.min(h-5,p.y));
      }
    }
    function frame(t){
      if(!visible||still()){raf=0;return;}
      if(t-last>=32){
        const step=Math.min(2,(t-last)/33||1);
        advance(step);draw(t);last=t;
      }
      raf=requestAnimationFrame(frame);
    }
    function refresh(){
      cancelAnimationFrame(raf);raf=0;last=0;
      draw(0);
      if(visible&&!still())raf=requestAnimationFrame(frame);
    }
    window.addEventListener('resize',()=>{
      clearTimeout(resizeTimer);
      resizeTimer=setTimeout(()=>{resize();refresh();},110);
    },{passive:true});
    window.addEventListener('pointermove',e=>{
      if(still())return;
      cursor.x=e.clientX;cursor.y=e.clientY;cursor.active=true;
    },{passive:true});
    window.addEventListener('blur',()=>{cursor.active=false;});
    document.addEventListener('mouseleave',()=>{cursor.active=false;});
    document.addEventListener('visibilitychange',()=>{
      visible=!document.hidden;
      if(visible)refresh();else{cancelAnimationFrame(raf);raf=0;}
    });
    new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['data-mode','data-theme','data-motion']});
    if(typeof reducedQuery.addEventListener==='function')reducedQuery.addEventListener('change',refresh);
    if(typeof mobileQuery.addEventListener==='function')mobileQuery.addEventListener('change',refresh);
    resize();refresh();
  }

  function pageHero(title,lead){return `<section class="hero compact"><div class="container"><div class="eyebrow"><span class="live-dot"></span><span>MRA Research Intelligence</span><span class="clock" data-clock>Dhaka · UTC+06:00</span></div><h1>${esc(title)}</h1><p class="lede">${esc(lead)}</p></div></section>`;}


  // Render authentic page-one previews from the original uploaded certificates, including the updated BSPC reviewing certificate.
  // The native PDF iframe remains visible if the optional PDF.js renderer is unavailable.
  function upgradeOriginalElsevierCertificate(){
    const records=[
      {id:'elsevier-certified-peer-reviewer-2026',url:'assets/recognition/elsevier-certified-peer-reviewer-2026.pdf',name:'Certified Peer Reviewer Course'},
      {id:'elsevier-becoming-peer-reviewer-2026',url:'assets/recognition/elsevier-becoming-peer-reviewer-2026.pdf',name:'Becoming a Peer Reviewer'},
      {id:'bspc-reviewing-certificate-2026',url:'assets/recognition/bspc-reviewing-certificate-2026.pdf?v=bspc-review21-5f1333a183d0',name:'Biomedical Signal Processing and Control Certificate of Reviewing'},
      {id:'data-in-brief-reviewing-certificate-2026',url:'assets/academic/journals/data-in-brief/data-in-brief-reviewing-certificate-2026.pdf?v=dib-20261106-review1',name:'Data in Brief Certificate of Reviewing'},
      {id:'array-reviewing-certificate-2026',url:'assets/recognition/array-reviewing-certificate-2026.pdf?v=20261207-array6-certificate',name:'Array Certificate of Reviewing'},
      {id:'eaai-reviewing-certificate-2026',url:'assets/recognition/eaai-reviewing-certificate-2026.pdf?v=20261201-eaai8-certificate',name:'Engineering Applications of Artificial Intelligence Certificate of Reviewing'},
      {id:'elsevier-research-design-2026',url:'assets/recognition/elsevier-research-design-certificate-2026.pdf?v=rd-c7664bf6a341',name:'Research Design'}
    ];
    const previews=[];
    records.forEach(record=>{
      const selectors=[
        'a.editorial-course-media[href*="'+record.id+'.pdf"] img',
        '.credential-card[data-credential-id="'+record.id+'"] .credential-preview img',
        '#'+record.id+' .gallery-evidence-media img'
      ];
      selectors.map(s=>document.querySelector(s)).filter(Boolean).forEach(img=>{
        const original=record.url;
        const oldButton=img.closest('button.credential-preview');
        if(oldButton){
          const replacement=document.createElement('a');
          replacement.className=oldButton.className;
          replacement.href=original;
          replacement.target='_blank';
          replacement.rel='noopener noreferrer';
          replacement.setAttribute('aria-label','Open original '+record.name+' certificate PDF');
          while(oldButton.firstChild)replacement.appendChild(oldButton.firstChild);
          oldButton.replaceWith(replacement);
        }
        const anchor=img.closest('a');
        if(anchor){
          anchor.href=original;
          anchor.target='_blank';
          anchor.rel='noopener noreferrer';
          anchor.removeAttribute('data-evidence-lightbox');
          anchor.removeAttribute('data-evidence-original');
          if(anchor.classList.contains('gallery-evidence-media'))anchor.classList.add('gallery-original-certificate');
        }
        const wrap=document.createElement('span');
        wrap.className='original-certificate-preview';
        const frame=document.createElement('iframe');
        frame.src=original+'#page=1&view=Fit&toolbar=0&navpanes=0&scrollbar=0';
        frame.title='Page one of original Elsevier '+record.name+' certificate';
        frame.setAttribute('aria-hidden','true');
        frame.tabIndex=-1;
        frame.loading='lazy';
        const canvas=document.createElement('canvas');
        canvas.hidden=true;
        canvas.setAttribute('aria-hidden','true');
        wrap.append(frame,canvas);
        img.replaceWith(wrap);
        previews.push({wrap,frame,canvas,url:original});
      });
    });
    if(!previews.length)return;
    const loadPdfJs=()=>new Promise((resolve,reject)=>{
      if(window.pdfjsLib){resolve(window.pdfjsLib);return;}
      const script=document.createElement('script');
      script.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.async=true;
      script.onload=()=>window.pdfjsLib?resolve(window.pdfjsLib):reject(Error('PDF viewer unavailable'));
      script.onerror=()=>reject(Error('PDF viewer script blocked'));
      document.head.appendChild(script);
    });
    loadPdfJs().then(async lib=>{
      lib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const documents=new Map();
      await Promise.all(previews.map(async target=>{
        try{
          if(!documents.has(target.url))documents.set(target.url,lib.getDocument(target.url).promise);
          const documentPdf=await documents.get(target.url);
          const page=await documentPdf.getPage(1);
          const base=page.getViewport({scale:1});
          const width=Math.max(440,Math.min(1200,Math.ceil((target.wrap.clientWidth||340)*Math.min(window.devicePixelRatio||1,2))));
          const view=page.getViewport({scale:width/base.width});
          target.canvas.width=Math.ceil(view.width);
          target.canvas.height=Math.ceil(view.height);
          await page.render({canvasContext:target.canvas.getContext('2d',{alpha:false}),viewport:view}).promise;
          target.canvas.hidden=false;
          target.frame.hidden=true;
        }catch(err){
          console.warn('Using original certificate PDF preview fallback:',err);
        }
      }));
    }).catch(err=>console.warn('Using original certificate browser PDF preview:',err));
  }


  /* Shared jump navigation: works with content rendered after the initial HTML loads.
     Keeps hash links useful for deep links, keyboard users and long mobile pages. */
  function initSectionJumpNavigation(){
    const navs=[...document.querySelectorAll('[data-section-jump-nav]')];
    if(!navs.length)return;
    navs.forEach(nav=>{
    const scroller=nav.querySelector('.academic-jump-nav-inner')||nav;
    const sections=[...nav.querySelectorAll('a[href^="#"]')].map(link=>{
      const id=link.getAttribute('href').slice(1);
      return {link,id,target:document.getElementById(id)};
    }).filter(x=>x.target);
    if(!sections.length)return;
    const prefersReduced=()=>['reduced','off'].includes(document.documentElement.dataset.motion)||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const offset=()=>nav.classList.contains('academic-jump-nav')||nav.classList.contains('network-profile-nav')?Math.ceil(nav.getBoundingClientRect().height)+18:90;
    const centerLink=link=>{
      if(!scroller||scroller.scrollWidth<=scroller.clientWidth+8)return;
      const a=link.getBoundingClientRect(),b=scroller.getBoundingClientRect();
      if(a.left>=b.left+8&&a.right<=b.right-8)return;
      const x=scroller.scrollLeft+a.left-b.left-(b.width-a.width)/2;
      scroller.scrollTo({left:Math.max(0,x),behavior:prefersReduced()?'auto':'smooth'});
    };
    let currentId='';
    const activate=(item,center=false)=>{
      if(!item)return;
      const changed=item.id!==currentId;
      currentId=item.id;
      sections.forEach(x=>{
        if(x===item)x.link.setAttribute('aria-current','location');
        else x.link.removeAttribute('aria-current');
      });
      if(center&&changed)centerLink(item.link);
    };
    const navigate=(target,smooth)=>{
      if(!target)return;
      const y=window.scrollY+target.getBoundingClientRect().top-offset();
      window.scrollTo({top:Math.max(0,y),behavior:smooth&&!prefersReduced()?'smooth':'auto'});
    };
    sections.forEach(item=>item.link.addEventListener('click',e=>{
      if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      if(location.hash!=='#'+encodeURIComponent(item.id))history.pushState(null,'','#'+encodeURIComponent(item.id));
      activate(item,true);
      navigate(item.target,true);
    }));
    let frame=0;
    const watch=()=>{
      frame=0;
      const edge=offset()+28;
      let item=sections[0];
      for(const candidate of sections){
        if(candidate.target.getBoundingClientRect().top<=edge)item=candidate;
        else break;
      }
      activate(item,false);
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(watch);};
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule,{passive:true});
    const findHashTarget=()=>{
      if(!location.hash)return null;
      let id=location.hash.slice(1);
      try{id=decodeURIComponent(id);}catch(error){return null;}
      return document.getElementById(id);
    };
    const syncHash=()=>{
      const target=findHashTarget();
      if(!target){schedule();return;}
      const item=sections.find(x=>x.target===target||x.target.contains(target));
      if(item){
        activate(item,true);
        navigate(target,false);
      }else{
        schedule();
      }
    };
    window.addEventListener('hashchange',syncHash);
    window.addEventListener('popstate',syncHash);
    requestAnimationFrame(()=>{
      if(findHashTarget())syncHash();
      else watch();
    });
    });
  }

  function initInteractive(){
    const methodGroup=$('#methodGroup'),methodQuery=$('#methodQuery'),methodGrid=$('#methodExplorerGrid');
    if(methodGroup&&methodQuery&&methodGrid){
      const cards=[...methodGrid.querySelectorAll('[data-method-group]')];
      const filterMethods=()=>{const group=methodGroup.value,q=methodQuery.value.trim().toLowerCase();let count=0;cards.forEach(card=>{const match=(!group||card.dataset.methodGroup===group)&&(!q||q.split(/\s+/).every(word=>card.dataset.methodSearch.includes(word)));card.hidden=!match;if(match)count++;});$('#methodResultsCount').textContent=count+' matching '+(count===1?'method':'methods');$('#methodEmpty').hidden=count!==0;};
      methodGroup.addEventListener('change',filterMethods);methodQuery.addEventListener('input',filterMethods);
    }

    const activityButtons=document.querySelectorAll('[data-activity-filter]');
    if(activityButtons.length){
      const entries=document.querySelectorAll('.activity-timeline .activity-entry');
      const search=$('#activitySearch'),count=$('#activityCount'),empty=$('#activityEmpty');
      let category='All Activities';
      const apply=()=>{
        const term=String(search?.value||'').trim().toLowerCase();
        let visible=0;
        entries.forEach(entry=>{
          const isMatch=(category==='All Activities'||entry.dataset.activityCategory===category)
            &&(!term||entry.textContent.toLowerCase().includes(term));
          entry.hidden=!isMatch;
          if(isMatch)visible++;
        });
        activityButtons.forEach(button=>{
          const active=button.dataset.activityFilter===category;
          button.classList.toggle('is-active',active);
          button.setAttribute('aria-pressed',String(active));
        });
        if(count)count.textContent='Showing '+visible+' of '+entries.length+' milestones';
        if(empty)empty.hidden=visible!==0;
      };
      activityButtons.forEach(button=>button.addEventListener('click',()=>{
        category=button.dataset.activityFilter||'All Activities';
        apply();
      }));
      search?.addEventListener('input',apply);
      $('#activityReset')?.addEventListener('click',()=>{
        category='All Activities';
        if(search)search.value='';
        apply();
        search?.focus();
      });
      apply();
    }
    upgradeOriginalElsevierCertificate();
    initSectionJumpNavigation();
    const galleryFilterButtons=$$('[data-gallery-filter]');
    if(galleryFilterButtons.length){
      const cards=$$('.gallery-evidence-card');
      const applyGalleryFilter=category=>{
        galleryFilterButtons.forEach(btn=>btn.classList.toggle('active',(btn.dataset.galleryFilter||'All')===category));
        cards.forEach(card=>{card.hidden=category!=='All'&&(card.dataset.galleryCategory||'')!==category;});
      };
      galleryFilterButtons.forEach(btn=>btn.addEventListener('click',()=>applyGalleryFilter(btn.dataset.galleryFilter||'All')));
    }
    const evidenceLightbox=$('#evidenceLightbox');
    if(evidenceLightbox){
      const dialog=evidenceLightbox.querySelector('.evidence-lightbox-dialog');
      const image=evidenceLightbox.querySelector('#evidenceLightboxImage');
      const title=evidenceLightbox.querySelector('#evidenceLightboxTitle');
      const meta=evidenceLightbox.querySelector('#evidenceLightboxMeta');
      const openLink=evidenceLightbox.querySelector('#evidenceLightboxOpen');
      let evidenceReturnFocus=null;
      const closeEvidence=()=>{
        evidenceLightbox.hidden=true;
        evidenceLightbox.setAttribute('aria-hidden','true');
        document.body.classList.remove('evidence-lightbox-open');
        if(evidenceReturnFocus&&typeof evidenceReturnFocus.focus==='function')evidenceReturnFocus.focus({preventScroll:true});
      };
      const openEvidence=(trigger)=>{
        const src=trigger.dataset.evidenceLightbox;
        if(!src)return;
        evidenceReturnFocus=trigger;
        image.src=src;
        image.alt=trigger.dataset.evidenceTitle||'Verified evidence';
        title.textContent=trigger.dataset.evidenceTitle||'Verified evidence';
        meta.textContent=trigger.dataset.evidenceMeta||'';
        const original=trigger.dataset.evidenceOriginal||src;
        openLink.href=original;
        openLink.textContent=/\.pdf(?:$|\?)/i.test(original)?'Open official PDF ↗':'Open original ↗';
        evidenceLightbox.hidden=false;
        evidenceLightbox.setAttribute('aria-hidden','false');
        document.body.classList.add('evidence-lightbox-open');
        requestAnimationFrame(()=>evidenceLightbox.querySelector('.evidence-lightbox-close')?.focus());
      };
      document.querySelectorAll('[data-evidence-lightbox]').forEach(trigger=>trigger.addEventListener('click',event=>{
        if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
        event.preventDefault();
        openEvidence(trigger);
      }));
      evidenceLightbox.querySelectorAll('[data-evidence-close]').forEach(button=>button.addEventListener('click',closeEvidence));
      document.addEventListener('keydown',event=>{
        if(event.key==='Escape'&&!evidenceLightbox.hidden)closeEvidence();
        if(event.key==='Tab'&&!evidenceLightbox.hidden&&dialog){
          const focusable=[...dialog.querySelectorAll('a[href],button:not([disabled])')].filter(el=>!el.hidden);
          if(!focusable.length)return;
          const first=focusable[0],last=focusable[focusable.length-1];
          if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
          else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
        }
      });
    }

    const closeHeaderMobileMenu=()=>window.__mraSetMobileMenu?.(false);

    $('#searchBtn')?.addEventListener('click',()=>{
      closeHeaderMobileMenu();
      location.href='search.html';
    });
    document.addEventListener('keydown',e=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();location.href='search.html'}
      if(e.key==='/'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();location.href='search.html'}
      if(e.key.toLowerCase()==='h'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName))location.href='index.html';
      if(e.key==='Escape')closeHeaderMobileMenu();
    });
    const portraitStage=$('#heroPortraitStage');
    const portraitFrame=portraitStage?.querySelector('.portrait-frame-editorial');
    if(portraitStage&&portraitFrame&&window.matchMedia('(hover:hover) and (pointer:fine)').matches&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      const updatePortraitTilt=e=>{
        const r=portraitStage.getBoundingClientRect();
        const px=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
        const py=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));
        const ry=(px-.5)*8;
        const rx=(.5-py)*7;
        portraitFrame.style.setProperty('--portrait-rx',rx.toFixed(2)+'deg');
        portraitFrame.style.setProperty('--portrait-ry',ry.toFixed(2)+'deg');
        portraitFrame.style.setProperty('--portrait-shift-x',((px-.5)*5).toFixed(2)+'px');
        portraitFrame.style.setProperty('--portrait-shift-y',((py-.5)*4).toFixed(2)+'px');
        portraitStage.style.setProperty('--portrait-shine-x',(px*100).toFixed(1)+'%');
        portraitStage.style.setProperty('--portrait-shine-y',(py*100).toFixed(1)+'%');
      };
      const resetPortraitTilt=()=>{
        portraitFrame.style.setProperty('--portrait-rx','0deg');
        portraitFrame.style.setProperty('--portrait-ry','0deg');
        portraitFrame.style.setProperty('--portrait-shift-x','0px');
        portraitFrame.style.setProperty('--portrait-shift-y','0px');
        portraitStage.style.setProperty('--portrait-shine-x','50%');
        portraitStage.style.setProperty('--portrait-shine-y','35%');
      };
      portraitStage.addEventListener('pointermove',updatePortraitTilt,{passive:true});
      portraitStage.addEventListener('pointerleave',resetPortraitTilt,{passive:true});
    }
    const search=$('#pubSearch');
    const publicationGroups=[...document.querySelectorAll('.publication-status-group')];
    if(search&&publicationGroups.length){
      const cards=[...document.querySelectorAll('.publication-group-grid > .output-card')];
      const jumpLinks=[...document.querySelectorAll('[data-publication-jump]')];
      const requestedStatus=new URLSearchParams(window.location.search).get('status');
      const sectionMap={
        published:'#published-articles',
        dataset:'#published-dataset',
        accepted:'#accepted-forthcoming',
        'under-review':'#editorial-process'
      };
      const run=()=>{
        const q=search.value.trim().toLowerCase();
        cards.forEach(c=>{
          const okQ=!q||c.textContent.toLowerCase().includes(q);
          c.hidden=!okQ;
        });
        publicationGroups.forEach(group=>{
          const visible=[...group.querySelectorAll('.output-card')].some(c=>!c.hidden);
          group.hidden=!!q&&!visible;
        });
      };
      run();
      requestAnimationFrame(()=>{
        const hashTarget=window.location.hash&&document.querySelector(window.location.hash);
        const statusTarget=!window.location.hash&&sectionMap[requestedStatus]?document.querySelector(sectionMap[requestedStatus]):null;
        const target=hashTarget||statusTarget;
        if(target) target.scrollIntoView({block:'start'});
      });
      search.addEventListener('input',run);

      if('IntersectionObserver' in window&&jumpLinks.length){
        const sectionObserver=new IntersectionObserver(entries=>{
          const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
          if(!visible)return;
          const key=visible.target.dataset.publicationGroup;
          jumpLinks.forEach(link=>link.classList.toggle('active',link.dataset.publicationJump===key));
        },{rootMargin:'-24% 0px -60% 0px',threshold:[0,.08,.25,.5]});
        publicationGroups.forEach(group=>sectionObserver.observe(group));
      }
    }
    document.querySelectorAll('img[data-safe-fallback]').forEach(img=>img.addEventListener('error',()=>{
      const fallback=document.createElement('div');
      fallback.className=((img.className||'portrait').replace(/\bsafe-img\b/g,'').trim())+' portrait-placeholder';
      fallback.textContent=img.dataset.safeFallback||'Image unavailable';
      img.replaceWith(fallback);
    },{once:true}));
    document.querySelectorAll('.education-logo-img').forEach(img=>img.addEventListener('error',()=>{
      const wrap=img.closest('.education-logo-wrap');
      if(wrap){wrap.innerHTML='<span class="education-logo-fallback">EDU</span>';}
    },{once:true}));
    document.querySelectorAll('img[data-tech-fallback]').forEach(img=>img.addEventListener('error',()=>{
      const wrap=img.closest('.tech-logo');
      if(wrap){const span=document.createElement('span');span.className='tech-logo-fallback tech-logo-fallback-digital';span.innerHTML='<span>'+(img.dataset.techFallback||'APP')+'</span>';wrap.replaceWith(span);}
    },{once:true}));
    document.querySelectorAll('.scholar-brand-icon img').forEach(img=>img.addEventListener('error',()=>{img.hidden=true;},{once:true}));
    document.querySelectorAll('.network-person-portrait').forEach(img=>{
      const hideBroken=()=>{img.hidden=true;};
      img.addEventListener('error',hideBroken,{once:true});
      if(img.complete && !img.naturalWidth){hideBroken();}
    });
    document.querySelectorAll('.instructor-portrait').forEach(img=>{
      const hideBroken=()=>{img.hidden=true;};
      img.addEventListener('error',hideBroken,{once:true});
      if(img.complete && !img.naturalWidth){hideBroken();}
    });
    document.querySelectorAll('.project-figure-img').forEach(img=>{
      const hideBroken=()=>{const figure=img.closest('.project-figure');if(figure){figure.hidden=true;}};
      img.addEventListener('error',hideBroken,{once:true});
      if(img.complete && !img.naturalWidth){hideBroken();}
    });
    const courseSearch=$('#courseSearch'), curriculumGrid=$('#curriculumGrid');
    if(courseSearch&&curriculumGrid){
      const domains=[...curriculumGrid.querySelectorAll('.curriculum-domain')];
      courseSearch.addEventListener('input',()=>{
        const q=courseSearch.value.trim().toLowerCase();
        domains.forEach(card=>{card.hidden=!!q && !(card.dataset.search||card.textContent.toLowerCase()).includes(q);});
      });
    }
    if(typeof window.MRA_ASK_ACTIVATE==='function')window.MRA_ASK_ACTIVATE();
    else { const ask=$('#askInput'), ans=$('#askAnswer'); if(ask&&ans){const reply=q=>{const s=q.toLowerCase();let out='';if(s.includes('shap'))out='SHAP appears in the CKD, HCV and public-health / explainability research records where public-approved details are available.';else if(s.includes('first-author'))out='First-author published works include the FastICA source-separation study, CKD prediction study and AI-employment perceptions article.';else if(s.includes('course')||s.includes('machine learning coursework'))out='Relevant coursework includes Data Mining, Machine Learning, Deep Learning for Computer Vision, Programming with Python and R, Numerical Analysis and Simulation, and supporting statistics/mathematics courses.';else if(s.includes('dengue'))out='The public dengue portfolio includes nationwide forecasting and decision-oriented preparedness research, including collaborations with Md. Ziaul Haque and other co-authors.';else if(s.includes('review'))out='Md. Razu Ahmed has completed 61 invited peer reviews: 25 for PLOS ONE, 21 for Biomedical Signal Processing and Control, 8 for Engineering Applications of Artificial Intelligence, 6 for Array, and 1 for Data in Brief.';else out='I can answer from the public portfolio about research, publications, methods, coursework, conferences, collaborators, training and scholarly metrics. Confidential research is intentionally excluded.';ans.textContent=out;}; ask.addEventListener('keydown',e=>{if(e.key==='Enter')reply(ask.value)}); $$('.askPrompt').forEach(b=>b.addEventListener('click',()=>{ask.value=b.dataset.q;reply(b.dataset.q)}));} }
    const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('visible')}),{threshold:.06}); document.querySelectorAll('.card,.timeline-item').forEach(e=>{e.classList.add('reveal');io.observe(e)});
  }

  function knowledgeView(){return window.MRA_KNOWLEDGE?window.MRA_KNOWLEDGE.render(page):'<section class="section"><div class="container"><h1>Library unavailable</h1><p>Please refresh to load the learning resources.</p></div></section>';}
  function render(){
    header();
    const main=$('#page-content');
    if(!main)return;
    if(!main.hasAttribute('tabindex'))main.setAttribute('tabindex','-1');
    const map={home,activity:latestActivity,profile,languages,research,publications,projects,academic,experience,conferences,workshops,recognition,network,'network-profile':networkProfile,resources,blogs:knowledgeView,notes:knowledgeView,reading:knowledgeView,gallery,dashboard,'ask-razu':askRazu,contact,copyright:copyrightPage};
    const announcePageRendered=()=>{window.__MRA_PAGE_RENDERED__=page;document.dispatchEvent(new CustomEvent('mra:page-rendered',{detail:{page}}));};
    const initializePageFeatures=(after=null,split=false)=>{
      const stages=[
        ()=>{try{settings();}catch(err){console.error('MRA appearance controls failed to initialize:',err);document.documentElement.dataset.theme=document.documentElement.dataset.theme||'scientific';document.documentElement.dataset.mode=document.documentElement.dataset.mode||'light';document.documentElement.dataset.motion=document.documentElement.dataset.motion||'balanced';}},
        ()=>{try{initResearchConstellation();}catch(err){console.error('MRA constellation failed to initialize:',err);}},
        ()=>{try{initInteractive();}catch(err){console.error('MRA interactive controls failed to initialize:',err);}},
        ()=>{try{window.MRA_INTELLIGENCE_ACTIVATE?.();}catch(err){console.error('Research intelligence controls failed:',err);}},
        ()=>{try{window.MRA_PROJECT_HUB_ACTIVATE?.();}catch(err){console.error('Project directory controls failed to initialize:',err);}},
        ()=>{try{window.MRA_HEART_ACTIVATE?.();}catch(err){console.error('BS-CCFS figure gallery initialization failed:',err);}},
      ];
      // Keep the exact feature order. Yield only between real initialization tasks on tablets.
      // No fixed idle delay; page readiness is announced only after every stage has executed.
      if(!split){for(const stage of stages)stage();after?.();return;}
      let index=0;
      const advance=()=>{stages[index++]();if(index<stages.length)setTimeout(advance,0);else after?.();};
      advance();
    };
    const whenFullStylesReady=callback=>{
      let completed=false,timer=0;
      const run=()=>{if(completed)return;completed=true;if(timer)clearTimeout(timer);callback();};
      if(window.__MRA_CRITICAL_EXTRACTION__)return;
      if(window.__MRA_FULL_STYLES_READY__){run();return;}
      document.addEventListener('mra:fullstylesready',run,{once:true});
      timer=setTimeout(run,5000);
    };
    if(page==='home'&&main.querySelector('#homeHero')){
      let completed=false;
      const renderHomeBelowFold=()=>{
        if(completed)return;completed=true;
        const markup=home(),template=document.createElement('template');template.innerHTML=markup.trim();
        const currentHero=main.querySelector('#homeHero'),nextHero=template.content.firstElementChild;
        if(currentHero&&nextHero?.classList.contains('hero')){
          const currentImpact=currentHero.querySelector('.hero-impact'),nextImpact=nextHero.querySelector('.hero-impact');
          if(currentImpact&&nextImpact){if(currentImpact.textContent.replace(/\s+/g,'')!==nextImpact.textContent.replace(/\s+/g,''))currentImpact.innerHTML=nextImpact.innerHTML;currentImpact.setAttribute('aria-label',nextImpact.getAttribute('aria-label')||'Research profile highlights');currentImpact.removeAttribute('aria-hidden');}
          for(const child of Array.from(main.childNodes)){if(child!==currentHero)child.remove();}
          nextHero.remove();main.append(template.content);
        }else{main.innerHTML=markup;}
        footer();clock();
        const tablet=window.matchMedia('(min-width: 761px) and (max-width: 1080px)').matches&&!document.hidden;
        initializePageFeatures(announcePageRendered,tablet);
      };
      // On portable screens, give the already-visible static hero a paint opportunity
      // after the full stylesheet swap before constructing the below-fold DOM.
      whenFullStylesReady(()=>{
        if(!window.matchMedia('(max-width:1080px)').matches||document.hidden){renderHomeBelowFold();return;}
        let started=false;
        const start=()=>{if(started)return;started=true;clearTimeout(fallback);renderHomeBelowFold();};
        const fallback=setTimeout(start,120);
        requestAnimationFrame(()=>requestAnimationFrame(start));
      });
      return;
    }
    // Static publication records are already rendered by the release builder.
    // Keep the actual DOM, anchors, images, and citation controls intact.
    if(page==='publications'&&main.dataset.mraPrerendered==='publications'&&main.querySelector('#published-articles')&&main.querySelector('#citation-export')){
      whenFullStylesReady(()=>{footer();clock();initializePageFeatures();announcePageRendered();});
      return;
    }
    if((page==='publications'||page==='dashboard')&&main.firstElementChild?.classList.contains('hero')){
      let completed=false;
      const renderPageBelowFold=()=>{
        if(completed)return;completed=true;
        const markup=(map[page]||home)(),template=document.createElement('template');template.innerHTML=markup.trim();
        const currentHero=main.firstElementChild,nextHero=template.content.firstElementChild;
        const currentIntro=currentHero?.nextElementSibling,nextIntro=nextHero?.nextElementSibling;
        const preserveIntro=!!(currentIntro?.classList.contains('section')&&nextIntro?.classList.contains('section')&&currentIntro.textContent.trim()===nextIntro.textContent.trim());
        if(currentHero?.classList.contains('hero')&&nextHero?.classList.contains('hero')){
          for(const child of Array.from(main.childNodes)){if(child!==currentHero&&(!preserveIntro||child!==currentIntro))child.remove();}
          nextHero.remove();if(preserveIntro)nextIntro.remove();main.append(template.content);
        }else{main.innerHTML=markup;}
        footer();clock();initializePageFeatures();announcePageRendered();
      };
      whenFullStylesReady(renderPageBelowFold);
      return;
    }
    const markup=(map[page]||home)();
    main.innerHTML=markup;
    footer();clock();initializePageFeatures();announcePageRendered();
  }
  render();
})();
