'use strict';
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const d=JSON.parse(execFileSync(process.execPath,[path.join(__dirname,'phase21-3-application-data.cjs')],{encoding:'utf8'}));
const ats=d.documents.find(x=>x.id==='ats-resume');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function withLinks(text){
 return esc(text).replace(/https:\/\/[^\s<>|]+/g,match=>{
   const url=match.replace(/[.;,]+$/,'');
   if(!url.startsWith('https://doi.org/')&&!url.startsWith(d.origin)&&url!==d.orcid)return match;
   return `<a href="${url}">${url}</a>`+match.slice(url.length);
 });
}
const title='Professional Résumé | Md. Razu Ahmed';
const desc='Single-column professional résumé of Md. Razu Ahmed, with published evidence and a dated academic application snapshot.';
const c=`<!doctype html>
<!-- Generated from the public application data. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${d.origin}ats-resume.html">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${d.origin}ats-resume.html">
<link rel="icon" href="favicon.svg">
<style>
:root{font-family:Arial,Helvetica,sans-serif;background:#f0f3f6;color:#192738}
body{margin:0}header,.paper{box-sizing:border-box;width:min(100% - 2rem,52rem);margin:1rem auto}
header{display:flex;flex-wrap:wrap;gap:.5rem 1.1rem;align-items:center}
header a,header button{font:inherit;color:#143d5a;background:#fff;border:1px solid #bcc9d2;border-radius:.45rem;padding:.55rem .75rem}
.paper{background:#fff;border-radius:.55rem;padding:clamp(1rem,5vw,3rem);overflow-wrap:anywhere}
a{color:#174d72;text-underline-offset:.17em}
h1,h2{color:#173a56}h1{margin:0}h2{font-size:1.1rem;border-bottom:1px solid #d3dde5;padding-bottom:.35rem;margin-top:1.4rem}
p{line-height:1.5}button{cursor:pointer}
@media print{@page{size:A4;margin:13mm}body{background:#fff}header{display:none}.paper{width:100%;margin:0;padding:0}.paper p{font-size:10pt}h2{break-after:avoid}p{break-inside:avoid}}
</style>
<script src="owner-emphasis.js?v=20261105-owner-citations1" defer></script>
</head>
<body>
<header><a href="cv.html#academic-application-centre">CV and résumé downloads</a><a href="cv.html#application-review">Application review checklist</a><button type="button" onclick="window.print()">Print résumé</button></header>
<main class="paper">
<h1>${esc(d.name)}</h1>
<p><strong>${esc(ats.title)}</strong></p>
<p>${esc(ats.subtitle)}</p>
<p>Public record snapshot: <strong>${esc(d.date)}</strong></p>
<p><a href="${d.orcid}">ORCID</a> · <a href="contact.html">Academic contact</a></p>
${ats.sections.map(s=>`<section><h2>${esc(s.heading)}</h2>
${s.items.map(i=>`<p>${i.title?`<strong>${esc(i.title)}</strong>${i.text?' — ':''}`:''}${i.text?withLinks(i.text):''}</p>`).join('\n')}
</section>`).join('\n')}
</main>
</body>
</html>
`;
const file=path.join(root,'ats-resume.html');
if(process.argv[2]==='--write')fs.writeFileSync(file,c);
else{assert.equal(process.argv[2],'--check');assert.equal(fs.readFileSync(file,'utf8'),c);}
console.log('Phase 21.3: online résumé matches its current application data.');
