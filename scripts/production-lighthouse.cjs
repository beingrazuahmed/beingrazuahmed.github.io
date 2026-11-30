#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),base=process.env.PORTFOLIO_TEST_ORIGIN||'http://127.0.0.1:8765/',out=path.join(root,'quality-artifacts');fs.mkdirSync(out,{recursive:true});
const baseline={'home-mobile':42,'home-desktop':82,'publications.html-mobile':54,'publications.html-desktop':86,'dashboard-live.html-mobile':56,'dashboard-live.html-desktop':87};
const results=[],routes=['','publications.html','dashboard-live.html'];
for(const route of routes)for(const mode of ['mobile','desktop']){
 const label=(route||'home').replace(/[^a-z0-9]+/gi,'-')+'-'+mode,file=path.join(out,'lighthouse-'+label+'.json');
 const args=['--no-install','lighthouse',new URL(route,base).href,'--output=json','--output-path='+file,'--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage','--only-categories=performance,accessibility,best-practices,seo','--quiet'];
 if(mode==='desktop')args.push('--preset=desktop');
 const run=spawnSync('npx',args,{cwd:root,encoding:'utf8',timeout:120000,env:{...process.env,CHROME_PATH:chromium.executablePath()}});
 try{const r=JSON.parse(fs.readFileSync(file,'utf8'));if(r.runtimeError)throw Error(r.runtimeError.message);results.push({route:route||'home',mode,scores:Object.fromEntries(Object.entries(r.categories).map(([k,v])=>[k,Math.round(100*v.score)])),metrics:Object.fromEntries(['largest-contentful-paint','cumulative-layout-shift','total-blocking-time','first-contentful-paint','speed-index'].map(k=>[k,r.audits[k]?.numericValue])),opportunities:['render-blocking-resources','unused-javascript','unused-css-rules','uses-responsive-images','total-byte-weight'].map(k=>({id:k,value:r.audits[k]?.displayValue||'',ms:r.audits[k]?.details?.overallSavingsMs||0})),labOnly:true});}
 catch(e){results.push({route,mode,error:String(e.message),exitCode:run.status,stderr:String(run.stderr||'').slice(-1500)});}
}
for(const r of results){if(!r.scores)continue;const key=r.route+'-'+r.mode;r.baselinePerformance=baseline[key];r.performanceChange=r.scores.performance-r.baselinePerformance;r.regression=r.performanceChange< -5;r.targetPerformance=90;}
fs.writeFileSync(path.join(out,'lighthouse-summary.json'),JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));if(results.some(x=>x.error||x.regression))process.exitCode=1;
