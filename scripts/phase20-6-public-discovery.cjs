'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {createHash}=require('node:crypto'), {discover}=require('../research-discovery.js');
const root=path.join(__dirname,'..'), read=f=>fs.readFileSync(path.join(root,f),'utf8');
const json=f=>JSON.parse(read(f)), site='https://beingrazuahmed.github.io/';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={'publisher-article':'Article','dataset-record':'Dataset','software-record':'Code deposit','portfolio-page':'Research overview'};
const catalogue=json('documents/data-hub-v1.json').records;
const graph=json('documents/research-evidence-graph-v1.json');
const active=json('docs/phase17-11-ask-source-policy.json');
assert(Object.values(active.active_capabilities).every(x=>x===false));
const groups={
 'mra:bmc-dengue-article':['forecasting','paper'],
 'mra:cafeteria-dataset-v2':['cafeteria','dataset'],
 'mra:cafeteria-public-article':['cafeteria','paper'],
 'mra:dengue-code-deposit':['forecasting','software'],
 'mra:portfolio-research':['overview'],
};
const concepts=[
 {id:'cafeteria',facet:'subject',label:'cafeteria food images',aliases:['cafeteria','food images','meal platter','bounding box','polygon','annotated meals','annotation','computer vision','খাবারের ছবি','খাবারের ডেটাসেট','ক্যাফেটেরিয়া','khabarer chobi','khabarer dataset']},
 {id:'forecasting',facet:'subject',label:'hospital admissions forecasting',aliases:['dengue','forecasting','hospital admissions','one week ahead','time series','ডেঙ্গু','ভর্তি পূর্বাভাস','হাসপাতালে ভর্তি','ডেঙ্গু পূর্বাভাস','dengu purbabhas','dengue prediction']},
 {id:'overview',facet:'subject',label:'portfolio research overview',aliases:['portfolio','research overview','research statement','গবেষণার পরিচিতি','gobeshonar porichiti']},
 {id:'paper',facet:'type',label:'article',aliases:['paper','article','journal article','গবেষণাপত্র']},
 {id:'dataset',facet:'type',label:'dataset',aliases:['dataset','data set','ডেটাসেট','ডেটাসেটটি']},
 {id:'software',facet:'type',label:'code deposit',aliases:['code','software','code deposit','zenodo','কোড','analysis code']},
];
const cleanUrl=(url,hosts)=>{
  const u=new URL(url);
  assert(u.protocol==='https:'&&hosts.includes(u.hostname)&&!u.username&&!u.password&&u.port==='',url);
  return u.href;
};
const related=new Map();
for(const edge of graph.edges.filter(e=>['hasDataCompanion','hasCodeCompanion'].includes(e.type))){
  const id=n=>graph.nodes.find(r=>r.id===n)?.canonical;
  const doi=n=>id(n)?.replace(/^https:\/\/doi\.org\//,'');
  const left=catalogue.find(r=>r.identifiers.doi===doi(edge.from));
  const right=catalogue.find(r=>r.identifiers.doi===doi(edge.to));
  assert(left&&right&&left.id!==right.id&&edge.evidence.length);
  assert(!related.has(left.id)&&!related.has(right.id));
  const source=cleanUrl(edge.evidence[0].url,['beingrazuahmed.github.io']);
  assert(source.startsWith(site+'research-relationships.html#case-'));
  related.set(left.id,{id:right.id,evidence:source});
  related.set(right.id,{id:left.id,evidence:source});
}
assert.equal(related.size,4);
assert.deepEqual(catalogue.map(r=>r.id).sort(),Object.keys(groups).sort());
assert.deepEqual(catalogue.map(r=>r.lineage.sourceId).sort(),active.records.map(r=>r.id).sort());
const rows=catalogue.map(r=>{
  const approval=active.records.find(a=>a.id===r.lineage.sourceId);
  assert(r.visibility==='public'&&r.rights.allowedUse==='reference_metadata');
  assert(approval.visibility==='public'&&approval.allowed_use==='reference_metadata');
  assert.equal(approval.url,r.lineage.sourceUrl);
  assert(Object.hasOwn(labels,r.kind));
  assert(groups[r.id].every(x=>concepts.some(c=>c.id===x)));
  return {id:r.id,title:r.title,kind:r.kind,doi:r.identifiers.doi,
    version:r.identifiers.version,concepts:groups[r.id],
    catalogueUrl:site+'research-catalogue.html#'+r.id,
    sourceUrl:cleanUrl(r.lineage.sourceUrl,['beingrazuahmed.github.io','link.springer.com','data.mendeley.com','pmc.ncbi.nlm.nih.gov','doi.org']),
    related:related.get(r.id)??null};
});
const data={schemaVersion:1,scope:'Approved public reference metadata only',concepts,records:rows};
const results=q=>discover(q,data).map(r=>r.id);
assert.deepEqual(results('খাবারের ছবি'),['mra:cafeteria-dataset-v2','mra:cafeteria-public-article']);
assert.deepEqual(results('khabarer chobi dataset'),['mra:cafeteria-dataset-v2']);
assert.deepEqual(results('hospital admissions paper'),['mra:bmc-dengue-article']);
assert.deepEqual(results('ডেঙ্গু কোড'),['mra:dengue-code-deposit']);
assert.deepEqual(results('cafeteria code'),[]);
assert.deepEqual(results('not-a-topic'),[]);
assert.deepEqual(results('https://doi.org/10.17632/fn6yhzjz83.2'),['mra:cafeteria-dataset-v2']);
assert.deepEqual(results('10.9999/unlisted'),[]);
assert.deepEqual(results('gobeshonar porichiti'),['mra:portfolio-research']);
assert.equal(results('').length,5);
const asset=f=>escape(f+'?v='+createHash('sha256').update(read(f)).digest('hex').slice(0,12));
const owner=read('resources.html').match(/src="(owner-emphasis\.js\?v=[a-z0-9-]+)"/i)?.[1];
assert(owner);
const filename='research-discovery.html';
const download='documents/research-discovery-v1.json';
const title='Public Research Finder | Md. Razu Ahmed';
const description='Find the portfolio’s approved public research references by topic or DOI and see the evidence for related records.';
function versionLabel(id,label){
  const row=rows.find(r=>r.id===id);
  assert(row?.version,'Version missing for a reviewed release: '+id);
  return label+' v'+row.version;
}
const shortLabels={
 'mra:bmc-dengue-article':'Forecasting article',
 'mra:cafeteria-dataset-v2':versionLabel('mra:cafeteria-dataset-v2','Cafeteria dataset'),
 'mra:cafeteria-public-article':'Data in Brief article',
 'mra:dengue-code-deposit':versionLabel('mra:dengue-code-deposit','Forecasting code')
};
const card=r=>`<article data-discovery-id="${r.id}">
  <p class="record-meta">${labels[r.kind]}${r.version?' · Version '+escape(r.version):''}</p>
  <h2>${escape(r.title)}</h2>
  <p class="record-meta" data-match-reason hidden></p>
  <p class="links"><a href="${escape(r.sourceUrl)}">Open source record</a><a href="${escape(r.catalogueUrl)}">See reuse terms</a></p>
${r.related?`<p>Related record: <a href="${escape(rows.find(o=>o.id===r.related.id).catalogueUrl)}">${escape(shortLabels[r.related.id])}</a> · <a href="${escape(r.related.evidence)}">Why related?</a></p>`:''}
</article>`;
const html=`<!doctype html>
<!-- Generated from approved public reference metadata only. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${site}${filename}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${site}${filename}">
<link rel="icon" href="favicon.svg">
<link rel="stylesheet" href="${asset('research-catalogue.css')}">
<script src="${asset('research-discovery.js')}" defer></script>
<script src="${escape(owner)}" defer></script>
<link rel="stylesheet" href="${asset('research-skip.css')}">
</head>
<body>
<a class="research-skip" href="#research-main">Skip to research content</a>
<header><nav aria-label="Portfolio"><a href="research-catalogue.html">Research Data Hub</a> · <a href="research-evidence-graph.html">Research Evidence Graph</a></nav></header>
<main id="research-main" tabindex="-1">
<p class="eyebrow">Five reviewed public references</p>
<h1>Public Research Finder</h1>
<p class="lead">Find an article, dataset or code deposit by topic or exact DOI. Search uses selected English, Bangla and Banglish terms in this browser. It does not generate answers or search the full portfolio.</p>
<form id="discovery-form" role="search" aria-label="Find approved research references" hidden>
<div class="controls"><div><label for="discovery-query">Topic or DOI</label>
<input id="discovery-query" type="search" maxlength="120" autocomplete="off"></div>
<button type="submit">Find records</button><button type="reset">Clear</button></div>
<p class="links"><button type="button" data-example="cafeteria dataset">Cafeteria dataset</button><button type="button" data-example="hospital admissions paper">Forecasting article</button><button type="button" data-example="research overview">Research overview</button></p>
<p class="links"><button type="button" data-example="খাবারের ছবি" lang="bn">খাবারের ছবি</button><button type="button" data-example="হাসপাতালে ভর্তি" lang="bn">হাসপাতালে ভর্তি</button><button type="button" data-example="khabarer chobi dataset">khabarer chobi dataset</button></p>
</form>
<noscript><p>Search needs JavaScript. All five approved references and their links are below.</p></noscript>
<p id="discovery-status" role="status">5 approved public records.</p>
<p id="discovery-empty" class="notice" hidden>No match in these five records. Try a different topic or browse the <a href="research-evidence-graph.html">wider research evidence graph</a>.</p>
<section class="cards" aria-label="Public research results">
${rows.map(card).join('\n')}
</section>
<p><a href="${download}" download>Download finder metadata (.json)</a></p>
</main>
<footer><a href="research-evidence-graph.html">Explore more public research</a> · <a href="privacy.html">Privacy</a></footer>
<script type="application/json" id="discovery-data">${JSON.stringify(data).replaceAll('<','\\u003c')}</script>
</body>
</html>
`;
const mode=process.argv[2];
assert(['--write','--check'].includes(mode));
for(const [file,contents] of [[filename,html],[download,JSON.stringify(data,null,2)+'\n']]){
 if(mode==='--write')fs.writeFileSync(path.join(root,file),contents);
 else assert.equal(read(file),contents,file+' drift');
}
console.log('Phase 20.6: five approved records, two evidence-backed companion pairs and ten exact discovery fixtures.');
