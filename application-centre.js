(() => {
'use strict';
const root='documents/application-2026-11-30/',el=id=>document.getElementById(id),D=window.MRA_V2||{};
const bio='Md. Razu Ahmed is a statistician, data scientist and interdisciplinary researcher affiliated with the Deep Statistical Learning and Research (DSLR) Lab, Pabna University of Science and Technology (PUST), Bangladesh. His research integrates statistical modelling, machine learning, explainable AI, public-health analytics and biomedical data science, with an emphasis on transparent evaluation and reproducibility.';
el('applicationBio').textContent=bio;
el('applicationCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(bio);el('applicationCopyStatus').textContent='Biography copied.';}catch{el('applicationCopyStatus').textContent='Select and copy the biography manually.';}});
const entries=[['academic_cv','Academic Curriculum Vitae','Research appointments, education, full outputs and academic achievements.'],['ats_resume','ATS Professional Resume','Single-column, editable resume for role-specific applications.'],['academic_biosketch','Academic Biosketch','Concise research profile and selected contributions.'],['research_statement','Research Statement','Methodological priorities, research direction and collaboration interests.'],['publication_list','Publication and Research Output List','Published, accepted, dataset and conference records, clearly separated.'],['scholarly_service','Scholarly Service Statement','Journal-wise invited reviewing and research integrity training.'],['academic_achievements','Selected Academic Achievements','Awards, leadership and professional development.']];
const addLink=(node,name,label,files)=>{if(!files.has(name))return;const a=document.createElement('a');a.className='btn';a.href=root+name;a.download=name;a.textContent=label;node.append(a);};
async function load(){
 try{
 const response=await fetch(root+'manifest.json',{cache:'no-cache'});if(!response.ok)throw Error('Manifest unavailable');
 const manifest=await response.json();const files=new Set(manifest.files.map(x=>x.name));const grid=el('applicationFiles');grid.replaceChildren();
 const packageName='Md_Razu_Ahmed_Academic_Application_Package.zip',bundle=document.createElement('article');bundle.className='application-bundle';
 const title=document.createElement('h3');title.textContent='Complete academic application package';bundle.append(title);const p=document.createElement('p');p.textContent='Snapshot: '+manifest.date+' · '+manifest.files.length+' downloadable files';bundle.append(p);addLink(bundle,packageName,'Download complete ZIP',files);addLink(bundle,'professional-biography.txt','Biography TXT',files);grid.append(bundle);
 for(const [id,title,detail] of entries){const card=document.createElement('article');card.className='card application-file';const h=document.createElement('h3');h.textContent=title;const p=document.createElement('p');p.textContent=detail;const links=document.createElement('div');links.className='application-file-links';for(const f of ['pdf','docx'])addLink(links,'Md_Razu_Ahmed_'+id+'.'+f,f==='pdf'?'PDF ↓':'Editable DOCX ↓',files);card.append(h,p,links);grid.append(card);}
 el('applicationAvailability').textContent='Document snapshot: '+manifest.date+'. Check current online records for newer updates.';
 }catch{el('applicationAvailability').textContent='The current package is not yet available on this deployment. Use the online CV and the archived documents below.';}
}
load();
})();