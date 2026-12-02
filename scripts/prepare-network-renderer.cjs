#!/usr/bin/env node
'use strict';
// Independent route specialization. Full canonical data remains unchanged.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),zlib=require('node:zlib'),esbuild=require('esbuild'),{minify}=require('terser');
module.exports=async function prepareNetworkRenderer(root,manifest){
 const read=f=>fs.readFileSync(path.join(root,f),'utf8'),write=(f,s)=>fs.writeFileSync(path.join(root,f),s),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
 const source=read('v2-app.js'),anchor="  const page = document.body.dataset.page || 'home';",startAnchor='    const map={home,activity:latestActivity,';
 assert.equal(source.split(anchor).length,2);let js=source.replace(anchor,'  const page = "network";');
 const start=js.indexOf(startAnchor),end=js.indexOf('};',start);assert(start>=0&&end>start);
 js=js.slice(0,start)+js.slice(end+2);assert(js.includes('(map[page]||home)()'));js=js.replaceAll('(map[page]||home)()','network()');assert(!js.includes('map[page]'));
 const pruned=await minify(js,{ecma:2020,compress:{passes:3,unused:true,dead_code:true,reduce_funcs:true,toplevel:true},mangle:false,format:{comments:/^!/}});assert(pruned.code);
 const result=await esbuild.transform(pruned.code,{loader:'js',minify:true,treeShaking:true,legalComments:'inline',target:'es2020'});assert.equal(result.warnings.length,0);
 const code=result.code,output='v2-app.network.optimized.js',sourceBytes=Buffer.byteLength(source),outputBytes=Buffer.byteLength(code),sourceGzipBytes=zlib.gzipSync(source).length,gzipBytes=zlib.gzipSync(code).length,sha256=hash(code);
 assert(outputBytes<sourceBytes*.7&&gzipBytes<sourceGzipBytes*.8,'Insufficient Network renderer reduction');
 write(output,code);
 const html=read('network.html'),re=/<script src="v2-app(?:\.network\.optimized)?\.js\?v=[^"]+" defer blocking="render"><\/script>/g;
 assert.equal([...html.matchAll(re)].length,1,'Network renderer tag must be unique');
 write('network.html',html.replace(re,'<script src="'+output+'?v='+sha256.slice(0,12)+'" defer blocking="render"></script>'));
 manifest.networkRenderer={route:'network.html',source:'v2-app.js',output,sha256,sourceBytes,outputBytes,sourceGzipBytes,gzipBytes};
 manifest.sources['scripts/prepare-network-renderer.cjs']=hash(read('scripts/prepare-network-renderer.cjs'));
 console.log('PHASE16_NETWORK_RELEASE_BUILD '+JSON.stringify(manifest.networkRenderer));
};
