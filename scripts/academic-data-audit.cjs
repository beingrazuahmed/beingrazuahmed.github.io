#!/usr/bin/env node
'use strict';
// Local consistency audit of public portfolio records. No network or source writes.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const arr=x=>Array.isArray(x)?x:[],norm=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/^(?:(?:prof|dr)\.?\s+)+/,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const doi=x=>String(x||'').trim().toLowerCase().replace(/^https?:\/\/(?:dx\.)?doi\.org\//,'').replace(/^doi:\s*/,'');
const orcid=x=>String(x||'').trim().toUpperCase().replace(/^HTTPS?:\/\/ORCID\.ORG\//,'').replace(/\/$/,'');
const clone=x=>JSON.parse(JSON.stringify(x));
const context=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','research-intelligence.js','collaboration-intelligence.js','scholarly-service-intelligence.js','annual-report-data.js'])new vm.Script(read(f),{filename:f}).runInContext(context,{timeout:5000});
const W=context.window;
function audit(D,base,models){
 const findings=[],checks={},relatedResearchObjects=[];const record=(code,ok,detail,level='error')=>{checks[code]=(checks[code]||0)+1;if(!ok)findings.push({code,level,detail});};
 const unique=(rows,key,code,level='error')=>{const seen=new Set();for(const x of rows){const k=key(x);record(code,!!k&&!seen.has(k),String(x.id||k||'missing identifier'),level);if(k)seen.add(k);}};
 const outputs=arr(D.outputs),pub=outputs.filter(x=>x.bucket==='published'&&x.outputKind!=='dataset'&&x.type!=='Dataset'),datasets=outputs.filter(x=>x.bucket==='published'&&(x.outputKind==='dataset'||x.type==='Dataset')),accepted=outputs.filter(x=>x.bucket==='accepted'),editorial=outputs.filter(x=>x.bucket==='under-review');
 const people=arr(D.people),service=arr(D.service),gallery=arr(D.gallery),confs=arr(D.conferences),papers=confs.flatMap(x=>arr(x.papers)),certs=gallery.filter(x=>x.verified&&x.evidenceType==='Certificate'),reviews=service.reduce((n,x)=>n+Number(x.reviews),0),presentations=papers.filter(x=>x.presentedBy==='Md. Razu Ahmed').length;
 const counts={published:pub.length,datasets:datasets.length,accepted:accepted.length,editorial:editorial.length,reviews,journals:service.length,certificates:certs.length,contributions:papers.length,presentations};
 unique(outputs,x=>x.id,'output-id');
 // A documented article/dataset pair is not a duplicate publication. Match IDs,
 // types, published status, distinct DOIs and the ordered contributor list.
 const expectedPair=[
  {id:'dib',kind:'article',doi:'10.1016/j.dib.2026.113262'},
  {id:'pust-cafeteria-dataset',kind:'dataset',doi:'10.17632/fn6yhzjz83.2'}
 ];
 const kind=x=>x.outputKind==='dataset'||x.type==='Dataset'?'dataset':'article';
 const contributorNames=x=>arr(x.publicationAuthors||x.authors).map(a=>norm(typeof a==='string'?a:a?.name)).filter(Boolean);
 const titles=new Map();
 for(const x of outputs){const k=norm(x.title);record('output-title-present',!!k,x.id);if(!titles.has(k))titles.set(k,[]);titles.get(k).push(x);}
 for(const [title,group] of titles){
  if(!title||group.length<2)continue;
  const pair=expectedPair.map(e=>group.find(x=>x.id===e.id&&x.bucket==='published'&&kind(x)===e.kind&&doi(x.doi)===e.doi));
  const approved=group.length===2&&pair.every(Boolean)&&doi(pair[0].doi)!==doi(pair[1].doi)&&contributorNames(pair[0]).length>0&&JSON.stringify(contributorNames(pair[0]))===JSON.stringify(contributorNames(pair[1]));
  record('duplicate-output-title',approved,group.map(x=>x.id).join(' / '),'review');
  if(approved)relatedResearchObjects.push({relationship:'companion article and dataset',records:expectedPair,verification:'documented local record relationship; external metadata not independently verified'});
 }
 unique([...pub,...datasets],x=>doi(x.doi),'published-doi');
 unique(people,x=>x.id,'profile-id');unique(people,x=>norm(x.name),'profile-name');unique(people.filter(x=>x.profilePage),x=>x.profilePage,'profile-route');
 unique(service,x=>x.id,'journal-id');unique(service,x=>norm(x.journal),'journal-name');unique(gallery,x=>x.id,'evidence-id');unique(confs,x=>x.id,'conference-id');
 for(const x of outputs){
  record('output-bucket',['published','accepted','under-review'].includes(x.bucket),x.id);
  record('output-status',x.bucket==='published'?/published|online/i.test(x.status||''):x.bucket==='accepted'?/accepted/i.test(x.status||''):!/^published$|^accepted\b/i.test(x.status||''),x.id+' status/bucket mismatch','review');
  if(x.bucket==='published')record('publication-citations',!!x.citationAPA&&!!x.citationIEEE,x.id);
 }
 for(const x of service){
  record('review-count',Number.isSafeInteger(x.reviews)&&x.reviews>=0,x.id);
  if(x.evidenceHref?.startsWith('gallery.html#'))record('review-evidence',certs.some(g=>'gallery.html#'+g.id===x.evidenceHref),x.id,'review');
 }
 const snap=models.snapshot;for(const [k,v] of Object.entries(counts))record('intelligence-count',snap[k]===v,k+': expected '+v+' got '+snap[k]);
 record('citation-count',models.citationCount===pub.length+datasets.length,'Published articles + datasets');
 const completed=arr(D.upcomingConferenceSubmissions).filter(p=>p.presentationStatus==='Oral Presentation Completed');
 const acceptedICPS=arr(D.upcomingConferenceSubmissions).filter(p=>/^accepted for oral presentation$/i.test(String(p.decisionStatus||p.status||'').trim()));
 // Public headline includes accepted oral contributions; historical and completed-only totals remain separately audited.
 const headlineCounts={...counts,contributions:counts.contributions+acceptedICPS.length};
 const metric=(rows,label,value,code)=>{const matches=arr(rows).filter(x=>x.label===label);record(code,matches.length===1&&Number(matches[0].value)===value,label+': expected '+value+' got '+(matches[0]?.value??'missing'));};
 for(const [label,k] of [['Published / Online','published'],['Accepted / Forthcoming','accepted'],['Conference Contributions','contributions'],['Public Dataset','datasets'],['Completed Peer Reviews','reviews']])metric(base.metrics,label,headlineCounts[k],'base-metric');
 for(const [label,k] of [['Published / Online Articles','published'],['Accepted / Forthcoming','accepted'],['Editorial Process','editorial'],['Conference Contributions','contributions'],['Completed Peer Reviews','reviews'],['Public Dataset','datasets'],['Documented Certificates','certificates'],['Conference Presentations','presentations']])metric(D.quickProfile,label,headlineCounts[k],'quick-profile-metric');
 record('conference-completion-count',snap.completedCoauthoredConferencePresentations===completed.length,'Recorded co-authored deliveries');
 record('conference-accepted-count',snap.acceptedConferenceAbstracts===acceptedICPS.length,'Accepted abstracts including delivered contributions');
 for(const p of completed)record('conference-completion-evidence',!!p.presentationDate&&!!p.presentationHref&&acceptedICPS.some(x=>x.id===p.id),p.id+' completion date and source');
 const cumulative=Object.fromEntries(models.annual.cumulative);
 for(const [label,k] of [['Published journal articles','published'],['Accepted / forthcoming articles','accepted'],['Public datasets','datasets'],['Conference contributions','contributions'],['Presentations delivered','presentations'],['Completed review assignments','reviews'],['Documented certificates','certificates']])record('annual-cumulative',cumulative[label]===counts[k]+(k==='contributions'?completed.length:0),label+' (historical contributions plus recorded co-authored deliveries)');
 record('conference-pending-count',Object.fromEntries(models.annual.metrics)['Upcoming accepted abstracts']===acceptedICPS.length-completed.length,'Accepted records awaiting delivery');
 record('service-total',models.service.total===reviews,'Scholarly service total');record('service-journals',models.service.journals.length===service.length,'Scholarly service journal count');
 record('service-publisher-sum',models.service.publishers.reduce((n,x)=>n+x.reviews,0)===reviews,'Publisher distribution');
 for(const s of arr(models.service.snapshots))record('review-milestone',Number.isSafeInteger(s.count)&&s.count<=reviews,'Historical milestone '+s.date,'review');
 const nameToIds=new Map(),idToNames=new Map();function identity(name,id){if(!name||!id)return;const n=norm(name),i=orcid(id);if(!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(i)){record('orcid-format',false,n,'review');return;}if(!nameToIds.has(n))nameToIds.set(n,new Set());nameToIds.get(n).add(i);if(!idToNames.has(i))idToNames.set(i,new Set());idToNames.get(i).add(n);}
 const authors=x=>arr(x.publicationAuthors||x.authors).map(a=>typeof a==='string'?{name:a}:a).filter(a=>a?.name);
 for(const x of outputs){const aa=authors(x);if(aa.length){unique(aa,a=>norm(a.name),'duplicate-output-author','review');for(const a of aa)identity(a.name,a.orcid);}}
 for(const p of people){for(const l of arr(p.links).filter(x=>String(x.label).toLowerCase()==='orcid'))identity(p.name,l.url);}
 for(const [n,ids] of nameToIds)record('name-orcid-consistency',ids.size===1,n,'review');
 for(const [id,names] of idToNames)record('orcid-name-variants',names.size===1,id+' has '+names.size+' name variants','review');
 const byDoi=new Map([...pub,...datasets].map(x=>[doi(x.doi),x]));
 for(const p of people){
  for(const [field,expected] of [['sharedPublications','article'],['sharedDataset','dataset']])for(const x of arr(p[field])){
   if(!x.doi)continue;const work=byDoi.get(doi(x.doi));record('shared-doi-link',!!work,p.id+' / '+field+' / '+doi(x.doi),'review');
   if(work){record('shared-output-type',(work.outputKind==='dataset'||work.type==='Dataset')===(expected==='dataset'),p.id+' / '+work.id,'review');record('shared-title',norm(x.title).replace(/ version \d+$/,'')===norm(work.title).replace(/ version \d+$/,''),p.id+' / '+work.id,'review');const aa=authors(work);if(aa.length)record('shared-authorship',aa.some(a=>norm(a.name)===norm(p.name)),p.id+' / '+work.id,'review');}
  }
  for(const e of arr(p.education)){const detail=String(e.detail||'');for(const match of detail.matchAll(/\bCGPA\s*(?:[:=]\s*)?(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?))?/gi)){const v=Number(match[1]),max=Number(match[2]||4);record('cgpa-range',v>=0&&max>0&&v<=max,p.id+' / '+String(e.degree||'education'),'review');}for(const match of detail.matchAll(/Merit Position:\s*(\d+)/gi))record('merit-position',Number(match[1])>=1,p.id+' / '+String(e.degree||'education'),'review');}
 }
 const graph=models.collaboration,graphPeople=new Set(arr(graph.people).map(x=>x.id));for(const work of arr(graph.works))for(const participant of arr(work.participants))record('collaboration-reference',graphPeople.has(participant.id),work.id+' / '+participant.id);
 const evidencePaths=new Map();for(const x of certs){for(const f of new Set([x.asset,x.href].filter(Boolean))){if(!evidencePaths.has(f))evidencePaths.set(f,new Set());evidencePaths.get(f).add(x.id);}}
 for(const [f,ids] of evidencePaths)record('shared-certificate-file',ids.size===1,[...ids].join(', '),'review');
 const dated=arr(D.impactMetrics);for(const x of dated){record('impact-provenance',!!x.source&&!!x.date&&Number.isFinite(Number(x.value)),String(x.label),'review');}
 return {counts,checks,relatedResearchObjects,checksExecuted:Object.values(checks).reduce((n,x)=>n+x,0),findings,errors:findings.filter(x=>x.level==='error').length,reviewItems:findings.filter(x=>x.level==='review').length};
}
const D=W.MRA_V2,base=W.PORTFOLIO_DATA,models={snapshot:W.MRA_INTELLIGENCE.snapshot(),citationCount:W.MRA_INTELLIGENCE.citations().length,annual:W.MRA_ANNUAL_REPORT.build(),service:W.MRA_SCHOLARLY_SERVICE.build(),collaboration:W.MRA_COLLABORATION.build()};
const result=audit(D,base,models);
if(process.argv.includes('--self-test')){
 const dup=clone(D);dup.outputs.push(clone(dup.outputs[0]));assert(audit(dup,base,models).findings.some(x=>x.code==='output-id'));
 const drift=clone(base);drift.metrics.find(x=>x.label==='Completed Peer Reviews').value+=1;assert(audit(D,drift,models).findings.some(x=>x.code==='base-metric'));
 const conferenceDrift=clone(base);conferenceDrift.metrics.find(x=>x.label==='Conference Contributions').value-=1;assert(audit(D,conferenceDrift,models).findings.some(x=>x.code==='base-metric'&&x.detail.startsWith('Conference Contributions:')));
 const conferenceQuickDrift=clone(D);conferenceQuickDrift.quickProfile.find(x=>x.label==='Conference Contributions').value=String(Number(conferenceQuickDrift.quickProfile.find(x=>x.label==='Conference Contributions').value)+1);assert(audit(conferenceQuickDrift,base,models).findings.some(x=>x.code==='quick-profile-metric'&&x.detail.startsWith('Conference Contributions:')));
 const invalid=clone(D);invalid.service[0].reviews=-1;assert(audit(invalid,base,models).findings.some(x=>x.code==='review-count'));
 const mismatch=clone(D);mismatch.quickProfile.find(x=>x.label==='Published / Online Articles').value='9999';assert(audit(mismatch,base,models).findings.some(x=>x.code==='quick-profile-metric'));
 const fixture=clone(D);const article=fixture.outputs.find(x=>x.id==='dib'),dataset=fixture.outputs.find(x=>x.id==='pust-cafeteria-dataset');assert(article&&dataset,'Expected existing related research objects');
 // The genuine pair is recognized; an additional same-title article, wrong DOI
 // or changed author ordering must never be accepted by the exception.
 assert.equal(result.relatedResearchObjects.length,1);
 assert(!result.findings.some(x=>x.code==='duplicate-output-title'));
 const extra=clone(article);extra.id='isolated-third-record';extra.doi='https://doi.org/10.9999/isolated-fixture';fixture.outputs.push(extra);assert(audit(fixture,base,models).findings.some(x=>x.code==='duplicate-output-title'));
 fixture.outputs.pop();dataset.doi=article.doi;const wrong=audit(fixture,base,models);assert(wrong.findings.some(x=>x.code==='duplicate-output-title'));assert(wrong.findings.some(x=>x.code==='published-doi'));
 dataset.doi='https://doi.org/10.17632/fn6yhzjz83.2';dataset.publicationAuthors.reverse();assert(audit(fixture,base,models).findings.some(x=>x.code==='duplicate-output-title'));
 console.log('PASS: isolated duplicate, metric drift, invalid review count, quick-profile mismatch and three related-object negative fixtures detected');
}
const report={revision:process.env.AUDIT_REVISION||null,checkedAt:new Date().toISOString(),scope:'Internal consistency of public records only; not independent verification of external academic claims',...result};
const dir=path.join(root,'quality-artifacts');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'academic-data-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log('ACADEMIC_AUDIT '+JSON.stringify(report));if(result.errors)process.exitCode=1;
