#!/usr/bin/env node
'use strict';
/* Experimental, disposable checkout only. Canonical source files are never modified. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),esbuild=require('esbuild');
const root=path.resolve(__dirname,'..'),out=path.join(root,'quality-artifacts');
const routes=[['index.html','home'],['publications.html','publications'],['dashboard-live.html','dashboard']];
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const write=(p,s)=>fs.writeFileSync(path.join(root,p),s);
function once(s,pattern,replacement){if(!s.includes(pattern))throw Error('Missing source anchor: '+pattern.slice(0,80));if(s.indexOf(pattern)!==s.lastIndexOf(pattern))throw Error('Ambiguous source anchor');return s.replace(pattern,replacement);}
async function main(){
 if(process.env.PORTFOLIO_OPTIMIZATION_EXPERIMENT!=='1')throw Error('Run only in a disposable experiment checkout.');
 fs.mkdirSync(out,{recursive:true});const manifest=[];
 const source=read('v2-app.js'),mapStart='    const map={home,activity:latestActivity,';
 const start=source.indexOf(mapStart),end=source.indexOf('    main.innerHTML=(map[page]||home)();',start);
 if(start<0||end<0)throw Error('Renderer map anchors missing');
 const endLine=end+'    main.innerHTML=(map[page]||home)();'.length;
 const cssMap={};
 for(const file of ['v2.css','v2-extra.css']){
  const s=read(file),r=await esbuild.transform(s,{loader:'css',minify:true,legalComments:'inline',target:['chrome110','firefox115','safari16.4']});
  if(r.warnings.length)throw Error(file+': '+r.warnings.map(w=>w.text).join('; '));
  const dest=file.replace('.css','.optimized.css');write(dest,r.code);cssMap[file]=dest;
  manifest.push({source:file,output:dest,sourceBytes:Buffer.byteLength(s),outputBytes:Buffer.byteLength(r.code),sha256:hash(r.code),warnings:r.warnings.map(w=>w.text)});
 }
 for(const [html,page] of routes){
  let js=once(source,"  const page = document.body.dataset.page || 'home';","  const page = "+JSON.stringify(page)+";");
  const a=js.indexOf(mapStart),b=js.indexOf('    main.innerHTML=(map[page]||home)();',a);
  if(a<0||b<0)throw Error('Renderer map anchors missing after specialization');
  js=js.slice(0,a)+'    main.innerHTML='+page+'();'+js.slice(b+'    main.innerHTML=(map[page]||home)();'.length);
  const baseline=await esbuild.transform(js,{loader:'js',minify:true,treeShaking:true,legalComments:'inline',target:'es2020'});
  let r=baseline;
  const deep=process.env.PORTFOLIO_DEEP_PRUNE==='1';
  if(deep){
   // esbuild tree shaking alone retains many functions in the renderer's IIFE.
   // Compress unused local declarations before final minification; avoid unsafe options.
   const {minify}=require('terser');
   const pruned=await minify(js,{ecma:2020,compress:{passes:3,unused:true,dead_code:true,reduce_funcs:true},mangle:false,format:{comments:/^!/}});
   if(typeof pruned.code!=='string'||!pruned.code.length)throw Error('Empty pruned renderer '+page);
   r=await esbuild.transform(pruned.code,{loader:'js',minify:true,treeShaking:true,legalComments:'inline',target:'es2020'});
   if(Buffer.byteLength(r.code)>=Buffer.byteLength(baseline.code))throw Error('Deep pruning did not reduce '+page+' renderer');
  }
  const dest='v2-app.'+page+'.optimized.js';write(dest,r.code);
  manifest.push({source:'v2-app.js',route:html,output:dest,sourceBytes:Buffer.byteLength(source),esbuildOnlyBytes:Buffer.byteLength(baseline.code),deepPrune:deep,outputBytes:Buffer.byteLength(r.code),sha256:hash(r.code),warnings:r.warnings.map(w=>w.text)});
  let pageHtml=read(html);
  for(const [old,newName] of Object.entries({...cssMap,'v2-app.js':dest})){
   const changed=pageHtml.replace(/(href|src)="([^"]+)"/g,(attribute,key,value)=>[old,newName].includes(value.split('?')[0])?key+'="'+newName+'?v='+manifest.find(m=>m.output===newName).sha256.slice(0,12)+'"':attribute);
   if(changed===pageHtml)throw Error('Missing HTML asset '+html+' '+old);
   pageHtml=changed;
  }
  write(html,pageHtml);
 }
 fs.writeFileSync(path.join(out,'optimization-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 console.log(JSON.stringify(manifest,null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
