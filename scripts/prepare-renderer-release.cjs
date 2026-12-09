#!/usr/bin/env node
'use strict';
/* Rebuild only the route-specialized JavaScript renderers; preserve validated CSS assets. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),esbuild=require('esbuild'),{minify}=require('terser');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),write=(p,s)=>fs.writeFileSync(path.join(root,p),s),hash=s=>crypto.createHash('sha256').update(s).digest('hex'),hashFile=p=>hash(fs.readFileSync(path.join(root,p)));
const routes=[['index.html','home'],['publications.html','publications'],['dashboard-live.html','dashboard']];
const mapStart='    const map={home,activity:latestActivity,',renderCall='    const markup=(map[page]||home)();';
async function main(){
 if(process.env.PORTFOLIO_RENDERER_CANDIDATE!=='1')throw Error('Explicit renderer candidate build required');
 const source=read('v2-app.js'),manifest=JSON.parse(read('optimized-assets-manifest.json'));
 // Materialize real metric chips before first paint, using the same source and formulas as home().
 const vm=require('node:vm'),context=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
 for(const file of ['data.js','extra-data.js','coursework-data.js','v2-data.js'])new vm.Script(read(file),{filename:file}).runInContext(context,{timeout:2000});
 const D=context.window.MRA_V2,outputs=D.outputs||[];
 // Shared data: retain public search and all non-person records; project unused profile detail.
 const personFields=['id','name','group','profilePage','affiliation','roles','portrait','cardPortraitPosition','researchInterests','links','sharedEditorial','headline','description','shared'];
 const compact={...D,people:D.people.map(p=>Object.fromEntries(personFields.filter(k=>Object.hasOwn(p,k)).map(k=>[k,p[k]])))};
 // These top-level fields belong to dedicated routes; keep identity, footer, profile IDs and all nested records.
 const dedicatedFields=['quickProfile','publications','manuscripts','education','academicProjects','instructorLinks','mentorshipSupport','engagements','languages','languageProfile','strengths','engagement','personalInterests','computationalEnvironments','technicalSkills','publicationLinks'];
 for(const key of dedicatedFields)delete compact[key];
 const homeDataCode='window.MRA_V2='+JSON.stringify(compact)+';\n';
 const homeDataFile='v2-home-data.optimized.js';
 const rawDataFiles=['data.js','extra-data.js','coursework-data.js','v2-data.js'];
 const modelFiles=['collaboration-intelligence.js','scholarly-service-intelligence.js','annual-report-data.js','research-intelligence.js'];
 const originalDataBytes=rawDataFiles.reduce((n,p)=>n+fs.statSync(path.join(root,p)).size,0);
 assert(Buffer.byteLength(homeDataCode)<originalDataBytes*.65,'Shared data reduction below 35%');
 const decoded=vm.createContext({window:{}});new vm.Script(homeDataCode).runInContext(decoded,{timeout:2000});
 const compactData=decoded.window.MRA_V2;
 const renderedRoutes={};
 for(const [html,page] of routes){
  const renderSource=source.replace(/  render\(\);\s*\}\)\(\);\s*$/,'  window.__routeMarkup='+page+'();\n})();');
  assert.notEqual(renderSource,source,'Cannot isolate canonical '+page+' renderer');
  const render=data=>{const sandbox=vm.createContext({window:{MRA_V2:data},document:{body:{dataset:{page}}}},{codeGeneration:{strings:false,wasm:false}});new vm.Script(renderSource).runInContext(sandbox,{timeout:5000});return sandbox.window.__routeMarkup;};
  const referenceMarkup=render(D);assert.equal(render(compactData),referenceMarkup,'Route markup changed after projection: '+page);renderedRoutes[page]=referenceMarkup;
 }
 const models=data=>{
  const sandbox=vm.createContext({window:{MRA_V2:data}});
  for(const file of modelFiles)new vm.Script(read(file),{filename:file}).runInContext(sandbox,{timeout:5000});
  const w=sandbox.window,i=w.MRA_INTELLIGENCE;
  return {records:i.records(),snapshot:i.snapshot(),citations:i.citations(),timeline:i.timeline(),collaboration:w.MRA_COLLABORATION.build(),service:w.MRA_SCHOLARLY_SERVICE.build(),annual:w.MRA_ANNUAL_REPORT.build()};
 };
 const reference=models(D),projected=models(compactData);
 for(const key of Object.keys(reference))assert.equal(JSON.stringify(projected[key]),JSON.stringify(reference[key]),'Data projection changed '+key);
 write(homeDataFile,homeDataCode);
 const homeDataHash=hash(homeDataCode);
 manifest.homeData={output:homeDataFile,sha256:homeDataHash,outputBytes:Buffer.byteLength(homeDataCode),sourceBytes:originalDataBytes,profileCount:D.people.length,renderParity:true,collaborationParity:true,modelParity:Object.keys(reference),routes:routes.map(r=>r[0])};
 for(const name of [...rawDataFiles,...modelFiles])manifest.sources[name]=hashFile(name);
 const dataTags=/<script src="data\.js\?v=[^"]+"[^>]*><\/script>\s*<script src="extra-data\.js\?v=[^"]+"[^>]*><\/script>\s*<script src="coursework-data\.js\?v=[^"]+"[^>]*><\/script>\s*<script src="v2-data\.js\?v=[^"]+"[^>]*><\/script>|<script src="v2-home-data\.optimized\.js\?v=[A-Za-z0-9._-]+"[^>]*><\/script>/;
 for(const [html] of routes){
  let delivery=read(html);assert(dataTags.test(delivery),'Route data delivery anchor missing: '+html);
  delivery=delivery.replace(dataTags,()=>'<script src="'+homeDataFile+'?v='+homeDataHash.slice(0,12)+'" defer></script>');write(html,delivery);
 }
 // Publish real scholarly records as initial HTML, generated from the same canonical renderer.
 // Normalize only whitespace-only template lines, before content hashing and all CI audits.
 const rawPublicationMarkup=renderedRoutes.publications.trim();
 const publicationMarkup=rawPublicationMarkup.replace(/^[ \t]+(?=\r?$)/gm,'');
 assert(!/[ \t]+$/m.test(publicationMarkup),'Static publication markup contains trailing whitespace');
 assert.equal(publicationMarkup.replace(/\s+/g,''),rawPublicationMarkup.replace(/\s+/g,''),'Publication normalization changed scholarly content');
 assert(publicationMarkup.startsWith('<section class="hero compact">')&&publicationMarkup.includes('id="published-articles"')&&publicationMarkup.includes('id="citation-export"'),'Incomplete static publication markup');
 assert(!/<\/main\b|<script\b/i.test(publicationMarkup),'Unexpected document boundary in publication renderer');
 const publicationFile='publications.html',oldPublication=read(publicationFile);
 const publicationMain=/<main id="page-content"(?: data-mra-prerendered="publications")?>[\s\S]*?<\/main>/;
 assert(publicationMain.test(oldPublication),'Static publication main anchor missing');
 // Initial published content is real, not an asynchronously inserted view. Do not hide or
 // translate it during first paint; the old entrance animation otherwise restarts when CSS is applied.
 const stablePublicationStyle='<style id="mra-static-publications-paint">main[data-mra-prerendered="publications"] .publication-status-group{animation:none!important}</style>';
 let publicationHtml=oldPublication.replace(publicationMain,()=>'<main id="page-content" data-mra-prerendered="publications">'+publicationMarkup+'</main>');
 const stableStylePattern=/<style id="mra-static-publications-paint">[\s\S]*?<\/style>/;
 publicationHtml=stableStylePattern.test(publicationHtml)?publicationHtml.replace(stableStylePattern,()=>stablePublicationStyle):publicationHtml.replace('</head>',()=>stablePublicationStyle+'</head>');
 assert(publicationHtml.includes(stablePublicationStyle),'Static publication paint rule missing');
 write(publicationFile,publicationHtml);
 manifest.publicationsPrerender={route:publicationFile,sha256:hash(publicationMarkup),bytes:Buffer.byteLength(publicationMarkup),canonicalParity:true};
 console.log(JSON.stringify({sharedData:manifest.homeData},null,2));

 // Specialize the pair for each individual route using only explicit, mutually exclusive
 // leading body[data-page=...] selectors. Preserve unscoped, ambiguous, state and print rules.
 const postcss=require('postcss'),zlib=require('node:zlib'),routeStyles=[];
 for(const [html,page] of routes){
  for(const canonical of ['v2.optimized.css','v2-extra.optimized.css']){
   const shared=canonical.replace('.optimized.css','.benchmark.optimized.css');
   const output=canonical.replace('.optimized.css','.'+page+'.benchmark.optimized.css');
   const original=read(canonical),ast=postcss.parse(original,{from:canonical});
   let removedSelectors=0,removedRules=0;
   ast.walkRules(rule=>{
    const selectors=rule.selectors;
    const keep=selectors.filter(selector=>{
     const match=selector.trim().match(/^body\[data-page=(?:"([\w-]+)"|'([\w-]+)'|([\w-]+))\](?=$|[\s.:#\[>+~])/);
     if(!match||(match[1]||match[2]||match[3])===page)return true;
     removedSelectors++;return false;
    });
    if(!keep.length){rule.remove();removedRules++;}else if(keep.length!==selectors.length)rule.selectors=keep;
   });
   const css=ast.toString(),sha256=hash(css),bytes=Buffer.byteLength(css),sharedBytes=Buffer.byteLength(read(shared)),gzipBytes=zlib.gzipSync(css).length,sharedGzipBytes=zlib.gzipSync(read(shared)).length;
   assert(bytes<Buffer.byteLength(original)&&removedSelectors>0,'No route CSS reduction: '+output);
   assert(bytes<=sharedBytes,'Route specialization expanded CSS: '+output);
   write(output,css);
   routeStyles.push({canonical,canonicalSha256:hash(original),output,sha256,sourceBytes:Buffer.byteLength(original),outputBytes:bytes,removedSelectors,removedRules,routes:[html],gzipBytes,sharedBytes,sharedGzipBytes});
   const escaped=[canonical,shared,output].map(s=>s.replace(/\./g,'\\.'));
   const reference=new RegExp('(?:'+escaped.join('|')+')\\?v=[a-f0-9]{12}','g');
   const markup=read(html),found=markup.match(reference)||[];
   assert.equal(found.length,2,'Expected one shared placeholder and one noscript reference: '+html+' '+canonical);
   write(html,markup.replace(reference,()=>output+'?v='+sha256.slice(0,12)));
  }
  const pair=routeStyles.filter(e=>e.routes.includes(html));
  assert(pair.reduce((n,e)=>n+e.outputBytes,0)<pair.reduce((n,e)=>n+e.sharedBytes,0),'No per-route raw CSS savings: '+html);
  assert(pair.reduce((n,e)=>n+e.gzipBytes,0)<pair.reduce((n,e)=>n+e.sharedGzipBytes,0),'No per-route compressed CSS savings: '+html);
 }
 manifest.routeStyles=routeStyles;
 console.log(JSON.stringify({routeStyles},null,2));

 const chips=[[outputs.filter(x=>x.bucket==='published'&&x.outputKind!=='dataset'&&x.type!=='Dataset').length,'Published / Online'],[outputs.filter(x=>x.bucket==='accepted').length,'Accepted / Forthcoming'],[(D.service||[]).reduce((sum,item)=>sum+Number(item.reviews||0),0),'Peer Reviews'],[(D.conferences||[]).reduce((sum,event)=>sum+(event.papers||event.items||[]).length,0)+(D.upcomingConferenceSubmissions||[]).filter(p=>/^accepted for oral presentation$/i.test(String(p.decisionStatus||p.status||'').trim())).length,'Conference Contributions']];
 const homeMarkup=read('index.html');
 // Match the complete existing metric container, including any previously generated chips.
 const impactStart=homeMarkup.indexOf('<div class="hero-impact" '),impactEnd=homeMarkup.indexOf('</div>\n<div class="portrait-stage',impactStart);
 assert(impactStart>=0&&impactEnd>impactStart,'Static homepage metric anchor missing');
 const region=homeMarkup.slice(impactStart,impactEnd);
 const closing=region.lastIndexOf('</div>');
 assert(closing>=0,'Metric container missing closing tag');
 const metricHtml='<div class="hero-impact" aria-label="Research profile highlights">'+chips.map(([n,label])=>'<div class="impact-chip"><strong>'+n+'</strong><span>'+label+'</span></div>').join('')+'</div>\n';
 write('index.html',homeMarkup.slice(0,impactStart)+metricHtml+homeMarkup.slice(impactEnd));
 // Generate the actual first-painted header from the canonical renderer, not a duplicate design.
 const navStart=source.indexOf('  const nav = ['),headerEnd=source.indexOf('  function header(){',navStart);
 assert(navStart>=0&&headerEnd>navStart,'Canonical navigation template missing');
 const navSource=source.slice(navStart,headerEnd);
 const headerPattern=/<header id="site-header">[\s\S]*?<\/header>(?:<nav class="mobile-panel" id="mobilePanel"[^>]*>[\s\S]*?<\/nav>)?/;
 for(const [html,page] of routes){
  const staticHeader=new vm.Script('(()=>{'+navSource+'\nreturn headerMarkup('+JSON.stringify(page)+');})()').runInContext(context,{timeout:2000});
  assert(typeof staticHeader==='string'&&staticHeader.includes('id="primaryNav"')&&staticHeader.includes('aria-current="page"'),'Static navigation generation failed: '+page);
  const markup=read(html);assert(headerPattern.test(markup),'Static header anchor missing: '+html);
  const panelStart=staticHeader.indexOf('<nav class="mobile-panel" id="mobilePanel"');
  assert(panelStart>0,'Canonical mobile panel missing: '+page);
  const bar=staticHeader.slice(0,panelStart),panel=staticHeader.slice(panelStart);
  assert(panel.endsWith('</nav>'),'Unexpected panel boundary: '+page);
  // Match the runtime body-level stacking context before the first paint; no reparenting on hydration.
  let pageMarkup=markup.replace(headerPattern,()=>'<header id="site-header">'+bar+'</header>'+panel);
  assert.equal((pageMarkup.match(/id="mobilePanel"/g)||[]).length,1);
  if(page==='home'){
   // Use the same date/time format as clock() immediately beside the initial hero. Avoid late text expansion.
   const clock='<script id="mra-initial-hero-clock">(function(){var el=document.querySelector("#homeHero [data-clock]");if(!el)return;try{var now=new Date(),time=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Dhaka",hour:"2-digit",minute:"2-digit",hour12:true}),date=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Dhaka",weekday:"short",day:"2-digit",month:"short",year:"numeric"});el.textContent=date.format(now)+" · "+time.format(now)+" · Dhaka"}catch(e){}})();</script>';
   const clockPattern=/<script id="mra-initial-hero-clock">[\s\S]*?<\/script>/;
   pageMarkup=pageMarkup.replace(clockPattern,'');
   // Format the clock at its own markup boundary, before the remainder of the hero streams in.
   const clockSpan=/<span class="clock" data-clock>[^<]*<\/span>/;
   assert(clockSpan.test(pageMarkup),'Missing static hero clock');
   pageMarkup=pageMarkup.replace(clockSpan,span=>span+clock);
  }
  write(html,pageMarkup);
 }

 assert.equal(manifest.schema,1);assert.equal(manifest.entries.length,5);
 for(const file of ['v2.optimized.css','v2-extra.optimized.css'])assert(fs.existsSync(path.join(root,file)),'Validated CSS missing: '+file);
 for(const [html,page] of routes){
  let js=source;
  const pageAnchor="  const page = document.body.dataset.page || 'home';";
  assert.equal(js.split(pageAnchor).length-1,1,'Page specialization anchor must be unique');
  js=js.replace(pageAnchor,'  const page = '+JSON.stringify(page)+';');
  const start=js.indexOf(mapStart),end=js.indexOf('};',start);
  assert(start>=0&&end>=0,'Renderer map declaration missing for '+page);
  js=js.slice(0,start)+js.slice(end+2);
  const mapExpression='(map[page]||home)()';
  assert(js.split(mapExpression).length>1,'No route render calls found for '+page);
  js=js.replaceAll(mapExpression,page+'()');
  assert(!js.includes('map[page]'),'Dynamic route map survived specialization for '+page);
  if(page==='publications'||page==='dashboard'){
   // The static heading/navigation are already present. Keep the header synchronous,
   // but give the browser a real render opportunity after full CSS activation before
   // running the below-fold renderer and page feature initialization.
   const original="const run=()=>{if(completed)return;completed=true;if(timer)clearTimeout(timer);callback();};";
   const scheduled="const run=()=>{if(completed)return;completed=true;if(timer)clearTimeout(timer);if(document.hidden||!window.matchMedia('(max-width:1080px)').matches){callback();return;}let invoked=false;const invoke=()=>{if(invoked)return;invoked=true;clearTimeout(deadline);document.documentElement.dataset.mraFeatureStart=String(performance.now());callback();};const deadline=setTimeout(invoke,120);requestAnimationFrame(()=>requestAnimationFrame(invoke));};";
   assert.equal(js.split(original).length,2,'Page feature scheduling anchor changed: '+page);
   js=js.replace(original,scheduled);
   const pubFeatures="whenFullStylesReady(()=>{footer();clock();initializePageFeatures();announcePageRendered();});";
   const dashboardFeatures="footer();clock();initializePageFeatures();announcePageRendered();\n      };\n      whenFullStylesReady(renderPageBelowFold);";
   assert.equal(js.split(pubFeatures).length,2,'Static publication feature anchor changed');
   assert.equal(js.split(dashboardFeatures).length,2,'Dashboard feature anchor changed');
   const chunked="initializePageFeatures(announcePageRendered,!document.hidden&&window.matchMedia('(max-width:1080px)').matches);";
   js=js.replace(pubFeatures,"whenFullStylesReady(()=>{footer();clock();"+chunked+"});");
   js=js.replace(dashboardFeatures,"footer();clock();"+chunked+"\n      };\n      whenFullStylesReady(renderPageBelowFold);");
  }
  const baseline=await esbuild.transform(js,{loader:'js',minify:true,treeShaking:true,legalComments:'inline',target:'es2020'});
  const pruned=await minify(js,{ecma:2020,compress:{passes:3,unused:true,dead_code:true,reduce_funcs:true,toplevel:true},mangle:false,format:{comments:/^!/}});
  assert(typeof pruned.code==='string'&&pruned.code.length,'Terser returned empty renderer '+page);
  const result=await esbuild.transform(pruned.code,{loader:'js',minify:true,treeShaking:true,legalComments:'inline',target:'es2020'});
  assert(Buffer.byteLength(result.code)<Buffer.byteLength(baseline.code),'Deep pruning failed to reduce '+page);
  assert(Buffer.byteLength(result.code)<140000,'Specialized renderer exceeds 140 KB for '+page+': '+Buffer.byteLength(result.code));
  const output='v2-app.'+page+'.optimized.js';write(output,result.code);
  const entry=manifest.entries.find(e=>e.route===html&&e.output===output);
  assert(entry,'Missing manifest entry '+output);
  Object.assign(entry,{sourceBytes:Buffer.byteLength(source),esbuildOnlyBytes:Buffer.byteLength(baseline.code),deepPrune:true,portableFeatureYield:page==='publications'||page==='dashboard',outputBytes:Buffer.byteLength(result.code),sha256:hash(result.code),warnings:result.warnings.map(w=>w.text)});
  assert.equal(entry.warnings.length,0,'Renderer warnings '+page);
  let markup=read(html);
  const re=new RegExp('(<script src=")'+output.replace(/\./g,'\\.')+'\\?v=[A-Za-z0-9._-]+(" defer fetchpriority="high"></script>)');
  assert(re.test(markup),'Expected exactly one optimized renderer reference in '+html);
  markup=markup.replace(re,'$1'+output+'?v='+entry.sha256.slice(0,12)+'$2');
  write(html,markup);
 }
 await require('./prepare-network-renderer.cjs')(root,manifest);
 manifest.sources['v2-app.js']=hashFile('v2-app.js');
 manifest.sources['scripts/prepare-renderer-release.cjs']=hashFile('scripts/prepare-renderer-release.cjs');
 write('optimized-assets-manifest.json',JSON.stringify(manifest,null,2)+'\n');
 console.log(JSON.stringify({preservedCss:true,entries:manifest.entries.filter(e=>e.route).map(e=>({route:e.route,output:e.output,bytes:e.outputBytes,sha256:e.sha256}))},null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
