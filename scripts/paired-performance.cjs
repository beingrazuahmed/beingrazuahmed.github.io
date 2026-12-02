#!/usr/bin/env node
'use strict';
/* Compare source and generated builds on the same runner; never modify source checkout. */
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'paired-quality-artifacts');
const originA=process.env.PORTFOLIO_BASELINE_ORIGIN,originB=process.env.PORTFOLIO_CANDIDATE_ORIGIN;
const profiles={mobile:{},'tablet-portrait':{width:768,height:1024},'tablet-landscape':{width:1024,height:768}};
const profileName=process.env.PORTFOLIO_PROFILE||'mobile',profile=profiles[profileName];
const method=process.env.PORTFOLIO_THROTTLING_METHOD||'simulate';
if(!['simulate','devtools'].includes(method))throw Error('Unsupported throttling method');
const protocol=process.env.PORTFOLIO_BENCHMARK_PROTOCOL||'legacy-v1';
if(!['legacy-v1','controlled-v1'].includes(protocol))throw Error('Unknown benchmark protocol');
const controlled=protocol==='controlled-v1',reps=controlled?16:5,routes=['','publications.html','dashboard-live.html'];
const median=xs=>{const s=[...xs].sort((a,b)=>a-b);return(s[Math.floor((s.length-1)/2)]+s[Math.ceil((s.length-1)/2)])/2;};
const describe=xs=>({n:xs.length,min:Math.min(...xs),median:median(xs),max:Math.max(...xs),mad:median(xs.map(x=>Math.abs(x-median(xs))))});
const metrics=['largest-contentful-paint','first-contentful-paint','total-blocking-time','cumulative-layout-shift','speed-index','total-byte-weight'];
if(!originA||!originB||originA===originB||!profile)throw Error('Provide two distinct local origins and a valid profile.');
for(const url of [originA,originB])if(new URL(url).hostname!=='127.0.0.1')throw Error('Only local checkouts are supported.');
fs.mkdirSync(out,{recursive:true});
const rows=[],errors=[];
function measure(route,variant,rep){
 const url=new URL(route,variant==='source'?originA:originB).href,tag=(route||'home').replace(/[^a-z0-9]+/gi,'-')+'-'+profileName+'-'+rep+'-'+variant,file=path.join(out,tag+'.json');
 const args=['--no-install','lighthouse',url,'--output=json','--output-path='+file,'--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage','--only-categories=performance,accessibility,seo','--throttling-method='+method,'--quiet'];
 if(controlled){args.push('--blocked-url-patterns=https://*');if(rep===1)args.push('--save-assets');}
 if(profile.width)args.push('--screenEmulation.width='+profile.width,'--screenEmulation.height='+profile.height,'--screenEmulation.deviceScaleFactor=2','--screenEmulation.mobile=true');
 const run=spawnSync('npx',args,{cwd:root,encoding:'utf8',timeout:120000,env:{...process.env,CHROME_PATH:chromium.executablePath()}});
 if(run.status!==0)throw Error('Lighthouse exit '+run.status+' '+String(run.stderr||'').slice(-700));
 const r=JSON.parse(fs.readFileSync(file,'utf8'));
 if(r.runtimeError)throw Error(r.runtimeError.message);
 if(r.configSettings?.throttlingMethod!==method)throw Error('Unexpected Lighthouse throttling method');
 if(controlled){
  if(!r.configSettings?.blockedUrlPatterns?.includes('https://*'))throw Error('External block setting not applied');
  const external=(r.audits['network-requests']?.details?.items||[]).filter(x=>/^https?:/.test(x.url||'')&&new URL(x.url).hostname!=='127.0.0.1'&&(x.transferSize||0)>0);
  if(external.length)throw Error('External transfers contaminate controlled acceptance');
  if(metrics.some(k=>!Number.isFinite(r.audits[k]?.numericValue)))throw Error('Incomplete controlled metric set');
 }
 const screen=r.configSettings?.screenEmulation;
 if(profile.width&&(screen?.width!==profile.width||screen?.height!==profile.height||screen?.deviceScaleFactor!==2||screen?.mobile!==true))throw Error('Screen emulation mismatch');
 const observed=r.audits.metrics?.details?.items?.[0]||{};
 const scheduling={observedFcp:observed.observedFirstContentfulPaint??null,observedLcp:observed.observedLargestContentfulPaint??null,observedDcl:observed.observedDomContentLoaded??null,stylesheetRequests:(r.audits['network-requests']?.details?.items||[]).filter(x=>/\/v2(?:-extra)?(?:\.(?:home|publications|dashboard))?\.benchmark\.optimized\.css(?:\?|$)/.test(String(x.url||''))).map(x=>({url:x.url,start:x.networkRequestTime??x.startTime??null,end:x.networkEndTime??x.endTime??null,priority:x.priority??null,transfer:x.transferSize??null}))};
 const scores=Object.fromEntries(Object.entries(r.categories).map(([k,v])=>[k,Math.round(v.score*100)]));
 if(!Number.isFinite(scores.performance))throw Error('Missing performance score');
 return {route:route||'home',profile:profileName,variant,rep,scores,metrics:Object.fromEntries(metrics.map(k=>[k,r.audits[k]?.numericValue??null])),screen,throttling:r.configSettings?.throttling,scheduling,lcpDiagnostics:{element:r.audits['largest-contentful-paint-element']?.details??null,breakdown:r.audits['lcp-breakdown-insight']?.details??null,phases:r.audits['lcp-lazy-loaded']?.details??null},layoutDiagnostics:{elements:r.audits['layout-shift-elements']?.details??null,culprits:r.audits['cls-culprits-insight']?.details??null},labOnly:true};
}
for(const route of routes)for(let rep=1;rep<=reps;rep++){
 // Fixed eight blocks, each with two opposite-order pairs. No adaptive repeats.
 const order=(rep+routes.indexOf(route))%2?['source','candidate']:['candidate','source'];
 for(const variant of order){try{rows.push(measure(route,variant,rep));}catch(e){errors.push({route:route||'home',variant,rep,error:String(e.message)});}}
}
const summary=routes.map(route=>{
 const name=route||'home',source=rows.filter(r=>r.route===name&&r.variant==='source'),candidate=rows.filter(r=>r.route===name&&r.variant==='candidate');
 if(source.length!==reps||candidate.length!==reps)return {route:name,profile:profileName,complete:false};
 const a=source.map(r=>r.scores.performance),b=candidate.map(r=>r.scores.performance);
 const paired=source.map(r=>candidate.find(x=>x.rep===r.rep).scores.performance-r.scores.performance);
 const observedSummary=Object.fromEntries(['observedFcp','observedLcp','observedDcl'].map(k=>{const aa=source.map(r=>r.scheduling[k]),bb=candidate.map(r=>r.scheduling[k]);return[k,aa.every(Number.isFinite)&&bb.every(Number.isFinite)?{sourceMedian:median(aa),candidateMedian:median(bb),change:median(bb)-median(aa)}:null];}));
 const metricSummary=Object.fromEntries(metrics.map(k=>{const aa=source.map(r=>r.metrics[k]),bb=candidate.map(r=>r.metrics[k]);return [k,aa.every(Number.isFinite)&&bb.every(Number.isFinite)?{sourceMedian:median(aa),candidateMedian:median(bb),change:median(bb)-median(aa)}:null];}));
 const repeatability=controlled?Object.fromEntries(metrics.map(k=>{const aa=[],bb=[],ab=[];for(let i=1;i<=reps;i+=2){const a1=source.find(r=>r.rep===i).metrics[k],a2=source.find(r=>r.rep===i+1).metrics[k],b1=candidate.find(r=>r.rep===i).metrics[k],b2=candidate.find(r=>r.rep===i+1).metrics[k];aa.push(Math.abs(a2-a1));bb.push(Math.abs(b2-b1));ab.push((b1+b2-a1-a2)/2);}return[k,{sameBuildAbsoluteDifference:describe([...aa,...bb]),pairedBlockDelta:describe(ab),baseline:describe(source.map(r=>r.metrics[k])),candidate:describe(candidate.map(r=>r.metrics[k]))}];})):null;
 return {route:name,profile:profileName,complete:true,repeatability,sourceScores:a,candidateScores:b,sourceMedian:median(a),candidateMedian:median(b),marginalMedianChange:median(b)-median(a),marginalMedianWarning:median(b)-median(a)<-5,medianPairedChange:median(paired),pairedChanges:paired,metrics:metricSummary,observedMetrics:observedSummary,regression:median(paired)<-5,targetMet:median(b)>=90};
});
const report={profile:profileName,protocol,throttlingMethod:method,repetitions:reps,balancedBlocks:controlled?8:null,externalIsolation:controlled,candidateCommit:process.env.GITHUB_SHA||null,baselineCommit:process.env.PORTFOLIO_BASELINE_COMMIT||null,labOnly:true,summary,errors,diagnostics:rows.map(({route,variant,rep,lcpDiagnostics,layoutDiagnostics,scheduling})=>({route,variant,rep,lcpDiagnostics,layoutDiagnostics,scheduling}))};
fs.writeFileSync(path.join(out,'paired-summary.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
if(errors.length||summary.some(x=>!x.complete||x.regression))process.exitCode=1;
