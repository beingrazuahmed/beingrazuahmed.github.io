#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const dir=process.env.PHASE16_EXPERIMENT_DIR;assert.equal(dir,'/tmp/phase16-native');
const reports=[];
for(const route of ['index.html','publications.html','dashboard-live.html']){
 const file=path.join(dir,route),original=fs.readFileSync(file,'utf8');let html=original;
 const pair=/<link rel="stylesheet" href="(v2(?:-extra)?\.benchmark\.optimized\.css\?v=[a-f0-9]{12})" data-mra-href="\1" media="\(min-width: 1081px\)" data-mra-full-css onload="this\.dataset\.loaded='1';window\.mraFullStylesReady\(\)"><link rel="stylesheet" data-mra-href="\1" media="\(max-width: 1080px\)" data-mra-mobile-css onload="this\.dataset\.loaded='1';window\.mraFullStylesReady\(\)"><noscript><link rel="stylesheet" href="\1"><\/noscript>/g;
 assert.equal([...html.matchAll(pair)].length,2,'Original full stylesheet delivery anchors '+route);
 html=html.replace(pair,'<link rel="stylesheet" href="$1" data-mra-href="$1" media="all" data-mra-full-css data-mra-mobile-css onload="this.dataset.loaded=\'1\';window.mraFullStylesReady()">');
 // Native eager stylesheets work without JS, and existing readiness callback
 // still selects the same two nodes on either viewport. No print-to-all switch.
 // Remove the redundant deferred loader (not the readiness callback).
 const loader=/<script>\(function\(\)\{if\(window\.__MRA_CRITICAL_EXTRACTION__\)return;var mobile=window\.matchMedia\('\(max-width:1080px\)'\)\.matches;var selector=mobile\?'link\[data-mra-mobile-css\]\[data-mra-href\]':'link\[data-mra-full-css\]\[data-mra-href\]';[\s\S]*?setTimeout\(load,350\)\}else\{load\(\)\}\}\)\(\);<\/script>/g;
 assert.equal([...html.matchAll(loader)].length,1,'Deferred stylesheet loader anchor '+route);
 html=html.replace(loader,'');
 assert.equal((html.match(/data-mra-full-css data-mra-mobile-css onload=/g)||[]).length,2);
 assert.equal((html.match(/href="v2(?:-extra)?\.benchmark\.optimized\.css\?v=[a-f0-9]{12}"/g)||[]).length,4,'Two href plus two data-mra-href references');
 assert.equal(html.match(/<main\b[\s\S]*?<\/main>/)?.[0],original.match(/<main\b[\s\S]*?<\/main>/)?.[0],'Academic markup changed');
 fs.writeFileSync(file,html);
 reports.push({route,originalBytes:Buffer.byteLength(original),candidateBytes:Buffer.byteLength(html),sha256:crypto.createHash('sha256').update(html).digest('hex')});
}
fs.mkdirSync('quality-artifacts',{recursive:true});fs.writeFileSync('quality-artifacts/native-stylesheet-experiment.json',JSON.stringify(reports,null,2)+'\n');console.log('PHASE16_NATIVE_BUILD '+JSON.stringify(reports));
