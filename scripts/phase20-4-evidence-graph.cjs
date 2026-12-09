'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{createHash}=require('node:crypto');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const site='https://beingrazuahmed.github.io/', page='research-evidence-graph.html';
const download='documents/research-evidence-graph-v1.json';
const json=f=>JSON.parse(read(f));
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const vmc={window:{}};
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js']) vm.runInNewContext(read(f),vmc,{filename:f,timeout:5000});
const d=vmc.window.MRA_V2;
const opts=[
 ['fastica','FastICA audio separation','signal','fastica-code','FastICA article'],
 ['ckd','CKD prediction','stacking','ckd-code','CKD prediction article'],
 ['cafeteria','Cafeteria image dataset','vision','food-data','Data in Brief article'],
 ['dengue','Dengue forecasting','forecasting','dengue-code','BMC Public Health article'],
];
const graph=json('documents/scholarly-metadata-v1.jsonld')['@graph'];
const hub=json('documents/data-hub-v1.json').records;
const publications=read('publications.html');
const relations=read('research-relationships.html');
const one=(items,key,value)=>{const n=items.filter(r=>r[key]===value);assert.equal(n.length,1,value);return n[0];};
const peopleId=site+'#person', owner=one(graph,'@id',peopleId);
const nodes=new Map(),edges=[],cases=[];
const types={
  usesMethod:'Uses the method',reportsWork:'Reports the work',hasDataCompanion:'Has the companion dataset',
  hasCodeCompanion:'Has the companion code deposit',creditsContributor:'Credits',
};
function node(id,kind,label,url,canonical){
  assert.match(id,/^[a-z][a-z0-9-]+$/);
  assert(!nodes.has(id),id);
  assert.equal(new URL(url).protocol,'https:');
  const n={id,kind,label,url,...(canonical?{canonical}: {})};
  nodes.set(id,n);
  return id;
}
function edge(from,type,to,evidence,position){
  assert(nodes.has(from)&&nodes.has(to)&&from!==to);
  assert(Object.hasOwn(types,type)&&evidence.length>0);
  assert(!edges.some(r=>r.from===from&&r.type===type&&r.to===to));
  for(const s of evidence) {
    const u=new URL(s.url);
    assert(u.protocol==='https:' && (u.origin===new URL(site).origin || u.hostname==='doi.org'));
    assert(s.basis);
  }
  const row={from,type,to,evidence,...(position?{bylinePosition:position}:{})};
  edges.push(row);
  return row;
}
const ref=(url,basis)=>({url,basis});
function work(id,label,expectedType){
  const row=one(d.outputs,'id',id);
  assert.equal(row.bucket,'published');
  const n=one(graph,'@id',row.doi);
  assert.equal(n['@type'],expectedType);
  assert.equal(n.name,row.title);
  assert(publications.includes(`id="output-${id}"`));
  return node('work-'+id,expectedType,label,n.mainEntityOfPage,n['@id']);
}
const ownerNode=node('person-razu','Person',owner.name,site+'contact.html#academic-profiles',owner.sameAs);
for(const [id,label,methodId,resourceId,articleLabel] of opts) {
  const method=one(d.research.methodExplorer,'id',methodId);
  const resource=one(d.research.openResources,'id',resourceId);
  const caseAnchor='case-'+id;
  assert(relations.includes(`id="${caseAnchor}"`));
  assert(relations.includes(`href="${method.href}"`));
  const caseLink=site+'research-relationships.html#'+caseAnchor;
  const project=node('project-'+id,'Project',label,site+method.href);
  const technique=node('method-'+methodId,'Method',method.title,site+'research.html#research-methods-explorer');
  const paper=work(method.output,articleLabel,'ScholarlyArticle');
  const listed=[edge(project,'usesMethod',technique,[ref(caseLink,'Public case documents the method')]),
    edge(project,'reportsWork',paper,[ref(caseLink,'Public case lists the published output'),ref(nodes.get(paper).canonical,'Article DOI')])];
  if(id==='cafeteria'){
    const data=work(resource.output,'Cafeteria dataset · version 2','Dataset');
    const record=one(hub,'id','mra:cafeteria-dataset-v2');
    assert.equal(record.identifiers.version,'2');
    assert.equal(nodes.get(data).canonical,'https://doi.org/'+record.identifiers.doi);
    assert(resource.links.some(l=>l.url===nodes.get(paper).canonical));
    assert(resource.links.some(l=>l.url===method.href));
    listed.push(edge(paper,'hasDataCompanion',data,[ref(caseLink,'Case lists the article and dataset together'),ref(nodes.get(data).canonical,'Versioned dataset DOI')]));
  } else if(id==='dengue'){
    const deposit=one(hub,'id','mra:dengue-code-deposit');
    const code=one(graph,'@id','https://doi.org/'+deposit.identifiers.doi);
    assert.equal(resource.output,method.output);
    assert(resource.links.some(l=>l.url===code['@id']));
    assert.equal(code['@type'],'SoftwareSourceCode');
    assert.equal(code.version,deposit.identifiers.version);
    const software=node('work-forecast-code','SoftwareSourceCode','Forecast code · version '+code.version,
      site+'research-catalogue.html#'+deposit.id,code['@id']);
    listed.push(edge(paper,'hasCodeCompanion',software,[ref(caseLink,'Case documents the distinct code deposit'),ref(code['@id'],'Versioned code DOI')]));
  } else assert.equal(resource.output,method.output);
  cases.push({id,label,listed});
}
// Include the independently reconciled fifth publication as byline evidence only.
// No project, method, companion or contribution claim is inferred for this article.
work('ai-employment','AI perceptions and employment article','ScholarlyArticle');
for(const [id,p] of nodes) {
  if(!['ScholarlyArticle','Dataset'].includes(p.kind))continue;
  const n=one(graph,'@id',p.canonical);
  const attribution=n.author??n.creator;
  const positions=attribution.map((x,i)=>x['@id']===peopleId?i+1:0).filter(Boolean);
  assert.equal(positions.length,1,id);
  edge(id,'creditsContributor',ownerNode,[ref(p.url,'Public output byline'),ref(p.canonical,'Bibliographic record')],positions[0]);
}
assert.equal(nodes.size,16);
assert.equal(edges.length,16);
assert(!edges.some(r=>r.from==='work-forecast-code'&&r.type==='creditsContributor'));
assert.throws(()=>edge('unknown','usesMethod','method-signal',[]));
assert.throws(()=>edge('project-fastica','usesMethod','method-signal',[ref(site,'duplicate')]));
assert.throws(()=>edge('method-signal','usesMethod','method-stacking',[ref('https://example.invalid/','unapproved origin')]));
const result={schemaVersion:1,scope:'Selected portfolio records and explicit evidence links only. Not inferred collaboration, authorship of software, or private research.',nodes:[...nodes.values()],edges};
const got={};
got[download]=JSON.stringify(result,null,2)+'\n';
const title='Research Evidence Graph | Md. Razu Ahmed';
const desc='Browse documented links from four research projects to their methods, articles, dataset and code deposit, plus verified byline evidence for published works.';
const hash=createHash('sha256').update(read('research-catalogue.css')).digest('hex').slice(0,12);
const nodeLink=id=>{const n=nodes.get(id);return `<a href="${esc(n.url)}">${esc(n.label)}</a>`;};
const ownerScript=read('resources.html').match(/src="(owner-emphasis\.js\?v=[a-z0-9-]+)"/i)?.[1];
assert(ownerScript);
const htmlRow=r=>`<li data-edge-type="${r.type}">${nodeLink(r.from)} <strong>${esc(types[r.type].toLowerCase())}</strong> ${nodeLink(r.to)}${r.bylinePosition?` (byline position ${r.bylinePosition})`:''}. <span class="record-meta">Evidence: ${r.evidence.map(e=>`<a href="${esc(e.url)}">${esc(e.basis)}</a>`).join(' · ')}</span></li>`;
got[page]=`<!doctype html>
<!-- Generated by scripts/phase20-4-evidence-graph.cjs. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${site}${page}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${site}${page}">
<link rel="icon" href="favicon.svg">
<link rel="stylesheet" href="research-catalogue.css?v=${hash}">
<script src="${esc(ownerScript)}" defer></script>
<link rel="stylesheet" href="research-skip.css?v=${createHash('sha256').update(read('research-skip.css')).digest('hex').slice(0,12)}">
</head>
<body>
<a class="research-skip" href="#research-main">Skip to research content</a>
<header><nav aria-label="Portfolio"><a href="research-relationships.html">Research Relationships</a> · <a href="research-catalogue.html">Research Data Hub</a></nav></header>
<main id="research-main" tabindex="-1">
<p class="eyebrow">Four public cases</p>
<h1>Research Evidence Graph</h1>
<p class="lead">Trace a project to its method and published work. Every connection links to the evidence supporting it.</p>
<p class="notice">${edges.length} documented relationships across ${nodes.size} entries. These links do not infer collaborations, individual tasks, or software authorship.</p>
<nav class="links" aria-label="Cases and bylines">${cases.map(c=>`<a href="#graph-${c.id}">${esc(c.label)}</a>`).join('')}<a href="#graph-bylines">Contributor evidence</a></nav>
<section class="cards" aria-label="Project evidence">
${cases.map(c=>`<article id="graph-${c.id}"><h2>${esc(c.label)}</h2><ul>${c.listed.map(htmlRow).join('\n')}</ul></article>`).join('\n')}
<article id="graph-bylines"><h2>Contributor evidence</h2><p>These positions come from the public bylines. They do not identify the person who performed each task.</p><ul>${edges.filter(r=>r.type==='creditsContributor').map(htmlRow).join('\n')}</ul></article>
</section>
<p><a href="${download}" download>Download the evidence graph (.json)</a></p>
</main>
<footer><a href="research-relationships.html">Read the case summaries</a> · <a href="privacy.html">Privacy</a></footer>
</body>
</html>
`;
const mode=process.argv[2];
assert(['--write','--check'].includes(mode));
for(const [f,bytes] of Object.entries(got)){
 if(mode==='--write')fs.writeFileSync(path.join(root,f),bytes);
 else assert.equal(read(f),bytes,f+' must be generated from its evidence');
}
console.log(`Phase 20.4: ${nodes.size} public entries and ${edges.length} exact relationships with linked evidence.`);
