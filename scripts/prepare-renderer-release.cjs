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
