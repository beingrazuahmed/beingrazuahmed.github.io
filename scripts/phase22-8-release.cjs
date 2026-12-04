'use strict';
const assert = require('node:assert/strict');
const {execFile, execFileSync} = require('node:child_process');
const run = require('node:util').promisify(execFile);
const {createHash} = require('node:crypto');
const {readFileSync, writeFileSync} = require('node:fs');
const {resolve} = require('node:path');

const root = resolve(__dirname, '..');
const baseline = 'a8dcbda582c593e2d0eed2b27554cc97b1b5ac39';
const receipt = 'quality-artifacts/phase22-8-handover.json';
const handover = 'docs/PHASE22-8-HANDOVER.md';
const phases = [19,14,36,8,8,8,8];
const plan = 'docs/PORTFOLIO-4-FINAL-PLAN.md';
const evidence = [
  'docs/PHASE16-19-EXACT-RELEASE.md', 'docs/PHASE17-14-SECURITY-REGRESSION.md',
  'quality-artifacts/phase18-36-release-acceptance.json', 'quality-artifacts/phase19-8-evidence-acceptance.json',
  'quality-artifacts/phase20-8-acceptance.json', 'quality-artifacts/phase21-8-acceptance.json',
  'quality-artifacts/phase22-1-workflow-inventory.json', 'docs/PHASE22-2-VALIDATION-ORCHESTRATION.md',
  'quality-artifacts/phase22-3-data-hub-rehearsal.json', 'quality-artifacts/phase22-4-public-index-release.json',
  'docs/PHASE22-5-MAINTENANCE.md', 'quality-artifacts/phase22-6-recovery.json',
  'quality-artifacts/phase22-7-regression.json',
];
const publicFiles = [
  'index.html', 'profile.html', 'publications.html', 'research.html', 'network.html', 'dashboard-live.html',
  'research-focus.html', 'research-methods.html', 'research-case-studies.html', 'research-catalogue.html',
  'research-discovery.html', 'documents/research-discovery-v1.json', 'documents/data-hub-v1.json',
  'documents/research-citations.bib', 'documents/research-citations.csl.json', 'ask-razu.html',
  'ask-public-core.js', 'ask-razu-ui.js', 'portfolio-guide.html', 'portfolio-guide-bn.html',
  'cv.html', 'ats-resume.html',
  ...['academic-cv.pdf','academic-cv.docx','ats-resume.pdf','ats-resume.docx'].map(x=>'documents/application-2026-12-03/'+x),
  'terms.html', 'copyright.html', 'privacy.html', '.well-known/security.txt', 'sitemap.xml', handover, plan,
];
const read = name => readFileSync(resolve(root, name));
const json = name => JSON.parse(read(name));
const hash = buf => createHash('sha256').update(buf).digest('hex');
const hashes = files => Object.fromEntries([...new Set(files)].sort().map(x => [x, hash(read(x))]));

function buildReceipt() {
  const ids = [...read(plan).toString().matchAll(/^(1[6-9]|2[0-2])\.(\d+) /gm)].map(x => x[1]+'.'+x[2]);
  const want = phases.flatMap((n,i)=>Array.from({length:n},(_,j)=>(i+16)+'.'+(j+1)));
  assert.deepEqual(ids, want, 'roadmap numbering drift');
  const inventory = json(evidence[6]).routineCoverage;
  const index = json(evidence[9]);
  const recovery = json(evidence[11]);
  const regression = json(evidence[12]);
  assert.deepEqual([inventory.verifiedAutomatedTasks, inventory.eligibleTasks], [6,8]);
  assert.equal(index.verifiedSourcesSummary.approvedPublicReferences, 5);
  assert.equal(index.externalProviderEnabled, false);
  assert.equal(index.automaticSyncEnabled, false);
  assert.equal(index.budgetCents, 0);
  assert.equal(recovery.filesVerified, 30);
  assert.equal(recovery.productionWritesDuringDrill, 0);
  assert.deepEqual(regression.productionBrowserLab,
    {routeVisits:534,interactionsPassed:90,renderedLinkFindings:0,automatedAccessibilityRuleFindings:0});
  assert.match(read('copyright.html').toString(), /Md\. Razu Ahmed\. All rights reserved\./);
  return {schemaVersion:1,phase:'22.8',preparedOnUtc:'2026-12-04',baselineRevision:baseline,
    scope:'Public static portfolio plus reviewed local tooling and handover. Live parity is a separate post-deploy check.',
    roadmapCheckpoints:ids.length, phases:phases.map((count,i)=>({phase:i+16,checkpoints:count})),
    publicReferenceCount:5, externalProviderEnabled:false, newSpendingCents:0, newSchedules:false,
    automationBaseline:{verifiedAutomated:6,scopeTotal:8,liveParity:'manual',publicCoreRecovery:'manual'},
    publicCoreRecovery:{files:30,scope:'limited public text; not a full-site backup',verifiedArchiveSha256:recovery.archiveSha256},
    browserLab:regression.productionBrowserLab,
    historicalEvidenceSha256:hashes(evidence),
    comparePublicFilesSha256:hashes(publicFiles)};
}

async function verifyLive(expectedSha, report) {
  assert.match(expectedSha ?? '', /^[0-9a-f]{40}$/);
  const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
  assert.equal(git('rev-parse', 'HEAD'), expectedSha, 'use the exact accepted checkout');
  assert.equal(git('rev-parse', 'HEAD^'), baseline, 'unexpected release parent');
  const manifest = {...report.comparePublicFilesSha256,[receipt]:hash(read(receipt))};
  const rows = Object.entries(manifest);
  for (let pos = 0; pos < rows.length; pos += 4) {
    await Promise.all(rows.slice(pos,pos+4).map(async ([file,want]) => {
      const url = new URL(file,'https://beingrazuahmed.github.io/');
      url.searchParams.set('release',expectedSha);
      let bytes;
      try {
        ({stdout:bytes} = await run('curl',['-fsS','--compressed','--max-time','12','-H','Cache-Control: no-cache',url.href],{encoding:'buffer',maxBuffer:4*1024*1024}));
      } catch {
        throw Error('Public file unavailable: '+file);
      }
      assert.equal(hash(bytes),want,'Live bytes differ: '+file);
    }));
  }
  console.log(rows.length+' public files match release '+expectedSha+'.');
}

async function main() {
  const mode = process.argv[2];
  const record = buildReceipt();
  const encoded = JSON.stringify(record,null,2)+'\n';
  if (mode==='--write'&&process.argv.length===3) {
    writeFileSync(resolve(root,receipt),encoded,{flag:'wx'});
  } else if (mode==='--check'&&process.argv.length===3) {
    assert.equal(read(receipt).toString(),encoded,'handover manifest drift');
  } else if (mode==='--live'&&process.argv.length===4) {
    assert.equal(read(receipt).toString(),encoded,'handover manifest drift');
    await verifyLive(process.argv[3],record);
  } else throw Error('Use --check, --write or --live RELEASE_SHA');
  console.log('Phase 22.8: '+record.roadmapCheckpoints+' roadmap checkpoint IDs and '+publicFiles.length+' handover file hashes.');
}
main().catch(err=>{console.error(err.message);process.exitCode=1;});
