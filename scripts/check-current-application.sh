#!/usr/bin/env bash
# Read-only check of the dated application package and legacy CV against current public records.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/phase21-3-check-application.py
node scripts/phase21-3-ats-page.cjs --check
node <<'NODE'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx={window:{}};
for(const file of ['data.js','extra-data.js','coursework-data.js','v2-data.js'])vm.runInNewContext(fs.readFileSync(file,'utf8'),ctx,{filename:file,timeout:5000});
const {pdf}=require('./scripts/academic-cv-pdf-core.cjs')(ctx.window.MRA_V2);
assert(fs.readFileSync('documents/Md. Razu Ahmed CV.pdf').equals(Buffer.from(pdf,'latin1')),'Legacy CV differs from current record');
console.log('PASS: exact current legacy CV bytes');
NODE
