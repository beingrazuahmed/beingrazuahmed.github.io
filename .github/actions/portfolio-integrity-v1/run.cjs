'use strict';
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'../../..');
const checker=path.join(root,'scripts/portfolio-integrity.cjs');

function resolveMode(policy='local-only',event='',remote='false'){
  if(!['local-only','existing-integrity'].includes(policy)){
    throw new Error('Unrecognized portfolio integrity policy');
  }
  // A missing dispatch value is normal for non-manual events.
  if(!['','true','false'].includes(remote)) throw new Error('Invalid advisory flag');
  if(policy==='local-only') return 'local';
  return event==='schedule'||(event==='workflow_dispatch'&&remote==='true')?'advisory':'local';
}

function main(env=process.env){
  const mode=resolveMode(env.PORTFOLIO_INTEGRITY_POLICY,env.GITHUB_EVENT_NAME,env.PORTFOLIO_INTEGRITY_REMOTE);
  const args=mode==='advisory'?[checker,'--remote']:[checker];
  const result=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit',shell:false});
  if(result.error) throw result.error;
  return result.status??1;
}

if(require.main===module){
  try{process.exitCode=main();}
  catch(error){console.error(error.message);process.exitCode=1;}
}
module.exports={resolveMode};
