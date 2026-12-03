'use strict';
const assert=require('node:assert/strict');
const {resolveMode}=require('../.github/actions/portfolio-integrity-v1/run.cjs');
const cases=[
  ['local-only','push','false','local'],
  ['local-only','schedule','true','local'],
  ['local-only','workflow_dispatch','true','local'],
  ['existing-integrity','push','','local'],
  ['existing-integrity','push','true','local'],
  ['existing-integrity','schedule','','advisory'],
  ['existing-integrity','schedule','false','advisory'],
  ['existing-integrity','workflow_dispatch','true','advisory'],
  ['existing-integrity','workflow_dispatch','false','local'],
  ['existing-integrity','workflow_dispatch','','local']
];
for(const [policy,event,flag,wants] of cases) assert.equal(resolveMode(policy,event,flag),wants);
assert.equal(resolveMode(),'local');
assert.throws(()=>resolveMode('unrecognized','schedule','true'),/Unrecognized/);
assert.throws(()=>resolveMode('existing-integrity','workflow_dispatch','maybe'),/Invalid/);
console.log('Phase 22.2: ten caller cases and two rejected values passed without network requests.');
