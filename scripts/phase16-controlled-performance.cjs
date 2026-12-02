#!/usr/bin/env node
'use strict';
// Independent diagnostic experiment; never authorizes a release.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),os=require('node:os'),{spawnSync}=require('node:child_process'),{chromium}=require('playwright');
const profile=process.env.PORTFOLIO_PROFILE,method=process.env.PORTFOLIO_THROTTLING_METHOD;
const cases={mobile:{route:'dashboard-live.html'},'tablet-portrait':{route:'publications.html',width:768,height:1024},'tablet-landscape':{route:'publications.html',width:1024,height:768}};
assert(cases[profile]);assert(['simulate','devtools'].includes(method));
const {route,width,height}=cases[profile],arms=['A1','A2','B1','B2'],ports={A1:8766,A2:8767,B1:8765,B2:8768},blocks=8;
const orderings=[['A1','B1','B2','A2'],['B1','A2','A1','B2'],['A2','B2','B1','A1'],['B2','A1','A2','B1']];
const out=path.resolve('controlled-performance-artifacts');fs.mkdirSync(out,{recursive:true});
const origin=a=>'http://127.0.0.1:'+ports[a]+'/',hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function get(a,file){return new Promise((resolve,reject)=>{http.get(new URL(file,origin(a)),{headers:{'accept-encoding':'gzip'}},r=>{const chunks=[];r.on('data',d=>chunks.push(d));r.on('error',reject);r.on('end',()=>{if(r.statusCode!==200)return reject(Error('HTTP '+r.statusCode+' '+file));resolve({sha256:hash(Buffer.concat(chunks)),bytes:chunks.reduce((n,b)=>n+b.length,0),encoding:r.headers['content-encoding']||'identity'});});}).on('error',reject);});}
const median=x=>{const s=[...x].sort((a,b)=>a-b);return (s[Math.floor((s.length-1)/2)]+s[Math.ceil((s.length-1)/2)])/2;};
const describe=x=>({n:x.length,min:Math.min(...x),median:median(x),max:Math.max(...x),mad:median(x.map(y=>Math.abs(y-median(x))))});
const metrics=['first-contentful-paint','largest-contentful-paint','cumulative-layout-shift','total-blocking-time','speed-index','total-byte-weight'];
const rows=[],errors=[];
async function main(){
 const identities={};
 for(const a of arms)identities[a]=await Promise.all([route,'optimized-assets-manifest.json','critical-css-manifest.json'].map(async f=>({file:f,...await get(a,f)})));
 assert.deepEqual(identities.A1,identities.A2,'Baseline A/A byte identity failed');
 assert.deepEqual(identities.B1,identities.B2,'Candidate B/B byte identity failed');
 assert.notEqual(identities.A1[0].sha256,identities.B1[0].sha256,'A/B route must differ');
 assert.equal(identities.A1[0].encoding,'gzip');assert.equal(identities.B1[0].encoding,'gzip');
 for(let block=0;block<blocks;block++){
  const order=orderings[block%4];
  for(const arm of order){
   const file=path.join(out,profile+'-'+method+'-'+(block+1)+'-'+arm+'.json');
   try{
    const args=['--no-install','lighthouse',new URL(route,origin(arm)).href,'--output=json','--output-path='+file,'--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage','--only-categories=performance,accessibility,seo','--throttling-method='+method,'--blocked-url-patterns=https://*','--quiet'];
    if(width)args.push('--screenEmulation.width='+width,'--screenEmulation.height='+height,'--screenEmulation.deviceScaleFactor=2','--screenEmulation.mobile=true');
    if(block===0)args.push('--save-assets');
    const run=spawnSync('npx',args,{encoding:'utf8',timeout:120000,env:{...process.env,CHROME_PATH:chromium.executablePath()}});
    assert.equal(run.status,0,String(run.stderr||'').slice(-1200));const r=JSON.parse(fs.readFileSync(file,'utf8'));assert(!r.runtimeError,r.runtimeError?.message);
    assert.equal(r.configSettings?.throttlingMethod,method);assert(r.configSettings?.blockedUrlPatterns?.includes('https://*'),'External block setting was not applied');
    if(width)assert.deepEqual([r.configSettings.screenEmulation.width,r.configSettings.screenEmulation.height,r.configSettings.screenEmulation.deviceScaleFactor,r.configSettings.screenEmulation.mobile],[width,height,2,true]);
    const observed=r.audits.metrics?.details?.items?.[0]||{},network=r.audits['network-requests']?.details?.items||[];
    const external=network.filter(x=>/^https?:/.test(x.url||'')&&new URL(x.url).hostname!=='127.0.0.1'&&(x.transferSize||0)>0);
    assert.equal(external.length,0,'External transfers contaminate controlled test');
    const values=Object.fromEntries(metrics.map(k=>[k,r.audits[k]?.numericValue]));
    for(const k of metrics)assert(Number.isFinite(values[k]),'Missing metric '+k);
    rows.push({block:block+1,arm,order:order.indexOf(arm),values,score:Math.round(r.categories.performance.score*100),observed:{fcp:observed.observedFirstContentfulPaint,lcp:observed.observedLargestContentfulPaint,dcl:observed.observedDomContentLoaded},throttling:r.configSettings.throttling,requests:network.filter(x=>/\.benchmark\.optimized\.css(?:\?|$)/.test(x.url||'')).map(x=>({url:x.url,priority:x.priority,start:x.networkRequestTime??x.startTime,end:x.networkEndTime??x.endTime,transfer:x.transferSize})),lcp:r.audits['largest-contentful-paint-element']?.details??null,mainThread:r.audits['mainthread-work-breakdown']?.details??null,bootup:r.audits['bootup-time']?.details??null,cls:r.audits['cls-culprits-insight']?.details??null});
   }catch(e){errors.push({block:block+1,arm,error:String(e.message)});}
  }
 }
 const summary={};
 if(rows.length===blocks*arms.length)for(const k of metrics){
  const pairs=Array.from({length:blocks},(_,i)=>Object.fromEntries(rows.filter(r=>r.block===i+1).map(r=>[r.arm,r.values[k]])));
  const a=pairs.map(p=>(p.A1+p.A2)/2),b=pairs.map(p=>(p.B1+p.B2)/2),ab=b.map((x,i)=>x-a[i]),aa=pairs.map(p=>p.A2-p.A1),bb=pairs.map(p=>p.B2-p.B1);
  const threshold=k==='cumulative-layout-shift'?.1:['first-contentful-paint','largest-contentful-paint'].includes(k)?Math.max(250,median(a)*.1):null;
  summary[k]={baseline:describe(a),candidate:describe(b),pairedDelta:describe(ab),baselineAA:describe(aa),candidateAA:describe(bb),absoluteAA:describe([...aa,...bb].map(Math.abs)),rawBlocks:pairs,originalTolerance:threshold,diagnosticOnly:true};
 }
 const report={profile,route,method,blocks,expected:blocks*arms.length,complete:rows.length===blocks*arms.length&&errors.length===0,identities,baseline:'6b68fbb209249bb361c226a2862010330cb746b6',candidate:'901a576041a4402fefedc513f24850ff584fd072',candidateBuildRun:46870501061,runner:{platform:os.platform(),arch:os.arch(),cpu:os.cpus()[0]?.model,cpuCount:os.cpus().length,memory:os.totalmem(),node:process.version},summary,errors,rows,releaseAuthorized:false};
 fs.writeFileSync(path.join(out,'controlled-summary.json'),JSON.stringify(report,null,2)+'\n');console.log('PHASE16_CONTROLLED '+JSON.stringify({profile,route,method,complete:report.complete,summary,errors}));assert(report.complete,'Incomplete controlled experiment');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
