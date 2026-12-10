'use strict';
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const root=path.join(__dirname,'..');
const D=JSON.parse(execFileSync(process.execPath,[path.join(__dirname,'application-data.cjs')],{cwd:root,encoding:'utf8'}));
const c={window:{}};
for(const name of ['data.js','extra-data.js','coursework-data.js','v2-data.js'])vm.runInNewContext(fs.readFileSync(path.join(root,name),'utf8'),c,{filename:name});
const live=c.window.MRA_V2;
const cv=D.documents.find(r=>r.id==='academic-cv'),ats=D.documents.find(r=>r.id==='ats-resume');
const journals=(live.outputs||[]).filter(r=>r.bucket==='published'&&r.outputKind!=='dataset'&&r.type!=='Dataset');
const datasets=live.datasets||[];
const accepted=(live.outputs||[]).filter(r=>r.bucket==='accepted');
const dois=[...journals,...datasets].map(r=>r.doi);
assert(dois.every(u=>typeof u==='string'&&u.startsWith('https://doi.org/')));
assert.equal(new Set(dois).size,dois.length);
const graph=JSON.parse(fs.readFileSync(path.join(root,'documents/scholarly-metadata-v1.jsonld'),'utf8'))['@graph'];
const owner=graph.find(r=>r['@id']===D.origin+'#person');
assert.equal(owner.name,D.name);
const selected=ats.sections.find(r=>r.heading==='Selected research outputs');
const picked=records=>records.map(r=>{const item=selected.items.find(i=>i.text.includes(r.doi));assert(item,r.doi);return item;});
const acceptedItems=accepted.map(r=>{const item=selected.items.find(i=>i.text.includes(r.title));assert(item,r.title);return item;});
const none={text:'No accepted or forthcoming journal articles at this snapshot; published articles are listed separately.'};
ats.sections.splice(ats.sections.indexOf(selected),1,
 {heading:'Published journal articles',items:picked(journals)},
 {heading:'Published research dataset',items:picked(datasets)},
 {heading:'Accepted / forthcoming (not yet published)',items:acceptedItems.length?acceptedItems:[none]});
const cvAccepted=cv.sections.find(s=>s.heading==='Accepted / forthcoming (not yet published)');
if(!cvAccepted.items.length)cvAccepted.items=[none];
ats.title='Professional Résumé';
const upcoming=(live.upcomingConferenceSubmissions||[]).filter(p=>/accepted for oral presentation/i.test(String(p.decisionStatus||p.status||''))).map(p=>({title:p.title,text:[p.event,p.date,p.role,p.decisionStatus||p.status,p.presentationStatus==='Oral Presentation Completed'?'Oral presentation completed on '+p.presentationDate+' (co-authored contribution)':'Presentation not yet delivered',D.origin+'conferences.html#'+p.id].filter(Boolean).join(' · ')}));
const completed=upcoming.filter(p=>p.text.includes('Oral presentation completed on '));
const pending=upcoming.filter(p=>p.text.includes('Presentation not yet delivered'));
const icpsSections=[{heading:'Completed co-authored conference presentations',items:completed},{heading:'Accepted conference abstracts (upcoming)',items:pending}].filter(s=>s.items.length);
if(icpsSections.length){
 const confIndex=cv.sections.findIndex(s=>s.heading==='Conference contributions');
 cv.sections.splice(confIndex+1,0,...icpsSections);
 const serviceIndex=ats.sections.findIndex(s=>s.heading==='Scholarly service and recognition');
 ats.sections.splice(serviceIndex,0,...icpsSections);
}
const reviewTotal=(live.service||[]).reduce((n,r)=>n+Number(r.reviews||0),0);
assert(D.record.includes(journals.length+' published journal articles'));
assert(D.record.includes(reviewTotal+' completed invited peer reviews'));
const pi=require('../publication-intelligence.js').build(live);
const quartileSummary=pi.total+' published journal articles: '+pi.counts.Q1+' SJR Q1, '+pi.counts.Q2+' SJR Q2, '+pi.counts.Q3+' SJR Q3, '+pi.counts.Q4+' SJR Q4, '+pi.counts['Other indexed']+' other indexed, '+pi.counts['Not classified']+' not classified. Rankings use 2025 SCImago SJR; IJSS has journal-reported discovery coverage and no established quartile.';
for(const spec of [cv,ats]){
 const i=spec.sections.findIndex(s=>s.heading==='Published journal articles');
 spec.sections.splice(i+1,0,{heading:'Journal standing',items:[{text:quartileSummary},{text:'Source-linked journal analytics: '+D.origin+'dashboard-live.html#publication-intelligence'}]});
}
for(const spec of [cv,ats]){
 spec.sections.push({heading:'Evidence and academic identity',items:[
   {text:'Research specializations: '+D.origin+'research-focus.html'},
   {text:'Publications and data: '+D.origin+'publications.html'},
   {text:'ORCID: '+owner.sameAs},
 ]});
}
process.stdout.write(JSON.stringify({name:D.name,email:D.email,date:D.date,origin:D.origin,orcid:owner.sameAs,record:D.record,dois,documents:[cv,ats]}));
