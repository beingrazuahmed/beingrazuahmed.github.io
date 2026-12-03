'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,label)=>'<a href="'+esc(url)+'">'+esc(label)+'</a>';
const asset=file=>file+'?v='+createHash('sha256').update(read(file)).digest('hex').slice(0,12);
const site='https://beingrazuahmed.github.io/';
const route='research-case-studies.html';
const index=JSON.parse(read('documents/reproducibility-index-v1.json'));
const pubs=read('publications.html');
const graph=JSON.parse(read('documents/scholarly-metadata-v1.jsonld'))['@graph'];
const cases=[
  {id:'ckd',label:'Kidney-disease prediction',field:'Statistical learning',source:'Methods & limitations',
   question:'How can several models be combined to predict chronic kidney disease from a benchmark dataset?',
   result:'The study compared prediction approaches using the UCI benchmark and ran a separate simulation. Stacking uses predictions from several models as inputs to a final model.',
   limit:'The public methods notes identify a leakage risk within the stacking folds because scaling and oversampling were done before those folds were split. The simulation is not external clinical validation, and the findings do not establish causes.',
   steps:['UCI benchmark and separate simulated data','Fit and compare individual prediction models','Combine model predictions with a final model','Interpret internal results alongside validation limits'],
   caption:'How stacking combines predictions. This overview is not a recommendation to repeat the original preprocessing order.'},
  {id:'dengue',label:'Dengue admissions forecasting',field:'Public-health forecasting',source:'Zenodo analysis code',
   question:'Does aggregating district forecasts improve one-week-ahead predictions of national admissions?',
   result:'The district-informed model had the lowest observed national error among the four approaches shown. The statistical comparisons did not establish that it was better than the alternatives.',
   limit:'The models were not fitted on 2025 data, but model specifications were revised after initial 2025 results were known. An untouched prospective evaluation across multiple seasons is still needed before routine use.',
   chart:'forecast'},
  {id:'fastica',label:'Separating mixed speech',field:'Signal processing',source:'Reproducibility guide',
   question:'Can independent component analysis recover individual speech signals from a controlled mixture?',
   result:'FastICA achieved better separation than the tested PCA and mono NMF baselines under the study’s controlled mixing conditions.',
   limit:'The study used three original recordings and linear, instantaneous mixtures. It does not establish performance in reverberant rooms. The public substitute-audio example does not recreate the paper’s measurements.',
   steps:['Prepare and align the speech recordings','Create controlled linear mixtures','Compare FastICA with PCA and mono NMF','Match estimates to reference signals before scoring'],
   caption:'How the audio comparison was set up. Signal ordering and gain were accounted for before scoring.'},
  {id:'cafeteria',label:'Documenting a cafeteria image dataset',field:'Computer-vision data',source:'Mendeley Data V2',
   question:'How can images of Bangladeshi meals be documented for researchers who need both object locations and outlines?',
   result:'The release includes bounding boxes and visible-region polygons for 16 food classes. Only the training split was augmented; validation and test each kept their original 108 images.',
   limit:'The data come from one university cafeteria. These counts describe the published image release, not model accuracy or the split used in a later experiment.',
   chart:'images'}
];
const [csvHead,...csv]=read('scientific-figures/dengue-wmape.csv').trim().split(/\r?\n/);
assert.equal(csvHead,'model,wmape_percent,scope,evaluation_year,doi');
const forecast=csv.map(line=>{
  const [model,value,scope,year,doi]=line.split(',');
  assert(model&&scope==='national'&&year==='2025'&&doi==='10.1186/s12889-026-30204-3');
  assert(/^\d+\.\d{2}$/.test(value)&&+value>0&&+value<=20);
  return [model,value];
});
assert.deepEqual(forecast.map(row=>row[1]),['12.10','14.85','15.65','18.67']);
const images=[['Training',504,1512],['Validation',108,108],['Test',108,108]];
assert.deepEqual(images.reduce(([a,b],[,x,y])=>[a+x,b+y],[0,0]),[720,1728]);
const steps=(items,caption)=>`<figure class="case-figure">
<figcaption>${esc(caption)}</figcaption>
<ol class="case-steps">${items.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol>
</figure>`;
const meter=(value,max)=>'<meter aria-hidden="true" min="0" max="'+max+'" value="'+value+'"></meter>';
const chart={
 forecast:`<figure class="case-figure"><figcaption>National forecast error across 52 weeks in 2025. Lower is better. The bars show point estimates, not uncertainty intervals.</figcaption>
<table class="case-table"><caption>Weighted mean absolute percentage error (wMAPE)</caption>
<thead><tr><th scope="col">Model</th><th scope="col">wMAPE</th></tr></thead>
<tbody>${forecast.map(([model,v])=>'<tr><th scope="row">'+esc(model)+'</th><td><span>'+v+'%</span>'+meter(v,20)+'</td></tr>').join('')}</tbody></table>
<p class="chart-note">Bars run from 0% to 20%. ${link('scientific-figures/dengue-wmape.csv','Download the values as CSV')}.</p></figure>`,
 images:`<figure class="case-figure"><figcaption>Only the training split grew after augmentation. These are image counts, not counts of labelled objects.</figcaption>
<table class="case-table"><caption>Image counts in the version 2 release</caption>
<thead><tr><th scope="col">Split</th><th scope="col">Original</th><th scope="col">Released</th></tr></thead>
<tbody>${images.map(([split,original,released])=>'<tr><th scope="row">'+esc(split)+'</th><td>'+original+'</td><td>'+released+meter(released,1600)+'</td></tr>').join('')}</tbody></table>
<p class="chart-note">Bars show released counts on a 0 to 1,600 image scale.</p></figure>`
};
const statements=cases.map(c=>{
  const row=index.cases.find(r=>r.id===c.id);
  assert(row,c.id);
  assert(pubs.includes('id="'+row.output.split('#')[1]+'"'));
  assert(graph.some(n=>n['@id']===row.outputDoi&&n.mainEntityOfPage===site+row.output));
  const source=row.links.find(r=>r.label===c.source);
  assert(source&&new URL(source.url).protocol==='https:');
  const article=c.id==='cafeteria'?row.links.find(r=>r.label==='Data article')?.url:row.outputDoi;
  assert(graph.some(n=>n['@id']===article&&n['@type']==='ScholarlyArticle'));
  return {...c,source,article,output:row.output};
});
const title='Research Case Studies | Md. Razu Ahmed';
const desc='Four evidence-linked case studies in applied statistics, forecasting, signal processing and computer vision, with readable figures and study limitations.';
const html=`<!doctype html>
<!-- Generated by scripts/phase21-6-cases.cjs. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${site+route}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${site+route}">
<link rel="icon" href="favicon.svg">
<link rel="stylesheet" href="${asset('research-catalogue.css')}">
<link rel="stylesheet" href="${asset('research-skip.css')}">
<link rel="stylesheet" href="${asset('research-case-studies.css')}">
<script src="owner-emphasis.js?v=20261105-owner-citations1" defer></script>
</head>
<body>
<a class="research-skip" href="#case-main">Skip to case studies</a>
<header><nav aria-label="Portfolio"><a href="index.html">Home</a> · <a href="research-focus.html">Research Specializations</a> · <a href="research-methods.html">Methods and Evidence</a></nav></header>
<main id="case-main" tabindex="-1">
<section class="case-intro" aria-labelledby="case-title">
<p class="eyebrow">Md. Razu Ahmed · Selected research</p>
<h1 id="case-title">Research case studies</h1>
<p class="lead">Four projects, four different problems. See the question each team investigated, what the evidence showed, and what it does not establish.</p>
<nav class="case-nav" aria-label="Jump to a case study">${statements.map(c=>link('#'+c.id,({ckd:'Prediction',dengue:'Forecasting',fastica:'Audio',cafeteria:'Images'})[c.id])).join('')}</nav>
</section>
${statements.map((c,i)=>`<article class="research-case" id="${c.id}" aria-labelledby="${c.id}-title">
<p class="eyebrow">Case 0${i+1} · ${esc(c.field)}</p>
<h2 id="${c.id}-title">${esc(c.label)}</h2>
<div class="case-layout">
<div>
<p class="case-question">${esc(c.question)}</p>
<p><strong>What the study showed:</strong> ${esc(c.result)}</p>
<p><strong>What it cannot tell us:</strong> ${esc(c.limit)}</p>
</div>
${c.chart?chart[c.chart]:steps(c.steps,c.caption)}
</div>
<p class="links">${link(c.article,'Read the '+(c.id==='cafeteria'?'data article':'published study'))}${link(c.source.url,c.source.label)}${link(c.output,c.id==='cafeteria'?'Portfolio dataset record':'Portfolio publication record')}</p>
</article>`).join('\n')}
</main>
<footer><a href="contact.html">Contact</a> · <a href="privacy.html">Privacy</a></footer>
</body>
</html>
`;
assert(read('sitemap.xml').includes('<loc>'+site+route+'</loc>'));
assert(read('research-methods.html').includes('href="'+route+'"'));
assert.equal(process.argv.length,3);
if(process.argv[2]==='--write') fs.writeFileSync(path.join(root,route),html);
else {assert.equal(process.argv[2],'--check');assert.equal(read(route),html);}
console.log('Phase 21.6: four cited case studies, two semantic process diagrams and two captioned tables with labelled bars.');
