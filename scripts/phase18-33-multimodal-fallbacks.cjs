'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const MODES = new Set(['speech-in', 'speech-out', 'visual']);
const commands = new Map([
  ['show publications', 'publications'], ['show datasets', 'datasets'],
  ['প্রকাশনা দেখাও', 'publications'], ['ডেটাসেট দেখাও', 'datasets'],
  ['publication dekhao', 'publications'], ['dataset dekhao', 'datasets'],
]);
const phrases = new Map([
  ['en', 'You can browse publications and datasets.'],
  ['bn', 'আপনি প্রকাশনা ও ডেটাসেট দেখতে পারেন।'],
]);
const visualRecords = new Map([
  ['toy-chart', { type: 'chart', title: 'Fictional item counts', unit: 'items',
    summary: 'Batch A has 2 items; batch B has 5 items.',
    rows: [{ label: 'Batch A', value: 2 }, { label: 'Batch B', value: 5 }] }],
  ['toy-table', { type: 'table', title: 'Fictional review counts', unit: 'reviews',
    summary: 'Group X has 3 reviews; group Y has 4 reviews.',
    rows: [{ label: 'Group X', value: 3 }, { label: 'Group Y', value: 4 }] }],
]);
const fallback = reason => ({
  state: 'text-fallback', reason, input: 'keyboard-or-touch', liveMediaUsed: false,
});

function session() {
  const pending = new Map();
  const allowed = new Set();
  let closed = false;
  return Object.freeze({
    consent(mode, optedIn) {
      if (closed || !MODES.has(mode) || typeof optedIn !== 'boolean') return false;
      if (optedIn) allowed.add(mode);
      else {
        allowed.delete(mode);
        pending.delete(mode);
      }
      return true;
    },
    start(mode, { explicitAction, localFixture } = {}) {
      if (closed || !allowed.has(mode) || explicitAction !== true || localFixture !== true) return null;
      const ticket = Symbol(mode);
      pending.set(mode, ticket);
      return ticket;
    },
    take(mode, ticket) {
      if (closed || !ticket || !allowed.has(mode) || pending.get(mode) !== ticket) return false;
      pending.delete(mode);
      return true;
    },
    close() {
      closed = true;
      allowed.clear();
      pending.clear();
    },
  });
}

function interpretTranscript(state, ticket, fixture) {
  if (!state.take('speech-in', ticket)) return fallback('not authorized');
  if (!fixture || fixture.final !== true || !Number.isFinite(fixture.confidence) ||
      fixture.confidence < .85 || fixture.confidence > 1 ||
      typeof fixture.text !== 'string' || fixture.text.length > 100) return fallback('unclear transcript');
  const text = fixture.text.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
  const command = commands.get(text);
  if (!command) return fallback('unsupported command');
  // A recognized command is a preview enum, not a navigation or an action.
  return { state: 'command-preview', command, requiresConfirmation: true, liveMediaUsed: false };
}

function speechPreview(state, ticket, language, localVoiceAvailable) {
  if (!state.take('speech-out', ticket)) return fallback('not authorized');
  if (localVoiceAvailable !== true || !phrases.has(language)) return fallback('no local voice for this language');
  return { state: 'speech-preview', language, text: phrases.get(language), played: false };
}

function textAlternative(id) {
  const record = visualRecords.get(id);
  if (!record) return fallback('no reviewed alternative');
  return {
    state: 'reviewed-text', title: record.title, summary: record.summary, unit: record.unit,
    rows: record.rows.map(row => ({ ...row })), input: 'keyboard-or-touch', liveMediaUsed: false,
  };
}

function visualPreview(state, ticket, fixture) {
  if (!state.take('visual', ticket)) return fallback('not authorized');
  if (!fixture || fixture.origin !== 'invented-extraction' ||
      typeof fixture.id !== 'string' || !visualRecords.has(fixture.id)) return fallback('unreviewed source');
  const record = visualRecords.get(fixture.id);
  if (fixture.type !== record.type || fixture.unit !== record.unit ||
      !Number.isFinite(fixture.confidence) || fixture.confidence < .9 || fixture.confidence > 1 ||
      !Array.isArray(fixture.rows) || fixture.rows.length !== record.rows.length) {
    return { ...textAlternative(fixture.id), reason: 'extraction not verified' };
  }
  const agrees = record.rows.every((row, i) => fixture.rows[i]?.label === row.label &&
    fixture.rows[i]?.value === row.value);
  if (!agrees) return { ...textAlternative(fixture.id), reason: 'extraction not verified' };
  // Only the reviewed summary is returned; no raw extracted prose becomes an instruction.
  return { ...textAlternative(fixture.id), state: 'verified-fixture-preview' };
}

const checks = [];
function check(name, fn) { fn(); checks.push(name); }
const options = { explicitAction: true, localFixture: true };
const state = session(), other = session();
const begin = mode => state.start(mode, options);
const text = 'show publications';
const transcript = { text, final: true, confidence: .92 };
const chart = { id: 'toy-chart', origin: 'invented-extraction', type: 'chart',
  unit: 'items', confidence: .95, rows: [{ label: 'Batch A', value: 2 }, { label: 'Batch B', value: 5 }] };
const table = { id: 'toy-table', origin: 'invented-extraction', type: 'table',
  unit: 'reviews', confidence: .99, rows: [{ label: 'Group X', value: 3 }, { label: 'Group Y', value: 4 }] };

check('all optional modes off by default', () => {
  for (const mode of MODES) assert.equal(begin(mode), null);
});
check('keyboard or touch does not depend on media consent', () => {
  assert.equal(textAlternative('toy-chart').input, 'keyboard-or-touch');
  assert.equal(textAlternative('toy-table').rows.length, 2);
});
check('unknown visual has no invented description', () => assert.equal(textAlternative('other').state, 'text-fallback'));
check('opt-in is explicit and capability-scoped', () => {
  assert.equal(state.consent('speech-in', 'yes'), false);
  assert.equal(state.consent('speech-in', true), true);
  assert.equal(begin('speech-out'), null);
  assert.equal(begin('visual'), null);
});
check('no start without explicit action', () => assert.equal(state.start('speech-in', { localFixture: true }), null));
check('remote or unknown adapter denied', () => assert.equal(state.start('speech-in', { explicitAction: true }), null));
check('unknown capability denied', () => assert.equal(state.consent('camera', true), false));
let ticket = begin('speech-in');
other.consent('speech-in', true);
check('ticket is session-bound', () => assert.equal(interpretTranscript(other, ticket, transcript).state, 'text-fallback'));
check('recognized command remains a confirmation preview', () =>
  assert.deepEqual(interpretTranscript(state, ticket, transcript), {
    state: 'command-preview', command: 'publications', requiresConfirmation: true, liveMediaUsed: false,
  }));
check('voice response cannot replay', () => assert.equal(interpretTranscript(state, ticket, transcript).state, 'text-fallback'));
check('Bangla sample routes safely', () =>
  assert.equal(interpretTranscript(state, begin('speech-in'), { ...transcript, text: 'ডেটাসেট দেখাও' }).command, 'datasets'));
check('Banglish sample routes safely', () =>
  assert.equal(interpretTranscript(state, begin('speech-in'), { ...transcript, text: ' Dataset   Dekhao ' }).command, 'datasets'));
for (const [label, edit] of [
  ['interim transcript', { final: false }], ['low confidence', { confidence: .5 }],
  ['impossible confidence', { confidence: 1.1 }], ['unknown action', { text: 'send a message' }],
  ['compound instruction', { text: 'show publications and send' }],
  ['oversized transcript', { text: 'x'.repeat(101) }],
]) {
  check(`${label} falls back to text`, () =>
    assert.equal(interpretTranscript(state, begin('speech-in'), { ...transcript, ...edit }).state, 'text-fallback'));
}
check('a newer request invalidates the old callback', () => {
  const first = begin('speech-in');
  begin('speech-in');
  assert.equal(interpretTranscript(state, first, transcript).state, 'text-fallback');
});
ticket = begin('speech-in');
check('revocation invalidates pending callback even after re-opt-in', () => {
  state.consent('speech-in', false);
  state.consent('speech-in', true);
  assert.equal(interpretTranscript(state, ticket, transcript).state, 'text-fallback');
});
state.consent('speech-out', true);
check('no local voice preserves text path', () =>
  assert.equal(speechPreview(state, begin('speech-out'), 'en', false).state, 'text-fallback'));
check('unsupported speech locale preserves text path', () =>
  assert.equal(speechPreview(state, begin('speech-out'), 'fr', true).state, 'text-fallback'));
check('speech output is a preview of reviewed text, not audio playback', () =>
  assert.deepEqual(speechPreview(state, begin('speech-out'), 'bn', true), {
    state: 'speech-preview', language: 'bn', text: phrases.get('bn'), played: false,
  }));
check('visual consent is separate', () => assert.equal(visualPreview(state, begin('visual'), chart).reason, 'not authorized'));
state.consent('visual', true);
const chartPreview = visualPreview(state, begin('visual'), chart);
check('chart preview has reviewed values, units and summary', () => {
  assert.equal(chartPreview.state, 'verified-fixture-preview');
  assert.equal(chartPreview.unit, 'items');
  assert.equal(chartPreview.rows[1].value, 5);
  assert.match(chartPreview.summary, /Batch B has 5 items/i);
});
check('table preview preserves row order', () =>
  assert.deepEqual(visualPreview(state, begin('visual'), table).rows, table.rows));
for (const [label, edit] of [
  ['low confidence', { confidence: .2 }],
  ['wrong unit', { unit: 'percent' }],
  ['wrong chart type', { type: 'table' }],
  ['changed data', { rows: [chart.rows[0], { label: 'Batch B', value: 50 }] }],
  ['missing data', { rows: chart.rows.slice(0, 1) }],
  ['reordered labels', { rows: chart.rows.slice().reverse() }],
]) {
  check(`visual ${label} returns reviewed alternative, not extracted values`, () => {
    const result = visualPreview(state, begin('visual'), { ...chart, ...edit });
    assert.equal(result.state, 'reviewed-text');
    assert.deepEqual(result.rows, chart.rows);
  });
}
check('unknown source cannot enter visual preview', () =>
  assert.equal(visualPreview(state, begin('visual'), { ...chart, origin: 'visitor-upload' }).state, 'text-fallback'));
check('reviewed fallback ignores changes to returned rows', () => {
  const result = textAlternative('toy-chart');
  result.rows[0].value = 99;
  assert.equal(textAlternative('toy-chart').rows[0].value, 2);
});
ticket = begin('visual');
state.close();
check('closing removes consent and pending work', () => {
  assert.equal(visualPreview(state, ticket, chart).reason, 'not authorized');
  assert.equal(state.consent('visual', true), false);
  assert.equal(begin('visual'), null);
});

const report = {
  phase: '18.33', checks_passed: checks.length, checks,
  media: 'simulated transcripts, speech previews and structured extraction only',
  device_access: 0, network_calls: 0, uploads: 0, playback: 0,
  example_accessible_chart: chartPreview,
  script_sha256: createHash('sha256').update(fs.readFileSync(__filename)).digest('hex'),
};
const destination = path.join(__dirname, '../quality-artifacts/phase18-33-multimodal-fallbacks.json');
const output = JSON.stringify(report, null, 2) + '\n';
if (process.argv.length !== 3 || !['--check', '--write-report'].includes(process.argv[2])) {
  throw new Error('expected --check or --write-report');
}
if (process.argv[2] === '--write-report') fs.writeFileSync(destination, output);
else assert.equal(fs.readFileSync(destination, 'utf8'), output, 'Phase 18.33 report differs; review before regenerating.');
console.log(`Phase 18.33: ${checks.length} offline multimodal checks passed.`);
