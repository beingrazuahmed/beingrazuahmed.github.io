'use strict';
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const repo='https://github.com/beingrazuahmed/beingrazuahmed.github.io';
const site='https://beingrazuahmed.github.io/';
const page='research-impact-trends.html';
const dataPath='documents/research-impact-series-v1.json';
const field='extra-data.js';
const prefix='documents/annual-report-';
const rg=[
 'f2135f4921ffc7a1132b5154e87b72765e69d133','c93d4d70cb6cb77b1aed429ad20e3d1c241968b0',
 '0c0e86c95fbead4509cab7a2fccace59da5395cd','4ff38e09b7b22926a473259308022a3fb05ef115',
 '70d235b960485efc619d592039f6427468e87c80','4e0d3b26b6e9355eddde04c5e36326a5a1cc7487',
 '58cfa9f199c004bd3ec799e782bf264fdfc17595','162c32c42c0f42cc45a8ce10f0188e0eedc37bf0',
 '29a7d0b05a761b9cebc501d11fabafdab928905b','9ba0b616b7b72fe142b541ca719ce06149dd56aa',
 '55b8601723a3f807870b6943b74ae0c824702a76','2a78f1491ac238ce4347829e504408a0863ec4c8',
 'c05008078b25d7c896c9c2ef2b5329c773cf2a30','9e3a1f96fc4be7ced87029be73982ab8292245bf',
 '8ed347b05796e7c7f30572204394e51d9da9a782','c6239d965375ad0d4d65c403e2a485472bd5ac1f',
 '251bde2cee713868aa55cce2d1003a31ca94de51',
 'b87a0dca4cdbc8a38deb5d43aa1a6a9a9ea196e6',
 '78af4d10777a129903da6512e8a1ae532088e4df',
 'bebb46d4f35a93c80ffbe7f81215b5957412d00c',
 '2b8e90b2293aa51f29cb67a82ed327bd288b1df4',
 'a8859c6a836aee50ef54f12c0036d21c104872cf',
 '3f51531a566dc19156754c12c9fe3f72709c42e8',
];
const ds=[
 'd771d17760c9656a1b96a37cb221e0bf2aa45f69','dacf072411f069874d7435b9823897a4270a0453',
 '9bbf4a95b7801e8c457354f8af850ddfb872ba16','0c0e86c95fbead4509cab7a2fccace59da5395cd',
 '25a7e2be9a6f91ceeee811f9ec68508f3e7366ea',
 'cc5a8d1af0fbf4a29854e42d6d81074a0f0b7a9b',
 'e57b2ea2363026d36fd0bf217c3166d98b5c59a5',
];
const editions=[
 ['2026-11-30','8c80c4a3dbdf8fe559cf728bd8a6eb97489c5c40'],
 ['2026-12-03','3b3a4f4d297899923baa22a4b297d062e11a6060'],
];
const doi='10.17632/fn6yhzjz83.2';
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:4*1024*1024});
const formatInt=new Intl.NumberFormat('en');
const formatDate=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const formatShort=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
function iso(value){
 const m=String(value).match(/^(\d{1,2}) ([A-Za-z]+) (\d{4})$/u);
 assert(m,'missing or invalid observation date');
 const month=months.indexOf(m[2]);assert(month>=0);
 const seen=new Date(Date.UTC(+m[3],month,+m[1]));
 assert.equal(seen.getUTCDate(),+m[1]);assert.equal(seen.getUTCMonth(),month);
 return seen.toISOString().slice(0,10);
}
function pinned(rev,file){
 assert.match(rev,/^[a-f0-9]{40}$/);
 assert(/^(?:[a-z0-9.-]+\/)*[a-z0-9.-]+$/u.test(file)&&!file.includes('..'));
 return git('show',rev+':'+file);
}
function evaluated(text, key){
 const sandbox=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
 vm.runInContext(text,sandbox,{timeout:5000});
 return sandbox.window[key];
}
function pick(data,label,source){
 const match=data.impactMetrics.filter(r=>r.label===label);
 assert.equal(match.length,1);
 const [r]=match;
 assert.equal(r.source,source);
 assert(Number.isFinite(r.value)&&r.value>=0);
 return {date:iso(r.date),value:r.value};
}
const today=iso(evaluated(read(field),'PORTFOLIO_EXTRA').lastUpdated);
function snapshot(rev){
 return evaluated(pinned(rev,field),'PORTFOLIO_EXTRA');
}
function ancestry(list){
 for(let i=1;i<list.length;i++)git('merge-base','--is-ancestor',list[i-1],list[i]);
}
ancestry(rg);
ancestry(ds);
const score=[];
const retired=[];
for(const rev of rg){
 const obs={...pick(snapshot(rev),'Research Interest Score','ResearchGate'),revision:rev};
 assert(obs.date<=today);
 const prev=score.at(-1);
 if(prev&&prev.date===obs.date){
  retired.push({date:obs.date,earlier:prev.value,retained:obs.value,earlierRevision:prev.revision,newerRevision:rev});
  score.pop();
 } else if(prev)assert(prev.date<obs.date);
 score.push(obs);
}
function usage(data,rev){
 const [total,views,downloads]=['Usage','Views','Downloads'].map(label=>pick(data,label,'Mendeley Data'));
 assert.equal(total.date,views.date);assert.equal(total.date,downloads.date);
 for(const r of [total,views,downloads])assert(Number.isInteger(r.value));
 assert.equal(total.value,views.value+downloads.value);
 return {date:total.date,total:total.value,views:views.value,downloads:downloads.value,revision:rev};
}
const dataset=ds.map((rev,i)=>{
 const old=evaluated(pinned(rev,'data.js'),'PORTFOLIO_DATA');
 const rs=old.datasets.filter(x=>x.id==='pust-cafeteria-dataset');
 assert.equal(rs.length,1);
 assert.equal(rs[0].doi,'https://doi.org/'+doi);
 assert.equal(String(rs[0].version),'2');
 const r=usage(snapshot(rev),rev);assert(r.date<=today);
 return r;
});
for(let i=1;i<dataset.length;i++)assert(dataset[i-1].date<dataset[i].date);
const review=editions.map(([day,rev])=>{
 const file=prefix+day+'/report-data.json';
 const historic=pinned(rev,file);
 assert.equal(read(file),historic,'published report snapshot drift');
 const report=JSON.parse(historic);
 assert.equal(report.name,'Md. Razu Ahmed');assert.equal(report.year,2026);
 assert.equal(iso(report.date),day);assert(day<=today);
 const match=report.metrics.filter(([label])=>label==='Completed review assignments');
 assert.equal(match.length,1);
 const v=match[0][1];
 assert(Number.isInteger(v)&&v>=0);
 return {date:day,value:v,revision:rev,path:file};
});
assert(review[0].date<review[1].date);
const publicMetrics=evaluated(read(field),'PORTFOLIO_EXTRA');
const currentScore=pick(publicMetrics,'Research Interest Score','ResearchGate');
assert.equal(score.at(-1).date,currentScore.date);assert.equal(score.at(-1).value,currentScore.value);
assert.deepEqual(usage(publicMetrics,ds.at(-1)),dataset.at(-1));
const recent=JSON.parse(read(prefix+editions.at(-1)[0]+'/report-data.json')).impactSnapshot.dataset;
assert.equal(recent.doi,doi);
const reportObservation=dataset.find(r=>r.date===editions.at(-1)[0]);
assert(reportObservation,'missing dated report observation');
assert.deepEqual(
 ['usage','views','downloads'].map(key=>recent[key].value),
 ['total','views','downloads'].map(key=>reportObservation[key]));
assert.throws(()=>iso('30 February 2026'));
assert.throws(()=>pick({impactMetrics:[{label:'Usage',source:'Another platform',value:1,date:'3 December 2026'}]},'Usage','Mendeley Data'));
assert.throws(()=>usage({impactMetrics:['Usage','Views','Downloads'].map(label=>({label,source:'Mendeley Data',value:1,date:'3 December 2026'}))},ds[0]));
const payload={
 schemaVersion:1,
 note:'Dated observations previously recorded in the portfolio; not a current platform scan, growth-rate prediction or cross-platform comparison.',
 researchInterest:{source:'ResearchGate',unit:'score points (not citations)',points:score,sameDateSuperseded:retired},
 cafeteriaUsage:{source:'Mendeley Data, as recorded in the portfolio',doi,version:'2',unit:'events, not unique visitors',points:dataset,
  latestReportingChannel:recent.reportingSource,latestReportingDoi:'10.17632/fn6yhzjz83',latestScopeNote:'PlumX reports the unversioned dataset DOI; usage is not established as version-2-only.'},
 peerReview:{source:'2026 dated public academic reports',unit:'completed review assignments year-to-date',points:review},
};
const value=(n,decimal=false)=>decimal?n.toFixed(1):formatInt.format(n);
const last=a=>a.at(-1);
const label=d=>formatDate.format(new Date(d));
const dateCell=d=>`<time datetime="${d}">${esc(label(d))}</time>`;
const gitLink=(r,file=field)=>`${repo}/blob/${r.revision}/${file}`;
const change=(first,final,key,decimal=false)=>{
 const delta=final[key]-first[key];
 return (delta>0?'+':'')+value(delta,decimal);
};
function chart(rows,key,title,axis,limit){
 const start=Date.parse(rows[0].date),end=Date.parse(last(rows).date);
 assert(end>start);
 const x=r=>50+((Date.parse(r.date)-start)/(end-start))*560;
 const y=r=>145-(r[key]/limit)*112;
 assert(rows.every(r=>r[key]>=0&&r[key]<=limit));
 return `<figure class="trend-chart"><svg viewBox="0 0 640 180" role="img" aria-label="${esc(title)}. ${esc(axis)}. See the exact dated values in the table.">
 <line x1="50" y1="33" x2="50" y2="145"></line><line x1="50" y1="145" x2="610" y2="145"></line>
 <text x="43" y="148" text-anchor="end">0</text><text x="43" y="37" text-anchor="end">${value(limit)}</text>
 <polyline points="${rows.map(r=>x(r).toFixed(2)+','+y(r).toFixed(2)).join(' ')}"></polyline>
 ${rows.map(r=>`<circle cx="${x(r).toFixed(2)}" cy="${y(r).toFixed(2)}" r="4"></circle>`).join('')}
 <text x="50" y="167">${esc(formatShort.format(new Date(start)))}</text>
 <text x="610" y="167" text-anchor="end">${esc(formatShort.format(new Date(end)))}</text>
 </svg><figcaption>${esc(axis)}. Dots are dated observations; lines guide the eye, not daily estimates.</figcaption></figure>`;
}
const scoreRows=score.map(r=>`<tr><th scope="row">${dateCell(r.date)}</th><td>${value(r.value,true)}</td><td><a href="${gitLink(r)}">Portfolio snapshot</a></td></tr>`).join('\n');
const usageRows=dataset.map(r=>`<tr><th scope="row">${dateCell(r.date)}</th><td>${value(r.total)}</td><td>${value(r.views)}</td><td>${value(r.downloads)}</td><td><a href="${gitLink(r)}">Portfolio snapshot</a></td></tr>`).join('\n');
const reviewRows=review.map(r=>`<tr><th scope="row">${dateCell(r.date)}</th><td>${value(r.value)}</td><td><a href="${esc(r.path)}">Dated report</a></td></tr>`).join('\n');
const owner=read('resources.html').match(/src="(owner-emphasis\.js\?v=[a-z0-9-]+)"/i)?.[1];assert(owner);
const style=file=>createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex').slice(0,12);
const html=`<!doctype html>
<!-- Generated by scripts/phase19-7-impact-trends.cjs from dated portfolio evidence. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<title>Research Impact Over Time | Md. Razu Ahmed</title>
<meta name="description" content="Dated, source-linked observations of research interest, dataset usage and peer-review service.">
<link rel="canonical" href="${site+page}">
<meta property="og:type" content="website">
<meta property="og:title" content="Research Impact Over Time | Md. Razu Ahmed">
<meta property="og:description" content="Dated, source-linked observations of research interest, dataset usage and peer-review service.">
<meta property="og:url" content="${site+page}">
<link rel="icon" href="favicon.svg">
<link rel="stylesheet" href="research-catalogue.css?v=${style('research-catalogue.css')}">
<link rel="stylesheet" href="research-impact-trends.css?v=${style('research-impact-trends.css')}">
<script src="${esc(owner)}" defer></script>
</head>
<body>
<header><nav aria-label="Portfolio"><a href="index.html">Md. Razu Ahmed</a> · <a href="research-catalogue.html">Research Data Hub</a></nav></header>
<main><p class="eyebrow"><a href="dashboard-live.html#publication-intelligence">Publication Intelligence &amp; Journal Analytics ↗</a></p>
<p class="eyebrow">Dated research evidence</p>
<h1>Research Impact Over Time</h1>
<p class="lead">Compare observations already recorded in the portfolio. Each series keeps its own source, unit, and definition. These are not live counters or forecasts.</p>
<nav class="links" aria-label="Impact series"><a href="#research-interest">Research interest</a><a href="#dataset-usage">Dataset usage</a><a href="#review-service">Review service</a></nav>
<section class="trend-section" id="research-interest">
<h2>ResearchGate Research Interest Score</h2>
<p><strong>${value(score[0].value,true)} to ${value(last(score).value,true)} (${change(score[0],last(score),'value',true)} points)</strong> between ${dateCell(score[0].date)} and ${dateCell(last(score).date)}. This is not a citation count.</p>
${chart(score,'value','ResearchGate interest score','Research Interest Score, points',Math.ceil(Math.max(...score.map(r=>r.value))/5)*5)}
<p>Some dates had more than one recorded value. The latest archived value for each date is shown once; earlier values remain listed in the JSON.</p>
<div class="trend-table" tabindex="0" role="region" aria-label="Research Interest Score table"><table>
<caption>Recorded score observations</caption><thead><tr><th scope="col">Date</th><th scope="col">Score</th><th scope="col">Evidence</th></tr></thead><tbody>${scoreRows}</tbody></table></div>
</section>
<section class="trend-section" id="dataset-usage">
<h2>Cafeteria image dataset usage</h2>
<p><strong>${value(dataset[0].total)} to ${value(last(dataset).total)} (${change(dataset[0],last(dataset),'total')} events)</strong> between ${dateCell(dataset[0].date)} and ${dateCell(last(dataset).date)}. Usage equals views plus downloads, not unique visitors.</p>
<p>Source: Mendeley Data as recorded in the portfolio. The latest observation was reported via PlumX for DOI 10.17632/fn6yhzjz83 (unversioned); these totals are not established as version-2-only. <a href="research-catalogue.html#mra:cafeteria-dataset-v2">Dataset v2 record</a>.</p>
${chart(dataset,'total','Cafeteria dataset usage','Total recorded views and downloads',Math.ceil(Math.max(...dataset.map(r=>r.total))/500)*500)}
<div class="trend-table" tabindex="0" role="region" aria-label="Dataset usage table"><table><caption>Recorded dataset usage events</caption><thead><tr><th scope="col">Date</th><th scope="col">Usage</th><th scope="col">Views</th><th scope="col">Downloads</th><th scope="col">Evidence</th></tr></thead><tbody>${usageRows}</tbody></table></div>
</section>
<section class="trend-section" id="review-service">
<h2>Completed peer-review assignments</h2>
<p><strong>${value(review[0].value)} to ${value(last(review).value)} (${change(review[0],last(review),'value')} assignments)</strong> in two dated 2026 reports. This is a comparison of year-to-date totals, not a projected trend.</p>
<div class="trend-table" tabindex="0" role="region" aria-label="Peer review table"><table><caption>Year-to-date report totals</caption><thead><tr><th scope="col">Report date</th><th scope="col">Completed</th><th scope="col">Evidence</th></tr></thead><tbody>${reviewRows}</tbody></table></div>
</section>
<p><a href="${dataPath}" download>Download the dated observations (.json)</a></p>
</main>
<footer><a href="dashboard-live.html">Research dashboard</a> · <a href="privacy.html">Privacy</a></footer>
</body></html>
`;
const files=new Map([[page,html],[dataPath,JSON.stringify(payload,null,2)+'\n']]);
assert(read('research-catalogue.html').includes(`href="${page}"`));
if(process.argv.length!==3||!['--write','--check'].includes(process.argv[2]))throw Error('use --write or --check');
for(const [file,content] of files){
 if(process.argv[2]==='--write')fs.writeFileSync(path.join(root,file),content);
 else assert.equal(read(file),content,'review snapshot evidence and regenerate '+file);
}
console.log(`Phase 19.7: ${score.length} score, ${dataset.length} dataset and ${review.length} review observations; ${retired.length} superseded same-date score entries recorded.`);
