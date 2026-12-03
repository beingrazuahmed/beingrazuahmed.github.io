'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname,'..');
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const entry = 'research-relationships.html';
const source = vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for (const file of ['data.js','extra-data.js','coursework-data.js','v2-data.js']) {
  vm.runInContext(read(file),source,{filename:file,timeout:3000});
}
const D = source.window.MRA_V2;
const catalogue = JSON.parse(read('documents/data-hub-v1.json'));
const published = read('publications.html');
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean = value => value.trim().replace(/&amp;/g,'&').replace(/&#039;|&apos;/g,"'");
const exact = (rows,id) => {
  const result=rows.filter(row=>row.id===id);
  assert.equal(result.length,1,'expected one canonical record: '+id);
  return result[0];
};
const publicOrcid = /^https:\/\/orcid\.org\/\d{4}-\d{4}-\d{4}-\d{3}[0-9X]$/;
const local = (href, pattern) => {
  assert.match(href,pattern);
  assert(fs.statSync(path.join(root,href.split('#')[0])).isFile());
  return href;
};
const owner = D.profiles.filter(p=>p.label==='ORCID');
assert.equal(owner.length,1);
assert.match(owner[0].url,publicOrcid);
const personByOrcid = new Map([[owner[0].url,'profile.html']]);
for (const person of D.people) {
  const orcid = person.links?.filter(x=>x.label==='ORCID') ?? [];
  assert(orcid.length<=1);
  if (!orcid.length || !person.profilePage) continue;
  assert.match(orcid[0].url,publicOrcid);
  assert(!personByOrcid.has(orcid[0].url),'duplicate person identifier');
  personByOrcid.set(orcid[0].url,local(person.profilePage,/^network-[a-z0-9-]+\.html$/));
}

function output(id) {
  const row = exact(D.outputs,id);
  assert.equal(row.bucket,'published');
  assert.equal(row.status,'Published');
  assert.match(row.doi,/^https:\/\/doi\.org\/10\.\d{4,9}\/[a-z0-9._()/-]+$/i);
  const href = 'publications.html#output-'+id;
  const cards = [...published.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/gi)]
    .filter(([,attrs])=>attrs.includes(`id="output-${id}"`));
  assert.equal(cards.length,1);
  const [[,attrs,body]] = cards;
  const dataset = row.outputKind==='dataset';
  assert(attrs.includes('data-output-bucket="published"'));
  assert.equal(attrs.includes('data-output-kind="dataset"'),dataset);
  assert.equal(clean(body.match(/<h3>([^<>]+)<\/h3>/)[1]),row.title);
  assert(body.includes(`href="${row.doi}"`));
  const byline = row.publicationAuthors ?? row.authors;
  assert(Array.isArray(byline)&&byline.length>0);
  const names = [...body.matchAll(/<span class="publication-author(?: is-portfolio-owner)?"[^>]*>([^<]+)/g)]
    .map(([,name])=>clean(name));
  assert.equal(names.length,byline.length);
  const ids=new Set();
  const people=byline.map((p,i)=>{
    assert.equal(names[i],p.name);
    assert.match(p.orcid,publicOrcid);
    assert(!ids.has(p.orcid)); ids.add(p.orcid);
    assert(body.includes(`href="${p.orcid}"`));
    return {name:p.name, href:personByOrcid.get(p.orcid) ?? null};
  });
  const links = catalogue.records.filter(x=>x.lineage.canonicalId===id);
  assert(links.length<=1);
  if (links.length) {
    assert.equal(links[0].identifiers.doi,row.doi.split('doi.org/')[1]);
    assert.equal(links[0].visibility,'public');
    assert.equal(links[0].rights.allowedUse,'reference_metadata');
  }
  return {id,title:row.title,kind:dataset?'Dataset':'Journal article',href,people,
    catalogue:links.length?'research-catalogue.html#'+links[0].id:null};
}

function project(methodId, resourceId, companionId) {
  const method = exact(D.research.methodExplorer,methodId);
  const resource = exact(D.research.openResources,resourceId);
  const main = output(method.output);
  const projectHref = local(method.href,/^projects\.html#[a-z0-9-]+$/);
  const companion = companionId ? output(companionId) : null;
  if (companion) {
    assert.equal(resource.output,companion.id);
    assert.equal(main.kind,'Journal article');
    assert.equal(companion.kind,'Dataset');
    assert(resource.links.some(link=>link.url===exact(D.outputs,main.id).doi));
    assert(resource.links.some(link=>link.url===projectHref));
  } else {
    assert.equal(resource.output,main.id);
  }
  return {method:method.title, description:method.detail, methodGroup:method.group,
    projectHref, resource:resource.title, outputs:[main,...(companion?[companion]:[])]};
}
const cases=[
  {id:'fastica', label:'FastICA audio separation', ...project('signal','fastica-code')},
  {id:'ckd', label:'CKD prediction', ...project('stacking','ckd-code')},
  {id:'cafeteria', label:'Cafeteria image dataset', ...project('vision','food-data','pust-cafeteria-dataset')},
  {id:'dengue', label:'Dengue forecasting', ...project('forecasting','dengue-code')},
];
assert.equal(new Set(cases.flatMap(row=>row.outputs.map(o=>o.id))).size,5);
assert.throws(()=>project('stacking','fastica-code'),'unrelated resource rejected');
assert.throws(()=>project('vision','food-data','fastica'),'wrong output kind/companion rejected');
assert.throws(()=>project('survey','food-data'),'accepted work cannot appear in the published pilot');
assert.throws(()=>output('not-verified'),'unknown output rejected');
const deposited=exact(catalogue.records,'mra:dengue-code-deposit');
assert.equal(deposited.lineage.canonicalId,'dengue-code');
assert.equal(deposited.rights.allowedUse,'reference_metadata');
const code=exact(D.research.openResources,'dengue-code');
assert(code.links.some(x=>x.url===deposited.lineage.sourceUrl));
assert.equal(code.output,cases.find(x=>x.id==='dengue').outputs[0].id);

function outputHtml(o) {
  return `<li><a href="${o.href}">${esc(o.kind)}: ${esc(o.title)}</a>${o.catalogue?' · <a href="'+esc(o.catalogue)+'">Catalogue record</a>':''}
  <p class="record-meta">${o.kind==='Dataset'?'Contributors':'Authors'} as credited</p>
  <ol>${o.people.map(p=>`<li>${p.href?'<a href="'+esc(p.href)+'">'+esc(p.name)+'</a>':esc(p.name)}</li>`).join('')}</ol></li>`;
}
const hash = f => createHash('sha256').update(read(f)).digest('hex').slice(0,12);
const ownerScript = read('resources.html').match(/src="(owner-emphasis\.js\?v=[a-z0-9-]+)"/i)?.[1];
assert(ownerScript);
const html = `<!doctype html>
<!-- Generated from existing public records; see scripts/phase19-3-research-relationships.cjs. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<title>Research Relationships | Md. Razu Ahmed</title>
<meta name="description" content="Follow links between selected public research projects, methods, contributors and published results.">
<link rel="canonical" href="https://beingrazuahmed.github.io/${entry}">
<meta property="og:type" content="website">
<meta property="og:title" content="Research Relationships | Md. Razu Ahmed">
<meta property="og:description" content="Follow links between selected public research projects, methods, contributors and published results.">
<meta property="og:url" content="https://beingrazuahmed.github.io/${entry}">
<link rel="icon" href="favicon.svg">
<link rel="stylesheet" href="research-catalogue.css?v=${hash('research-catalogue.css')}">
<script src="${esc(ownerScript)}" defer></script>
</head>
<body>
<header><nav aria-label="Portfolio"><a href="index.html">Md. Razu Ahmed</a> · <a href="research-catalogue.html">Research Data Hub</a></nav></header>
<main>
<p class="eyebrow">Public research evidence</p>
<h1>Research Relationships</h1>
<p class="lead">Follow four published research cases from the method and project to the exact paper, dataset or code record and the people credited on each output.</p>
<p class="notice">These are documented links, not inferred collaborations or claims about who performed a particular task. The approved metadata catalogue remains unchanged.</p>
<p><a href="research-evidence-graph.html">Explore the evidence graph</a> to see the source behind each connection.</p>
<nav aria-label="Research cases" class="links">${cases.map(p=>`<a href="#case-${p.id}">${esc(p.label)}</a>`).join('')}</nav>
<section class="cards" aria-label="Relationship cards">
${cases.map(p=>`<article id="case-${p.id}" aria-labelledby="case-${p.id}-heading">
<p class="record-meta">${esc(p.methodGroup)}</p>
<h2 id="case-${p.id}-heading">${esc(p.label)}</h2>
<p><strong>${esc(p.method)}</strong>: ${esc(p.description)}</p>
<p><a href="${p.projectHref}">Project case study</a> · <a href="research.html#research-methods-explorer">Methods explorer</a></p>
<h3>Published outputs</h3>
<ul>${p.outputs.map(outputHtml).join('\n')}</ul>
<p>Open Science resource: <a href="resources.html#open-science">${esc(p.resource)}</a>${p.id==='dengue'?' · <a href="research-catalogue.html#mra:dengue-code-deposit">Code deposit record</a>':''}</p>
</article>`).join('\n')}
</section>
</main>
<footer><a href="research-catalogue.html">Browse approved catalogue metadata</a> · <a href="privacy.html">Privacy</a></footer>
</body></html>
`;
const file=path.join(root,entry);
if (process.argv.length!==3||!['--write','--check'].includes(process.argv[2])) throw Error('use --write or --check');
if(process.argv[2]==='--write')fs.writeFileSync(file,html);
else assert.equal(read(entry),html,'relationship view drift: review canonical evidence then regenerate');
assert(read('research-catalogue.html').includes('href="research-relationships.html"'));
console.log(`Phase 19.3: ${cases.length} projects, 5 exact published output records, ${cases.flatMap(r=>r.outputs).reduce((n,r)=>n+r.people.length,0)} verified byline entries; negative link fixtures passed.`);
