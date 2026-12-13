'use strict';
const fs=require('node:fs'),{spawnSync}=require('node:child_process'),{chromium}=require('playwright');
const compressed=process.env.HOME_ATLAS_TRANSPORT==='gzip';
const dir='quality-artifacts/home-atlas-performance'+(compressed?'/gzip':'');fs.mkdirSync(dir,{recursive:true});
const rows=[];
for(const [name,origin] of (compressed?[['baseline','http://127.0.0.1:8769/'],['candidate','http://127.0.0.1:8768/']]:[['baseline','http://127.0.0.1:8767/'],['candidate','http://127.0.0.1:8765/']])){
 for(const [mode,preset,width,height,dpr] of [['mobile','mobile',412,823,1.75],['desktop','desktop',1440,900,1],['tablet-landscape','mobile',1024,768,2],['tablet-portrait','mobile',768,1024,2]]){
  const file=dir+'/'+name+'-'+mode+'.json';
  const args=['--no-install','lighthouse',origin,'--output=json','--output-path='+file,'--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage','--only-categories=performance,accessibility,best-practices,seo','--quiet','--screenEmulation.width='+width,'--screenEmulation.height='+height,'--screenEmulation.deviceScaleFactor='+dpr,'--screenEmulation.mobile='+(preset==='mobile')];
  if(preset==='desktop')args.push('--preset=desktop');
  const run=spawnSync('npx',args,{encoding:'utf8',timeout:120000,env:{...process.env,CHROME_PATH:chromium.executablePath()}});
  if(run.status!==0)throw Error(name+' '+mode+' benchmark failed: '+String(run.stderr).slice(-1000));
  const r=JSON.parse(fs.readFileSync(file));if(r.runtimeError)throw Error(r.runtimeError.message);
  const pickAudit=id=>{const a=r.audits[id];return a?{id,title:a.title,score:a.score,numericValue:a.numericValue,displayValue:a.displayValue,details:a.details}:null;};
  const lcpDiagnostics=['largest-contentful-paint-element','lcp-breakdown-insight','lcp-discovery-insight','render-blocking-resources','render-blocking-insight','mainthread-work-breakdown','bootup-time','network-requests','critical-request-chains','network-dependency-tree-insight'].map(pickAudit).filter(Boolean);
  fs.writeFileSync(dir+'/'+name+'-'+mode+'-diagnostics.json',JSON.stringify({name,mode,lcpDiagnostics},null,2));
  rows.push({name,mode,scores:Object.fromEntries(Object.entries(r.categories).map(([k,v])=>[k,Math.round(100*v.score)])),lcp:r.audits['largest-contentful-paint'].numericValue,cls:r.audits['cumulative-layout-shift'].numericValue,tbt:r.audits['total-blocking-time'].numericValue,accessibilityFindings:Object.entries(r.audits).filter(([k,v])=>r.categories.accessibility.auditRefs.some(x=>x.id===k)&&v.score!==null&&v.score<1).map(([k,v])=>({id:k,title:v.title}))});
 }
}
const comparison=rows.filter(r=>r.name==='candidate').map(r=>{const base=rows.find(x=>x.name==='baseline'&&x.mode===r.mode);return {mode:r.mode,baseline:base.scores.performance,candidate:r.scores.performance,change:r.scores.performance-base.scores.performance,targetMet:r.scores.performance>=90,lcp:r.lcp,cls:r.cls,accessibility:r.scores.accessibility}});
fs.writeFileSync(dir+'/summary.json',JSON.stringify({transport:compressed?'gzip':'uncompressed',rows,comparison},null,2));console.log(JSON.stringify({transport:compressed?'gzip':'uncompressed',rows,comparison},null,2));
if(comparison.some(x=>x.change< -5||x.cls>.1))process.exitCode=1;
