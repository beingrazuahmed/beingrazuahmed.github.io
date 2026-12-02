#!/usr/bin/env node
'use strict';
// Same static-server implementation as verified Phase 11.17, now a standalone benchmark service.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ico':'image/x-icon','.woff2':'font/woff2','.pdf':'application/pdf','.txt':'text/plain; charset=utf-8'};
const compressible=new Set(['.html','.js','.css','.json','.svg','.txt']);
const cache=new Map(),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function server(gzip,port=8766){
 const instance=http.createServer((req,res)=>{
  try{
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   // Match static hosting directory-index semantics, including nested project routes.
   const file=path.resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
   if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
   let item=cache.get(file);
   if(!item){const raw=fs.readFileSync(file),ext=path.extname(file).toLowerCase();item={raw,ext,zip:compressible.has(ext)?zlib.gzipSync(raw,{level:6}):null};cache.set(file,item);}
   const compressed=gzip&&item.zip&&/\bgzip\b/.test(req.headers['accept-encoding']||'');
   const body=compressed?item.zip:item.raw;
   res.writeHead(200,{'Content-Type':types[item.ext]||'application/octet-stream','Content-Length':body.length,'Cache-Control':'public, max-age=600','Vary':'Accept-Encoding',...(compressed?{'Content-Encoding':'gzip'}:{})});
   res.end(req.method==='HEAD'?undefined:body);
  }catch(e){res.writeHead(404);res.end();}
 });
 return new Promise((resolve,reject)=>{instance.once('error',reject);instance.listen(port,'127.0.0.1',()=>resolve({instance,origin:'http://127.0.0.1:'+instance.address().port+'/'}));});
}

const port=Number(process.env.PORTFOLIO_GZIP_PORT||8766);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid benchmark port');
server(true,port).then(s=>console.log('GZIP BENCHMARK READY',s.origin)).catch(e=>{console.error(e);process.exitCode=1;});
