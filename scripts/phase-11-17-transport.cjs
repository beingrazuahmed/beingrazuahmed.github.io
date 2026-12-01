#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{chromium}=require('playwright'),{measure}=require('./phase-11-16-diagnostics.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'phase-11-17-artifacts');
fs.mkdirSync(out,{recursive:true});
const routes=[['index.html','home'],['publications.html','publications'],['dashboard-live.html','dashboard']],screens=[['phone',390,844],['tablet-portrait',768,1024],['tablet-landscape',1024,768]];
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ico':'image/x-icon','.woff2':'font/woff2','.pdf':'application/pdf','.txt':'text/plain; charset=utf-8'};
const compressible=new Set(['.html','.js','.css','.json','.svg','.txt']);
const cache=new Map(),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function server(gzip){
 const instance=http.createServer((req,res)=>{
  try{
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
   if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
   let item=cache.get(file);
   if(!item){const raw=fs.readFileSync(file),ext=path.extname(file).toLowerCase();item={raw,ext,zip:compressible.has(ext)?zlib.gzipSync(raw,{level:6}):null};cache.set(file,item);}
   const compressed=gzip&&item.zip&&/\bgzip\b/.test(req.headers['accept-encoding']||'');
   const body=compressed?item.zip:item.raw;
   res.writeHead(200,{'Content-Type':types[item.ext]||'application/octet-stream','Content-Length':body.length,'Cache-Control':'no-store','Vary':'Accept-Encoding',...(compressed?{'Content-Encoding':'gzip'}:{})});
   res.end(req.method==='HEAD'?undefined:body);
  }catch(e){res.writeHead(404);res.end();}
 });
 return new Promise((resolve,reject)=>{instance.once('error',reject);instance.listen(0,'127.0.0.1',()=>resolve({instance,origin:'http://127.0.0.1:'+instance.address().port+'/'}));});
}
const median=a=>{const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)];};
const metric=r=>({ready:r.timing.marks['mra:page-rendered']??null,styles:r.timing.marks['mra:fullstylesready']??null,lcp:r.timing.lcp.at(-1)?.time??null,fcp:r.timing.paint.find(x=>x.name==='first-contentful-paint')?.time??null,resourceTransfer:r.timing.resources.reduce((n,x)=>n+x.transfer,0)});
async function main(){
 const identity=await server(false),gzip=await server(true);let browser;const rows=[],errors=[],assets=[],liveEncoding=[];
 try{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'optimized-assets-manifest.json'),'utf8'));
  const files=[...routes.map(x=>x[0]),...manifest.entries.filter(e=>e.route).map(e=>e.output),...manifest.routeStyles.map(e=>e.output),manifest.homeData.output];
  for(const file of files){
   const raw=fs.readFileSync(path.join(root,file));
   const a=await fetch(new URL(file,identity.origin),{headers:{'Accept-Encoding':'gzip'}}),b=await fetch(new URL(file,gzip.origin),{headers:{'Accept-Encoding':'gzip'}});
   assert(a.ok&&b.ok,file+' local response failed');
   assert.equal(a.headers.get('content-encoding'),null);assert.equal(b.headers.get('content-encoding'),'gzip');
   assert.equal(hash(Buffer.from(await a.arrayBuffer())),hash(raw));assert.equal(hash(Buffer.from(await b.arrayBuffer())),hash(raw));
   assets.push({file,identity:Number(a.headers.get('content-length')),gzip:Number(b.headers.get('content-length'))});
   try{const live=await fetch(new URL(file,'https://beingrazuahmed.github.io/'),{headers:{'Accept-Encoding':'gzip'},signal:AbortSignal.timeout(15000)});liveEncoding.push({file,status:live.status,encoding:live.headers.get('content-encoding'),length:live.headers.get('content-length'),hashMatch:hash(Buffer.from(await live.arrayBuffer()))===hash(raw)});}
   catch(e){liveEncoding.push({file,error:String(e.message)});}
  }
  console.log('ASSETS',JSON.stringify(assets));console.log('LIVE_ENCODING',JSON.stringify(liveEncoding));
  browser=await chromium.launch({headless:true});
  for(const route of routes)for(const screen of screens)for(let rep=1;rep<=3;rep++){
   const variants=(rep+routes.indexOf(route)+screens.indexOf(screen))%2?['identity','gzip']:['gzip','identity'];
   for(const variant of variants){
    try{
     const r=await measure(browser,route,screen,variant==='gzip'?gzip.origin:identity.origin,'throttled',rep,{isolateExternal:true});
     const metrics=metric(r);assert(Object.values(metrics).every(Number.isFinite),'Incomplete timing metrics');
     assert.equal(r.errors.length,0,'Page JavaScript errors: '+r.errors.join('; '));
     rows.push({...r,variant,metrics});
     console.log('MEASUREMENT',JSON.stringify({route:r.route,screen:r.screen,rep,variant,metrics}));
    }catch(e){errors.push({route:route[1],screen:screen[0],rep,variant,error:String(e.message)});}
   }
  }
 }finally{if(browser)await browser.close();for(const s of [identity,gzip]){s.instance.closeAllConnections();await new Promise(resolve=>s.instance.close(resolve));}}
 const summary=[];
 for(const [,route] of routes)for(const [screen] of screens){
  const subset=rows.filter(r=>r.route===route&&r.screen===screen),a=subset.filter(r=>r.variant==='identity'),b=subset.filter(r=>r.variant==='gzip');
  if(a.length!==3||b.length!==3)continue;
  const metrics={};for(const key of Object.keys(a[0].metrics)){const pairs=a.map(x=>b.find(y=>y.rep===x.rep).metrics[key]-x.metrics[key]);metrics[key]={identityMedian:median(a.map(x=>x.metrics[key])),gzipMedian:median(b.map(x=>x.metrics[key])),pairedMedianDelta:median(pairs)};}
  summary.push({route,screen,metrics});
 }
 const report={schema:1,release:process.env.PHASE17_RELEASE,labOnly:true,assets,liveEncoding,summary,rows,errors};fs.writeFileSync(path.join(out,'transport-comparison.json'),JSON.stringify(report,null,2)+'\n');
 console.log('SUMMARY',JSON.stringify({observations:rows.length,assets:assets.length,summary,errors}));
 if(rows.length!==54||summary.length!==9||errors.length||assets.length!==9)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
