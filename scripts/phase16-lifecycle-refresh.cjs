#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const files=['collaboration-intelligence.js','scholarly-service-intelligence.js'],manifest=JSON.parse(fs.readFileSync('optimized-assets-manifest.json','utf8')),html=execFileSync('git',['ls-files','*.html'],{encoding:'utf8'}).trim().split('\n'),changes=[];
for(const file of files){
 const hash=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');manifest.sources[file]=hash;
 const pattern=new RegExp('(src=["\\\'](?:\\.\\./)?'+file.replace(/\./g,'\\.')+'\\?v=)[^"\\\']+(["\\\'])','g');
 let count=0;
 for(const route of html){const old=fs.readFileSync(route,'utf8'),next=old.replace(pattern,(_,prefix,suffix)=>{count++;return prefix+hash.slice(0,12)+suffix;});if(next!==old){fs.writeFileSync(route,next);changes.push(route);}}
 assert(count>0,'No module references '+file);
 console.log('MODULE_VERSION '+JSON.stringify({file,hash,consumers:count}));
}
fs.writeFileSync('optimized-assets-manifest.json',JSON.stringify(manifest,null,2)+'\n');console.log('LIFECYCLE_CHANGED_HTML '+JSON.stringify([...new Set(changes)].sort()));
