#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),zlib=require('node:zlib'),esbuild=require('esbuild'),{minify}=require('terser');
const dir=process.env.PHASE16_EXPERIMENT_DIR,suite=process.env.PHASE16_EXPERIMENT;
assert.equal(dir,'/tmp/phase16-experiment');assert(['cache-enabled','cache-disabled','network'].includes(suite));
const read=f=>fs.readFileSync(path.join(dir,f),'utf8'),write=(f,s)=>fs.writeFileSync(path.join(dir,f),s),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
(async()=>{
 if(suite!=='network'){
  for(const file of ['index.html','publications.html','dashboard-live.html']){
   const html=read(file);
   // The original nonmatching desktop href may still be fetched by the browser.
   // Let the existing viewport selector set href only on the selected pair.
   // Retain both placeholder sets, noscript, onload, inline critical styles and all content.
   const re=/<link rel="stylesheet" href="(v2(?:-extra)?\.benchmark\.optimized\.css\?v=[a-f0-9]{12})" data-mra-href="\1" media="\(min-width: 1081px\)" data-mra-full-css/g;
   assert.equal([...html.matchAll(re)].length,2,'Desktop anchors '+file);
   const changed=html.replace(re,'<link rel="stylesheet" data-mra-href="$1" media="(min-width: 1081px)" data-mra-full-css blocking="render"');
   assert.notEqual(changed,html);write(file,changed);
  }
  console.log('EXPERIMENT: only selected CSS pair acquires href; desktop explicit render blocking; original no-script fallback retained.');
 }else{
  const source=read('v2-app.js'),anchor="  const page = document.body.dataset.page || 'home';",startAnchor='    const map={home,activity:latestActivity,';
  assert.equal(source.split(anchor).length,2);let js=source.replace(anchor,'  const page = "network";');
  const start=js.indexOf(startAnchor),end=js.indexOf('};',start);assert(start>=0&&end>start);
  js=js.slice(0,start)+js.slice(end+2);assert(js.includes('(map[page]||home)()'));js=js.replaceAll('(map[page]||home)()','network()');assert(!js.includes('map[page]'));
  const pruned=await minify(js,{ecma:2020,compress:{passes:3,unused:true,dead_code:true,reduce_funcs:true,toplevel:true},mangle:false,format:{comments:/^!/}});
  assert(pruned.code);const result=await esbuild.transform(pruned.code,{loader:'js',minify:true,treeShaking:true,legalComments:'inline',target:'es2020'});assert.equal(result.warnings.length,0);
  const code=result.code,file='v2-app.network.experimental.js',original=Buffer.byteLength(source),candidate=Buffer.byteLength(code),originalGzip=zlib.gzipSync(source).length,candidateGzip=zlib.gzipSync(code).length;
  assert(candidate<original*.7&&candidateGzip<originalGzip*.8,'Insufficient renderer savings');write(file,code);
  const html=read('network.html'),re=/<script src="v2-app\.js\?v=[^"]+" defer blocking="render"><\/script>/g;assert.equal([...html.matchAll(re)].length,1);
  write('network.html',html.replace(re,'<script src="'+file+'?v='+hash(code).slice(0,12)+'" defer blocking="render"></script>'));
  const report={sourceSha256:hash(source),candidateSha256:hash(code),originalBytes:original,candidateBytes:candidate,originalGzip,candidateGzip};fs.mkdirSync('quality-artifacts',{recursive:true});fs.writeFileSync('quality-artifacts/experimental-network-build.json',JSON.stringify(report,null,2)+'\n');console.log('PHASE16_NETWORK_EXPERIMENT_BUILD '+JSON.stringify(report));
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
