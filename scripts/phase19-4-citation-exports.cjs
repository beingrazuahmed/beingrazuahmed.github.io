'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const hub=JSON.parse(read('documents/data-hub-v1.json'));
const data=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
for(const file of ['data.js','extra-data.js','coursework-data.js','v2-data.js']){
 vm.runInContext(read(file),data,{filename:file,timeout:4000});
}
const D=data.window.MRA_V2;
const purpose='reference_metadata';
const validDoi=/^10\.\d{4,9}\/[a-z0-9._()/-]+$/i;
const journal='publisher-article', dataset='dataset-record', software='software-record';
const type=new Map([[journal,'article-journal'],[dataset,'dataset'],[software,'software']]);
function one(rows,id){
 const found=rows.filter(row=>row.id===id);
 assert.equal(found.length,1,'expected one canonical record for '+id);
 return found[0];
}
function publicUrl(raw){
 const u=new URL(raw);
 assert(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&u.href===raw);
 return raw;
}
function safeCell(value){
 const s=value==null?'':String(value);
 assert(!/^\s*[=+@-]/u.test(s)&&!/[\r\n\t\u0000]/u.test(s),'unsafe spreadsheet cell');
 return '"'+s.replace(/"/g,'""')+'"';
}
function tex(value){
 const s=String(value);
 assert(!/[\r\n\t\\{}^~<>]/u.test(s),'unsupported TeX field');
 return s.replace(/[&#$%_]/g,c=>'\\'+c);
}
function dateParts(raw, year){
 if(!raw)return [year];
 const match=raw.match(/^(\d{1,2}) ([A-Z][a-z]+) (\d{4})$/);
 assert(match,'unexpected canonical record date');
 const [,day,month,yr]=match,stamp=Date.parse(`${day} ${month} ${yr} UTC`);
 assert(Number.isFinite(stamp));
 const date=new Date(stamp);
 assert.equal(date.getUTCDate(),Number(day));
 assert.equal(date.getUTCFullYear(),Number(yr));
 if(year) assert.equal(+yr,year);
 return [+yr,date.getUTCMonth()+1,+day];
}

function catalogueRows(document){
 assert.equal(document.schemaVersion,1);
 assert.equal(document.mode,'public-metadata-reference');
 const ids=new Set(),dois=new Set();
 for(const r of document.records){
  assert.equal(r.visibility,'public');
  assert.equal(r.rights.allowedUse,purpose);
  assert.match(r.id,/^mra:[a-z0-9-]+$/);
  assert(!ids.has(r.id));ids.add(r.id);
  publicUrl(r.portfolioUrl);publicUrl(r.lineage.sourceUrl);
  assert(r.portfolioUrl.startsWith('https://beingrazuahmed.github.io/'));
  const {doi}=r.identifiers;
  if(doi!==null){assert.match(doi,validDoi);assert(!dois.has(doi.toLowerCase()));dois.add(doi.toLowerCase());}
 }
 assert.equal(ids.size,5,'approved export scope changed; review deliberately');
 return document.records;
}

function facts(row){
 const {doi,version}=row.identifiers;
 assert(type.has(row.kind)&&doi);
 if(row.kind===software){
  const linked=one(D.research.openResources,row.lineage.canonicalId);
  const publication=one(D.outputs,linked.output);
  assert.equal(publication.bucket,'published');
  const code=publication.codeRepository;
  assert.equal(row.status,'public-deposit');
  assert.equal(code.doi,doi);
  assert.equal(code.url,row.lineage.sourceUrl);
  assert(linked.links.some(x=>x.url===code.url));
  assert.match(code.version,/^\d+\.\d+\.\d+$/);
  assert.equal(version,code.version,'software version drift from the Data Hub');
  assert.equal(code.label,'Zenodo analysis code');
  return {venue:'Zenodo',issued:dateParts(code.published),version:code.version,authors:[],
    companion:publication.doi.replace('https://doi.org/','')};
 }
 const o=one(D.outputs,row.lineage.canonicalId);
 assert.equal(row.status,'published');
 assert.equal(o.bucket,'published');
 assert.equal(o.status,'Published');
 assert.equal(o.title,row.title);
 assert.equal(o.doi,'https://doi.org/'+doi);
 assert.equal(o.outputKind==='dataset',row.kind===dataset);
 assert.equal(o.version??null,version);
 assert(Number.isInteger(o.year)&&o.year>=1900);
 assert(typeof o.venue==='string'&&o.venue.trim());
 const names=o.publicationAuthors??o.authors;
 assert(Array.isArray(names)&&names.length>0);
 const authors=names.map(a=>{assert(typeof a.name==='string'&&a.name.trim());return a.name;});
 const companionUrl = row.kind===dataset ? o.relatedArticle : (o.dataset??o.codeRepository?.url);
 const companion = companionUrl?.startsWith('https://doi.org/')?companionUrl.slice(16):null;
 return {venue:o.venue,issued:dateParts(o.publishedDate,o.year),version,authors,companion,
         volume:o.volume??null,articleNumber:o.articleNumber??null};
}

function csl(row,f){
 const item={id:row.id,type:type.get(row.kind),title:row.title,issued:{'date-parts':[f.issued]},
             DOI:row.identifiers.doi,URL:row.lineage.sourceUrl};
 if(f.authors.length)item.author=f.authors.map(literal=>({literal}));
 if(row.kind===journal){
  item['container-title']=f.venue;
  if(f.volume)item.volume=f.volume;
  if(f.articleNumber)item.page=f.articleNumber;
 } else{
  item.publisher=f.venue;
  if(f.version)item.version=f.version;
 }
 return item;
}

function bib(row,f){
 const lines=[
  ['title','{'+tex(row.title)+'}'], ['year',f.issued[0]],
  ['doi',tex(row.identifiers.doi)], ['url',tex(row.lineage.sourceUrl)],
 ];
 const kind=row.kind===journal?'article':'misc';
 if(f.authors.length)lines.splice(1,0,['author',f.authors.map(n=>'{'+tex(n)+'}').join(' and ')]);
 if(kind==='article'){
  lines.push(['journal',tex(f.venue)]);
  if(f.volume)lines.push(['volume',tex(f.volume)]);
  if(f.articleNumber)lines.push(['pages',tex(f.articleNumber)]);
 } else {
  const label=row.kind===dataset?'Dataset':'Software deposit';
  lines.push(['howpublished',tex(label+' at '+f.venue)],['note',tex('Version '+f.version)]);
 }
 return `@${kind}{mra-${row.lineage.sourceId},\n`+
   lines.map(([k,v])=>`  ${k} = {${v}}`).join(',\n')+'\n}\n';
}

const rows=catalogueRows(hub);
const cite=rows.filter(r=>type.has(r.kind)).map(r=>[r,facts(r)]);
assert.equal(cite.length,4);
assert.deepEqual(cite.map(([row])=>type.get(row.kind)).sort(),
 ['article-journal','article-journal','dataset','software']);
const subjects=new Map(cite.map(([r,f])=>[r.id,[r,f]]));
const [paper,paperFacts]=subjects.get('mra:cafeteria-public-article');
const [food,foodFacts]=subjects.get('mra:cafeteria-dataset-v2');
assert.equal(paper.title,food.title);
assert.notEqual(paper.identifiers.doi,food.identifiers.doi);
assert.equal(paperFacts.companion,food.identifiers.doi);
assert.equal(foodFacts.companion,paper.identifiers.doi);
const [code,codeFacts]=subjects.get('mra:dengue-code-deposit');
const [article,articleFacts]=subjects.get('mra:bmc-dengue-article');
assert.equal(codeFacts.companion,article.identifiers.doi);
assert.equal(articleFacts.companion,code.identifiers.doi);
assert.equal(codeFacts.version,'1.0.0');
assert.equal(foodFacts.version,'2');
assert.equal(codeFacts.authors.length,0,'code attribution must not be inferred from article byline');
assert.equal(code.rights.statedLicense,'MIT');
const negative=[
 d=>{d.records[0].visibility='restricted';},
 d=>{d.records[1].rights.allowedUse='training';},
 d=>{d.records[1].identifiers.doi=d.records[0].identifiers.doi;},
 d=>{d.records[1].id=d.records[0].id;},
 d=>{d.records[0].lineage.sourceUrl='http://example.invalid';},
];
for(const amend of negative){
 const copy=structuredClone(hub);amend(copy);assert.throws(()=>catalogueRows(copy));
}
for(const v of ['=1+1',' +2','-3','@foo','prefix\nnew row'])assert.throws(()=>safeCell(v));
assert.equal(safeCell('a,"b"'),'"a,""b"""');
assert.equal(tex('A & B'),'A \\& B');
const cslItems=cite.map(([r,f])=>csl(r,f));
assert(!Object.hasOwn(cslItems.find(r=>r.type==='software'),'author'));
const header=['id','type','title','status','doi','version','related_doi','source_url','portfolio_url',
              'use','license_notice','license_evidence','rights_note'];
const table=[header,...rows.map(r=>{
 const f=subjects.get(r.id)?.[1];
 return [r.id,r.kind,r.title,r.status,r.identifiers.doi,f?.version??r.identifiers.version,
  f?.companion,r.lineage.sourceUrl,r.portfolioUrl,r.rights.allowedUse,r.rights.statedLicense,
  r.rights.evidenceUrl,r.rights.note];
})];
const files=new Map([
 ['documents/research-citations.bib',cite.map(([r,f])=>bib(r,f)).join('\n')],
 ['documents/research-citations.csl.json',JSON.stringify(cslItems,null,2)+'\n'],
 ['documents/research-catalogue.csv',table.map(fields=>fields.map(safeCell).join(',')).join('\n')+'\n'],
]);
if(process.argv.length!==3||!['--write','--check'].includes(process.argv[2]))throw Error('use --write or --check');
for(const [file,content] of files){
 if(process.argv[2]==='--write')fs.writeFileSync(path.join(root,file),content);
 else assert.equal(read(file),content,'export drift: review sources then regenerate '+file);
 assert(read('research-catalogue.html').includes(`href="${file}" download`),'missing public download link');
}
console.log('Phase 19.4: three byte-exact exports; four DOI citations, five metadata rows, confirmed paper/dataset/code links.');
