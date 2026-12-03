'use strict';
// Independent Node consumer of the fixed, versioned Python JSON wire contract.
const assert=require('node:assert/strict'), fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {spawnSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'), worker=path.join(root,'scripts/phase18-26-isolated-worker.py');
const policy=JSON.parse(fs.readFileSync(path.join(root,'docs/phase18-26-tool-contract.json'),'utf8'));
assert.equal(createHash('sha256').update(fs.readFileSync(worker)).digest('hex'),policy.isolatedWorker.sha256);
assert.equal(policy.allowExternalConnections,false);
assert.equal(policy.allowWrites,false);
assert.equal(policy.allowCharges,false);
const python=spawnSync('python3',['-I','-S','-c','import sys; print(sys.executable)'],{
  encoding:'utf8',timeout:2000,
});
assert.equal(python.status,0);
const executable=python.stdout.trim();
assert(path.isAbsolute(executable));
const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'ask-razu-wire-'));
try{
  const call=value=>spawnSync(executable,['-I','-S','-B',worker],{
    cwd,env:{},shell:false,input:JSON.stringify(value),encoding:'utf8',timeout:2000,maxBuffer:768
  });
  for(const [caseId,summary] of [
    ['counts-a',{n:3,sum:15,min:2,max:9,mean:{numerator:5,denominator:1}}],
    ['counts-b',{n:4,sum:2,min:-2,max:2,mean:{numerator:1,denominator:2}}],
  ]){
    const result=call({version:1,caseId});
    assert.equal(result.status,0);
    assert.equal(result.stderr,'');
    assert.deepEqual(JSON.parse(result.stdout),{version:1,caseId,summary});
  }
  const rejected=call({version:1,caseId:'counts-a',values:[9,9]});
  assert.equal(rejected.status,2);
  assert.equal(rejected.stdout,'');
  assert.deepEqual(fs.readdirSync(cwd),[]);
  console.log('PASS: independent Node consumer verifies two Python summaries and rejects extra input.');
} finally {fs.rmSync(cwd,{recursive:true,force:true});}
