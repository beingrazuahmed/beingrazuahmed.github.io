'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..');
const report='quality-artifacts/phase20-8-acceptance.json';
const n=process.execPath;
const phases=[
 ['20.1', 'Technical and accessible discovery', ['python3','-I','scripts/phase20-1-discovery.py']],
 ['20.2', 'Public DOI and ORCID reconciliation', [n,'scripts/phase20-2-identifiers.cjs']],
 ['20.3', 'Scholarly metadata contract', [n,'scripts/phase20-3-scholarly-metadata.cjs','--check']],
 ['20.4', 'Evidence-backed research graph', [n,'scripts/phase20-4-evidence-graph.cjs','--check']],
 ['20.5', 'Crawler and public data integrity', ['python3','-I','scripts/phase20-5-crawler.py']],
 ['20.6', 'Explainable public research finder', [n,'scripts/phase20-6-public-discovery.cjs','--check']],
 ['20.7', 'Dated source checks and language access', [n,'scripts/phase20-7-source-checks.cjs','--check']],
];
const tasks=[
 [n,'scripts/data-hub-v1.cjs','--write',['documents/data-hub-v1.json']],
 ['python3','-I','scripts/phase18-8-metadata-intake.py','--write',['documents/data-hub-intake-v1.json']],
 [n,'scripts/phase19-1-research-catalogue.cjs','--write',['research-catalogue.html']],
 [n,'scripts/phase19-3-research-relationships.cjs','--write',['research-relationships.html']],
 [n,'scripts/phase19-4-citation-exports.cjs','--write',['documents/research-catalogue.csv','documents/research-citations.bib','documents/research-citations.csl.json']],
 [n,'scripts/phase19-5-reproducibility.cjs','--write',['open-reproducibility.html','documents/reproducibility-index-v1.json']],
 [n,'scripts/phase19-6-preservation.cjs','--write',['documents/research-preservation-manifest-v1.json','documents/research-downloads-sha256.txt']],
 [n,'scripts/phase20-3-scholarly-metadata.cjs','--write',['documents/scholarly-metadata-v1.jsonld']],
 [n,'scripts/phase20-4-evidence-graph.cjs','--write',['research-evidence-graph.html','documents/research-evidence-graph-v1.json']],
 [n,'scripts/phase20-6-public-discovery.cjs','--write',['research-discovery.html','documents/research-discovery-v1.json']],
 [n,'scripts/phase20-7-source-checks.cjs','--write',['research-source-checks.html']],
];
const generated=tasks.flatMap(x=>x.at(-1));
assert.equal(generated.length,new Set(generated).size);
const fingerprint=(dir,file)=>createHash('sha256').update(fs.readFileSync(path.join(dir,file))).digest('hex');
const json=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
function run(argv,cwd){
  execFileSync(argv[0],argv.slice(1),{cwd,stdio:'inherit',timeout:60000});
}
const mode=process.argv[2];
assert(['--write','--check','--check-current'].includes(mode));
for(const [id,label,cmd] of phases){run(cmd,root);console.log('PASS '+id+' '+label);}
run([n,'scripts/phase18-36-release-acceptance.cjs',mode==='--check-current'?'--check-current':'--check'],root);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'phase208-clean-'));
const hashes=Object.fromEntries([...generated].sort().map(f=>[f,fingerprint(root,f)]));
try{
  fs.cpSync(root,dir,{recursive:true,filter:p=>!['.git','node_modules','portfolio-integrity-report.json'].includes(path.relative(root,p).split(path.sep)[0])});
  for(const f of generated)fs.unlinkSync(path.join(dir,f));
  for(const cmd of tasks){
    run(cmd.slice(0,-1),dir);
    for(const f of cmd.at(-1)) assert.equal(fingerprint(dir,f),hashes[f],f+' independent regeneration drift');
  }
}finally{fs.rmSync(dir,{recursive:true,force:true});}
const scope=json('docs/phase17-11-ask-source-policy.json');
assert(Object.values(scope.active_capabilities).every(x=>x===false));
assert.equal(scope.records.length,5);
const output={
 schemaVersion:1,phase:'20.8',
 checkpoints:phases.map(([id,name])=>({id,name,staticResult:'passed'})),
 regeneratedFiles:generated.length,sha256ByFile:hashes,
 manualSourceObservationDate:json('quality-artifacts/phase20-7-source-observations.json').observedOn,
 approvedReferences:scope.records.length,
 scheduledChecksAdded:0,sourceScopeChanged:false,
 scope:'Local byte regeneration and release browser checks. No index ranking, production model, or new source observations are asserted.',
 relatedFollowUp:'The shared legacy desktop navigation can start Tab inside the menu on the five routes documented in 20.1. The four standalone evidence routes have native skip targets.',
};
const payload=JSON.stringify(output,null,2)+'\n';
if(mode==='--write')fs.writeFileSync(path.join(root,report),payload);
else if(mode==='--check')assert.equal(fs.readFileSync(path.join(root,report),'utf8'),payload,'historical acceptance report drift');
else {
 const old=json(report);
 assert.deepEqual(Object.keys(old.sha256ByFile).sort(),Object.keys(hashes).sort());
 assert.deepEqual(old.checkpoints,output.checkpoints);
 assert.equal(old.approvedReferences,output.approvedReferences);
}
console.log(`Phase 20.8: all seven static gates and ${generated.length} exact regenerated files.`);
