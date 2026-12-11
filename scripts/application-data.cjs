#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),c={window:{}};
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','research-intelligence.js'])vm.runInNewContext(fs.readFileSync(path.join(root,f),'utf8'),c,{filename:f});
const D=c.window.MRA_V2,S=c.window.MRA_INTELLIGENCE.snapshot(),date=D.lastUpdated,origin='https://beingrazuahmed.github.io/';
const arr=x=>Array.isArray(x)?x:[],join=(...x)=>x.flat(Infinity).filter(Boolean).join(' · '),section=(heading,items)=>({heading,items:items.filter(Boolean).map(x=>typeof x==='string'?{text:x}:x)}),item=(title,text)=>({title,text}),url=x=>x&&(/^https:\/\//.test(x)?x:origin+x);
const published=arr(D.outputs).filter(x=>x.bucket==='published'&&x.outputKind!=='dataset'&&x.type!=='Dataset'),accepted=arr(D.outputs).filter(x=>x.bucket==='accepted'),datasets=arr(D.datasets);
const bio='Md. Razu Ahmed is a statistician, data scientist and interdisciplinary researcher affiliated with the Deep Statistical Learning and Research (DSLR) Lab, Pabna University of Science and Technology (PUST), Bangladesh. His research integrates statistical modelling, machine learning, explainable AI, public-health analytics and biomedical data science, with an emphasis on transparent evaluation and reproducibility.';
const record=S.published+' published journal articles; '+S.accepted+' accepted/forthcoming article; '+S.datasets+' public research dataset; '+(S.contributions+S.acceptedConferenceAbstracts)+' conference contributions ('+S.presentations+' personally delivered presentations; '+S.completedCoauthoredConferencePresentations+' completed co-authored oral contributions; '+(S.acceptedConferenceAbstracts-S.completedCoauthoredConferencePresentations)+' accepted awaiting delivery); '+S.reviews+' completed invited peer reviews across '+S.journals+' journals; '+S.certificates+' documented certificates.';
const edu=section('Education',arr(D.education).map(x=>item(x.degree,join(x.institution,x.year,x.detail,x.project?'Research project: '+x.project:''))));
const exp=section('Research experience',arr(D.experience).map(x=>item(join(x.title||x.role,x.organization||x.institution),join(x.period,x.description,arr(x.appointments).map(a=>a.title+' ('+join(a.startLabel||a.startDate,a.endLabel||a.endDate||'Present')+')')))));
const skills=section('Research expertise & technical skills',[
'Statistical modelling: regression, multivariate analysis, hypothesis testing, sampling, survey analysis, time-series forecasting and missing-data methods.',
'Machine learning: ensemble and stacking models, XGBoost, feature selection, cross-validation, calibration, bootstrapping and SHAP.',
'Applied AI: deep learning, medical imaging, computer vision, feature fusion, NLP and signal processing.',
'Computing: Python, R, Jupyter, Git/GitHub, pandas, NumPy, scikit-learn, SciPy, Statsmodels, TensorFlow/Keras, SPSS and Minitab.'
]);
const pubs=section('Published journal articles',published.map(x=>x.citationAPA));
const acc=section('Accepted / forthcoming (not yet published)',accepted.map(x=>item(x.title,join(x.venue,x.status,x.role))));
const ds=section('Published research dataset',datasets.map(x=>join(x.citationAPA,x.license)));
const conf=section('Conference contributions',arr(D.conferences).flatMap(e=>arr(e.papers).map(p=>item(p.title,join(e.event||e.title,e.date,p.role,p.presentedBy==='Md. Razu Ahmed'?'Presented by Md. Razu Ahmed':'Co-authored contribution',p.citationIEEE)))));
const service=section('Scholarly service',arr(D.service).map(x=>item(x.journal,join(x.publisher,x.reviews+' completed invited reviews',x.scope,url(x.evidenceHref)))));
const leaders=section('Leadership and innovation',arr(D.leadership).map(x=>item(join(x.role,x.organization),join(x.period,x.description,url(x.href)))));
const awards=section('Selected recognition',arr(D.awards).filter(x=>/Journal of Statistical Research|Certificate of Excellence/i.test(x.title||'')).map(x=>item(x.title,join(x.issuer,x.date,x.detail,url(x.evidenceHref)))));
const training=section('Selected professional development',arr(D.training).filter(x=>/AI Navigator|Nature Masterclasses|Elsevier/i.test(join(x.title,x.provider))).map(x=>item(x.title,join(x.provider,x.date,url(x.evidenceHref)))));
const links=section('Academic profiles',arr(D.profiles).filter(x=>['ORCID','Google Scholar','Scopus','Web of Science','ResearchGate','GitHub','LinkedIn'].includes(x.label)).map(x=>item(x.label,x.url)));
const state=section('Research statement',arr(D.research?.fullStatement?.paragraphs));
const questions=section('Guiding research questions',arr(D.research?.fullStatement?.questions).map(x=>item(x.title,x.detail)));
const collab=section('Research collaboration interests',['Interdisciplinary statistical learning, responsible AI, biomedical data science and public-health analytics. Open to discussing research collaboration and doctoral opportunities.','Contact: '+D.profile.email,'Research profile: '+origin+'research.html','Open resources: '+origin+'resources.html#open-science']);
const caveat=section('Scope of record',['This document uses the public portfolio snapshot dated '+date+'. Accepted and editorial-stage work is not included in published totals. Confidential editorial information and private identifiers are excluded.']);
const conciseExp=section('Research experience',arr(D.experience).map(x=>item(join(x.title||x.role,x.organization||x.institution),join(x.period,x.description))));
const concisePubs=section('Selected research outputs',[...published.map(x=>join(x.title,x.venue,x.year,x.doi)),...accepted.map(x=>join(x.title,x.status,x.venue)),...datasets.map(x=>join(x.title,x.doi))]);
const conciseService=section('Scholarly service and recognition',[record,...arr(D.service).map(x=>x.journal+' — '+x.reviews+' completed reviews'),...awards.items.map(x=>x.title)]);
const documents=[
 {id:'academic-cv',title:'Academic Curriculum Vitae',subtitle:'Research and academic appointments',sections:[section('Research profile',[bio,record]),edu,exp,skills,pubs,acc,ds,conf,service,leaders,awards,training,links,caveat]},
 {id:'ats-resume',title:'Professional Resume',subtitle:'Statistician | Data Scientist | Researcher',ats:true,sections:[section('Professional summary',[bio,record]),skills,conciseExp,edu,concisePubs,section('Leadership and professional development',[...leaders.items.slice(0,2),...training.items.filter(x=>/AI Navigator/.test(x.title))]),conciseService]},
 {id:'academic-biosketch',title:'Academic Biosketch',subtitle:'Research qualifications and selected contributions',sections:[section('Biography',[bio,record]),edu,section('Research appointments',conciseExp.items),section('Selected research contributions',concisePubs.items),collab]},
 {id:'research-statement',title:'Research Statement',subtitle:D.research?.fullStatement?.title||'Statistical learning and responsible AI',sections:[state,questions,collab]},
 {id:'publication-list',title:'Publication and Research Output List',subtitle:'Bibliographic records and academic contributions',sections:[pubs,acc,ds,conf,caveat]},
 {id:'scholarly-service',title:'Scholarly Service Statement',subtitle:'Invited peer review and research integrity',sections:[section('Review record',[S.reviews+' completed invited reviews across '+S.journals+' journals.']),service,section('Research integrity and reviewer training',training.items.filter(x=>/peer review|ethics/i.test(x.title))),caveat]},
 {id:'academic-achievements',title:'Selected Academic Achievements',subtitle:'Recognition, leadership and professional development',sections:[section('Academic record',[record]),awards,leaders,training,caveat]}
];
process.stdout.write(JSON.stringify({name:D.profile.name,email:D.profile.email,date,origin,bio,record,documents}));
