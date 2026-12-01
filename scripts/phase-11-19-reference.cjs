#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'phase-11-19-artifacts');
const routes=['home','publications.html','dashboard-live.html'],modes=['mobile','tablet-portrait','tablet-landscape','compact-notebook','laptop','desktop'];
const repetitions=[1,2,3],median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)],results=[],gateFailures=[];
for(const rep of repetitions){
 const rows=JSON.parse(fs.readFileSync(path.join(out,'gzip-rep-'+rep,'lighthouse-summary.json'),'utf8'));
 assert.equal(rows.length,18,'Expected 18 profiles per repetition');
 for(const route of routes)for(const mode of modes){
  const matches=rows.filter(x=>x.route===route&&x.mode===mode);
  assert.equal(matches.length,1,route+' '+mode+' duplicate or missing');
  const r=matches[0];assert(!r.error,route+' '+mode+' measurement failed: '+r.error);
  if(r.regression)gateFailures.push({route,mode,rep,performance:r.scores?.performance,phase11Reference:r.phase11Reference,baselinePerformance:r.baselinePerformance,cls:r.metrics?.['cumulative-layout-shift']});
  assert(Number.isFinite(r.scores?.performance),'Missing performance score');
  assert(Number.isFinite(r.scores?.accessibility)&&Number.isFinite(r.scores?.seo),'Missing accessibility or SEO');
  results.push({...r,rep});
 }
}
const summary=[];
for(const route of routes)for(const mode of modes){
 const rows=results.filter(x=>x.route===route&&x.mode===mode),scores=rows.map(x=>x.scores.performance);
 assert.equal(rows.length,3);
 const metrics={};for(const key of ['largest-contentful-paint','first-contentful-paint','total-blocking-time','cumulative-layout-shift','speed-index']){
  const a=rows.map(x=>x.metrics?.[key]);assert(a.every(Number.isFinite),'Missing '+key);metrics[key]=median(a);
 }
 summary.push({route,mode,scores,medianPerformance:median(scores),range:[Math.min(...scores),Math.max(...scores)],minAccessibility:Math.min(...rows.map(x=>x.scores.accessibility)),minSEO:Math.min(...rows.map(x=>x.scores.seo)),medianMetrics:metrics,clsAbovePointOne:rows.filter(x=>x.metrics['cumulative-layout-shift']>0.1).length,regressionRuns:rows.filter(x=>x.regression).length,targetMet:median(scores)>=90});
}
const report={schema:1,release:process.env.PHASE19_RELEASE,delivery:'local-gzip',cachePolicy:'public, max-age=600; independent cold Lighthouse launches',lighthouseVersion:'12.5.1',labOnly:true,repetitions:3,observations:results.length,historicalGatePassed:gateFailures.length===0,gateFailures,summary};
fs.writeFileSync(path.join(out,'compressed-lighthouse-reference.json'),JSON.stringify(report,null,2)+'\n');
console.log('REFERENCE',JSON.stringify(report));
if(gateFailures.length)process.exitCode=1;
