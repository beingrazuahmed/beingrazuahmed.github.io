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
 // Deliver the homepage's actual data requirements without transferring detailed profile biographies.
 // Keep all other data fields intact; canonical per-person pages still load the complete source.
 const personFields=['id','name','group','profilePage','affiliation','roles','portrait','cardPortraitPosition','researchInterests','links','sharedEditorial'];
 const homeData={...D,people:D.people.map(p=>Object.fromEntries(personFields.filter(k=>Object.hasOwn(p,k)).map(k=>[k,p[k]])))};
 const homeDataCode='window.MRA_V2='+JSON.stringify(homeData)+';\n';
 const homeDataFile='v2-home-data.optimized.js';
 const rawDataFiles=['data.js','extra-data.js','coursework-data.js','v2-data.js'];
 const originalDataBytes=rawDataFiles.reduce((n,p)=>n+fs.statSync(path.join(root,p)).size,0);
 assert(Buffer.byteLength(homeDataCode)<originalDataBytes*.85,'Homepage data reduction below 15%');
 // Check the exact markup and collaboration graph against the authoritative full data.
 const renderSource=source.replace(/  render\(\);\s*\}\)\(\);\s*$/,'  window.__homeMarkup=home();\n})();');
 assert.notEqual(renderSource,source,'Cannot isolate canonical home renderer');
 const compareRender=data=>{
  const sandbox=vm.createContext({window:{MRA_V2:data},document:{body:{dataset:{page:'home'}}}},{codeGeneration:{strings:false,wasm:false}});
  new vm.Script(renderSource).runInContext(sandbox,{timeout:5000});
  return sandbox.window.__homeMarkup;
 };
 const decoded=vm.createContext({window:{}});new vm.Script(homeDataCode).runInContext(decoded,{timeout:2000});
 assert.equal(compareRender(decoded.window.MRA_V2),compareRender(D),'Homepage markup changed after data projection');
 const collabSource=read('collaboration-intelligence.js');
 const collabModel=data=>{const sandbox=vm.createContext({window:{MRA_V2:data}});new vm.Script(collabSource).runInContext(sandbox,{timeout:2000});return JSON.stringify(sandbox.window.MRA_COLLABORATION.build(data));};
 assert.equal(collabModel(decoded.window.MRA_V2),collabModel(D),'Collaboration model changed after data projection');
 write(homeDataFile,homeDataCode);
 const homeDataHash=hash(homeDataCode);
 manifest.homeData={output:homeDataFile,sha256:homeDataHash,outputBytes:Buffer.byteLength(homeDataCode),sourceBytes:originalDataBytes,profileCount:D.people.length,renderParity:true,collaborationParity:true};
 for(const name of [...rawDataFiles,'collaboration-intelligence.js'])manifest.sources[name]=hashFile(name);
 let delivery=read('index.html');
 const dataTags=/<script src="data\.js\?v=[^"]+"[^>]*><\/script>\s*<script src="extra-data\.js\?v=[^"]+"[^>]*><\/script>\s*<script src="coursework-data\.js\?v=[^"]+"[^>]*><\/script>\s*<script src="v2-data\.js\?v=[^"]+"[^>]*><\/script>|<script src="v2-home-data\.optimized\.js\?v=[a-f0-9]+"[^>]*><\/script>/;
 assert(dataTags.test(delivery),'Homepage data delivery anchor missing');
 delivery=delivery.replace(dataTags,()=>'<script src="'+homeDataFile+'?v='+homeDataHash.slice(0,12)+'" defer></script>');
 write('index.html',delivery);

 const chips=[[outputs.filter(x=>x.bucket==='published'&&x.outputKind!=='dataset'&&x.type!=='Dataset').length,'Published / Online'],[outputs.filter(x=>x.bucket==='accepted').length,'Accepted / Forthcoming'],[(D.service||[]).reduce((sum,item)=>sum+Number(item.reviews||0),0),'Peer Reviews'],[(D.conferences||[]).reduce((sum,event)=>sum+(event.papers||[]).length,0),'Conference Contributions']];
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
 const staticHeader=new vm.Script(navSource+'\nheaderMarkup("home");').runInContext(context,{timeout:2000});
 assert(typeof staticHeader==='string'&&staticHeader.includes('id="primaryNav"')&&staticHeader.includes('aria-current="page"'),'Static navigation generation failed');
 const headerPattern=/<header id="site-header">[\s\S]*?<\/header>/;
 const withMetrics=read('index.html');assert(headerPattern.test(withMetrics),'Static header anchor missing');
 write('index.html',withMetrics.replace(headerPattern,()=>'<header id="site-header">'+staticHeader+'</header>'));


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
  const baseline=await esbuild.transform(js,{loader:'js',minify:true,treeShaking:true,legalComments:'inline',target:'es2020'});
  const pruned=await minify(js,{ecma:2020,compress:{passes:3,unused:true,dead_code:true,reduce_funcs:true,toplevel:true},mangle:false,format:{comments:/^!/}});
  assert(typeof pruned.code==='string'&&pruned.code.length,'Terser returned empty renderer '+page);
  const result=await esbuild.transform(pruned.code,{loader:'js',minify:true,treeShaking:true,legalComments:'inline',target:'es2020'});
  assert(Buffer.byteLength(result.code)<Buffer.byteLength(baseline.code),'Deep pruning failed to reduce '+page);
  assert(Buffer.byteLength(result.code)<140000,'Specialized renderer exceeds 140 KB for '+page+': '+Buffer.byteLength(result.code));
  const output='v2-app.'+page+'.optimized.js';write(output,result.code);
  const entry=manifest.entries.find(e=>e.route===html&&e.output===output);
  assert(entry,'Missing manifest entry '+output);
  Object.assign(entry,{sourceBytes:Buffer.byteLength(source),esbuildOnlyBytes:Buffer.byteLength(baseline.code),deepPrune:true,outputBytes:Buffer.byteLength(result.code),sha256:hash(result.code),warnings:result.warnings.map(w=>w.text)});
  assert.equal(entry.warnings.length,0,'Renderer warnings '+page);
  let markup=read(html);
  const re=new RegExp('(<script src=")'+output.replace(/\./g,'\\.')+'\\?v=[a-f0-9]+(" defer fetchpriority="high"></script>)');
  assert(re.test(markup),'Expected exactly one optimized renderer reference in '+html);
  markup=markup.replace(re,'$1'+output+'?v='+entry.sha256.slice(0,12)+'$2');
  write(html,markup);
 }
 manifest.sources['v2-app.js']=hashFile('v2-app.js');
 manifest.sources['scripts/prepare-renderer-release.cjs']=hashFile('scripts/prepare-renderer-release.cjs');
 write('optimized-assets-manifest.json',JSON.stringify(manifest,null,2)+'\n');
 console.log(JSON.stringify({preservedCss:true,entries:manifest.entries.filter(e=>e.route).map(e=>({route:e.route,output:e.output,bytes:e.outputBytes,sha256:e.sha256}))},null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
