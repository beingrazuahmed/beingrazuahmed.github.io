'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createHash } = require('node:crypto');
const { spawn, execFileSync } = require('node:child_process');
const root = path.resolve(__dirname,'..');
const candidate='9ce75a4c62f3446f8251093f5152284c95653350';
const report='quality-artifacts/phase19-8-evidence-acceptance.json';
const node=process.execPath;
const phases = [
 {id:'19.1',kind:'public catalogue',command:[node,'scripts/phase19-1-research-catalogue.cjs','--check']},
 {id:'19.2',kind:'public consistency and offline status rehearsal',command:[node,'scripts/phase19-2-editorial-status.cjs','--check']},
 {id:'19.3',kind:'public project and method links',command:[node,'scripts/phase19-3-research-relationships.cjs','--check']},
 {id:'19.4',kind:'public citation and data exports',command:[node,'scripts/phase19-4-citation-exports.cjs','--check']},
 {id:'19.5',kind:'public guide and synthetic tests',command:[node,'scripts/phase19-5-reproducibility.cjs','--check']},
 {id:'19.6',kind:'public manifest and Git restoration rehearsal',command:[node,'scripts/phase19-6-preservation.cjs','--rehearse',candidate]},
 {id:'19.7',kind:'public comparisons of recorded observations',command:[node,'scripts/phase19-7-impact-trends.cjs','--check']},
];
const steps=[
 [node,'scripts/data-hub-v1.cjs','--write',['documents/data-hub-v1.json']],
 [node,'scripts/phase19-1-research-catalogue.cjs','--write',['research-catalogue.html']],
 [node,'scripts/phase19-2-editorial-status.cjs','--write-report',['quality-artifacts/phase19-2-editorial-status.json']],
 [node,'scripts/phase19-3-research-relationships.cjs','--write',['research-relationships.html']],
 [node,'scripts/phase19-4-citation-exports.cjs','--write',['documents/research-catalogue.csv','documents/research-citations.bib','documents/research-citations.csl.json']],
 ['python3','-I','scripts/phase18-29-scientific-computing.py','--write-report',['quality-artifacts/phase18-29-scientific-computing.json']],
 [node,'scripts/phase19-5-reproducibility.cjs','--write',['open-reproducibility.html','documents/reproducibility-index-v1.json']],
 [node,'scripts/phase19-6-preservation.cjs','--write',['documents/research-downloads-sha256.txt','documents/research-preservation-manifest-v1.json']],
 [node,'scripts/phase19-7-impact-trends.cjs','--write',['research-impact-trends.html','documents/research-impact-series-v1.json']],
];
const fileList=steps.flatMap(step=>step.at(-1));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const repoDir=execFileSync('git',['rev-parse','--absolute-git-dir'],{cwd:root,encoding:'utf8'}).trim();
const env={...process.env,GIT_DIR:repoDir};
delete env.GIT_WORK_TREE;delete env.GIT_INDEX_FILE;
function run(argv,cwd){
 return execFileSync(argv[0],argv.slice(1),{cwd,env,encoding:'utf8',maxBuffer:2*1024*1024});
}
function success(child){
 return new Promise((resolve,reject)=>{
  child.on('error',reject);
  child.on('close',code=>code===0?resolve():reject(Error(`archive process exited ${code}`)));
 });
}
async function rebuild(dir){
 const input=spawn('git',['archive',candidate],{cwd:root,env,stdio:['ignore','pipe','inherit']});
 const extract=spawn('tar',['-x','-C',dir],{stdio:['pipe','inherit','inherit']});
 input.stdout.pipe(extract.stdin);
 await Promise.all([success(input),success(extract)]);
 const originals=new Map(fileList.map(file=>[file,hash(fs.readFileSync(path.join(dir,file)))]));
 for(const name of fileList)fs.unlinkSync(path.join(dir,name));
 for(const task of steps){
  const expected=task.at(-1);
  run(task.slice(0,-1),dir);
  for(const name of expected){
   const rebuilt=hash(fs.readFileSync(path.join(dir,name)));
   assert.equal(rebuilt,originals.get(name),'clean regeneration drift: '+name);
   assert.equal(rebuilt,hash(fs.readFileSync(path.join(root,name))),'release candidate drift: '+name);
  }
 }
 return Object.fromEntries([...originals].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0));
}

async function main(){
 const mode=process.argv[2];
 assert(process.argv.length===3&&['--write-report','--check'].includes(mode),'use --write-report or --check');
 assert.equal(new Set(fileList).size,fileList.length,'duplicate generated path');
 for(const phase of phases){
  run(phase.command,root);
  console.log('PASS '+phase.id+' '+phase.kind);
 }
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'phase198-rebuild-'));
 let exact;
 try{exact=await rebuild(temp);}finally{fs.rmSync(temp,{force:true,recursive:true});}
 const policy=JSON.parse(fs.readFileSync(path.join(root,'docs/phase17-11-ask-source-policy.json'),'utf8'));
 const catalogue=JSON.parse(fs.readFileSync(path.join(root,'documents/data-hub-v1.json'),'utf8'));
 assert.equal(policy.mode,'metadata-references-only');
 assert(Object.values(policy.active_capabilities).every(p=>p===false));
 assert.equal(catalogue.records.length,5);
 assert(catalogue.records.every(r=>r.visibility==='public'&&r.rights.allowedUse==='reference_metadata'));
 const output={
  phase:'19.8',accepted_revision:candidate,
  checkpoint_suites:phases.map(({id,kind})=>({id,kind,outcome:'passed'})),
  independently_regenerated_files:Object.keys(exact).length,
  sha256_by_file:exact,approved_records:catalogue.records.length,
  private_workspaces_activated:0,external_model_calls:0,scheduled_synchronizations:0,
  scope:'Clean Git-snapshot regeneration of portfolio evidence; no publisher revalidation, physical-device certification or future-impact estimates.',
 };
 const text=JSON.stringify(output,null,2)+'\n';
 if(mode==='--write-report')fs.writeFileSync(path.join(root,report),text);
 else assert.equal(fs.readFileSync(path.join(root,report),'utf8'),text,'exact acceptance report drift');
 console.log(`Phase 19.8: all seven prior suites passed and ${Object.keys(exact).length} files regenerated byte-for-byte from the exact candidate.`);
}
main().catch(error=>{console.error(error);process.exitCode=1;});
