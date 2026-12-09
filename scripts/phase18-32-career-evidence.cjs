'use strict';
// Repository-owned data only. No HTML from the internet or untrusted JS is evaluated.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const context = vm.createContext({ window: {} }, { codeGeneration: { strings: false, wasm: false } });
const cvInputs = ['data.js', 'extra-data.js', 'coursework-data.js', 'v2-data.js'];
for (const file of cvInputs) {
  vm.runInContext(read(file), context, { filename: file, timeout: 2000 });
}
const profile = context.window.MRA_V2;
const ids = ['fastica', 'ckd', 'pust-cafeteria-dataset', 'ai-employment', 'sentiment'];
const sources = new Map();
const cards = new Map();
const html = read('publications.html');
for (const id of ids) {
  const rows = profile.outputs.filter(row => row.id === id);
  assert.equal(rows.length, 1, 'exact CV data record per selected ID');
  sources.set(id, rows[0]);
  const articles = [...html.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/gi)]
    .filter(match => match[1].includes(`id="output-${id}"`));
  assert.equal(articles.length, 1, 'exact publication card per selected ID');
  cards.set(id, articles[0]);
}

function evidence(id, source, card) {
  const [, attributes, body] = card || [];
  const [heading] = (body || '').matchAll(/<h3>([^<]+)<\/h3>/g);
  const badges = [...(body || '').matchAll(/<span class="badge">([^<]+)<\/span>/g)].map(m => m[1]);
  if (!source || source.id !== id || !heading || heading[1] !== source.title ||
      !attributes.includes(`data-output-bucket="${source.bucket}"`) ||
      !badges.includes(source.status) || !badges.includes(source.role)) {
    throw new Error('claim is not corroborated by both repository representations');
  }
  const cardIsDataset = attributes.includes('data-output-kind="dataset"');
  if (cardIsDataset !== (source.outputKind === 'dataset') ||
      (cardIsDataset && !badges.includes(`Version ${source.version}`))) {
    throw new Error('wrong record kind or dataset version');
  }
  if (source.bucket === 'published' && (!source.doi ||
      !/^https:\/\/doi\.org\/10\.\d{4,9}\/[^"\s<>]+$/.test(source.doi) ||
      !body.includes(`href="${source.doi}"`))) {
    throw new Error('missing or conflicting published DOI');
  }
  return {
    id, title: source.title, status: source.status, role: source.role, bucket: source.bucket,
    kind: cardIsDataset ? 'dataset' : 'article',
    doi: source.bucket === 'published' ? source.doi : null,
    version: cardIsDataset ? String(source.version) : null,
    link: `publications.html#output-${id}`,
  };
}

// Deliberate topic tags on verified published evidence: not credentials or eligibility.
const topicTags = new Map([
  ['fastica', ['signal-processing']],
  ['ckd', ['predictive-modeling']],
  ['pust-cafeteria-dataset', ['dataset-curation', 'image-annotation']],
]);
const DAY = 86400000;
function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === value ? parsed : NaN;
}
function match(opportunity, today, claims) {
  const review = reason => ({ result: 'not shortlisted', reason });
  if (opportunity.source !== 'fictional-reviewed-fixture' || opportunity.state !== 'open' ||
      !['collaboration', 'training'].includes(opportunity.kind)) return review('unverified or closed');
  const now = date(today), checked = date(opportunity.checked), deadline = date(opportunity.deadline);
  if (![now, checked, deadline].every(Number.isFinite) || checked > now ||
      (now - checked) / DAY > 14 || deadline <= now || checked > deadline) return review('stale or invalid date');
  if (opportunity.fee !== 0) return review('not explicitly zero fee');
  if (!Array.isArray(opportunity.requires) || !opportunity.requires.length ||
      new Set(opportunity.requires).size !== opportunity.requires.length) return review('no clear matching criteria');

  const evidenceByTopic = new Map();
  for (const claim of claims) {
    if (claim.bucket !== 'published') continue;
    for (const tag of topicTags.get(claim.id) || []) evidenceByTopic.set(tag, claim);
  }
  const missing = opportunity.requires.filter(tag => !evidenceByTopic.has(tag)).sort();
  if (missing.length) return { ...review('missing verified topic evidence'), missing };
  const matched = opportunity.requires.slice().sort().map(tag => ({
    topic: tag, record: evidenceByTopic.get(tag).link,
  }));
  return { result: 'topic match for manual review', matched,
    label: 'Fictional example; not an eligibility decision or confirmed opening' };
}

const passed = [];
function check(name, fn) { fn(); passed.push(name); }
check('CV loads the audited data files in order', () => {
  const cv = read('cv.html');
  const scripts = [...cv.matchAll(/<script\b[^>]*?\bsrc="([^"?]+)(?:\?[^"]*)?"/gi)]
    .map(m => m[1]).filter(file => cvInputs.includes(file));
  assert.deepEqual(scripts, cvInputs);
  assert.ok(cv.includes('window.MRA_V2'));
});
const claims = ids.map(id => {
  let claim;
  check(`${id}: exact title, status, role and kind corroborated`, () => {
    claim = evidence(id, sources.get(id), cards.get(id));
    assert.equal(claim.id, id);
  });
  return claim;
});
const [fastica, ckd, dataset, aiEmployment, editorial] = claims;
check('published work has exact DOI evidence', () => {
  assert.equal(fastica.doi, 'https://doi.org/10.1002/eng2.70575');
  assert.equal(ckd.doi, 'https://doi.org/10.3329/ijss.v25i2.85732');
});
check('versioned dataset stays separate from articles and preserves contributor role', () => {
  assert.equal(dataset.doi, 'https://doi.org/10.17632/fn6yhzjz83.2');
  assert.equal(dataset.kind, 'dataset');
  assert.equal(dataset.role, 'Second Contributor');
  assert.equal(dataset.version, '2');
  assert.equal(profile.datasets.filter(row => row.id === dataset.id && row.doi === dataset.doi &&
    String(row.version) === dataset.version).length, 1);
});
check('published AI employment and editorial work have distinct evidence', () => {
  assert.equal(aiEmployment.bucket, 'published');
  assert.equal(aiEmployment.doi, 'https://doi.org/10.3329/ijss.v26i2.95596');
  assert.equal(editorial.bucket, 'under-review');
  assert.equal(editorial.doi, null);
  assert.equal(claims.filter(c => c.bucket === 'published' && c.kind === 'article').length, 3);
});
for (const [name, edit] of Object.entries({
  'inflated author role': { role: 'Lead Researcher' },
  'altered title': { title: 'This is a different title' },
  'wrong DOI': { doi: 'https://doi.org/10.9999/wrong' },
  'missing DOI': { doi: '' },
  'renamed identity': { id: 'someone-else' },
  'wrong output kind': { outputKind: 'dataset' },
})) {
  check(`reject ${name}`, () => assert.throws(() =>
    evidence('fastica', { ...sources.get('fastica'), ...edit }, cards.get('fastica'))));
}
check('reject dataset version drift', () => assert.throws(() =>
  evidence(dataset.id, { ...sources.get(dataset.id), version: '3' }, cards.get(dataset.id))));
check('reject editorial item reclassified as published', () => assert.throws(() =>
  evidence(editorial.id, { ...sources.get(editorial.id), bucket: 'published' }, cards.get(editorial.id))));

const today = '2031-03-10';
const sample = { source: 'fictional-reviewed-fixture', state: 'open', kind: 'collaboration',
  checked: '2031-03-02', deadline: '2031-03-30', fee: 0,
  requires: ['signal-processing', 'image-annotation'] };
const result = match(sample, today, claims);
check('zero-fee verified sample can yield explained topic fit', () => {
  assert.equal(result.result, 'topic match for manual review');
  assert.deepEqual(result.matched.map(x => x.record), [dataset.link, fastica.link]);
  assert.deepEqual(Object.keys(result).sort(), ['label', 'matched', 'result']);
});
check('training sample can trace predictive modelling evidence', () => {
  assert.equal(match({ ...sample, kind: 'training', requires: ['predictive-modeling'] }, today, claims)
    .matched[0].record, ckd.link);
});
check('matching order does not depend on inputs', () => assert.deepEqual(
  match({ ...sample, requires: sample.requires.slice().reverse() }, today, claims.slice().reverse()), result));
for (const [name, edit, reason] of [
  ['unreviewed source', { source: 'unknown' }, 'unverified or closed'],
  ['closed listing', { state: 'closed' }, 'unverified or closed'],
  ['unsupported category', { kind: 'application' }, 'unverified or closed'],
  ['stale check', { checked: '2031-02-20' }, 'stale or invalid date'],
  ['future check', { checked: '2031-03-11' }, 'stale or invalid date'],
  ['invalid calendar date', { deadline: '2031-04-31' }, 'stale or invalid date'],
  ['deadline today with no time', { deadline: today }, 'stale or invalid date'],
  ['fee unknown', { fee: null }, 'not explicitly zero fee'],
  ['fee nonzero', { fee: 1 }, 'not explicitly zero fee'],
  ['criteria missing', { requires: [] }, 'no clear matching criteria'],
  ['criteria repeated', { requires: ['signal-processing', 'signal-processing'] }, 'no clear matching criteria'],
  ['unsupported topic', { requires: ['signal-processing', 'sentiment-analysis'] }, 'missing verified topic evidence'],
]) {
  check(`reject ${name}`, () => assert.equal(match({ ...sample, ...edit }, today, claims).reason, reason));
}
check('ineligible publication status cannot supply a topic', () => {
  const changed = claims.map(c => c.id === 'fastica' ? { ...c, bucket: 'accepted' } : c);
  assert.deepEqual(match(sample, today, changed).missing, ['signal-processing']);
});

const report = {
  phase: '18.32', checks_passed: passed.length, checks: passed,
  scope: 'repository consistency and fictional opportunities only',
  network_calls: 0, outreach: 0, applications: 0,
  publication_evidence: claims, fictional_match: result,
  script_sha256: createHash('sha256').update(fs.readFileSync(__filename)).digest('hex'),
};
const output = JSON.stringify(report, null, 2) + '\n';
const target = path.join(root, 'quality-artifacts/phase18-32-career-evidence.json');
if (process.argv.length !== 3 || !['--check', '--write-report'].includes(process.argv[2])) {
  throw new Error('expected --check or --write-report');
}
if (process.argv[2] === '--write-report') fs.writeFileSync(target, output);
else assert.equal(fs.readFileSync(target, 'utf8'), output, 'Phase 18.32 report differs; review before regenerating.');
console.log(`Phase 18.32: ${passed.length} offline career evidence checks passed.`);
