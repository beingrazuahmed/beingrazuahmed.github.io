#!/usr/bin/env node
'use strict';
// Dates describe scholarly records, not when relationships began or ended.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'quality-artifacts'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),load=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')),arr=x=>Array.isArray(x)?x:[],clone=x=>JSON.parse(JSON.stringify(x)),revision=process.env.AUDIT_REVISION;
assert.equal(revision,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());
const ctx=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','collaboration-intelligence.js'])new vm.Script(read(f),{filename:f}).runInContext(ctx,{timeout:5000});
const D=clone(ctx.window.MRA_V2),M=clone(ctx.window.MRA_COLLABORATION.build(ctx.window.MRA_V2));
const months=['January','February','March','April','May','June','July','August','September','October','November','December'],pad=n=>String(n).padStart(2,'0');
function day(y,m,d){
 const t=new Date(Date.UTC(y,m-1,d));assert(t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d,'invalid calendar date');return y+'-'+pad(m)+'-'+pad(d);
}
function date(value){
 const label=String(value??'').trim();if(!label)return null;
 let a=label.match(/^(\d{4})$/);if(a)return{label,year:Number(a[1]),precision:'year',start:a[1]+'-01-01',end:a[1]+'-12-31'};
 a=label.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(a){const [,y,m,d]=a.map(Number),v=day(y,m,d);return{label,year:y,precision:'day',start:v,end:v};}
 a=label.match(/^(\d{1,2})(?:\s*[–—-]\s*(\d{1,2}))?\s+([A-Za-z]+)\s+(\d{4})$/);
 if(a){const m=months.indexOf(a[3])+1,y=Number(a[4]);assert(m,'unknown month');const start=day(y,m,Number(a[1])),end=day(y,m,Number(a[2]||a[1]));assert(start<=end,'reversed date range');return{label,year:y,precision:a[2]?'day-range':'day',start,end};}
 a=label.match(/^([A-Za-z]+)\s+(\d{4})$/);if(a){const m=months.indexOf(a[1])+1,y=Number(a[2]);assert(m,'unknown month');return{label,year:y,precision:'month',start:day(y,m,1),end:day(y,m,new Date(Date.UTC(y,m,0)).getUTCDate())};}
 throw Error('unsupported explicit date: '+label);
}
const formal=['published','dataset','accepted','editorial'],types=['published','dataset','accepted','editorial','conference','upcoming','innovation'];
function build(D,M,R,I,expected){
 assert.equal(R.revision,expected,'research intelligence revision mismatch');assert.equal(I.revision,expected,'institution map revision mismatch');
 const works=new Map(M.works.map(w=>[w.id,w])),research=new Map(R.works.map(w=>[w.id,w])),events=[],seen=new Set(),unknownDates=[];
 assert.equal(works.size,M.works.length,'duplicate work');assert.equal(research.size,works.size,'research coverage mismatch');
 const asOf=date(D.lastUpdated);assert(asOf?.precision==='day','explicit portfolio as-of day required');
 function add(w,kind,value,source,context=''){
  if(value===undefined||value===null||value==='')return;
  const d=date(value),id=w.id+'|'+kind;assert(!seen.has(id),'duplicate milestone');seen.add(id);
  const temporal=d.start>asOf.end?'future':d.end<=asOf.end?'elapsed':'interval-overlaps-as-of';
  if(kind==='publication'||kind==='acceptance'||kind==='submission'||kind==='status-update'||kind==='production-update')assert(temporal!=='future','future recorded milestone: '+id);
  events.push({id,workId:w.id,category:w.category,kind,source,dateLabel:d.label,precision:d.precision,year:d.year,sortInterval:{start:d.start,end:d.end},temporal,context,status:w.status,href:w.href});
 }
 for(const x of arr(D.outputs)){
  const w=works.get(x.id);assert(w&&formal.includes(w.category),'unknown formal record');
  if(['published','dataset'].includes(w.category)){
   if(x.publishedDate)add(w,'publication',x.publishedDate,'output.publishedDate');
   else if(x.year)add(w,'recorded-publication-year',x.year,'output.year','Year precision only');
  }
  if(x.acceptedDate)add(w,'acceptance',x.acceptedDate,'output.acceptedDate');
  if(x.submittedDate)add(w,'submission',x.submittedDate,'output.submittedDate');
  if(x.statusUpdated)add(w,'status-update',x.statusUpdated,'output.statusUpdated');
  if(x.productionDate)add(w,'production-update',x.productionDate,'output.productionDate');
  if(!events.some(e=>e.workId===w.id)&&x.year)add(w,'recorded-work-year',x.year,'output.year','Not a publication or acceptance date');
 }
 for(const e of arr(D.conferences))for(const [i,p] of arr(e.papers).entries()){
  const id=e.id+'-'+(p.paperId||i+1),w=works.get(id);assert(w?.category==='conference','conference record mismatch');
  add(w,'conference-event',e.date,'conference.date','Event date, not necessarily an individual presentation date');
 }
 for(const x of arr(D.upcomingConferenceSubmissions).filter(x=>/accepted/i.test(x.status||'')&&!/wait/i.test(x.status||''))){
  const w=works.get(x.id);assert(w?.category==='upcoming','upcoming record mismatch');
  add(w,'submission',x.submittedDate,'upcoming.submittedDate');
  add(w,'status-update',x.statusUpdated,'upcoming.statusUpdated','Recorded acceptance status update, not a completed presentation');
  add(w,'scheduled-conference',x.date,'upcoming.date','Scheduled event; not proof of attendance or presentation');
 }
 const innovation=works.get('bazarbondhu-ai'),lead=arr(D.leadership).find(x=>x.id==='socionova');
 if(innovation){assert(lead,'missing project evidence');const y=String(lead.period||'').match(/^(\d{4})\b/)?.[1];if(y)add(innovation,'documented-project-year',y,'leadership.period',lead.period);}
 for(const w of M.works){
  const r=research.get(w.id);assert(r&&r.category===w.category&&r.status===w.status&&r.href===w.href,'work record parity mismatch');
  if(!events.some(e=>e.workId===w.id))unknownDates.push({workId:w.id,category:w.category,reason:'No explicit supported record date'});
 }
 const rows=R.people.map(p=>{
  const linked=new Set(p.links.map(e=>e.workId));assert(linked.size===p.links.length,'duplicate person work link');
  for(const id of linked)assert(works.get(id)?.participants.some(e=>e.id===p.id),'person work evidence mismatch');
  const milestones=events.filter(e=>linked.has(e.workId)).map(e=>e.id);
  const undatedWorkIds=unknownDates.filter(e=>linked.has(e.workId)).map(e=>e.workId);
  assert.equal(new Set([...events.filter(e=>linked.has(e.workId)).map(e=>e.workId),...undatedWorkIds]).size,linked.size,'person timeline coverage mismatch');
  return{id:p.id,relationshipGroup:p.relationshipGroup,workIds:[...linked],milestoneIds:milestones,undatedWorkIds};
 });
 events.sort((a,b)=>b.year-a.year||a.precision.localeCompare(b.precision)||b.sortInterval.start.localeCompare(a.sortInterval.start)||a.id.localeCompare(b.id));
 const byYear=[...new Set(events.map(e=>e.year))].sort((a,b)=>b-a).map(year=>{const es=events.filter(e=>e.year===year);return{year,milestoneIds:es.map(e=>e.id),workIds:[...new Set(es.map(e=>e.workId))],precisionCounts:Object.fromEntries(['day','day-range','month','year'].map(p=>[p,es.filter(e=>e.precision===p).length]))};});
 return{schemaVersion:1,revision:expected,asOf:asOf.label,scope:'Dates refer to scholarly records and documented milestones, not relationship start/end, personal contribution or individual attendance. Year/month boundaries are sorting intervals, never exact dates. Editorial and upcoming records are not published work. Undated records remain visible without inferred dates.',summary:{works:works.size,people:rows.length,milestones:events.length,datedWorks:new Set(events.map(e=>e.workId)).size,undatedWorks:unknownDates.length,years:byYear.length,scheduledMilestones:events.filter(e=>e.kind==='scheduled-conference').length},byYear,milestones:events,undatedWorks:unknownDates,people:rows};
}
const raw=[D,M,load('collaborative-research-intelligence.json'),load('institutional-relationship-map.json')],report=build(...raw,revision);
if(process.argv.includes('--self-test')){
 const test=(i,mutate,pattern)=>{const x=clone(raw);mutate(x[i]);assert.throws(()=>build(...x,revision),pattern);};
 test(2,x=>x.revision='0'.repeat(40),/revision mismatch/);
 test(3,x=>x.revision='0'.repeat(40),/revision mismatch/);
 test(2,x=>x.works[0].status='isolated drift',/work record parity mismatch/);
 test(0,x=>x.outputs.find(o=>o.publishedDate).publishedDate='31 February 2026',/invalid calendar date/);
 test(0,x=>x.outputs.find(o=>o.publishedDate).publishedDate='1 January 2099',/future recorded milestone/);
 assert.throws(()=>date('29 February 2025'),/invalid calendar date/);
 assert.throws(()=>date('28–27 June 2026'),/reversed date range/);
 assert.equal(date('2026').precision,'year');
 assert.equal(date('27–28 June 2026').precision,'day-range');
 assert(report.milestones.filter(e=>e.kind==='scheduled-conference').every(e=>e.category==='upcoming'));
 assert(report.undatedWorks.every(e=>!report.milestones.some(m=>m.workId===e.workId)));
 assert.deepEqual(build(...clone(raw),revision),report);
 console.log('PASS: revision gates, status drift, invalid calendar, future recorded date, leap year, reversed range, year precision, range precision, scheduled scope, undated scope and determinism');
}
fs.writeFileSync(path.join(dir,'collaboration-timeline.json'),JSON.stringify(report,null,2)+'\n');
console.log('COLLABORATION_TIMELINE '+JSON.stringify({revision,summary:report.summary,byYear:report.byYear.map(y=>({year:y.year,milestones:y.milestoneIds.length,works:y.workIds.length,precisionCounts:y.precisionCounts})),undatedWorks:report.undatedWorks}));
