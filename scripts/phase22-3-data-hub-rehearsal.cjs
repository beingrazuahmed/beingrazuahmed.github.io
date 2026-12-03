'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync,spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const read=(dir,file)=>fs.readFileSync(path.join(dir,file),'utf8');
const json=(dir,file)=>JSON.parse(read(dir,file));
const digest=buf=>createHash('sha256').update(buf).digest('hex');
const snapshot=(dir,files)=>Object.fromEntries(files.map(f=>[f,digest(fs.readFileSync(path.join(dir,f)))]));
const source='research.html';
const hub='documents/data-hub-v1.json';
const intake='documents/data-hub-intake-v1.json';
const policy='docs/phase17-11-ask-source-policy.json';
const receipt='quality-artifacts/phase20-2-identifier-receipt.json';
const out='quality-artifacts/phase22-3-data-hub-rehearsal.json';
const sourceId='mra:portfolio-research';
const testTitle='Research Rehearsal Fixture';
const node=process.execPath;
const tasks=[
  [node,['scripts/data-hub-v1.cjs'],[hub]],
  ['python3',['-I','scripts/phase18-8-metadata-intake.py'],[intake]],
  [node,['scripts/phase19-1-research-catalogue.cjs'],['research-catalogue.html']],
  [node,['scripts/phase19-3-research-relationships.cjs'],['research-relationships.html']],
  [node,['scripts/phase19-4-citation-exports.cjs'],['documents/research-catalogue.csv','documents/research-citations.bib','documents/research-citations.csl.json']],
  [node,['scripts/phase19-5-reproducibility.cjs'],['open-reproducibility.html','documents/reproducibility-index-v1.json']],
  [node,['scripts/phase19-6-preservation.cjs'],['documents/research-preservation-manifest-v1.json','documents/research-downloads-sha256.txt']],
  [node,['scripts/phase20-3-scholarly-metadata.cjs'],['documents/scholarly-metadata-v1.jsonld']],
  [node,['scripts/phase20-4-evidence-graph.cjs'],['research-evidence-graph.html','documents/research-evidence-graph-v1.json']],
  [node,['scripts/phase20-6-public-discovery.cjs'],['research-discovery.html','documents/research-discovery-v1.json']],
  [node,['scripts/phase20-7-source-checks.cjs'],['research-source-checks.html']],
  [node,['scripts/phase21-5-methods.cjs'],['research-methods.html']]
];
const derivatives=tasks.flatMap(t=>t[2]);
assert.equal(new Set(derivatives).size,derivatives.length);
const guardFiles=[source,policy,receipt,...derivatives];
const command=(cwd,[cmd,args],mode='--check')=>execFileSync(cmd,[...args,mode],{cwd,encoding:'utf8',timeout:60000});
const compare=(a,b)=>Object.keys(a).filter(f=>a[f]!==b[f]).sort();
function reject(dir,task,pattern){
  const [cmd,args]=task;
  const result=spawnSync(cmd,[...args,'--check'],{cwd:dir,encoding:'utf8',timeout:60000});
  assert(!result.error,result.error?.message);
  assert.notEqual(result.status,0);
  assert.match(result.stderr,pattern);
}
function propose(bytes){
  const original=[...bytes.matchAll(/<title>([^|<]+)(\|[^<]+)<\/title>/g)];
  assert.equal(original.length,1);
  assert.notEqual(original[0][1].trim(),testTitle);
  const proposed=bytes.replace(original[0][0],()=>'<title>'+testTitle+' '+original[0][2]+'</title>');
  return {expected:digest(bytes),after:digest(proposed),proposed};
}
function applyFixture(dir,proposal){
  const srcPath=path.join(dir,source);
  const current=digest(read(dir,source));
  if(current===proposal.after)return 'no-op';
  assert.equal(current,proposal.expected,'stale canonical source; refusing to overwrite');
  assert.equal(digest(proposal.proposed),proposal.after,'invalid proposed bytes');
  // This write is confined to the exclusively owned rehearsal directory.
  fs.writeFileSync(srcPath,proposal.proposed);
  assert.equal(digest(read(dir,source)),proposal.after);
  return 'updated-once';
}

function run(){
  const mode=process.argv[2];
  assert.equal(process.argv.length,3);
  assert(['--write-receipt','--check'].includes(mode));
  const before=snapshot(root,guardFiles);
  const base=snapshot(root,derivatives);
  const edited=propose(read(root,source));
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'p223-hub-rehearse-'));
  try{
    fs.cpSync(root,dir,{recursive:true,filter(file){
      const top=path.relative(root,file).split(path.sep)[0];
      if(['.git','node_modules','portfolio-integrity-report.json'].includes(top))return false;
      assert(!fs.lstatSync(file).isSymbolicLink(),'rehearsal requires a checkout without symlinks');
      return true;
    }});
    const origin=read(dir,source);
    const runAll=()=>tasks.forEach(task=>command(dir,task,'--write'));
    runAll();
    assert.deepEqual(snapshot(dir,derivatives),base,'current release does not regenerate exactly');
    fs.writeFileSync(path.join(dir,source),origin+'\n<!-- concurrent fixture edit -->\n');
    const concurrent=snapshot(dir,[source,...derivatives]);
    assert.throws(()=>applyFixture(dir,edited),/stale canonical/);
    assert.deepEqual(snapshot(dir,[source,...derivatives]),concurrent,'conflict must not modify the edit or projections');
    fs.writeFileSync(path.join(dir,source),origin);
    assert.equal(applyFixture(dir,edited),'updated-once');
    runAll();
    const first=snapshot(dir,derivatives);
    const changed=compare(base,first);
    const expected=[
      'documents/data-hub-intake-v1.json','documents/data-hub-v1.json','documents/research-catalogue.csv',
      'documents/research-discovery-v1.json','documents/research-downloads-sha256.txt',
      'documents/research-preservation-manifest-v1.json','research-catalogue.html',
      'research-discovery.html','research-source-checks.html'
    ].sort();
    assert.deepEqual(changed,expected,'unexpected derivative changes');
    const originalRecords=json(root,hub).records;
    const projected=json(dir,hub).records;
    assert.deepEqual(projected,originalRecords.map(r=>r.id===sourceId?{...r,title:testTitle}:r));
    const discovery=json(dir,'documents/research-discovery-v1.json').records.find(r=>r.id===sourceId);
    assert.equal(discovery.title,testTitle);
    for(const f of ['research-catalogue.html','research-discovery.html','research-source-checks.html','documents/research-catalogue.csv']){
      assert(read(dir,f).includes(testTitle),f+' did not reflect the fixture');
    }
    const intakeBefore=json(root,intake),intakeAfter=json(dir,intake);
    assert.equal(intakeAfter.mode,'public-metadata-digests-only');
    assert.equal(intakeAfter.inputs.catalogueSha256,digest(read(dir,hub)));
    assert.equal(intakeAfter.inputs.sourcePolicySha256,intakeBefore.inputs.sourcePolicySha256);
    const afterRow=intakeAfter.records.find(r=>r.recordId===sourceId);
    const beforeRow=intakeBefore.records.find(r=>r.recordId===sourceId);
    assert.notEqual(afterRow.chunks[0].sha256,beforeRow.chunks[0].sha256);
    assert.deepEqual(afterRow.chunks[1],beforeRow.chunks[1]);
    assert.deepEqual(intakeAfter.records.filter(r=>r.recordId!==sourceId),intakeBefore.records.filter(r=>r.recordId!==sourceId));
    assert(!read(dir,intake).includes(testTitle),'the intake manifest must not store title payloads');
    assert.equal(applyFixture(dir,edited),'no-op');
    runAll();
    assert.deepEqual(snapshot(dir,derivatives),first,'repeat regeneration drifted');

    const discoveryFile='documents/research-discovery-v1.json';
    fs.appendFileSync(path.join(dir,discoveryFile),'\n');
    const discoveryTask=tasks.find(t=>t[2].includes(discoveryFile));
    reject(dir,discoveryTask,/must equal|Expected values|drift/);
    command(dir,discoveryTask,'--write');
    assert.deepEqual(snapshot(dir,derivatives),first,'derivative repair modified other outputs');

    const verifyMetadata=tasks.find(t=>t[1].includes('scripts/phase20-3-scholarly-metadata.cjs'));
    const forged=json(dir,hub);
    forged.records.find(r=>r.id==='mra:dengue-code-deposit').identifiers.version='999.0.0';
    fs.writeFileSync(path.join(dir,hub),JSON.stringify(forged,null,2)+'\n');
    reject(dir,verifyMetadata,/Expected values|999\.0\.0/);
    command(dir,tasks[0],'--write');
    assert.deepEqual(snapshot(dir,derivatives),first,'version rejection recovery drifted');
    const verifiedVersions=projected.filter(r=>r.identifiers.version).map(r=>({id:r.id,version:r.identifiers.version}));
    assert.deepEqual(snapshot(root,guardFiles),before,'the real checkout was modified');
    const report={
      schemaVersion:1,phase:'22.3',scope:'Isolated offline rehearsal with one invented portfolio title; not an academic content update.',
      checkedDerivatives:derivatives.length,consistentChangedDerivatives:changed,
      unchangedDerivatives:derivatives.filter(f=>!changed.includes(f)).sort(),
      approvedReferences:projected.length,referenceVersions:verifiedVersions,
      passed:['baseline regeneration parity','one canonical edit','unrelated records preserved','ordered propagation',
        'replayed edit no-op','byte-identical repeat generation','stale edit conflict refused','corrupt derivative detected and repaired',
        'unverified code version refused','original public sources unchanged']
    };
    const text=JSON.stringify(report,null,2)+'\n';
    if(mode==='--write-receipt')fs.writeFileSync(path.join(root,out),text);
    else assert.equal(read(root,out),text);
    console.log('Phase 22.3: '+changed.length+' expected derivatives changed, '+(derivatives.length-changed.length)+' stayed unchanged; no public data changed.');
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
run();
