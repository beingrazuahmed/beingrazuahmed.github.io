'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const FILE = 'quality-artifacts/phase19-2-editorial-status.json';
const issuerByTarget = new Map([
  ['under-review', 'editorial-notice'], ['revision', 'editorial-notice'],
  ['accepted', 'editorial-notice'], ['in-production', 'production-notice'],
  ['published', 'publisher-record'], ['withdrawn', 'withdrawal-notice'],
]);
const transitions = new Map([
  ['submitted', ['under-review', 'withdrawn']],
  ['under-review', ['revision', 'accepted', 'withdrawn']],
  ['revision', ['under-review', 'accepted', 'withdrawn']],
  ['accepted', ['in-production', 'published', 'withdrawn']],
  ['in-production', ['published', 'withdrawn']],
  ['published', []], ['withdrawn', []],
]);
const statuses = new Map([
  ['Published', 'published'],
  ['Accepted — In Production', 'in-production'],
  ['Accepted', 'accepted'],
  ['Editor Invited', 'under-review'], ['Under Review', 'under-review'],
  ['Under Revision', 'revision'], ['Awaiting Admin Processing', 'submitted'],
]);
const validDoi = /^10\.\d{4,9}\/[a-z0-9.()_/-]+$/i;
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const plain = value => value.replace(/&amp;/g, '&').replace(/&#039;|&apos;/g, "'").replace(/&#8212;|&mdash;/g, '—').trim();

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const stamp = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0,10) === value;
}

// Transition decisions are typed and do not inspect or expose correspondence.
// A receipt here is a fixture check, not real identity or authorization.
function propose(record, evidence, asOf) {
  const fields = ['on', 'record', 'fromRevision', 'kind', 'supports', 'doi', 'visibility'];
  if (!evidence || Object.keys(evidence).sort().join(',') !== fields.sort().join(',')) {
    throw Error('unsupported evidence shape');
  }
  if (evidence.record !== record.id || evidence.fromRevision !== record.revision ||
      !transitions.get(record.state)?.includes(evidence.supports) ||
      issuerByTarget.get(evidence.supports) !== evidence.kind || evidence.visibility !== 'approved-metadata') {
    throw Error('evidence does not support this permitted transition');
  }
  if (![asOf, record.on, evidence.on].every(validDate) || evidence.on < record.on || evidence.on > asOf) {
    throw Error('invalid or out-of-order dates');
  }
  if (evidence.supports === 'published' ?
      typeof evidence.doi !== 'string' || !validDoi.test(evidence.doi) :
      evidence.doi !== null) {
    throw Error('DOI requires a supported publication record');
  }
  return {
    record: record.id, priorRevision: record.revision, from: record.state,
    to: evidence.supports, evidenceDay: evidence.on, doi: evidence.doi,
    evidenceDigest: digest(fields.map(k => evidence[k])),
  };
}
function accept(record, plan, evidence, asOf, receipt) {
  const expected = propose(record, evidence, asOf);
  if (digest(expected) !== digest(plan) ||
      receipt?.role !== 'fixture-independent-reviewer' ||
      receipt.approvedDigest !== digest(expected)) throw Error('exact reviewed evidence required');
  return { id: record.id, state: plan.to, revision: record.revision + 1, on: plan.evidenceDay };
}

const files = ['data.js', 'extra-data.js', 'coursework-data.js', 'v2-data.js'];
const vmContext = vm.createContext({ window: {} }, { codeGeneration: { strings:false, wasm:false } });
for (const file of files) vm.runInContext(read(file), vmContext, { filename:file, timeout:3000 });
const outputs = vmContext.window.MRA_V2.outputs;
const html = read('publications.html');
const checks = [];
function check(label, fn) { fn(); checks.push(label); }
const publicRecords = [];
const seen = new Set();
const pattern = /<article\b([^>]*\bid="output-([^"]+)"[^>]*)>([\s\S]*?)<\/article>/gi;
for (const [, attrs, id, body] of html.matchAll(pattern)) {
  const matches = outputs.filter(o => o.id === id);
  check(id + ': card has one canonical record, identical stage and title', () => {
    assert.equal(matches.length, 1);
    assert(!seen.has(id)); seen.add(id);
    const row = matches[0];
    const stage = attrs.match(/data-output-bucket="([^"]+)"/)?.[1];
    const title = body.match(/<h3>([^<>]+)<\/h3>/)?.[1];
    const badge = body.match(/<span class="badge">([^<>]+)<\/span>/)?.[1];
    assert.equal(plain(title), row.title);
    assert.equal(plain(badge), row.status);
    assert.equal(stage, row.bucket);
    assert(statuses.has(row.status), 'Unknown editorial display label');
  });
  const row = matches[0];
  const isData = row.outputKind === 'dataset';
  const state = statuses.get(row.status);
  check(id + ': classification does not overstate publication', () => {
    const expectedBucket = state === 'published' ? 'published' :
      ['accepted','in-production'].includes(state) ? 'accepted' : 'under-review';
    assert.equal(row.bucket, expectedBucket);
    const kind = attrs.match(/data-output-kind="([^"]+)"/)?.[1];
    assert.equal(kind === 'dataset', isData);
    if (state === 'published') {
      const clean = row.doi?.replace(/^https:\/\/doi\.org\//,'');
      assert.match(clean, validDoi);
      assert(body.includes(`href="${row.doi}"`), 'DOI link missing from published card');
    } else {
      assert.equal(row.doi ?? null, null);
      assert(!/href="https:\/\/doi\.org\//.test(body), 'non-publication card presented a DOI link');
    }
  });
  publicRecords.push({ id, kind: isData ? 'dataset' : 'article', bucket: row.bucket, label: row.status, doi: row.doi ?? null });
}
check('all canonical output IDs appear once in publication cards', () => assert.equal(seen.size, outputs.length));
const catalogue = JSON.parse(read('documents/data-hub-v1.json'));
const approved = catalogue.records.filter(r => ['publisher-article','dataset-record'].includes(r.kind));
check('every Data Hub publication label is linked to its approved published record', () => {
  assert.equal(approved.length, 3);
  for (const row of approved) {
    const canonical = outputs.find(x => x.id === row.lineage.canonicalId);
    assert.equal(row.status, 'published');
    assert.equal(row.rights.allowedUse, 'reference_metadata');
    assert.equal(canonical.bucket, 'published');
    assert.equal(canonical.doi, 'https://doi.org/' + row.identifiers.doi);
  }
});

const record = { id:'toy-study', state:'under-review', revision:2, on:'2030-02-01' };
const now = '2030-02-20';
const notice = { record:record.id, fromRevision:2, on:'2030-02-10', kind:'editorial-notice',
  supports:'accepted', visibility:'approved-metadata', doi:null };
const plan = propose(record,notice,now);
const reviewer = { role:'fixture-independent-reviewer', approvedDigest:digest(plan) };
check('editorial notice yields a reviewable acceptance plan, not publication', () => {
  assert.equal(plan.to,'accepted'); assert.equal(plan.doi,null); assert.equal(record.state,'under-review');
});
for (const [why, edit] of [
  ['wrong record', {record:'other-study'}], ['outdated revision', {fromRevision:1}],
  ['private evidence', {visibility:'private'}], ['unreviewed evidence', {visibility:'unreviewed'}],
  ['invalid date', {on:'2030-02-30'}], ['future date', {on:'2030-02-25'}],
  ['backdated notice', {on:'2030-01-30'}], ['extra source text', {body:'fixture only'}],
  ['unapproved DOI on acceptance', {doi:'10.9999/toy-release'}],
  ['wrong source type for acceptance', {kind:'production-notice'}],
  ['skip acceptance', {supports:'published',kind:'publisher-record',doi:'10.9999/toy-release'}],
]) check('reject ' + why, () => assert.throws(() => propose(record,{...notice,...edit},now)));
check('missing or wrong reviewer rejected', () => {
  assert.throws(() => accept(record,plan,notice,now,null));
  assert.throws(() => accept(record,plan,notice,now,{...reviewer,role:'author'}));
});
check('source changes after review require another approval', () =>
  assert.throws(() => accept(record,plan,{...notice,on:'2030-02-11'},now,reviewer)));
check('altered plan cannot reuse approval', () =>
  assert.throws(() => accept(record,{...plan,to:'published'},notice,now,reviewer)));
const accepted = accept(record,plan,notice,now,reviewer);
check('accepted fixture advances revision without mutating prior state', () =>
  assert.deepEqual(accepted,{id:record.id,state:'accepted',revision:3,on:'2030-02-10'}));
check('old transition cannot be replayed onto advanced record', () =>
  assert.throws(() => accept(accepted,plan,notice,now,reviewer)));
const production = {...notice,fromRevision:3,on:'2030-02-11',kind:'production-notice',supports:'in-production'};
check('production notice remains in accepted family; no publication DOI', () => {
  const staged = propose(accepted,production,now); assert.equal(staged.to,'in-production'); assert.equal(staged.doi,null);
});
const publisher = {...production,on:'2030-02-15',kind:'publisher-record',supports:'published',doi:'10.9999/toy-release'};
check('publication needs matching publisher evidence and DOI', () => {
  assert.throws(() => propose(accepted,{...publisher,doi:null},now));
  assert.throws(() => propose(accepted,{...publisher,kind:'production-notice'},now));
  assert.equal(propose(accepted,publisher,now).doi,publisher.doi);
});
check('revision notices can send a draft back to review without publishing', () => {
  const revisedPlan = propose(record,{...notice,supports:'revision'},now);
  const revised = accept(record,revisedPlan,{...notice,supports:'revision'},now,
    {...reviewer,approvedDigest:digest(revisedPlan)});
  assert.equal(revised.state,'revision');
  assert.equal(propose(revised,{...notice,fromRevision:3,supports:'under-review'},now).to,'under-review');
});
check('withdrawal before publication requires the correct evidence type', () => {
  assert.throws(() => propose(record,{...notice,supports:'withdrawn'},now));
  assert.equal(propose(record,{...notice,kind:'withdrawal-notice',supports:'withdrawn'},now).to,'withdrawn');
});
check('published state does not silently revert to editorial review', () =>
  assert.throws(() => propose({...accepted,state:'published'},
    {...production,kind:'editorial-notice',supports:'under-review'},now)));
check('withdrawn state cannot be silently reinstated', () =>
  assert.throws(() => propose({...record,state:'withdrawn'},notice,now)));

const report = { phase:'19.2', checked_cards:publicRecords.length, policy_backed_publications:approved.length,
  checks_passed:checks.length, checks, public_status_snapshot:publicRecords,
  transition_scope:'invented typed evidence only; nothing applied', external_calls:0, records_changed:0,
  script_sha256:createHash('sha256').update(fs.readFileSync(__filename)).digest('hex') };
const rendered = JSON.stringify(report,null,2)+'\n';
if (process.argv.length !== 3 || !['--check','--write-report'].includes(process.argv[2])) throw Error('use --check or --write-report');
if (process.argv[2] === '--write-report') fs.writeFileSync(path.join(root,FILE),rendered);
else assert.equal(read(FILE),rendered,'editorial snapshot drift: review status evidence and parity before regenerating');
console.log(`Phase 19.2: ${checks.length} checks, ${publicRecords.length} public cards, ${approved.length} policy-backed catalogue publication records.`);
