'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file));
const hash = buffer => createHash('sha256').update(buffer).digest('hex');
const parse = file => JSON.parse(read(file));
const candidate = '3afed3e50e1473f19d0bd62f0099b049a9e2b82f';
const staticFiles = [
  'ask-razu.html', 'publications.html', 'docs/phase17-11-ask-source-policy.json',
  'docs/phase18-23-public-core.json', 'docs/phase18-27-workspace-policy.json',
  'quality-artifacts/phase18-35-integrated-trials.json',
];
const html = read('ask-razu.html').toString();
const assets = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi)].map(m => m[1]);
const styles = [...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"/gi)].map(m => m[1]);
const tagged = [...assets, ...styles];

const checks = [];
function check(name, condition) {
  assert(condition, name);
  checks.push(name);
}
check('public entry has only local flat script and style paths', tagged.length > 15 && tagged.every(
  v => /^[a-z0-9.-]+\.(?:css|js)(?:\?v=[a-z0-9-]+)?$/i.test(v)));
check('no inline JavaScript on public entry', (html.match(/<script\b/gi) || []).length === assets.length);
check('no direct reference to private fixture or private workspace route',
  !/command-center|workspace-foundation|integrated-trials|ask-source-policy/i.test(html));
check('no file picker or embedded frame in public entry', !/<iframe\b|\btype\s*=\s*["']file["']/i.test(html));
check('public records are usable without scripts', [
  'publications.html#published-articles', 'publications.html#published-dataset',
  'publications.html#citation-export',
].every(url => html.includes(`href="${url}"`)));
for (const file of ['ask-public-core.js', 'ask-razu-ui.js', 'ask-razu-ui.css', 'ask-local-voice.js']) {
  check(`public cache pin matches exact bytes: ${file}`, tagged.includes(`${file}?v=${hash(read(file)).slice(0, 12)}`));
}

const core = parse('docs/phase18-23-public-core.json');
check('public core remains read-only with local browsing fallback',
  core.mode === 'browser-read-only' && core.allowed.includes('static-browse-fallback'));
check('no live external models, private access, background jobs or billing in public release',
  ['external-model', 'private-research', 'background-jobs', 'billing', 'writes',
    'visitor-query-storage'].every(mode => core.disabled.includes(mode)));
const sources = parse('docs/phase17-11-ask-source-policy.json');
check('public source handling remains metadata-only',
  sources.mode === 'metadata-references-only' && Object.keys(sources.active_capabilities).length === 6 &&
  Object.values(sources.active_capabilities).every(value => value === false));
check('five approved records only; no private or full-text intake',
  sources.records.length === 5 &&
  sources.records.every(r => r.visibility === 'public' && r.allowed_use === 'reference_metadata'));
const workspace = parse('docs/phase18-27-workspace-policy.json');
check('workspace policy never activates live access, routes, accounts or connectors',
  ['liveEnabled', 'publicRoutes', 'realIdentityProvider', 'privateDataConnection',
    'networkIntegrations', 'scheduledWork'].every(key => workspace[key] === false));
check('workspace approval boundary and zero billing remain intact',
  workspace.chargedCents === 0 && workspace.futureInitialRelease === 'owner-only-requires-separate-approval');
const trial = parse('quality-artifacts/phase18-35-integrated-trials.json');
check('integrated trial snapshot used six offline trials and no outside action',
  trial.trials.length === 6 && trial.checks_passed === 34 &&
  trial.real_agents === 0 && trial.live_model_calls === 0 && trial.external_actions === 0);

const files = [...new Set([...staticFiles, ...tagged.map(v => v.split('?')[0])])].sort();
const fileHashes = Object.fromEntries(files.map(file => [file, hash(read(file))]));
const report = {
  phase: '18.36', accepted_candidate: candidate, checked_files: files.length,
  checks_passed: checks.length, checks, sha256_by_file: fileHashes,
  production_rollback: false, private_workspace_enabled: false,
  certification_scope: 'public entry and policies; separate fixture and browser tests required',
};
const target = path.join(root, 'quality-artifacts/phase18-36-release-acceptance.json');
const output = JSON.stringify(report, null, 2) + '\n';
if (process.argv.length !== 3 || !['--write-report', '--check', '--check-current'].includes(process.argv[2])) throw new Error('expected --write-report, --check (historical), or --check-current');
if (process.argv[2] === '--write-report') fs.writeFileSync(target, output);
else if (process.argv[2] === '--check') assert.equal(fs.readFileSync(target, 'utf8'), output, 'accepted release changed; use the historical checkout');
else {
  // Preserve the historical acceptance artifact. Only the three reviewed
  // public journal-analytics assets are added to the current entry scope.
  const historical = Object.keys(parse('quality-artifacts/phase18-36-release-acceptance.json').sha256_by_file);
  const reviewedAdditions = [
    'publication-intelligence-ui.js',
    'publication-intelligence.css',
    'publication-intelligence.js',
  ];
  assert.deepEqual(Object.keys(fileHashes), [...new Set([...historical, ...reviewedAdditions])].sort(),
    'public release file scope unexpectedly changed');
  // Require each approved addition to be directly referenced by the public entry.
  for (const file of reviewedAdditions) {
    assert(tagged.some(asset => asset.split('?')[0] === file), 'missing reviewed public asset: ' + file);
  }
}
console.log(`Phase 18.36: ${checks.length} acceptance checks across ${files.length} pinned files.`);
