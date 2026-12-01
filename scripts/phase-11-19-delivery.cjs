#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(root,'phase-11-19-artifacts');
fs.mkdirSync(out,{recursive:true});
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const local='http://127.0.0.1:8766/',live='https://beingrazuahmed.github.io/';
const m=JSON.parse(fs.readFileSync(path.join(root,'optimized-assets-manifest.json'),'utf8'));
const files=['index.html','publications.html','dashboard-live.html',...m.entries.filter(e=>e.route).map(e=>e.output),...m.routeStyles.map(e=>e.output),m.homeData.output,'v2-data.js'];
async function main(){
 assert.equal(new Set(files).size,10);
 const rows=[],errors=[];
 for(const file of files){
  const expected=hash(fs.readFileSync(path.join(root,file)));
  for(const [label,origin] of [['local-gzip',local],['live',live]]){
   let row;
   for(let attempt=1;attempt<=3;attempt++){
    try{
     const url=new URL(file,origin);url.searchParams.set('v',expected.slice(0,12));
     const r=await fetch(url,{headers:{'Accept-Encoding':'gzip','Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});
     const actual=hash(Buffer.from(await r.arrayBuffer()));
     row={file,label,status:r.status,encoding:r.headers.get('content-encoding'),cacheControl:r.headers.get('cache-control'),compressedBytes:Number(r.headers.get('content-length'))||null,expected,actual,attempt};
     row.pass=r.ok&&actual===expected&&row.encoding==='gzip'&&(label!=='local-gzip'||row.cacheControl==='public, max-age=600');
     if(row.pass)break;
    }catch(e){row={file,label,pass:false,error:String(e.message),attempt};}
    if(attempt<3)await new Promise(r=>setTimeout(r,1000));
   }
   rows.push(row);console.log('ASSET',JSON.stringify(row));if(!row.pass)errors.push(row);
  }
 }
 fs.writeFileSync(path.join(out,'delivery-integrity.json'),JSON.stringify({release:process.env.PHASE19_RELEASE,checks:rows.length,passed:rows.filter(x=>x.pass).length,rows,errors},null,2)+'\n');
 if(errors.length)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
