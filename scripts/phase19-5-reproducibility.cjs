'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const sha=f=>createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex');
const parse=f=>JSON.parse(read(f));
const fixturePath='quality-artifacts/phase18-29-scientific-computing.json';
const portablePath='documents/reproducibility-index-v1.json';
const report=parse(fixturePath);
assert.equal(report.data,'invented fixtures only');
assert.equal(report.publication_replication,false);
assert.equal(report.clinical_or_operational_use,false);
assert.equal(report.network_calls,0);
assert.equal(report.script_sha256,sha('scripts/phase18-29-scientific-computing.py'));
const hub=parse('documents/data-hub-v1.json');
assert.equal(hub.mode,'public-metadata-reference');
assert.equal(hub.records.length,5);
const policy=parse('docs/phase17-11-ask-source-policy.json');
assert(Object.values(policy.active_capabilities).every(x=>x===false));
const context=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const file of ['data.js','extra-data.js','coursework-data.js','v2-data.js']){
 vm.runInContext(read(file),context,{filename:file,timeout:4000});
}
const D=context.window.MRA_V2;
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const one=(rows,id)=>{
 const found=rows.filter(r=>r.id===id);
 assert.equal(found.length,1,'expected one canonical record: '+id);
 return found[0];
};
const doh=/^https:\/\/doi\.org\/10\.\d{4,9}\/[a-z0-9._()/-]+$/i;
function reviewed(id){
 const row=one(hub.records,id);
 assert.equal(row.visibility,'public');
 assert.equal(row.rights.allowedUse,'reference_metadata');
 const p=one(policy.records,row.lineage.sourceId);
 assert.equal(p.url,row.lineage.sourceUrl);
 assert.equal(p.allowed_use,'reference_metadata');
 assert.equal(p.stated_license??null,row.rights.statedLicense);
 assert.equal(p.license_evidence??null,row.rights.evidenceUrl);
 return row;
}
function sourceLinks(resource, names) {
 return names.map(label=>{
  const hits=resource.links.filter(x=>x.label===label);
  assert.equal(hits.length,1);
  const u=new URL(hits[0].url);
  assert(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.href===hits[0].url);
  assert(['github.com','doi.org','data.mendeley.com','archive.ics.uci.edu'].includes(u.hostname));
  return {label,url:u.href};
 });
}
function linkCase(id,resourceId,outputId,methodId,opening){
 const resource=one(D.research.openResources,resourceId);
 const out=one(D.outputs,outputId);
 const method=one(D.research.methodExplorer,methodId);
 assert.equal(resource.output,out.id);
 assert.equal(out.bucket,'published');
 assert.match(out.doi,doh);
 assert.equal(method.output,opening.methodOutput??out.id);
 assert(fs.existsSync(path.join(root,method.href.split('#')[0])));
 const links=sourceLinks(resource,opening.links);
 let version=null, reviewedLicense=null, licenceEvidence=null, approvedRecord=null;
 if(opening.catalogue){
  const r=reviewed(opening.catalogue);
  assert(links.some(l=>l.url===r.lineage.sourceUrl));
  if(out.outputKind==='dataset'){
   assert.equal(r.lineage.canonicalId,out.id);
   assert.equal(r.identifiers.version,out.version);
   assert.equal('https://doi.org/'+r.identifiers.doi,out.doi);
   version=out.version;
  }else{
   assert.equal(r.lineage.canonicalId,resource.id);
   assert.equal(out.codeRepository.url,r.lineage.sourceUrl);
   assert.equal(out.codeRepository.doi,r.identifiers.doi);
   assert.match(out.codeRepository.version,/^\d+\.\d+\.\d+$/);
   assert.equal(r.identifiers.version,out.codeRepository.version,'software version drift from the Data Hub');
   version=out.codeRepository.version;
  }
  reviewedLicense=r.rights.statedLicense;
  licenceEvidence=r.rights.evidenceUrl;
  approvedRecord=r.id;
 }
 if(opening.fixtureSource){
  assert(report.sources.some(r=>r.portfolio_anchor==='publications.html#output-'+out.id &&
    'https://doi.org/'+r.doi===out.doi));
 }
 return {
  id,title:resource.title,method:method.title,project:method.href,
  output:'publications.html#output-'+out.id,outputDoi:out.doi,
  evidence:opening.evidence,
  version,reviewedLicense,licenceEvidence,approvedRecord,
  links,scope:resource.scope,fixture:opening.fixtureSource?fixturePath:null,
 };
}
const fast={links:['GitHub repository','Reproducibility guide','Data availability'],evidence:'Public code and synthetic/custom-audio demonstration',fixtureSource:true};
const ckd={links:['GitHub repository','Reproducibility guide','Methods & limitations','Official UCI data'],evidence:'Public benchmark and synthetic notebooks',fixtureSource:true};
const images={links:['Mendeley Data V2','Data article'],evidence:'Versioned public dataset',catalogue:'mra:cafeteria-dataset-v2',methodOutput:'dib',fixtureSource:true};
const forecast={links:['Zenodo analysis code'],evidence:'Archived analysis code, not unrestricted inputs',catalogue:'mra:dengue-code-deposit'};
const cases=[
 linkCase('fastica','fastica-code','fastica','signal',fast),
 linkCase('ckd','ckd-code','ckd','stacking',ckd),
 linkCase('cafeteria','food-data','pust-cafeteria-dataset','vision',images),
 linkCase('dengue','dengue-code','dengue-forecast','forecasting',forecast),
];
assert.throws(()=>linkCase('test','fastica-code','ckd','stacking',ckd));
assert.throws(()=>linkCase('test','food-data','pust-cafeteria-dataset','vision',{...images,catalogue:'mra:dengue-code-deposit'}));
assert.throws(()=>sourceLinks({links:[{label:'outside',url:'https://example.invalid/' }]},['outside']));
assert.equal(cases.filter(x=>x.approvedRecord).length,2);
assert.equal(cases.filter(x=>x.fixture).length,3);
const index={
 schemaVersion:1,scope:'public discovery metadata; no files, datasets, models or original recordings bundled',
 cases,softwareVerification:{report:fixturePath,checks:report.checks_passed,
  command:'python3 -I scripts/phase18-29-scientific-computing.py --check',
  inventedInputsOnly:true,publicationReplication:false},
};
const owner=read('resources.html').match(/src="(owner-emphasis\.js\?v=[a-z0-9-]+)"/i)?.[1];
assert(owner);
const head='open-reproducibility.html';
const body=`<!doctype html>
<!-- Generated by scripts/phase19-5-reproducibility.cjs. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<title>Open Research &amp; Reproducibility | Md. Razu Ahmed</title>
<meta name="description" content="Explore documented research code, dataset versions, access limits and reproducibility checks.">
<link rel="canonical" href="https://beingrazuahmed.github.io/${head}">
<meta property="og:type" content="website">
<meta property="og:title" content="Open Research &amp; Reproducibility | Md. Razu Ahmed">
<meta property="og:description" content="Explore documented research code, dataset versions, access limits and reproducibility checks.">
<meta property="og:url" content="https://beingrazuahmed.github.io/${head}">
<link rel="icon" href="favicon.svg">
<link rel="stylesheet" href="research-catalogue.css?v=${sha('research-catalogue.css').slice(0,12)}">
<script src="${esc(owner)}" defer></script>
</head>
<body>
<header><nav aria-label="Portfolio"><a href="index.html">Md. Razu Ahmed</a> · <a href="research-catalogue.html">Research Data Hub</a></nav></header>
<main>
<p class="eyebrow">Open science</p>
<h1>Open Research &amp; Reproducibility</h1>
<p class="lead">See what you can access, which version to cite, and what cannot be reproduced from the public materials alone.</p>
<p class="notice">This guide links to sources but does not redistribute their files. Public access is not blanket permission to reuse all code, images, or study inputs.</p>
<nav class="links" aria-label="Research cases">${cases.map(c=>`<a href="#repro-${c.id}">${esc(c.title)}</a>`).join('')}</nav>
<section class="cards" aria-label="Reproducibility cases">
${cases.map(c=>`<article id="repro-${c.id}" aria-labelledby="repro-${c.id}-heading">
<p class="record-meta">${esc(c.evidence)}</p>
<h2 id="repro-${c.id}-heading">${esc(c.title)}</h2>
<p><strong>Method:</strong> ${esc(c.method)}</p>
<p><strong>Version:</strong> ${c.version?esc(c.version):'No immutable release recorded in this guide'}</p>
${c.reviewedLicense?`<p><strong>Licence notice:</strong> <a href="${esc(c.licenceEvidence)}">${esc(c.reviewedLicense)}</a> for the linked record only.</p>`:''}
<p><strong>Limits:</strong> ${esc(c.scope)}</p>
<p class="links"><a href="${esc(c.project)}">Study methods</a><a href="${esc(c.output)}">Portfolio output</a></p>
<ul>${c.links.map(l=>`<li><a href="${esc(l.url)}">${esc(l.label)}</a></li>`).join('')}</ul>
${c.approvedRecord?`<p><a href="research-catalogue.html#${esc(c.approvedRecord)}">Approved catalogue record</a></p>`:''}
</article>`).join('\n')}
</section>
<hr>
<section aria-labelledby="fixture-heading">
<h2 id="fixture-heading">Offline computing checks</h2>
<p>The portfolio reruns ${report.checks_passed} checks with invented signals, example probabilities, and toy annotations. These verify the test code, not the published results or clinical validity.</p>
<p>From a checkout of the portfolio repository:</p>
<p><code>${esc(index.softwareVerification.command)}</code></p>
<ul><li><a href="${fixturePath}" download>Download the synthetic test report (.json)</a></li>
<li><a href="${portablePath}" download>Download the public reproducibility index (.json)</a></li>
<li><a href="research-catalogue.html#catalogue-downloads">Citation and catalogue downloads</a></li></ul>
</section>
<hr>
<section id="verify-downloads" aria-labelledby="verify-heading">
<h2 id="verify-heading">Verify public downloads</h2>
<p>Check a downloaded file against its SHA-256 checksum. The manifest also records which portfolio sources produced each copy and where to find the authoritative external record.</p>
<ul><li><a href="documents/research-preservation-manifest-v1.json" download>Download the provenance manifest (.json)</a></li>
<li><a href="documents/research-downloads-sha256.txt" download>Download the SHA-256 checksums (.txt)</a></li></ul>
<p>For a batch check, put the six listed files and the checksum file in one folder, then run <code>sha256sum -c research-downloads-sha256.txt</code>. These checksums cover public exports only, not publisher files, research inputs, or the whole site.</p>
</section>
</main>
<footer><a href="research-relationships.html">Research relationships</a> · <a href="privacy.html">Privacy</a></footer>
</body></html>
`;
const outputs=new Map([[head,body.replace(/^[ \t]+$/gm,'')],[portablePath,JSON.stringify(index,null,2)+'\n']]);
if(process.argv.length!==3||!['--write','--check'].includes(process.argv[2]))throw Error('use --write or --check');
for(const [file,content] of outputs){
 if(process.argv[2]==='--write')fs.writeFileSync(path.join(root,file),content);
 else assert.equal(read(file),content,'review evidence drift before regenerating '+file);
}
assert(read('research-catalogue.html').includes(`href="${head}"`),'catalogue entry missing');
console.log('Phase 19.5: four public cases, two exact versions, two portable discovery downloads and synthetic-test integrity.');
