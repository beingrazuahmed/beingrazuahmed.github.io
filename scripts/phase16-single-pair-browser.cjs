#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright'),{execFileSync}=require('node:child_process');
const suite=process.env.PHASE16_EXPERIMENT,revision=process.env.GITHUB_SHA,baseline=process.env.PHASE16_BASELINE;
assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),revision);assert.deepEqual(execFileSync('git',['diff','--name-only',baseline,revision,'--','*.html','*.js','*.css'],{encoding:'utf8'}).trim().split('\n').sort(),['dashboard-live.html','index.html','publications.html']);
const origins={source:'http://127.0.0.1:8766',candidate:'http://127.0.0.1:8765'},screens=[['desktop',1440,900,false],['laptop',1366,768,false],['notebook',1280,720,false],['tablet-landscape',1024,768,true],['tablet-portrait',768,1024,true],['mobile',390,844,true],['narrow',320,640,true]],routes=['index.html','publications.html','dashboard-live.html'],rows=[],pairs=[],failures=[];
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
function cls(events){let max=0,sum=0,start=-Infinity,last=-Infinity;for(const e of events){if(e.time-last>=1000||e.time-start>=5000){start=e.time;sum=0;}sum+=e.value;last=e.time;max=Math.max(max,sum);}return max;}
async function sample(b,arm,screen,route,scale,mode,rep){
 const origin=origins[arm],[profile,width,height,touch]=screen;
 const page={'index.html':'home','publications.html':'publications','dashboard-live.html':'dashboard'}[route];
 const styles=['v2','v2-extra'].map(prefix=>'/'+prefix+(arm==='candidate'?'.'+page:'')+'.benchmark.optimized.css');
 const c=await b.newContext({viewport:{width,height},deviceScaleFactor:touch?2:1,isMobile:touch,hasTouch:touch,colorScheme:mode,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  const p=await c.newPage(),cdp=await c.newCDPSession(p),errors=[],http=[],network=[];
  await cdp.send('Network.enable');await cdp.send('Network.setBlockedURLs',{urls:['https://*']});await cdp.send('Network.setCacheDisabled',{cacheDisabled:suite==='cache-disabled'});await cdp.send('Performance.enable');
  const requests=new Map();
  cdp.on('Network.requestWillBeSent',e=>{try{const u=new URL(e.request.url);if(u.origin===origin&&styles.includes(u.pathname))requests.set(e.requestId,{path:u.pathname,requestId:e.requestId,initiator:e.initiator.type,cached:false});}catch{}});
  cdp.on('Network.requestServedFromCache',e=>{const a=requests.get(e.requestId);if(a)a.cached=true;});
  cdp.on('Network.responseReceived',e=>{const a=requests.get(e.requestId);if(a)Object.assign(a,{status:e.response.status,fromDiskCache:!!e.response.fromDiskCache,fromPrefetchCache:!!e.response.fromPrefetchCache});});
  cdp.on('Network.loadingFinished',e=>{const a=requests.get(e.requestId);if(a){a.encodedDataLength=e.encodedDataLength;network.push({...a});}});
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)http.push({path:new URL(r.url()).pathname,status:r.status()});});
  await p.addInitScript(s=>{try{localStorage.setItem('mra-text-scale',String(s));}catch{};const t=window.__phaseTrace={shifts:[],lcp:[],paint:[],long:[]};for(const [type,key] of [['layout-shift','shifts'],['largest-contentful-paint','lcp'],['paint','paint'],['longtask','long']])if(PerformanceObserver.supportedEntryTypes.includes(type))new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(type==='layout-shift'&&e.hadRecentInput)return;t[key].push({name:e.name,time:e.startTime,value:e.value,duration:e.duration,sources:type==='layout-shift'?[...(e.sources||[])].map(s=>({selector:s.node?.id?'#'+s.node.id:s.node?.nodeName+' '+String(s.node?.getAttribute?.('class')||'').slice(0,100),previous:{x:s.previousRect.x,y:s.previousRect.y,width:s.previousRect.width,height:s.previousRect.height},current:{x:s.currentRect.x,y:s.currentRect.y,width:s.currentRect.width,height:s.currentRect.height}})):undefined});})).observe({type,buffered:true});},scale);
  const res=await p.goto(origin+'/'+route,{waitUntil:'load',timeout:30000});assert.equal(res.status(),200);
  if(route==='network.html'){await p.locator('.network-chapter-nav[data-context-ready="true"]').waitFor();}else{await p.waitForFunction(()=>window.__MRA_FULL_STYLES_READY__===true&&window.__MRA_PAGE_RENDERED__===document.body.dataset.page&&document.querySelector('#site-footer .footer'),null,{timeout:20000});if(route==='index.html')await p.waitForFunction(()=>{const e=document.querySelector('#homeHero .hero-impact');return e&&!e.hasAttribute('aria-hidden')&&e.children.length>0;});}
  // Both arms share the same navigation lifecycle correction; test true ready-state parity.
  if(route==='index.html'||route==='dashboard-live.html')await p.waitForFunction(()=>document.querySelector('main a[href="network.html#collaboration-intelligence"]')&&document.querySelector('main a[href="experience.html#scholarly-service-intelligence"]'),null,{timeout:12000});
  await p.waitForTimeout(500);
  const metrics=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  const d=await p.evaluate(()=>{const root=document.documentElement,main=document.querySelector('main'),h=main.querySelector('h1'),st=getComputedStyle(h),box=h.getBoundingClientRect(),norm=e=>e.innerText.replace(/\s+/g,' ').trim();return{width:root.clientWidth,overflow:Math.max(0,root.scrollWidth-root.clientWidth),scale:root.dataset.textScale,mode:root.dataset.mode,heading:norm(h),headingStyle:[st.fontFamily,st.fontSize,st.color,box.width,box.height],links:[...main.querySelectorAll('a[href]')].map(a=>[a.getAttribute('href'),norm(a)]),records:[...main.querySelectorAll('[data-output-bucket]')].map(e=>[e.id,e.dataset.outputBucket]),profiles:[...document.querySelectorAll('.network-person-card')].map(e=>[e.id,norm(e),[...e.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))]),chapters:[...document.querySelectorAll('.network-chapter-nav a')].map(e=>[norm(e),e.getAttribute('href')]),supervisor:document.querySelector('.network-primary-supervisor')?.id||null,hero:document.querySelector('.network-editorial-hero')?.innerText||null,trace:window.__phaseTrace,styles:[...document.querySelectorAll('link[data-mra-full-css],link[data-mra-mobile-css]')] .filter(e=>e.media==='all'&&e.dataset.loaded==='1'&&(e.sheet||[...document.querySelectorAll('style[data-mra-delivered-css]')].some(s=>s.dataset.mraDeliveredCss===e.dataset.mraHref&&s.sheet?.cssRules.length))).map(e=>new URL(e.dataset.mraHref||e.href,location.href).pathname).sort(),delivery:[...document.querySelectorAll('link[data-mra-full-css],link[data-mra-mobile-css]')].filter(e=>e.dataset.loaded==='1').map(e=>e.dataset.mraLoadedVia||'native'),resources:performance.getEntriesByType('resource').filter(e=>new URL(e.name).origin===location.origin).map(e=>({path:new URL(e.name).pathname,transfer:e.transferSize,encoded:e.encodedBodySize,decoded:e.decodedBodySize,start:e.startTime,duration:e.duration})),dom:document.querySelectorAll('*').length,cssLoadTrigger:root.dataset.mraCssLoadTrigger||null,cssFetchAt:root.dataset.mraCssFetchAt===undefined?null:Number(root.dataset.mraCssFetchAt),cssAppliedAt:root.dataset.mraCssAppliedAt===undefined?null:Number(root.dataset.mraCssAppliedAt),featureStart:root.dataset.mraFeatureStart===undefined?null:Number(root.dataset.mraFeatureStart)};});
  assert.deepEqual(errors,[]);assert.deepEqual(http,[]);assert.equal(d.width,width);assert.equal(d.scale,String(scale));assert(d.overflow<=2,'Document overflow');
  const transfers=styles.map(path=>({path,positive:d.resources.filter(e=>e.path===path&&e.transfer>0).length,entries:d.resources.filter(e=>e.path===path),network:network.filter(e=>e.path===path)}));
  if(route==='network.html'){assert.equal(d.profiles.length,16);assert.equal(d.chapters.length,5);assert.equal(d.supervisor,'academic-person-shamim-reza');assert.equal(await p.locator('.ci-disclosure').getAttribute('open'),null);assert(!d.resources.some(e=>e.path==='/research-taxonomy.json'));}
  else {assert.deepEqual(d.styles,[...styles].sort());
   if(arm==='candidate'){
    assert.deepEqual(d.delivery,touch?['fetch','fetch']:['native','native'],'Unexpected stylesheet delivery mode');
    assert(['first-contentful-paint','paint-deadline','animation-frame','frame-deadline','hidden-document','desktop'].includes(d.cssLoadTrigger),'Missing stylesheet load trigger');
    if(touch&&['publications.html','dashboard-live.html'].includes(route)){
     assert(Number.isFinite(d.featureStart)&&Number.isFinite(d.cssAppliedAt)&&d.featureStart>=d.cssAppliedAt,'Portable features must follow atomic CSS activation');
    }
    if(d.cssLoadTrigger==='first-contentful-paint'){
     const fcp=d.trace.paint.find(e=>e.name==='first-contentful-paint')?.time;assert(Number.isFinite(fcp),'Observed paint trigger without FCP trace');
     assert(Number.isFinite(d.cssAppliedAt)&&d.cssAppliedAt>=fcp-2,'Stylesheet applied before recorded first contentful paint');
     assert(Number.isFinite(d.cssFetchAt)&&d.cssFetchAt<=d.cssAppliedAt,'Missing acquisition/activation timing');
     if(route!=='index.html'){
      assert(d.cssFetchAt>=fcp-2,'Compact route CSS acquisition began before FCP');
      for(const t of transfers)for(const entry of t.entries)assert(entry.start>=fcp-2,'Compact route stylesheet request preceded FCP');
     }
    }
   }
  }
  return{arm,profile,route,scale,mode,rep,...d,transfers,cls:cls(d.trace.shifts),lcp:d.trace.lcp.at(-1)?.time??null,fcp:d.trace.paint.find(e=>e.name==='first-contentful-paint')?.time??null,scriptMs:metrics.ScriptDuration*1000,taskMs:metrics.TaskDuration*1000,longMs:d.trace.long.reduce((n,e)=>n+e.duration,0)};
 }finally{await c.close();}
}
(async()=>{const b=await chromium.launch({args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});try{
 for(const screen of screens)for(const route of suite==='network'?['network.html']:routes)for(const [scale,mode] of (suite!=='network'&&screen[0]==='narrow'?[[100,'light'],[120,'light'],[120,'dark']]:[[100,'light']]))for(let rep=1;rep<=(suite==='network'?3:1);rep++){
  const key={profile:screen[0],route,scale,mode,rep};let a,z;
  for(const arm of rep%2?['source','candidate']:['candidate','source'])try{const row=await sample(b,arm,screen,route,scale,mode,rep);rows.push(row);if(arm==='source')a=row;else z=row;}catch(e){failures.push({...key,arm,error:e.message.slice(0,1000)});}
  if(!a||!z)continue;
  try{for(const k of ['heading','headingStyle','links','records','mode','scale','profiles','chapters','supervisor','hero'])assert.deepEqual(z[k],a[k],'Final '+k+' mismatch');assert(z.overflow<=Math.max(a.overflow,2));assert(z.cls<=.1,'CLS >0.1');
   if(suite!=='network')for(const t of z.transfers){assert(t.positive<=1,'Candidate duplicate positive transfer '+t.path);assert(t.entries.length>=1,'Missing resource transfer evidence '+t.path);}
   pairs.push({...key,source:{transfers:a.transfers,cls:a.cls,lcp:a.lcp,fcp:a.fcp,scriptMs:a.scriptMs,taskMs:a.taskMs,longMs:a.longMs,dom:a.dom},candidate:{transfers:z.transfers,cls:z.cls,lcp:z.lcp,fcp:z.fcp,scriptMs:z.scriptMs,taskMs:z.taskMs,longMs:z.longMs,dom:z.dom}});
  }catch(e){failures.push({...key,arm:'comparison',error:e.message.slice(0,1000),sourceTransfers:a.transfers,candidateTransfers:z.transfers,sourceCLS:a.cls,candidateCLS:z.cls,sourceShifts:a.trace.shifts,candidateShifts:z.trace.shifts});}
 }
 }finally{await b.close();}
 const expected=suite==='network'?21:27,summary=suite==='network'?screens.map(s=>{const a=pairs.filter(p=>p.profile===s[0]);return{profile:s[0],pairs:a.length,metrics:Object.fromEntries(['cls','lcp','fcp','scriptMs','taskMs','longMs','dom'].map(k=>[k,a.length===3&&a.every(p=>Number.isFinite(p.source[k])&&Number.isFinite(p.candidate[k]))?{before:median(a.map(p=>p.source[k])),after:median(a.map(p=>p.candidate[k]))}:null]))};}):{sourceDuplicateCases:rows.filter(r=>r.arm==='source'&&r.transfers.some(t=>t.positive>1)).map(r=>({profile:r.profile,route:r.route,scale:r.scale,mode:r.mode,transfers:r.transfers})),candidateDuplicateCases:rows.filter(r=>r.arm==='candidate'&&r.transfers.some(t=>t.positive>1)).map(r=>({profile:r.profile,route:r.route,scale:r.scale,mode:r.mode,transfers:r.transfers}))};
 const report={revision,baseline,suite,expectedPairs:expected,validPairs:pairs.length,scope:'Isolated temporary variant; local gzip Chromium, external HTTPS blocked through CDP and external DNS blocked; no Playwright routing, explicit cache setting; unthrottled, not field data. Source unchanged.',summary,failures,pairs,rows};fs.mkdirSync('quality-artifacts',{recursive:true});fs.writeFileSync('quality-artifacts/phase16-experiment-'+suite+'.json',JSON.stringify(report,null,2)+'\n');console.log('PHASE16_TARGETED_EXPERIMENT '+JSON.stringify({...report,rows:undefined,pairs:undefined}));if(failures.length||pairs.length!==expected||rows.length!==2*expected)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
