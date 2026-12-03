'use strict';
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const root=path.join(__dirname,'..');
const D=JSON.parse(execFileSync(process.execPath,[path.join(__dirname,'application-data.cjs')],{cwd:root,encoding:'utf8'}));
const graph=JSON.parse(fs.readFileSync(path.join(root,'documents/scholarly-metadata-v1.jsonld'),'utf8'))['@graph'];
const owner=graph.find(r=>r['@id']===D.origin+'#person');
assert.equal(owner.name,D.name);
const cv=D.documents.find(r=>r.id==='academic-cv'),ats=D.documents.find(r=>r.id==='ats-resume');
const evidence=graph.filter(r=>['ScholarlyArticle','Dataset'].includes(r['@type']));
assert.equal(evidence.length,5);
const selected=ats.sections.find(r=>r.heading==='Selected research outputs');
const picked=kind=>evidence.filter(r=>r['@type']===kind).map(r=>{
 const item=selected.items.find(i=>i.text.includes(r['@id']));
 assert(item,r['@id']);
 return item;
});
const accepted=selected.items.filter(i=>/Accepted/.test(i.text)&&!i.text.includes('doi.org/'));
assert.equal(accepted.length,1);
ats.sections.splice(ats.sections.indexOf(selected),1,
 {heading:'Published journal articles',items:picked('ScholarlyArticle')},
 {heading:'Published research dataset',items:picked('Dataset')},
 {heading:'Accepted / forthcoming (not yet published)',items:accepted});
ats.title='Professional Résumé';
for(const spec of [cv,ats]){
 spec.sections.push({heading:'Evidence and academic identity',items:[
   {text:'Research specializations: '+D.origin+'research-focus.html'},
   {text:'Publications and data: '+D.origin+'publications.html'},
   {text:'ORCID: '+owner.sameAs},
 ]});
}
process.stdout.write(JSON.stringify({name:D.name,email:D.email,date:D.date,origin:D.origin,
  orcid:owner.sameAs,record:D.record,dois:evidence.map(r=>r['@id']),documents:[cv,ats]}));
