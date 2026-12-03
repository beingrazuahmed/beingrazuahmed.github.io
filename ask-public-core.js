(() => {
  'use strict';
  const activeIds=Object.freeze([
    'public-keyword','curated-topic','scope-guidance','multilingual','intent-routing',
    'entity-resolution','query-reformulation'
  ].map(x=>'portfolio.'+x));
  const readiness=()=>{
    const registry=window.MRA_ASK_CAPABILITIES;
    if(!registry||registry.version!==1||!Array.isArray(registry.entries)||!registry.byId) return false;
    const enabled=registry.entries.filter(x=>x?.status==='active');
    if(enabled.length!==activeIds.length||!activeIds.every(id=>
       enabled.some(x=>x.id===id&&registry.byId[id]===x))) return false;
    if(!registry.entries.every(x=>x?.network===false&&x.persistence===false&&
       (x.status==='active'?
        x.environment==='browser'&&(
          x.id==='portfolio.scope-guidance'?x.dataScope==='none'&&x.access==='none':
            x.dataScope==='public-portfolio'&&x.access==='read'):
        x.environment==='none'&&x.dataScope==='none'&&x.access==='none'))) return false;
    if(!window.PORTFOLIO_DATA||!window.PORTFOLIO_EXTRA||!window.COURSEWORK_DATA||
       !Array.isArray(window.MRA_V2?.outputs)||!window.MRA_V2.outputs.length) return false;
    const modules=[
      [window.MRA_ASK_QUERY,['prepare']],
      [window.MRA_ASK_LANGUAGES,['match']],
      [window.MRA_ASK_ENTITIES,['request','resolve']],
      [window.MRA_ASK_INTENTS,['classify','valid']],
      [window.MRA_ASK_REFORMULATION,['propose']],
      [window.MRA_INTELLIGENCE,['rank','snapshot','records']],
      [window.MRA_COLLABORATION,['build']],
      [window.MRA_SCHOLARLY_SERVICE,['build']],
      [window.MRA_ANNUAL_REPORT,['build']]
    ];
    return modules.every(([obj,keys])=>obj&&keys.every(key=>typeof obj[key]==='function'));
  };
  function fallback(){
    const existing=document.getElementById('askLiteIntro');
    if(!existing) return '';
    const selected=document.activeElement?.closest('#askLiteIntro a')?.getAttribute('href');
    const copy=existing.cloneNode(true);
    const help=copy.querySelector('#askLiteStatus');
    if(help) help.textContent='Interactive questions are unavailable right now. You can still open these public records.';
    if(selected) queueMicrotask(()=>{
      const link=[...document.querySelectorAll('#askLiteIntro a')].find(x=>x.getAttribute('href')===selected);
      link?.focus({preventScroll:true});
    });
    return copy.outerHTML;
  }
  window.MRA_ASK_PUBLIC_CORE=Object.freeze({version:1,readiness,fallback});
  window.MRA_ASK_APP=fallback;
})();
