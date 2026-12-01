#!/usr/bin/env node
'use strict';
// Audit public lifecycle dates and evidence references; never alter academic records.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),arr=x=>Array.isArray(x)?x:[],clone=x=>JSON.parse(JSON.stringify(x));
const ctx=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js'])new vm.Script(fs.readFileSync(path.join(root,f),'utf8'),{filename:f}).runInContext(ctx,{timeout:5000});
const W=ctx.window,months='january february march april may june july august september october november december'.split(' ');
function exactDate(value){
 const s=String(value||'').trim();let y,m,d;
 let match=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(match){y=+match[1];m=+match[2]-1;d=+match[3];}
 else {match=s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);if(!match)return null;d=+match[1];y=+match[3];m=months.findIndex(x=>x===match[2].toLowerCase()||x.slice(0,3)===match[2].toLowerCase());}
 if(m<0||m>11||y<1000||d<1||d>31)return null;
 const stamp=Date.UTC(y,m,d),date=new Date(stamp);return date.getUTCFullYear()===y&&date.getUTCMonth()===m&&date.getUTCDate()===d?stamp:null;
}
function audit(D,extra){
 const findings=[],checks={},coverage={outputDates:{},evidenceLinks:{},impactDates:{}};const record=(code,ok,ref,level='review')=>{checks[code]=(checks[code]||0)+1;if(!ok)findings.push({code,level,ref});};
 const snapshot=exactDate(D.lastUpdated);record('snapshot-date',snapshot!==null,'portfolio snapshot','error');
 const date=(value,ref,field)=>{if(!value)return null;const t=exactDate(value);record('exact-date-format',t!==null,ref+' / '+field);return t;};
 const before=(a,b,ref)=>{if(a!==null&&b!==null)record('date-order',a<=b,ref);};
 const gallery=new Map(arr(D.gallery).map(g=>[g.id,g]));
 const evidence=(href,ref,asset)=>{if(!href)return;const match=String(href).match(/^gallery\.html#([^?#]+)$/);if(!match)return;const g=gallery.get(match[1]);record('evidence-target',!!g,ref,'error');if(!g)return;record('evidence-verified-flag',g.verified===true,ref);if(asset){const clean=x=>String(x||'').split(/[?#]/)[0];record('evidence-asset-agreement',[g.asset,g.href].some(x=>clean(x)===clean(asset)),ref);}};
 for(const x of arr(D.outputs)){
  const fields=['submittedDate','acceptedDate','publishedDate','statusUpdated','productionDate'];const present=fields.filter(f=>!!x[f]);coverage.outputDates[x.id]={bucket:x.bucket,explicitFields:present};
  const t=Object.fromEntries(fields.map(f=>[f,date(x[f],x.id,f)]));
  before(t.submittedDate,t.acceptedDate,x.id+' submission / acceptance');before(t.acceptedDate,t.publishedDate,x.id+' acceptance / publication');before(t.submittedDate,t.publishedDate,x.id+' submission / publication');before(t.submittedDate,t.statusUpdated,x.id+' submission / status update');
  before(t.acceptedDate,t.productionDate,x.id+' acceptance / production');before(t.submittedDate,t.productionDate,x.id+' submission / production');
  for(const f of fields)before(t[f],snapshot,x.id+' '+f+' / snapshot');
  if(t.publishedDate!==null&&x.year)record('published-year',new Date(t.publishedDate).getUTCFullYear()===Number(x.year),x.id);
  if(x.bucket==='accepted')record('accepted-not-published',!x.publishedDate,x.id);
  if(x.bucket==='under-review')record('editorial-not-published',!x.publishedDate,x.id);
 }
 for(const x of arr(D.upcomingConferenceSubmissions)){const a=date(x.submittedDate,x.id,'submittedDate'),b=date(x.statusUpdated,x.id,'statusUpdated');before(a,b,x.id+' submission / decision');before(a,snapshot,x.id+' submission / snapshot');before(b,snapshot,x.id+' decision / snapshot');}
 for(const [group,rows] of [['training',D.training],['service',D.service],['awards',D.awards],['leadership',D.leadership]]){
  let linked=0;for(const [i,x] of arr(rows).entries()){if(x.evidenceHref){linked++;evidence(x.evidenceHref,group+'/'+(x.id||i),x.evidenceAsset);}}coverage.evidenceLinks[group]={records:arr(rows).length,explicitLinks:linked};
 }
 for(const c of arr(D.conferences))for(const p of arr(c.papers))for(const [i,e] of arr(p.evidence).entries())evidence(e.galleryHref,c.id+'/'+p.paperId+'/evidence/'+i,e.asset);
 for(const x of arr(D.impactMetrics)){const t=date(x.date,x.label,'measurement date');before(t,snapshot,x.label+' measurement / snapshot');record('impact-nonnegative',Number.isFinite(Number(x.value))&&Number(x.value)>=0,x.label);coverage.impactDates[x.label]=x.date||null;}
 const metrics=arr(D.impactMetrics),usage=metrics.find(x=>x.label==='Usage'),views=metrics.find(x=>x.label==='Views'),downloads=metrics.find(x=>x.label==='Downloads');
 if(usage&&views&&downloads&&[views,downloads].every(x=>x.date===usage.date&&x.source===usage.source))record('usage-components',Number(usage.value)===Number(views.value)+Number(downloads.value),'same-source same-date Mendeley usage','review');
 const milestone=extra.peerReviewMilestone;if(milestone){const rows=arr(milestone.journals);record('milestone-total',rows.reduce((n,x)=>n+Number(x.reviews),0)===Number(milestone.count),'historical review milestone');record('milestone-journals',rows.length===Number(milestone.journalCount),'historical review milestone');const t=date(milestone.achieved,'review milestone','achieved');before(t,snapshot,'milestone / snapshot');}
 return {coverage,checks,checksExecuted:Object.values(checks).reduce((n,x)=>n+x,0),findings,errors:findings.filter(x=>x.level==='error').length,reviewItems:findings.filter(x=>x.level==='review').length};
}
const D=W.MRA_V2,extra=W.PORTFOLIO_EXTRA,result=audit(D,extra);
if(process.argv.includes('--self-test')){
 assert.equal(exactDate('29 February 2026'),null);assert.equal(exactDate('29 February 2024'),Date.UTC(2024,1,29));assert.equal(exactDate('Autumn 2026'),null);
 const chronology=clone(D);Object.assign(chronology.outputs[0],{submittedDate:'10 October 2026',acceptedDate:'9 October 2026'});assert(audit(chronology,extra).findings.some(x=>x.code==='date-order'));
 const evidence=clone(D);evidence.training[0].evidenceHref='gallery.html#isolated-missing-fixture';assert(audit(evidence,extra).findings.some(x=>x.code==='evidence-target'));
 const future=clone(D);future.impactMetrics[0].date='1 January 2099';assert(audit(future,extra).findings.some(x=>x.code==='date-order'));
 const milestone=clone(extra);milestone.peerReviewMilestone.count+=1;assert(audit(D,milestone).findings.some(x=>x.code==='milestone-total'));
 console.log('PASS: strict calendar, reversed chronology, missing evidence, future metric and milestone mismatch fixtures');
}
const report={revision:process.env.AUDIT_REVISION||null,scope:'Internal dates and evidence references only; missing dates reported as coverage gaps, no external verification',...result};
const dir=path.join(root,'quality-artifacts');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'academic-provenance-audit.json'),JSON.stringify(report,null,2)+'\n');console.log('PROVENANCE_AUDIT '+JSON.stringify(report));if(result.errors)process.exitCode=1;
