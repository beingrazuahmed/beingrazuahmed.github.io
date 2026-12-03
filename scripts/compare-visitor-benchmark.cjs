'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
function compare(baseline,current){
  assert.equal(current.scope,baseline.scope);
  assert.equal(current.profiles.length,baseline.profiles.length);
  const fields=['id','width','height'];
  for(let i=0;i<baseline.profiles.length;i++){
    const before=baseline.profiles[i],after=current.profiles[i];
    for(const f of fields) assert.equal(after[f],before[f],f);
    for(const k of ['tested','noH1','multiH1','maxOverflow']){
      assert(Number.isInteger(after[k])&&after[k]>=0,after.id+': '+k);
    }
    assert(after.tested>=before.tested,after.id+': route coverage shrank');
    for(const k of ['noH1','multiH1','maxOverflow']){
      assert(after[k]<=before[k],after.id+': regression in '+k);
    }
    assert.deepEqual(Object.keys(after.taskActions).sort(),Object.keys(before.taskActions).sort());
    for(const [task,actions] of Object.entries(before.taskActions)){
      const next=after.taskActions[task];
      assert(Number.isInteger(next)&&next>0&&next<=actions,after.id+': visitor task regressed: '+task);
    }
  }
  return {
    layouts:current.profiles.reduce((sum,p)=>sum+p.tested,0),
    visitorTasks:current.profiles.reduce((sum,p)=>sum+Object.keys(p.taskActions).length,0),
    maximumOverflow:Math.max(...current.profiles.map(p=>p.maxOverflow)),
  };
}
if(require.main===module){
  assert.equal(process.argv.length,4);
  const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
  const result=compare(read(process.argv[2]),read(process.argv[3]));
  console.log('Visitor benchmark: no measured regression. '+JSON.stringify(result));
}
module.exports={compare};
