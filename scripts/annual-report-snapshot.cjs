#!/usr/bin/env node
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),ctx={window:{}};
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','annual-report-data.js'])vm.runInNewContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
const r=ctx.window.MRA_ANNUAL_REPORT.build();if(r.date!=='30 November 2026')throw Error('This dated edition requires the 30 November 2026 source snapshot. Create a new version for later dates.');
process.stdout.write(JSON.stringify(r));
