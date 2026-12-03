'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const COPY = Object.freeze({
  en: Object.freeze({ noMatch: 'No verified match. Try typing or browse public records.',
    datasets: 'Browse datasets', publications: 'Browse publications' }),
  bn: Object.freeze({ noMatch: 'যাচাই করা কোনো ফল মেলেনি। লিখে চেষ্টা করুন অথবা উন্মুক্ত রেকর্ড দেখুন।',
    datasets: 'ডেটাসেট দেখুন', publications: 'প্রকাশনা দেখুন' }),
});
const PUBLIC = Object.freeze({
  datasets: 'publications.html#published-dataset',
  publications: 'publications.html#published-articles',
});
const QUERIES = Object.freeze([
  ['show datasets', 'datasets'], ['show publications', 'publications'],
  ['ডেটাসেট দেখাও', 'datasets'], ['প্রকাশনা দেখাও', 'publications'],
  ['dataset dekhao', 'datasets'], ['publication dekhao', 'publications'],
].map(Object.freeze));
const FALLBACKS = ['unverified medical advice', 'show datasets then submit', ''];
const shape = ({ id, version, compute }) => Object.freeze({ id, version, compute, mode: 'fixture-local', cents: 0 });
const prior = shape({ id: 'fixture-array', version: 1, compute: q => QUERIES.find(([key]) => key === q)?.[1] ?? null });
const table = new Map(QUERIES.map(([q, id]) => [q.split(' ').join('|'), id]));
const candidate = shape({ id: 'fixture-index', version: 2, compute: q => table.get(q.split(' ').join('|')) ?? null });
const broken = shape({ id: 'fixture-broken', version: 2, compute: q => q ? 'https://not-a-local-record.invalid' : null });
const degraded = shape({ id: 'fixture-degraded', version: 2, compute: q => q === 'dataset dekhao' ? null : prior.compute(q) });
// Only this reviewed bundled fixture registry supplies executable functions.
const registry = new Map([prior, candidate, broken, degraded].map(adapter => [adapter.id, adapter]));
const normalize = value => typeof value === 'string' && value.length <= 100 ?
  value.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ') : '';
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function settings() {
  let value = { locale: 'en', presentation: 'standard' };
  return Object.freeze({
    get: () => ({ ...value }),
    select(next) {
      if (!next || typeof next !== 'object' ||
          Object.keys(next).some(key => !['locale', 'presentation'].includes(key))) return false;
      const proposed = { ...value, ...next };
      if (typeof proposed.locale !== 'string' || !Object.hasOwn(COPY, proposed.locale) || !['standard', 'plain-text'].includes(proposed.presentation)) return false;
      value = proposed;
      return true;
    },
    reset() { value = { locale: 'en', presentation: 'standard' }; },
  });
}

function adapterFor(spec) {
  const adapter = registry.get(spec?.id);
  if (!adapter || spec.version !== adapter.version || spec.mode !== 'fixture-local' ||
      spec.mode !== adapter.mode || spec.cents !== 0 || spec.cents !== adapter.cents) {
    throw new Error('unapproved fixture adapter or cost');
  }
  return adapter;
}
function metadata({ id, version, mode, cents }) { return { id, version, mode, cents }; }

function evaluate(adapter, q, preferences) {
  const key = adapter.compute(normalize(q));
  if (key !== null && !Object.hasOwn(PUBLIC, key)) throw new Error('adapter returned an unsupported record');
  const locale = preferences.locale, text = COPY[locale];
  return { locale, direction: 'ltr', presentation: preferences.presentation,
    state: key ? 'matched' : 'no-match', label: key ? text[key] : text.noMatch,
    href: key ? PUBLIC[key] : null };
}

function gate(active, target) {
  const outcomes = [];
  for (const locale of ['en', 'bn']) {
    for (const presentation of ['standard', 'plain-text']) {
      for (const [q, answer] of [...QUERIES, ...FALLBACKS.map(q => [q, null])]) {
        const expected = answer ? PUBLIC[answer] : null;
        const prefs = { locale, presentation };
        const previous = evaluate(active, q, prefs), next = evaluate(target, q, prefs);
        if (previous.href !== expected || next.href !== expected ||
            JSON.stringify(previous) !== JSON.stringify(next)) throw new Error('fixture regression');
        outcomes.push(next);
      }
    }
  }
  return { from: metadata(active), to: metadata(target), cases: outcomes.length, outcomeDigest: digest(outcomes) };
}

function migration() {
  let active = prior, rollback = null, revision = 1;
  return Object.freeze({
    current: () => metadata(active),
    prepare(spec) { return { ...gate(active, adapterFor(spec)), revision }; },
    apply(plan, review) {
      if (!review || review.role !== 'fixture-reviewer' || review.approvedDigest !== digest(plan)) {
        throw new Error('exact reviewed migration required');
      }
      if (rollback) throw new Error('revert the experimental switch before another migration');
      const verified = this.prepare(plan.to);
      if (digest(verified) !== digest(plan)) throw new Error('stale or altered migration');
      rollback = active;
      active = adapterFor(plan.to);
      revision++;
      return metadata(active);
    },
    revert() {
      if (!rollback) throw new Error('no checkpoint to revert');
      active = rollback;
      rollback = null;
      revision++;
      return metadata(active);
    },
  });
}

const checks = [];
function check(name, fn) { fn(); checks.push(name); }
const prefs = settings(), separate = settings(), runner = migration();
check('both citation targets exist in the public repository HTML', () => {
  const html = fs.readFileSync(path.join(__dirname, '../publications.html'), 'utf8');
  for (const href of Object.values(PUBLIC)) {
    assert(html.includes(`id="${href.split('#')[1]}"`));
  }
});
check('default has no inferred personalization', () => assert.deepEqual(prefs.get(), { locale: 'en', presentation: 'standard' }));
check('explicit Bangla and plain-text selection accepted', () =>
  assert(prefs.select({ locale: 'bn', presentation: 'plain-text' })));
check('preferences cannot cross sessions', () => assert.equal(separate.get().locale, 'en'));
check('returned preference copy cannot mutate active state', () => {
  const copy = prefs.get(); copy.locale = 'en'; assert.equal(prefs.get().locale, 'bn');
});
check('invalid locale cannot alter prior preferences', () => {
  assert.equal(prefs.select({ locale: 'unsupported' }), false); assert.equal(prefs.get().locale, 'bn');
});
check('invalid presentation is rejected', () => assert.equal(prefs.select({ presentation: 'audio-only' }), false));
check('preferences cannot include known user attributes, identifiers or text history', () => {
  for (const key of ['identity', 'health', 'transcript', 'history', 'device', 'billing']) {
    assert.equal(prefs.select({ [key]: 'fixture' }), false);
  }
});
check('language and direction follow the displayed label', () => {
  const out = evaluate(prior, ' show   datasets ', prefs.get());
  assert.deepEqual([out.locale, out.direction, out.label], ['bn', 'ltr', COPY.bn.datasets]);
});
check('explicit display choice does not infer query language', () =>
  assert.equal(evaluate(prior, 'dataset dekhao', prefs.get()).href, PUBLIC.datasets));
check('near-match abstains instead of inventing a citation', () =>
  assert.equal(evaluate(prior, 'publications dekhao', prefs.get()).state, 'no-match'));
check('plain-text mode matches supported phrases without rewriting them', () =>
  assert.equal(evaluate(prior, 'প্রকাশনা দেখাও', prefs.get()).href, PUBLIC.publications));
check('unsupported query produces localized fallback with no link', () => {
  const out = evaluate(prior, FALLBACKS[0], prefs.get());
  assert.equal(out.href, null); assert.equal(out.label, COPY.bn.noMatch);
});
check('localized fallbacks and labels have the same keys', () =>
  assert.deepEqual(Object.keys(COPY.en).sort(), Object.keys(COPY.bn).sort()));
check('session reset clears display preferences', () => {
  prefs.reset(); assert.deepEqual(prefs.get(), separate.get());
});
check('remote mode rejected', () => assert.throws(() => runner.prepare({ ...metadata(candidate), mode: 'hosted' })));
check('positive and unknown fee rejected', () => {
  for (const cents of [1, null, undefined]) assert.throws(() => runner.prepare({ ...metadata(candidate), cents }));
});
check('unknown version and ID rejected', () => {
  assert.throws(() => runner.prepare({ ...metadata(candidate), version: 99 }));
  assert.throws(() => runner.prepare({ ...metadata(candidate), id: 'external' }));
});
check('external URL output cannot pass migration', () => assert.throws(() => runner.prepare(metadata(broken))));
check('Banglish regression blocks migration', () => assert.throws(() => runner.prepare(metadata(degraded))));
const plan = runner.prepare(metadata(candidate));
check('parity gate covers both locales, both preferences and abstentions', () => assert.equal(plan.cases, 36));
check('planning does not switch active adapter', () => assert.equal(runner.current().id, prior.id));
const review = { role: 'fixture-reviewer', approvedDigest: digest(plan) };
check('missing or wrong review cannot switch', () => {
  assert.throws(() => runner.apply(plan, null));
  assert.throws(() => runner.apply(plan, { ...review, role: 'anonymous' }));
});
check('plan edit invalidates review', () => assert.throws(() => runner.apply({ ...plan, cases: 0 }, review)));
check('altered report fails independently of matching review digest', () => {
  const edited = { ...plan, cases: 35 };
  assert.throws(() => runner.apply(edited, { ...review, approvedDigest: digest(edited) }));
});
check('reviewed migration switches only the fixture adapter', () => assert.deepEqual(runner.apply(plan, review), metadata(candidate)));
check('cannot overwrite rollback with second migration', () => {
  const next = runner.prepare(metadata(candidate));
  assert.throws(() => runner.apply(next, { ...review, approvedDigest: digest(next) }));
});
check('rollback restores known-good adapter', () => assert.deepEqual(runner.revert(), metadata(prior)));
check('old review cannot authorize replay after rollback', () => assert.throws(() => runner.apply(plan, review)));
check('second rollback rejected', () => assert.throws(() => runner.revert()));

const report = { phase: '18.34', checks_passed: checks.length, checks, parity_cases: plan.cases,
  localization: ['en', 'bn'], state: 'session only, synthetic fixtures',
  experimental_adapters: [metadata(prior), metadata(candidate)], live_model_switches: 0,
  provider_calls: 0, learning_runs: 0,
  script_sha256: createHash('sha256').update(fs.readFileSync(__filename)).digest('hex') };
const destination = path.join(__dirname, '../quality-artifacts/phase18-34-localization-portability.json');
const json = JSON.stringify(report, null, 2) + '\n';
if (process.argv.length !== 3 || !['--check', '--write-report'].includes(process.argv[2])) throw new Error('expected --check or --write-report');
if (process.argv[2] === '--write-report') fs.writeFileSync(destination, json);
else assert.equal(fs.readFileSync(destination, 'utf8'), json, 'report differs; review changes before regeneration');
console.log(`Phase 18.34: ${checks.length} offline checks; ${plan.cases} migration parity cases.`);
