#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),hash=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
const file=path.join(root,'optimized-assets-manifest.json');
if(!fs.existsSync(file)){if(process.argv.includes('--required'))throw Error('Optimized asset manifest missing');console.log('No optimized release manifest; canonical sources remain active.');process.exit(0);}
const m=JSON.parse(read('optimized-assets-manifest.json'));
assert.equal(m.schema,1);assert.equal(m.entries.length,5);
for(const [p,h] of Object.entries(m.sources))assert.equal(hash(p),h,'Stale canonical source: '+p+'; regenerate optimized release');
for(const e of m.entries){assert.equal(hash(e.output),e.sha256,'Stale generated output '+e.output);assert.equal(fs.statSync(path.join(root,e.output)).size,e.outputBytes);assert(e.outputBytes<e.sourceBytes);assert.equal(e.warnings.length,0);}
for(const [p,route] of [['index.html','home'],['publications.html','publications'],['dashboard-live.html','dashboard']]){
 const s=read(p);for(const e of m.entries.filter(e=>!e.route||e.route===p)){
  const delivery=m.routeStyles?.find(x=>x.canonical===e.output&&x.routes.includes(p))||e;
  assert(s.includes(delivery.output+'?v='+delivery.sha256.slice(0,12)),p+' missing generated asset '+delivery.output);
 }
 assert(!/src="v2-app\.js\?/.test(s),p+' also loads original renderer');
 assert(s.includes('v2-app.'+route+'.optimized.js'));
}
if(m.routeStyles){
 assert.equal(m.routeStyles.length,6);
 const expectedRoutes=['index.html','publications.html','dashboard-live.html'];
 for(const route of expectedRoutes){const pair=m.routeStyles.filter(e=>e.routes.includes(route));assert.equal(pair.length,2);assert.deepEqual(pair.map(e=>e.canonical).sort(),['v2-extra.optimized.css','v2.optimized.css']);assert(pair.reduce((n,e)=>n+e.gzipBytes,0)<pair.reduce((n,e)=>n+e.sharedGzipBytes,0));}
 for(const e of m.routeStyles){
  assert.equal(hash(e.canonical),e.canonicalSha256);assert.equal(hash(e.output),e.sha256);
  assert.equal(fs.statSync(path.join(root,e.output)).size,e.outputBytes);
  assert(e.outputBytes<e.sourceBytes&&e.removedSelectors>0);
  assert.equal(e.routes.length,1);assert(expectedRoutes.includes(e.routes[0]));
  const page={'index.html':'home','publications.html':'publications','dashboard-live.html':'dashboard'}[e.routes[0]];
  assert.equal(e.output,e.canonical.replace('.optimized.css','.'+page+'.benchmark.optimized.css'));
  const shared=e.canonical.replace('.optimized.css','.benchmark.optimized.css'),zlib=require('node:zlib');
  assert.equal(e.sharedBytes,fs.statSync(path.join(root,shared)).size);assert.equal(e.sharedGzipBytes,zlib.gzipSync(fs.readFileSync(path.join(root,shared))).length);assert.equal(e.gzipBytes,zlib.gzipSync(fs.readFileSync(path.join(root,e.output))).length);
  assert(!read(e.routes[0]).includes(shared+'?v='),'Old shared benchmark CSS still referenced');
  for(const route of e.routes)assert(!read(route).includes(e.canonical+'?v='),route+' duplicates original full stylesheet');
 }
}
if(m.publicationsPrerender){
 const p=m.publicationsPrerender,markup=read(p.route).match(/<main id="page-content" data-mra-prerendered="publications">([\s\S]*?)<\/main>/)?.[1];
 assert(markup,'Missing static publication markup');assert.equal(p.canonicalParity,true);
 assert(!/[ \t]+$/m.test(markup),'Static publication markup contains trailing whitespace');
 assert.equal(crypto.createHash('sha256').update(markup).digest('hex'),p.sha256);
 assert.equal(Buffer.byteLength(markup),p.bytes);assert(markup.includes('id="published-articles"')&&markup.includes('id="citation-export"'));
}
if(m.homeData){
 const d=m.homeData;assert.equal(hash(d.output),d.sha256);assert.equal(fs.statSync(path.join(root,d.output)).size,d.outputBytes);
 assert(d.outputBytes<d.sourceBytes*.85);assert.equal(d.renderParity,true);assert.equal(d.collaborationParity,true);
 const expected=d.routes||['index.html'];
 if(d.routes){assert.deepEqual(d.routes,['index.html','publications.html','dashboard-live.html']);assert.deepEqual(d.modelParity,['records','snapshot','citations','timeline','collaboration','service','annual']);}
 for(const route of ['index.html','publications.html','dashboard-live.html']){
  const html=read(route);
  if(expected.includes(route)){
   assert(html.includes(d.output+'?v='+d.sha256.slice(0,12)),route+' missing shared data');
   assert(!/<script src="(?:data|extra-data|coursework-data|v2-data)\.js\?/.test(html),route+' duplicates original data loads');
  }else assert(!html.includes(d.output),'Unexpected compact data on '+route);
 }

}
if(fs.existsSync(path.join(root,'scripts/prepare-network-renderer.cjs'))||m.networkRenderer){
 const e=m.networkRenderer;assert(e,'Missing generated Network renderer manifest');assert.equal(e.route,'network.html');assert.equal(e.output,'v2-app.network.optimized.js');assert.equal(e.source,'v2-app.js');
 assert.equal(m.sources['scripts/prepare-network-renderer.cjs'],hash('scripts/prepare-network-renderer.cjs'));assert.equal(hash(e.output),e.sha256,'Stale generated Network renderer');
 assert.equal(fs.statSync(path.join(root,e.output)).size,e.outputBytes);assert.equal(fs.statSync(path.join(root,e.source)).size,e.sourceBytes);assert(e.outputBytes<e.sourceBytes*.7);
 const zlib=require('node:zlib');assert.equal(zlib.gzipSync(fs.readFileSync(path.join(root,e.output))).length,e.gzipBytes);assert.equal(zlib.gzipSync(fs.readFileSync(path.join(root,e.source))).length,e.sourceGzipBytes);assert(e.gzipBytes<e.sourceGzipBytes*.8);
 const html=read(e.route);assert.equal((html.match(/<script src="v2-app\.network\.optimized\.js\?v=[a-f0-9]{12}" defer blocking="render"><\/script>/g)||[]).length,1);assert(html.includes(e.output+'?v='+e.sha256.slice(0,12)));assert(!/<script src="v2-app\.js\?/.test(html),'Original Network renderer also delivered');
}
console.log('PASS: optimized asset hashes, source freshness, sizes and benchmark HTML references.');
