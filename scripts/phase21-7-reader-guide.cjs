'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,label)=>'<a href="'+esc(url)+'">'+esc(label)+'</a>';
const asset=f=>f+'?v='+createHash('sha256').update(read(f)).digest('hex').slice(0,12);
const site='https://beingrazuahmed.github.io/';
const routes={en:'portfolio-guide.html',bn:'portfolio-guide-bn.html'};
const destinations=[
  'research-case-studies.html','research-methods.html','publications.html',
  'open-reproducibility.html','cv.html#academic-application-centre','opportunity-review.html',
  'contact.html','terms.html#academic-corrections','terms.html#security-reporting',
  'publications.html#published-articles','publications.html#published-dataset'
];
for(const dest of destinations){
  const [file,id]=dest.split('#');const data=read(file);
  if(id)assert(data.includes('id="'+id+'"'),dest);
}
assert(read('terms.html').includes('href="mailto:razuahmed038@gmail.com?subject=Portfolio%20correction"'));
assert(read('terms.html').includes('href="mailto:razuahmed038@gmail.com?subject=Private%20portfolio%20security%20report"'));
assert(read('research-focus.html').includes('href="'+routes.en+'"'));
assert(read('contact.html').includes('href="'+routes.en+'"'));
assert(read('contact.html').includes('href="terms.html#academic-corrections"'));
for(const route of Object.values(routes)) assert(read('sitemap.xml').includes('<loc>'+site+route+'</loc>'));
const copy={
en:{
  title:'Portfolio Reader Guide | Md. Razu Ahmed', h1:'Find your way around the portfolio',
  desc:'Start here to find research, publications, application documents and the correction process in Md. Razu Ahmed’s academic portfolio.',
  intro:'Start with what you need: a quick overview of the research, a source to cite, application documents, or a way to get in touch.',
  note:'This guide is available in English and Bangla. Most linked research pages and application documents are in English.',
  skip:'Skip to the reader guide',nav:'Portfolio',languageNav:'Guide language',home:'Home',focus:'Research Specializations',eyebrow:'Md. Razu Ahmed · Reader guide',
  pathsTitle:'Choose where to start',
  cards:[
    ['Understand the research','Start with four short case studies. The methods guide shows which public materials you can check.',[['research-case-studies.html','Read the case studies'],['research-methods.html','See the methods and evidence']]],
    ['Cite a paper or reuse a dataset','Use the publisher or repository record for the current citation, exact version and reuse terms.',[['publications.html','Find publications and datasets'],['open-reproducibility.html','Check available data and code']]],
    ['Review academic documents','Find the dated academic CV, résumé and application checklist. The opportunity checker helps you review requirements before applying.',[['cv.html#academic-application-centre','Open the Application Centre'],['opportunity-review.html','Review an opportunity']]],
    ['Contact or collaborate','Use Academic Contact for research enquiries. For an error on this site, use the correction steps below.',[['contact.html','Go to Academic Contact'],['#corrections','See the correction steps']]]
  ],
  glossaryTitle:'Labels you’ll see on research pages',
  glossary:[['Published article','An article with a publisher record. The online publication date can differ from the issue date.'],['Forthcoming article','An accepted article that is listed separately from published articles. Check the publisher for the latest status.'],['Dataset or code release','A separate record for data or software. A public code release does not necessarily include the study inputs.'],['DOI and ORCID iD','A DOI identifies a work or release. An ORCID iD identifies a researcher.']],
  correctTitle:'Flag a correction or access problem',
  correctIntro:'For a wrong name, authorship credit, publication status, broken link or accessibility problem, use the portfolio’s correction email. The link opens your email app; the site does not submit the report for you.',
  steps:['Copy the public page URL and name the section where you found the issue.','Describe what is wrong and what you expected. A public source link helps if you have one.','Leave out private records, passwords and unpublished material. Send the note through the correction link.'],
  correctionLink:'Open the portfolio correction instructions',securityLink:'Use the separate security or privacy reporting route',privacy:'Privacy',
  outside:'The portfolio can fix its own pages. If the error is in the paper or repository record, report it to that publisher or repository too.'
},
bn:{
  title:'পোর্টফোলিও পাঠক-নির্দেশিকা | মো. রাজু আহমেদ',h1:'পোর্টফোলিওতে যা খুঁজছেন, সেখান থেকেই শুরু করুন',
  desc:'মো. রাজু আহমেদের গবেষণা, প্রকাশনা, আবেদনপত্রের নথি ও ভুল জানানোর পদ্ধতি খুঁজে পাওয়ার বাংলা নির্দেশিকা।',
  intro:'গবেষণার সারসংক্ষেপ, উদ্ধৃতির উৎস, আবেদনের নথি বা যোগাযোগের ঠিকানা খুঁজছেন? নিচে প্রয়োজন অনুযায়ী লিংক বেছে নিন।',
  note:'এই নির্দেশিকাটি বাংলা ও ইংরেজিতে পাওয়া যায়। লিংকে দেওয়া গবেষণার অধিকাংশ পাতা ও আবেদনের নথি ইংরেজিতে।',
  skip:'সরাসরি নির্দেশিকায় যান',nav:'পোর্টফোলিও',languageNav:'নির্দেশিকার ভাষা',home:'প্রথম পাতা',focus:'গবেষণার ক্ষেত্র',eyebrow:'মো. রাজু আহমেদ · পাঠক-নির্দেশিকা',
  pathsTitle:'কোথা থেকে শুরু করবেন',
  cards:[
    ['গবেষণাটি বুঝতে','চারটি সংক্ষিপ্ত কেস স্টাডি দিয়ে শুরু করুন। গবেষণাপদ্ধতির পাতায় যাচাই করার মতো উন্মুক্ত উপকরণ পাবেন।',[['research-case-studies.html','কেস স্টাডি পড়ুন'],['research-methods.html','গবেষণাপদ্ধতি ও প্রমাণ দেখুন']]],
    ['প্রবন্ধ উদ্ধৃত করতে বা ডেটাসেট ব্যবহার করতে','সঠিক উদ্ধৃতি, সংস্করণ ও পুনর্ব্যবহারের শর্তের জন্য প্রকাশক বা রিপোজিটরির মূল রেকর্ড দেখুন।',[['publications.html','প্রকাশনা ও ডেটাসেট খুঁজুন'],['open-reproducibility.html','উন্মুক্ত ডেটা ও কোড দেখুন']]],
    ['আবেদনের নথি দেখতে','তারিখসহ একাডেমিক সিভি, রেজুমে ও আবেদনের চেকলিস্ট পাবেন। আবেদন করার আগে সুযোগটির শর্তগুলোও মিলিয়ে দেখতে পারেন।',[['cv.html#academic-application-centre','আবেদন কেন্দ্র খুলুন'],['opportunity-review.html','সুযোগের শর্ত যাচাই করুন']]],
    ['যোগাযোগ বা যৌথ গবেষণার জন্য','গবেষণাসংক্রান্ত প্রশ্নের জন্য যোগাযোগের পাতায় যান। পোর্টফোলিওতে ভুল পেলে নিচের ধাপগুলো অনুসরণ করুন।',[['contact.html','যোগাযোগের পাতায় যান'],['#corrections','ভুল জানানোর ধাপ দেখুন']]]
  ],
  glossaryTitle:'গবেষণার পাতায় ব্যবহৃত কয়েকটি শব্দ',
  glossary:[['প্রকাশিত প্রবন্ধ','প্রকাশকের রেকর্ডে প্রকাশিত প্রবন্ধ। অনলাইনে প্রকাশের তারিখ ও জার্নালের সংখ্যায় প্রকাশের তারিখ আলাদা হতে পারে।'],['প্রকাশের অপেক্ষায়','গৃহীত প্রবন্ধ, যা প্রকাশিত প্রবন্ধের তালিকা থেকে আলাদা। সর্বশেষ অবস্থা জানতে প্রকাশকের রেকর্ড দেখুন।'],['ডেটাসেট বা কোডের সংস্করণ','ডেটা বা সফটওয়্যারের আলাদা রেকর্ড। কোড উন্মুক্ত থাকলেও গবেষণার মূল উপাত্ত সব সময় উন্মুক্ত থাকে না।'],['DOI ও ORCID iD','DOI কোনো গবেষণাকর্ম বা প্রকাশিত সংস্করণকে শনাক্ত করে। ORCID iD একজন গবেষককে শনাক্ত করে।']],
  correctTitle:'ভুল বা পাতা ব্যবহারের সমস্যা জানান',
  correctIntro:'নাম, লেখকের তথ্য, প্রকাশনার অবস্থা, কাজ না করা লিংক বা পাতা ব্যবহারের সমস্যা জানাতে সংশোধনের ইমেইল লিংক ব্যবহার করুন। লিংকটি আপনার ইমেইল অ্যাপ খুলবে; পোর্টফোলিও নিজে কোনো বার্তা পাঠাবে না।',
  steps:['পাবলিক পাতার ঠিকানা কপি করুন এবং কোন অংশে সমস্যা দেখেছেন তা লিখুন।','কী ভুল এবং কী হওয়া উচিত তা লিখুন। উন্মুক্ত উৎসের লিংক থাকলে দিন।','ব্যক্তিগত নথি, পাসওয়ার্ড বা অপ্রকাশিত উপকরণ দেবেন না। সংশোধনের ইমেইল লিংক দিয়ে বার্তাটি পাঠান।'],
  correctionLink:'পোর্টফোলিওতে ভুল জানানোর নির্দেশনা খুলুন',securityLink:'নিরাপত্তা বা গোপনীয়তার সমস্যা আলাদা পথে জানান',privacy:'গোপনীয়তা',
  outside:'পোর্টফোলিওতে থাকা ভুল এখান থেকে সংশোধন করা যায়। মূল প্রবন্ধ বা রিপোজিটরির রেকর্ডে ভুল থাকলে সংশ্লিষ্ট প্রকাশক বা রিপোজিটরিকেও জানান।'
}};
for(const [lang,t] of Object.entries(copy)){
  const route=routes[lang];
  const html=`<!doctype html>
<!-- Generated by scripts/phase21-7-reader-guide.cjs. -->
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="${site+route}">
<link rel="alternate" hreflang="en" href="${site+routes.en}">
<link rel="alternate" hreflang="bn" href="${site+routes.bn}">
<link rel="alternate" hreflang="x-default" href="${site+routes.en}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:url" content="${site+route}">
<link rel="icon" href="favicon.svg">
<link rel="stylesheet" href="${asset('research-catalogue.css')}">
<link rel="stylesheet" href="${asset('research-skip.css')}">
<link rel="stylesheet" href="${asset('portfolio-guide.css')}">
<script src="owner-emphasis.js?v=20261105-owner-citations1" defer></script>
</head>
<body>
<a class="research-skip" href="#guide-main">${esc(t.skip)}</a>
<header class="guide-header">
<nav aria-label="${esc(t.nav)}">${link('index.html',t.home)} · ${link('research-focus.html',t.focus)}</nav>
<nav class="guide-languages" aria-label="${esc(t.languageNav)}"><a href="${routes.en}" lang="en" hreflang="en"${lang==='en'?' aria-current="page"':''}>English</a><a href="${routes.bn}" lang="bn" hreflang="bn"${lang==='bn'?' aria-current="page"':''}>বাংলা</a></nav>
</header>
<main id="guide-main" tabindex="-1">
<section class="guide-panel" aria-labelledby="guide-title">
<p class="eyebrow">${esc(t.eyebrow)}</p>
<h1 id="guide-title">${esc(t.h1)}</h1>
<p class="lead">${esc(t.intro)}</p><p class="guide-note">${esc(t.note)}</p>
</section>
<section class="guide-routes" aria-labelledby="guide-paths">
<h2 id="guide-paths">${esc(t.pathsTitle)}</h2>
<div class="cards">
${t.cards.map(([title,description,links],i)=>`<article aria-labelledby="guide-choice-${i+1}"><h3 id="guide-choice-${i+1}">${esc(title)}</h3>
<p>${esc(description)}</p><ul>${links.map(([url,label])=>'<li>'+link(url,label)+'</li>').join('')}</ul></article>`).join('\n')}
</div></section>
<section class="guide-panel" aria-labelledby="guide-glossary">
<h2 id="guide-glossary">${esc(t.glossaryTitle)}</h2>
<dl class="guide-glossary">${t.glossary.map(([term,meaning])=>'<div><dt>'+esc(term)+'</dt><dd>'+esc(meaning)+'</dd></div>').join('')}</dl>
</section>
<section id="corrections" class="guide-panel" aria-labelledby="guide-corrections">
<h2 id="guide-corrections">${esc(t.correctTitle)}</h2>
<p>${esc(t.correctIntro)}</p>
<ol>${t.steps.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol>
<p>${esc(t.outside)}</p>
<p class="links">${link('terms.html#academic-corrections',t.correctionLink)}${link('terms.html#security-reporting',t.securityLink)}</p>
</section>
</main>
<footer>${link('privacy.html',t.privacy)}</footer>
</body>
</html>
`;
  assert(!/<(?:form|input|textarea|iframe)\b/.test(html));
  if(process.argv[2]==='--write') fs.writeFileSync(path.join(root,route),html);
  else {assert.equal(process.argv[2],'--check');assert.equal(read(route),html);}
}
console.log('Phase 21.7: English and Bangla guide parity, live-ready destinations and existing correction channels without data collection.');
