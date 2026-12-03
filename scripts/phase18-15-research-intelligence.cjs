#!/usr/bin/env node
'use strict';
// Maintainer-only routing audit. No provider, private records export, or client integration.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'), read=f=>fs.readFileSync(path.join(root,f),'utf8');
const sha=s=>createHash('sha256').update(s).digest('hex'), json=f=>JSON.parse(read(f));
const ctx=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','collaboration-intelligence.js'])
  new vm.Script(read(f),{filename:f}).runInContext(ctx,{timeout:5000});
const clone=x=>JSON.parse(JSON.stringify(x));
const data=clone(ctx.window.MRA_V2), graph=clone(ctx.window.MRA_COLLABORATION.build(ctx.window.MRA_V2));
const approved=json('documents/data-hub-v1.json'), manifest=json('documents/data-hub-intake-v1.json');
const types={'publisher-article':'article','dataset-record':'dataset','software-record':'code','portfolio-page':'portfolio'};
const prefix='mra:', key=(x)=>prefix+x;
const dengue=key('bmc-dengue-article'), code=key('dengue-code-deposit'),
      dib=key('cafeteria-public-article'), dataset=key('cafeteria-dataset-v2'), research=key('portfolio-research');
const topicRows=[
  [[dengue,code],['dengue forecasting','ডেঙ্গু পূর্বাভাস','dengue purbabhas']],
  [[dib,dataset],['cafeteria food dataset','ক্যাফেটেরিয়া খাবারের ডেটাসেট','cafeteria khabar dataset']],
  [[research],['research','গবেষণা','gobeshona']],
];
const normalize=x=>typeof x==='string'&&x.length<=512?x.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase():'';
const doi=x=>normalize(x).replace(/^https:\/\/doi\.org\//,'');
const cross=[[dengue,code,'code companion'],[dib,dataset,'dataset companion']];
assert.equal(manifest.inputs.catalogueSha256,sha(read('documents/data-hub-v1.json')));
assert.equal(manifest.inputs.sourcePolicySha256,sha(read('docs/phase17-11-ask-source-policy.json')));
assert.equal(approved.mode,'public-metadata-reference');
const byId=new Map();
for(const r of approved.records){
  assert.equal(r.visibility,'public');
  assert.equal(r.rights.allowedUse,'reference_metadata');
  const matches=manifest.records.filter(m=>m.recordId===r.id&&m.allowedUse==='reference_metadata');
  assert.equal(matches.length,1,r.id);
  assert.deepEqual(matches[0].lineage,r.lineage);
  assert.equal(byId.has(r.id),false,r.id);
  assert(Object.hasOwn(types,r.kind));
  const u=new URL(r.portfolioUrl);
  assert.equal(u.origin,'https://beingrazuahmed.github.io');
  const contents=read(u.pathname.slice(1));
  if(u.hash && !contents.includes('id="'+u.hash.slice(1)+'"')){
    // The resources shell mounts this one existing section through v2-app.js.
    const app=read('v2-app.js');
    assert(u.pathname==='/resources.html'&&u.hash==='#open-science'&&
      contents.includes('data-page="resources"')&&contents.includes('src="v2-app.js')&&
      /function resources\(\)\{return[\s\S]*?\$\{openScienceHub\(\)\}/.test(app)&&
      /function openScienceHub\(\)[\s\S]*?id="open-science"/.test(app),r.portfolioUrl);
  }
  byId.set(r.id,r);
}
assert.equal(byId.size,manifest.records.length);
const canonical=id=>data.outputs.find(r=>r.id===byId.get(id)?.lineage.canonicalId);
function view(r){
  return {id:r.id,title:r.title,type:types[r.kind],status:r.status,
          doi:r.identifiers.doi,version:r.identifiers.version,citation:r.portfolioUrl};
}
function lookup(field,value,type){
  if(!Object.hasOwn({id:1,title:1,doi:1},field)||!normalize(value)||
      (type!==undefined&&!Object.values(types).includes(type))) return {status:'invalid'};
  const norm=field==='doi'?doi:normalize;
  const rows=[...byId.values()].filter(r=>(!type||types[r.kind]===type)&&norm(
    field==='doi'?r.identifiers.doi:r[field])===norm(value));
  return rows.length===1?{status:'supported',record:view(rows[0])}:
    {status:rows.length?'ambiguous':'not-verified'};
}
function topic(value){
  const row=topicRows.find(([,terms])=>terms.map(normalize).includes(normalize(value)));
  return row?row[0].map(id=>view(byId.get(id))):[];
}
function recommendations(id,outputs=data.outputs){
  if(!byId.has(id)) return [];
  return cross.flatMap(([from,to,reason])=>{
    if(![from,to].includes(id))return [];
    const expectedDoi=byId.get(to).identifiers.doi;
    const anchors=outputs.filter(r=>r.id===byId.get(from).lineage.canonicalId);
    if(anchors.length!==1||!(anchors[0].links?.primary||[]).some(link=>doi(link.url)===expectedDoi)) return [];
    return [{relationship:reason,source:view(byId.get(from)).citation,
             record:view(byId.get(id===from?to:from))}];
  });
}
// Strict name identity and explicit author-list position; never use profile text as authorship.
function authorship(id,name,works=graph.works){
  const r=byId.get(id), c=canonical(id);
  const people=graph.people.filter(p=>normalize(p.name)===normalize(name));
  if(!r||!c||!['publisher-article','dataset-record'].includes(r.kind)||people.length!==1)
    return {status:'not-verified'};
  const rows=works.filter(w=>w.id===c.id&&w.href===r.portfolioUrl.replace('https://beingrazuahmed.github.io/','')&&
       w.category===(r.kind==='dataset-record'?'dataset':'published'));
  if(rows.length!==1)return {status:'not-verified'};
  const w=rows[0];
  const edges=w.participants.filter(e=>e.id===people[0].id&&e.source==='Author list');
  if(edges.length!==1)return {status:'not-verified'};
  const e=edges[0], listed=w.authors.filter(a=>normalize(a.name)===normalize(name));
  if(listed.length!==1||!Number.isInteger(e.position)||e.position<1||
      listed[0].position!==e.position||listed[0].corresponding!==e.corresponding||
      typeof e.corresponding!=='boolean')return {status:'not-verified'};
  return {status:'documented-author',position:e.position,corresponding:e.corresponding,citation:r.portfolioUrl};
}

const checks=[];
function test(label,action){ action(); checks.push(label); }
for(const r of byId.values()){
  test('public-id:'+r.id,()=>assert.deepEqual(lookup('id',r.id),{status:'supported',record:view(r)}));
  if(r.identifiers.doi) test('canonical-doi:'+r.id,()=>assert.equal(lookup('doi','https://doi.org/'+r.identifiers.doi.toUpperCase()).record.id,r.id));
}
test('same-title-ambiguity',()=>assert.deepEqual(lookup('title',byId.get(dib).title),{status:'ambiguous'}));
test('title-by-article',()=>assert.equal(lookup('title',byId.get(dib).title,'article').record.id,dib));
test('title-by-dataset',()=>assert.equal(lookup('title',byId.get(dib).title,'dataset').record.id,dataset));
test('version-preserved',()=>assert.equal(lookup('id',dataset).record.version,'2'));
test('article-not-dataset',()=>assert.equal(lookup('doi',byId.get(dib).identifiers.doi,'dataset').status,'not-verified'));
test('unapproved-public-work',()=>assert.equal(lookup('id',key('fastica')).status,'not-verified'));
test('editorial-record-not-published',()=>assert.equal(lookup('id',key('sentiment')).status,'not-verified'));
test('accepted-record-not-published',()=>assert.equal(lookup('id',key('ai-employment')).status,'not-verified'));
test('unsupported-lookup-type',()=>assert.equal(lookup('advertisement','research').status,'invalid'));
for(const [ids,terms] of topicRows)for(let i=0;i<terms.length;i++)
  test('topic:'+ids[0]+':'+i,()=>assert.deepEqual(topic(terms[i]).map(x=>x.id),ids));
test('out-of-scope-topic',()=>assert.deepEqual(topic('unverified citation count'),[]));
for(const [a,b,why] of cross){
  test('recommend:'+a,()=>assert.deepEqual(recommendations(a).map(x=>[x.record.id,x.relationship]),[[b,why]]));
  test('recommend-reverse:'+b,()=>assert.deepEqual(recommendations(b).map(x=>[x.record.id,x.relationship]),[[a,why]]));
}
test('no-speculative-recommendation',()=>assert.deepEqual(recommendations(research),[]));
test('removed-companion-link-abstains',()=>{
  const modified=clone(data.outputs);modified.find(x=>x.id==='dengue-forecast').links.primary=[];
  assert.deepEqual(recommendations(dengue,modified),[]);
});
const named='Mimosa Saha', work=graph.works.find(w=>w.id==='dengue-forecast');
test('named-author-with-citation',()=>assert.deepEqual(authorship(dengue,named),
  {status:'documented-author',position:3,corresponding:false,citation:byId.get(dengue).portfolioUrl}));
test('partial-name-does-not-merge-identities',()=>assert.equal(authorship(dengue,'Mimosa').status,'not-verified'));
test('co-development-not-authorship',()=>{
  const modified=clone(work);modified.participants.find(x=>x.id==='mimosa-saha').source='Documented co-development';
  assert.equal(authorship(dengue,named,[modified]).status,'not-verified');
});
test('author-order-must-match',()=>{
  const modified=clone(work);modified.participants.find(x=>x.id==='mimosa-saha').position=99;
  assert.equal(authorship(dengue,named,[modified]).status,'not-verified');
});
test('role-must-match',()=>{
  const modified=clone(work);modified.participants.find(x=>x.id==='mimosa-saha').corresponding=true;
  assert.equal(authorship(dengue,named,[modified]).status,'not-verified');
});
test('citation-must-match',()=>assert.equal(authorship(dengue,named,[{...work,href:'research.html'}]).status,'not-verified'));
test('no-collaborator-assertion-on-code',()=>assert.equal(authorship(code,named).status,'not-verified'));

const file=path.join(root,'quality-artifacts/phase18-15-research-intelligence.json');
const report=JSON.stringify({schemaVersion:1,scope:'offline-reviewed-public-reference-audit',live:false,
  approvedReferences:byId.size,curatedTopics:topicRows.length,verifiedCompanionPairs:cross.length,checks},null,2)+'\n';
const args=process.argv.slice(2);
if(args.length!==1||!['--check','--write-report'].includes(args[0])) throw Error('Use --check or --write-report only.');
if(args[0]==='--check')assert.equal(fs.readFileSync(file,'utf8'),report,'Report drift');
else fs.writeFileSync(file,report);
console.log('Phase 18.15:',checks.length,'checks across',byId.size,'approved public references.');
