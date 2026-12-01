#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base=process.env.PORTFOLIO_TEST_ORIGIN||'http://127.0.0.1:8765/',out=path.join(root,'quality-artifacts');fs.mkdirSync(out,{recursive:true});
const baseline={'home-mobile':42,'home-desktop':82,'publications.html-mobile':54,'publications.html-desktop':86,'dashboard-live.html-mobile':56,'dashboard-live.html-desktop':87};
// Conservative Phase 11 reference: lower score from the two successful 30 Nov audits.
const phase11Reference={'home-mobile':53,'home-desktop':83,'publications.html-mobile':62,'publications.html-desktop':93,'dashboard-live.html-mobile':66,'dashboard-live.html-desktop':93};
const profiles=[
 {name:'mobile',preset:'mobile'},
 {name:'desktop',preset:'desktop'},
 {name:'laptop',preset:'desktop',width:1366,height:768,dpr:1},
 {name:'compact-notebook',preset:'desktop',width:1280,height:720,dpr:1},
 {name:'tablet-landscape',preset:'mobile',width:1024,height:768,dpr:2},
 {name:'tablet-portrait',preset:'mobile',width:768,height:1024,dpr:2}
];
const results=[],routes=['','publications.html','dashboard-live.html'];
for(const route of routes)for(const profile of profiles){
 const mode=profile.name;
 const label=(route||'home').replace(/[^a-z0-9]+/gi,'-')+'-'+mode,file=path.join(out,'lighthouse-'+label+'.json');
 const args=['--no-install','lighthouse',new URL(route,base).href,'--output=json','--output-path='+file,'--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage','--only-categories=performance,accessibility,best-practices,seo','--quiet'];
 if(profile.preset==='desktop')args.push('--preset=desktop');
 if(profile.width)args.push('--screenEmulation.width='+profile.width,'--screenEmulation.height='+profile.height,'--screenEmulation.deviceScaleFactor='+profile.dpr,'--screenEmulation.mobile='+(profile.preset==='mobile'));
 const run=spawnSync('npx',args,{cwd:root,encoding:'utf8',timeout:120000,env:{...process.env,CHROME_PATH:chromium.executablePath()}});
 try{const r=JSON.parse(fs.readFileSync(file,'utf8'));if(r.runtimeError)throw Error(r.runtimeError.message);const emulation=r.configSettings?.screenEmulation;if(profile.width&&(emulation?.width!==profile.width||emulation?.height!==profile.height||emulation?.deviceScaleFactor!==profile.dpr||emulation?.mobile!==(profile.preset==='mobile')))throw Error('Unexpected screen emulation: '+JSON.stringify(emulation));results.push({route:route||'home',mode,emulation,scores:Object.fromEntries(Object.entries(r.categories).map(([k,v])=>[k,Math.round(100*v.score)])),metrics:Object.fromEntries(['largest-contentful-paint','cumulative-layout-shift','total-blocking-time','first-contentful-paint','speed-index'].map(k=>[k,r.audits[k]?.numericValue])),layoutShiftDiagnostics:{shifts:r.audits['layout-shifts']?.details?.items||[],culprits:r.audits['cls-culprits-insight']?.details?.items||[]},lcpElement:(()=>{const t=r.audits['largest-contentful-paint-element']?.details?.items||[];return t[0]?.items?.[0]?.node?.selector||t[0]?.items?.[0]?.items?.[0]?.node?.selector||null;})(),lcpPhases:(()=>{const t=r.audits['largest-contentful-paint-element']?.details?.items||[];return Object.fromEntries((t[1]?.items||[]).map(x=>[x.phase,x.timing]));})(),opportunities:['render-blocking-resources','unused-javascript','unused-css-rules','uses-responsive-images','total-byte-weight'].map(k=>({id:k,value:r.audits[k]?.displayValue||'',ms:r.audits[k]?.details?.overallSavingsMs||0,assets:(r.audits[k]?.details?.items||[]).filter(x=>x.url).slice(0,12).map(x=>({url:x.url,wastedBytes:x.wastedBytes||0,wastedMs:x.wastedMs||0,totalBytes:x.totalBytes||0}))})),labOnly:true});}
 catch(e){results.push({route,mode,error:String(e.message),exitCode:run.status,stderr:String(run.stderr||'').slice(-1500)});}
}
for(const r of results){if(!r.scores)continue;const key=r.route+'-'+r.mode;r.baselinePerformance=baseline[key]??null;r.performanceChange=r.baselinePerformance===null?null:r.scores.performance-r.baselinePerformance;r.phase11Reference=phase11Reference[key]??null;r.phase11Change=r.phase11Reference===null?null:r.scores.performance-r.phase11Reference;r.regression=(r.performanceChange!==null&&r.performanceChange< -5)||(r.phase11Change!==null&&r.phase11Change< -5);r.baselinePending=r.phase11Reference===null;r.targetPerformance=90;r.targetMet=r.scores.performance>=r.targetPerformance;}
fs.writeFileSync(path.join(out,'lighthouse-summary.json'),JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));if(results.some(x=>x.error||x.regression))process.exitCode=1;
