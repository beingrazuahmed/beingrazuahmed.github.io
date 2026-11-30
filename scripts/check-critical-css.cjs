#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),hash=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
if(!fs.existsSync(path.join(root,'critical-css-manifest.json'))){if(process.argv.includes('--required'))throw Error('Critical CSS manifest absent');process.exit(0);}
const m=JSON.parse(read('critical-css-manifest.json'));
assert.equal(m.schema,1);assert.equal(m.breakpoint,1080);assert.equal(m.entries.length,3);assert.equal(m.fullStyles.length,2);
const expected={'index.html':'critical-home.css','publications.html':'critical-publications.css','dashboard-live.html':'critical-dashboard.css'};
for(const s of m.fullStyles){assert.equal(hash(s.file),s.sha256,'Full CSS changed; regenerate and retest critical CSS: '+s.file);}
for(const e of m.entries){
 assert.equal(e.file,expected[e.route]);
 assert.equal(hash(e.file),e.sha256,'Critical CSS hash mismatch '+e.file);
 assert.equal(fs.statSync(path.join(root,e.file)).size,e.bytes);
 const html=read(e.route);
 assert(html.includes('id="mra-critical-css" href="'+e.file+'?v='+e.sha256.slice(0,12)+'" media="(max-width: 1080px)"'));
 assert(html.includes('window.mraFullStylesReady=function()'));
 assert(html.includes('@media(max-width:1080px){:root{--font:'));
 for(const s of m.fullStyles){
  const url=s.file+'?v='+s.sha256.slice(0,12);
  assert(html.includes('data-mra-href="'+url+'" media="(min-width: 1081px)" data-mra-full-css'),'Missing deferred full CSS reference '+e.route+' '+s.file);
  assert(!html.includes('<link rel="stylesheet" href="'+url+'" media="(min-width: 1081px)" data-mra-full-css'),'Full CSS must not download before first paint '+e.route+' '+s.file);
  assert(html.includes('<noscript><link rel="stylesheet" href="'+url+'" media="(max-width: 1080px)"></noscript>'),'Missing no-script fallback '+e.route+' '+s.file);
 }
}
assert(m.entries.every(e=>e.bytes<=60000),'Critical CSS must remain at or below 60 KB per route.');
for(const route of Object.keys(expected)){const html=read(route);assert(html.includes('window.__MRA_CRITICAL_EXTRACTION__'),'Missing first-paint CSS loader guard '+route);assert(html.includes('requestAnimationFrame(function(){requestAnimationFrame(load)})'),'Full CSS must be scheduled after first paint '+route);assert(html.includes('window.__MRA_FULL_STYLES_READY__=true'),'Missing full stylesheet ready signal '+route);assert(html.includes('mra:fullstylesready'),'Missing CSS-ready event '+route);}
console.log('PASS: compact critical CSS hashes, deferred full stylesheets, responsive loading and noscript fallback.');
