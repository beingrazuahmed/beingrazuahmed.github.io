#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),zlib=require('node:zlib'),http=require('node:http');
const port=Number(process.env.PORTFOLIO_GZIP_PORT||8765);assert(Number.isInteger(port)&&port>1023&&port<65536);
async function get(route,encoding='gzip',method='GET'){return new Promise((resolve,reject)=>{const req=http.request({host:'127.0.0.1',port,path:route,method,headers:{'Accept-Encoding':encoding}},res=>{const chunks=[];res.on('data',b=>chunks.push(b));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}));});req.on('error',reject);req.end();});}
(async()=>{for(const [route,file] of [['/','index.html'],['/bazarbondhu-ai/','bazarbondhu-ai/index.html'],['/bazarbondhu-ai/index.html','bazarbondhu-ai/index.html'],['/publications.html','publications.html']]){
 const a=await get(route);assert.equal(a.status,200,route);assert.equal(a.headers['content-encoding'],'gzip');assert.deepEqual(zlib.gunzipSync(a.body),fs.readFileSync(file),route+' gzip byte parity');
 const b=await get(route,'identity');assert.equal(b.status,200);assert.equal(b.headers['content-encoding'],undefined);assert.deepEqual(b.body,fs.readFileSync(file),route+' identity byte parity');
 const h=await get(route,'gzip','HEAD');assert.equal(h.status,200);assert.equal(h.body.length,0);assert.equal(h.headers['content-length'],a.headers['content-length']);
}assert.equal((await get('/__phase16_missing_directory__/')).status,404);assert.equal((await get('/%2e%2e%2foutside-root.txt')).status,404);console.log('PASS: gzip static-server directory index, compressed/identity bytes, HEAD and missing/traversal fixtures');})().catch(e=>{console.error(e);process.exitCode=1;});
