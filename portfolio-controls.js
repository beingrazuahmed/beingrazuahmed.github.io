/* Shared local-only portfolio controls; reuse the original assistant and reading control. */
(()=> {
 'use strict';
 if(window.self!==window.top||document.documentElement.dataset.askEmbedded==='true'||window.__MRA_GLOBAL_CONTROLS__)return;
 window.__MRA_GLOBAL_CONTROLS__=true;
 const entry=document.currentScript;
 if(!entry?.src)return;
 const base=new URL('.',entry.src);
 const stylesheet=(name,version)=>{
  // Deferred full-CSS placeholders deliberately have no href before first paint.
  const target=new URL(name,base);
  const existing=[...document.querySelectorAll('link[rel="stylesheet"][href]')].find(el=>{try{return !!el.getAttribute('href')&&new URL(el.href,base).pathname===target.pathname;}catch{return false;}});
  if(existing){if(existing.media==='print')existing.media='all';return;}
  const el=document.createElement('link');el.rel='stylesheet';el.href=new URL(name+'?v='+version,base).href;document.head.append(el);
 };
 stylesheet('floating-ask.css','18e6f56f140a');
 stylesheet('portfolio-controls.css','20261214-global-controls3');
 if(!document.getElementById('floatingAskLaunch')){
  document.body.insertAdjacentHTML('beforeend',"<a class=\"mra-floating-ask\" id=\"floatingAskLaunch\" href=\"ask-razu.html\" aria-label=\"Open Ask Razu AI\"><span class=\"mra-ask-orb\" aria-hidden=\"true\"><svg viewBox=\"0 0 48 48\" focusable=\"false\"><circle cx=\"24\" cy=\"24\" r=\"20\"/><ellipse cx=\"24\" cy=\"24\" rx=\"19\" ry=\"8\" transform=\"rotate(45 24 24)\"/><ellipse cx=\"24\" cy=\"24\" rx=\"19\" ry=\"8\" transform=\"rotate(-45 24 24)\"/><circle class=\"mra-ask-orb-core\" cx=\"24\" cy=\"24\" r=\"4\"/><circle class=\"mra-ask-orb-core\" cx=\"37.5\" cy=\"10.5\" r=\"1.7\"/></svg></span><span class=\"mra-ask-launch-copy\"><strong>Ask Razu AI</strong><small>Academic intelligence</small></span><span class=\"mra-ask-launch-arrow\" aria-hidden=\"true\">↗</span></a><dialog id=\"floatingAskPanel\" class=\"mra-floating-ask-panel\" aria-labelledby=\"floatingAskHeading\"><div class=\"mra-floating-ask-header\"><span class=\"mra-ask-orb\" aria-hidden=\"true\"><svg viewBox=\"0 0 48 48\" focusable=\"false\"><circle cx=\"24\" cy=\"24\" r=\"20\"/><ellipse cx=\"24\" cy=\"24\" rx=\"19\" ry=\"8\" transform=\"rotate(45 24 24)\"/><ellipse cx=\"24\" cy=\"24\" rx=\"19\" ry=\"8\" transform=\"rotate(-45 24 24)\"/><circle class=\"mra-ask-orb-core\" cx=\"24\" cy=\"24\" r=\"4\"/><circle class=\"mra-ask-orb-core\" cx=\"37.5\" cy=\"10.5\" r=\"1.7\"/></svg></span><div class=\"mra-ask-brand-copy\"><h2 id=\"floatingAskHeading\">Ask Razu AI</h2><p>Academic Intelligence Assistant</p></div><button type=\"button\" id=\"floatingAskClose\" aria-label=\"Close Ask Razu AI\" autofocus>×</button></div><div class=\"mra-ask-intro\"><p class=\"mra-ask-eyebrow\">RESEARCH · DISCOVERY · EVIDENCE</p><h3>What would you like to explore?</h3><p>Discover public research, scientific methods and supporting records.</p></div><nav aria-label=\"Suggested Ask Razu topics\"><a href=\"ask-razu.html#topic=shap\"><svg class=\"mra-ask-topic-icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 19V5M4 19h16M8 15l4-5 4 2 4-7\"/></svg><span><strong>Which studies used SHAP?</strong><small>Explainable AI and methods</small></span><span class=\"mra-ask-topic-arrow\" aria-hidden=\"true\">↗</span></a><a href=\"ask-razu.html#command=datasets\"><svg class=\"mra-ask-topic-icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 6c0-2 16-2 16 0v12c0 2-16 2-16 0zM4 6c0 2 16 2 16 0M4 12c0 2 16 2 16 0\"/></svg><span><strong>Count public datasets</strong><small>Research data and resources</small></span><span class=\"mra-ask-topic-arrow\" aria-hidden=\"true\">↗</span></a><a href=\"ask-razu.html#command=dengue\"><svg class=\"mra-ask-topic-icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 3v18M3 12h18M7 7l10 10M17 7 7 17\"/></svg><span><strong>Find dengue research</strong><small>Public health and forecasting</small></span><span class=\"mra-ask-topic-arrow\" aria-hidden=\"true\">↗</span></a><a href=\"ask-razu.html#command=bibtex\"><svg class=\"mra-ask-topic-icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 3h9l4 4v14H6zM15 3v5h4M9 12h7M9 16h7\"/></svg><span><strong>Find citation exports</strong><small>Scholarly references</small></span><span class=\"mra-ask-topic-arrow\" aria-hidden=\"true\">↗</span></a></nav><button type=\"button\" class=\"mra-ask-start\" id=\"floatingAskStart\" hidden>Ask a question here <span aria-hidden=\"true\">↗</span></button><div id=\"floatingAskConversation\" class=\"mra-ask-conversation\" hidden aria-label=\"Embedded portfolio conversation\"><p id=\"floatingAskLoadStatus\" role=\"status\"></p><div id=\"floatingAskFrameHost\"></div><button type=\"button\" class=\"mra-ask-back\" id=\"floatingAskBack\">Back to suggested questions</button></div><a class=\"mra-floating-ask-primary\" href=\"ask-razu.html\">Open the full assistant <span aria-hidden=\"true\">↗</span></a><p class=\"mra-floating-ask-note\">Evidence-linked · Read-only · Browser-based<br> No external AI provider or question storage.</p></dialog>");
  const panel=document.getElementById('floatingAskPanel');
  // Strict static-page CSP is preserved. Offer the full assistant rather than a disallowed embedded frame.
  const csp=document.querySelector('meta[http-equiv="Content-Security-Policy" i]')?.content||'';
  if(/default-src\s+'none'/i.test(csp)&&!/frame-src\s+[^;]*'self'/i.test(csp))panel.setAttribute('data-mra-full-page-only','');
 }
 // Bind a pre-existing launcher as well as newly injected launchers. The assistant is idempotent.
 const launch=document.getElementById('floatingAskLaunch');
 if(launch&&launch.dataset.mraAskBound!=='true'){
  const script=document.createElement('script');script.src=new URL('floating-ask.js?v=20261214-global-controls3',base).href;document.head.append(script);
 }
 if(!document.getElementById('backToTop')){
  const usesRenderer=[...document.scripts].some(s=>/\/v2-app(?:\.[\w-]+\.optimized)?\.js(?:\?|$)/.test(s.src));
  const markup="<div class=\"accessibility-dock\" data-mra-static-dock aria-label=\"Reading controls\">\n        <button class=\"accessibility-fab text-size-trigger\" id=\"textSizeTrigger\" disabled type=\"button\" aria-label=\"Text size controls\" aria-expanded=\"false\" aria-controls=\"textSizePanel\" title=\"Text size\"><span aria-hidden=\"true\">AA</span></button>\n        <button class=\"accessibility-fab back-to-top\" id=\"backToTop\" type=\"button\" aria-label=\"Back to top\" title=\"Back to top\" tabindex=\"-1\" aria-hidden=\"true\"><svg class=\"back-to-top-icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m7.5 14.5 4.5-4.5 4.5 4.5\"/></svg></button>\n      </div>";
  document.body.insertAdjacentHTML('beforeend',usesRenderer?markup:markup.replace(/<button[^>]+id="textSizeTrigger"[\s\S]*?<\/button>/,''));
  const top=document.getElementById('backToTop');
  const sync=()=>{const visible=(window.scrollY||document.scrollingElement?.scrollTop||0)>Math.min(360,innerHeight*.4);top.classList.toggle('is-visible',visible);top.tabIndex=visible?0:-1;top.setAttribute('aria-hidden',String(!visible));};
  const click=event=>{if(event.detail===0){const target=document.querySelector('main h1,h1,main');if(target){const had=target.hasAttribute('tabindex');if(!had)target.setAttribute('tabindex','-1');target.focus({preventScroll:true});if(!had)target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});}}const reduced=document.documentElement.dataset.motion==='reduced'||matchMedia('(prefers-reduced-motion:reduce)').matches;try{window.scrollTo({top:0,left:0,behavior:reduced?'auto':'smooth'});}catch{window.scrollTo(0,0);}if(reduced&&document.scrollingElement)document.scrollingElement.scrollTop=0;};
  addEventListener('scroll',sync,{passive:true});addEventListener('resize',sync,{passive:true});top.addEventListener('click',click);sync();
  top.__mraEarlyCleanup=()=>{removeEventListener('scroll',sync);removeEventListener('resize',sync);top.removeEventListener('click',click);delete top.__mraEarlyCleanup;};
 }
 // A labelled generic div has no nameable ARIA role. Make the reading controls a group.
 const labelDock=()=>document.querySelectorAll('body > .accessibility-dock[aria-label]').forEach(el=>el.setAttribute('role','group'));
 labelDock();document.addEventListener('mra:page-rendered',labelDock);
})();
