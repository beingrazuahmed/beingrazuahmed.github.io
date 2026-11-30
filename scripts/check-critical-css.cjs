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
  assert(html.includes('href="'+url+'" media="(min-width: 1081px)" data-mra-full-css'),'Missing full CSS loading '+e.route+' '+s.file);
  assert(html.includes('<noscript><link rel="stylesheet" href="'+url+'" media="(max-width: 1080px)"></noscript>'),'Missing no-script fallback '+e.route+' '+s.file);
 }
}
console.log('PASS: exact critical CSS hashes, full stylesheet freshness, responsive loading and noscript fallback.');
