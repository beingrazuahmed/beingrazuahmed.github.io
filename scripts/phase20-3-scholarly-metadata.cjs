'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const json=f=>JSON.parse(read(f));
const site='https://beingrazuahmed.github.io/';
const file='documents/scholarly-metadata-v1.jsonld';
const local={window:{}};
for (const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js']) vm.runInNewContext(read(f),local,{filename:f,timeout:5000});
const d=local.window.MRA_V2;
const source=json('quality-artifacts/phase20-2-identifier-receipt.json');
const approved=json('documents/data-hub-v1.json').records;
const lookup=id=>{const a=approved.filter(r=>r.id===id);assert.equal(a.length,1,id);return a[0];};
const publicationHtml=read('publications.html');
const original=JSON.parse(publicationHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i)[1])['@graph'];
const personId=site+'#person';
const owner=d.profiles.find(p=>p.label==='ORCID');
assert(owner?.url.startsWith('https://orcid.org/'));
const dates={
  // Precision follows the date evidence; print/issue citation years are not altered.
  '10.1002/eng2.70575':'2025-12-29',
  '10.3329/ijss.v25i2.85732':'2025-12-17',
  '10.1016/j.dib.2026.113262':'2026-08',
  '10.1186/s12889-026-30204-3':'2026-11-09',
  '10.3329/ijss.v26i2.95596':'2026-12-06',
  '10.17632/fn6yhzjz83.2':'2026-08-28',
  '10.5281/zenodo.23928401':'2026-11-04',
};
const ctx={
  '@version':1.1, '@vocab':'https://schema.org/',
  url:{'@type':'@id'}, sameAs:{'@type':'@id'}, license:{'@type':'@id'},
  mainEntityOfPage:{'@type':'@id'},
};
const person={
  '@id':personId,'@type':'Person',name:d.profile.name,url:site,sameAs:owner.url,
};
assert(original.find(x=>x['@id']===personId).sameAs.includes(owner.url));
const byline=rows=>rows.map(a=>{
  assert(a.name);
  if(a.orcid===owner.url) { assert.equal(a.name,person.name); return {'@id':personId}; }
  if(a.orcid) {
    const id=a.orcid.replace(/^https:\/\/orcid.org\//,'');
    assert(source.orcidPublicNames[id],id);
    return {'@id':a.orcid,'@type':'Person',name:a.name};
  }
  return {'@type':'Person',name:a.name};
});
const doiOf=url=>{
 assert.match(url,/^https:\/\/doi\.org\/10\.\d{4,9}\/[\w.()-]+$/);
 return url.slice('https://doi.org/'.length);
};
function record(doiUrl,type,name,anchor) {
  const doi=doiOf(doiUrl);
  assert(source.dois[doi]||source.pendingDois?.[doi],doi);
  assert.match(dates[doi],/^\d{4}-\d{2}(-\d{2})?$/);
  return {'@id':doiUrl,'@type':type,name,url:doiUrl,
    identifier:{'@type':'PropertyValue',propertyID:'DOI',value:doi},
    datePublished:dates[doi],mainEntityOfPage:site+anchor};
}
const published=d.outputs.filter(r=>r.bucket==='published');
assert.equal(published.length,6);
const works=published.map(o=>{
  const dataset=o.outputKind==='dataset';
  const type=dataset?'Dataset':'ScholarlyArticle';
  const doi=doiOf(o.doi);
  const evidence=source.dois[doi]??source.pendingDois?.[doi];
  assert.equal(evidence?.type,dataset?'Dataset':'journal-article');
  if(source.pendingDois?.[doi]){
    assert.equal(evidence.verification,'pending-independent-registry-check');
    assert.equal(evidence.source,site+'publications.html#output-'+o.id);
    assert.equal(evidence.title,o.title);
    assert.deepEqual(evidence.authors.map(a=>a.name),Array.from(o.publicationAuthors??o.authors,a=>a.name));
  }
  const current=original.find(n=>n['@id']===o.doi);
  assert.equal(current?.['@type'],type,o.id);
  assert.equal(current.name,o.title,o.id);
  const anchor='output-'+o.id;
  assert(publicationHtml.includes(`id="${anchor}"`));
  const n=record(o.doi,type,o.title,'publications.html#'+anchor);
  if(dataset) {
    const r=lookup('mra:cafeteria-dataset-v2');
    assert.equal(r.identifiers.version,o.version);
    assert.equal(r.identifiers.doi,doi);
    assert.equal(r.rights.statedLicense,'CC BY 4.0');
    assert.equal(current.license,'https://creativecommons.org/licenses/by/4.0/');
    Object.assign(n,{creator:byline(o.publicationAuthors??o.authors),publisher:current.publisher,
      description:current.description,version:o.version,license:current.license});
  } else {
    assert.equal(current.isPartOf.name,o.venue);
    Object.assign(n,{author:byline(o.publicationAuthors??o.authors),isPartOf:current.isPartOf});
    if(source.pendingDois?.[doi])n.description='Author-supplied publication metadata; independent DOI registry verification pending.';
  }
  return n;
});
const deposited=lookup('mra:dengue-code-deposit');
assert.equal(deposited.visibility,'public');
assert.equal(deposited.rights.allowedUse,'reference_metadata');
assert.equal(deposited.rights.statedLicense,'MIT');
assert.equal(deposited.portfolioUrl,site+'resources.html#open-science');
const codeDoi=deposited.identifiers.doi;
const codeSource=source.dois[codeDoi];
assert.equal(codeSource.type,'Software');
assert.equal(deposited.identifiers.version,codeSource.version);
const code=record('https://doi.org/'+codeDoi,'SoftwareSourceCode',codeSource.title,'resources.html#open-science');
Object.assign(code,{version:codeSource.version,license:'https://opensource.org/licenses/MIT'});
works.push(code);
const graph={'@context':ctx,'@graph':[person,...works]};
const ids=works.map(r=>r.identifier.value);
assert.equal(new Set(ids).size,7);
assert.deepEqual([...ids].sort(),Object.keys(dates).sort());
assert(!ids.includes('10.24432/c5d612'),'third-party UCI dataset is a citation, not our output');
assert.equal(works.filter(r=>r['@type']==='Dataset').length,1);
assert.equal(works.filter(r=>r['@type']==='ScholarlyArticle').length,5);
assert(!('creator' in code)&&!('author' in code),'do not substitute the companion article byline for the code');
assert.equal(graph['@graph'][1].datePublished,'2025-12-29');
const payload=JSON.stringify(graph,null,2)+'\n';
const mode=process.argv[2];
assert(['--write','--check'].includes(mode));
if(mode==='--write')fs.writeFileSync(path.join(root,file),payload);
else assert.equal(read(file),payload,'metadata drift: review sources before regenerating');
console.log('Phase 20.3: exact JSON-LD contract for five articles, one dataset, one code release and the owner ORCID.');
