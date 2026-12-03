'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
assert.equal(process.argv.length,4);
const reports=process.argv.slice(2).map(file=>{
  const {checkedAt,...report}=JSON.parse(fs.readFileSync(file,'utf8'));
  assert(Number.isFinite(Date.parse(checkedAt)));
  assert.deepEqual(report.external,[]);
  assert.deepEqual(report.errors,[]);
  return report;
});
assert.deepEqual(reports[0],reports[1]);
console.log('Phase 22.2: shared action report matches the original local check apart from its timestamp.');
