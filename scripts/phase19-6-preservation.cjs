'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=rel=>fs.readFileSync(path.join(root,rel));
const parse=rel=>JSON.parse(read(rel));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const policyFile='docs/phase17-11-ask-source-policy.json';
const catalogueFile='documents/data-hub-v1.json';
const policy=parse(policyFile);
const catalogue=parse(catalogueFile);
assert.equal(policy.mode,'metadata-references-only');
assert.equal(catalogue.mode,'public-metadata-reference');
assert.equal(catalogue.records.length,5);
assert(Object.values(policy.active_capabilities).every(flag=>flag===false));

const list=[
 ['documents/data-hub-v1.json','application/json','Public reference metadata',
  ['data.js','extra-data.js','coursework-data.js','v2-data.js',policyFile,'scripts/data-hub-v1.cjs']],
 ['documents/research-catalogue.csv','text/csv','Public catalogue export',
  [catalogueFile,'data.js','v2-data.js','scripts/phase19-4-citation-exports.cjs']],
 ['documents/research-citations.bib','application/x-bibtex','Bibliographic export',
  [catalogueFile,'data.js','v2-data.js','scripts/phase19-4-citation-exports.cjs']],
 ['documents/research-citations.csl.json','application/json','Bibliographic export',
  [catalogueFile,'data.js','v2-data.js','scripts/phase19-4-citation-exports.cjs']],
 ['documents/reproducibility-index-v1.json','application/json','Public discovery index',
  [catalogueFile,'v2-data.js',policyFile,'quality-artifacts/phase18-29-scientific-computing.json','scripts/phase19-5-reproducibility.cjs']],
 ['quality-artifacts/phase18-29-scientific-computing.json','application/json','Invented-fixture test report',
  ['scripts/phase18-29-scientific-computing.py','publications.html']],
];
const allowed=new Set(list.map(row=>row[0]));
const allowedSources=new Set(list.flatMap(row=>row[3]));
const unique=new Set();
const allowedLocal=/^(?:[a-z0-9-]+\/)*[a-z0-9][a-z0-9.-]*$/;
function approvedPath(rel,files){
 assert(typeof rel==='string'&&allowedLocal.test(rel)&&files.has(rel),'path not in the reviewed public set');
 const p=path.join(root,rel);
 const resolved=fs.realpathSync(p);
 assert.equal(resolved,p,'symlink or redirected file');
 assert(fs.statSync(p).isFile());
 return p;
}
const files=list.map(([rel,mediaType,kind,sources])=>{
 const buffer=read(rel);
 approvedPath(rel,allowed);
 const filename=path.basename(rel);
 assert(!unique.has(filename),'duplicate download filename'); unique.add(filename);
 for(const from of sources)approvedPath(from,allowedSources);
 return {filename,path:rel,mediaType,kind,bytes:buffer.length,sha256:hash(buffer),sourceFiles:sources};
});
const sourceFiles=Object.fromEntries([...allowedSources].sort().map(rel=>[rel,hash(read(rel))]));
const refs=catalogue.records.map(r=>{
 const p=policy.records.find(n=>n.id===r.lineage.sourceId);
 assert(p&&p.url===r.lineage.sourceUrl&&p.visibility==='public');
 assert.equal(r.visibility,'public');
 assert.equal(r.rights.allowedUse,p.allowed_use);
 assert.equal(r.rights.allowedUse,'reference_metadata');
 assert.equal(r.rights.statedLicense,p.stated_license??null);
 assert.equal(r.rights.evidenceUrl,p.license_evidence??null);
 assert.equal(r.stewardship.catalogue,'Md. Razu Ahmed');
 return {id:r.id,kind:r.kind,identifier:r.identifiers.doi,version:r.identifiers.version,
         source:r.lineage.sourceUrl,allowedUse:r.rights.allowedUse,
         rights:{notice:r.rights.statedLicense,evidence:r.rights.evidenceUrl,note:r.rights.note},
         originalHandling:'Keep canonical original at its cited source; no original copy in this bundle'};
});
assert.equal(new Set(refs.map(r=>r.id)).size,5);
const stored={
 schemaVersion:1,hashAlgorithm:'SHA-256',steward:'Md. Razu Ahmed',
 scope:'Six approved local public metadata and synthetic-report downloads only',
 identityNote:'Stewardship records catalogue responsibility; it does not establish copyright ownership',
 preservation:{repository:'https://github.com/beingrazuahmed/beingrazuahmed.github.io',
   localRule:'Keep canonical source files under version control and regenerate public derivatives after review',
   externalRule:'Preserve references and version identifiers; do not mirror restricted or publisher originals',
   independentBackup:false},
 sources:sourceFiles,files,externalReferences:refs,
};
const out=new Map([
 ['documents/research-preservation-manifest-v1.json',JSON.stringify(stored,null,2)+'\n'],
 ['documents/research-downloads-sha256.txt',files.map(r=>`${r.sha256}  ${r.filename}`).join('\n')+'\n'],
]);
function verify(folder){
 for(const record of files){
  const f=path.join(folder,record.filename);
  const buf=fs.readFileSync(f);
  assert.equal(buf.length,record.bytes,'mismatched length: '+record.filename);
  assert.equal(hash(buf),record.sha256,'mismatched checksum: '+record.filename);
 }
}
for(const p of ['../data.js','documents/private.json','/etc/example','unknown.csv']){
 assert.throws(()=>approvedPath(p,allowed));
}
const mode=process.argv[2];
const ref=process.argv[3]??'HEAD';
assert(['--write','--check','--rehearse'].includes(mode));
assert(process.argv.length===3||(mode==='--rehearse'&&process.argv.length===4));
assert(ref==='HEAD'||/^[a-f0-9]{40}$/.test(ref));
for(const [p,value] of out){
 if(mode==='--write')fs.writeFileSync(path.join(root,p),value);
 else assert.equal(read(p).toString('utf8'),value,'manifest drift; review source, rights and file changes before regenerating');
 assert(read('open-reproducibility.html').toString('utf8').includes(`href="${p}" download`),'missing public download link');
}
if(mode==='--rehearse'){
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'preservation-'));
 try{
  const restore=record=>fs.writeFileSync(path.join(temp,record.filename),execFileSync(
    'git',['show',`${ref}:${record.path}`],{cwd:root,maxBuffer:4*1024*1024}));
  files.forEach(restore);
  verify(temp);
  const item=files[0],copy=path.join(temp,item.filename);
  const corrupted=fs.readFileSync(copy);
  corrupted[0]^=1;
  fs.writeFileSync(copy,corrupted);
  assert.throws(()=>verify(temp),/mismatched checksum/);
  fs.rmSync(copy);
  assert.throws(()=>verify(temp),/ENOENT/);
  restore(item);
  verify(temp);
  console.log('PASS: restored six files from Git; rejected equal-size tampering and a missing file; restore verified again.');
 } finally {fs.rmSync(temp,{recursive:true,force:true});}
}
console.log(`Phase 19.6: ${files.length} exact public downloads, ${Object.keys(sourceFiles).length} lineage files, ${refs.length} source references.`);
