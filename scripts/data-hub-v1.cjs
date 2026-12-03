#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const artifact = path.join(root, 'documents/data-hub-v1.json');
const policyFile = 'docs/phase17-11-ask-source-policy.json';
const canonicalInputs = ['data.js', 'extra-data.js', 'coursework-data.js', 'v2-data.js'];
const origin = 'https://beingrazuahmed.github.io';
const purpose = 'reference_metadata';
// Stable Data Hub keys are the existing Phase 17.11 source IDs prefixed by
// "mra:". These bindings point to canonical IDs, never matching by title.
const bindings = Object.freeze({
  'portfolio-research': ['portfolio-page', null],
  'bmc-dengue-article': ['publisher-article', 'dengue-forecast'],
  'cafeteria-public-article': ['publisher-article', 'dib'],
  'cafeteria-dataset-v2': ['dataset-record', 'pust-cafeteria-dataset'],
  'dengue-code-deposit': ['software-record', 'dengue-code']
});
const lifecycle = ['approval-pending', 'public', 'withdrawn', 'restricted'];
const requireOne = (rows, id) => {
  const hits = rows.filter(row => row.id === id);
  assert.equal(hits.length, 1, 'Canonical record missing or duplicated: ' + id);
  return hits[0];
};
const safeURL = value => {
  const u = new URL(value);
  assert(u.protocol === 'https:' && !u.username && !u.password &&
    !u.search && !u.hash && u.href === value, 'Invalid metadata source URL');
  return value;
};

function catalog(data, policy, researchTitle) {
  assert.equal(policy.schema, 1);
  assert.equal(policy.mode, 'metadata-references-only');
  assert.match(policy.policy_date, /^\d{4}-\d{2}-\d{2}$/);
  const gates = ['embedding','document_ingestion','external_fetch','external_model','private_corpus','training'].sort();
  assert.deepEqual(Object.keys(policy.active_capabilities).sort(), gates);
  assert(gates.every(gate => policy.active_capabilities[gate] === false));
  assert.deepEqual(policy.records.map(row => row.id).sort(), Object.keys(bindings).sort(),
    'Unbound or duplicate approved source ID; review the catalog explicitly');
  const uniqueSources = new Set();
  const records = policy.records.map(row => {
    const [kind, canonicalId] = bindings[row.id];
    assert.equal(row.record_type, kind);
    assert.equal(row.visibility, 'public', 'Non-public record cannot be projected');
    assert.equal(row.allowed_use, purpose);
    assert(row.rightsholder_note);
    safeURL(row.url);
    assert(!uniqueSources.has(row.url), 'Duplicate source URL');
    uniqueSources.add(row.url);
    let title, portfolioPath, doi = null, version = null, status;
    if (kind === 'portfolio-page') {
      title = researchTitle;
      portfolioPath = '/research.html';
      status = 'public-page';
      assert.equal(row.url, origin + portfolioPath);
    } else if (kind === 'software-record') {
      const resource = requireOne(data.research.openResources, canonicalId);
      assert.equal(resource.output, 'dengue-forecast');
      assert(resource.links.some(link => link.url === row.url), 'Deposit URL drifted from canonical resource');
      assert.match(row.url, /^https:\/\/doi\.org\/10\.\d{4,9}\/[^/]+$/);
      title = resource.title + ' (analysis code)';
      portfolioPath = '/resources.html#open-science';
      doi = row.url.slice('https://doi.org/'.length);
      const output = requireOne(data.outputs, resource.output);
      assert.equal(output.bucket, 'published');
      const deposit = output.codeRepository;
      assert.equal(deposit?.doi, doi, 'Deposit DOI drift from canonical output');
      assert.equal(deposit.url, row.url, 'Deposit URL drift from canonical output');
      assert.match(deposit.version, /^\d+\.\d+\.\d+$/, 'Missing or invalid deposit version');
      version = deposit.version;
      status = 'public-deposit';
    } else {
      const output = requireOne(data.outputs, canonicalId);
      assert.equal(output.bucket, 'published', 'Unpublished or withdrawn output cannot be projected');
      assert.equal(output.outputKind === 'dataset', kind === 'dataset-record');
      assert([...(output.links?.primary || []), ...(output.links?.discovery || [])].some(link => link.url === row.url) ||
        (kind === 'publisher-article' && row.url.endsWith('/article/' + output.doi?.split('doi.org/')[1])),
        'Reference URL drifted from canonical output: ' + canonicalId);
      title = output.title;
      portfolioPath = '/publications.html#output-' + output.id;
      assert.match(output.doi, /^https:\/\/doi\.org\/10\.\d{4,9}\/[^\s]+$/);
      doi = output.doi.slice('https://doi.org/'.length);
      version = output.version ?? null;
      status = output.bucket;
      if (kind === 'dataset-record') assert.equal(row.url.split('/').at(-1), version, 'Dataset version drift');
    }
    assert(typeof title === 'string' && title.trim());
    if (row.stated_license) safeURL(row.license_evidence);
    else assert(!row.license_evidence);
    return {
      id: 'mra:' + row.id, kind, title, status, visibility: row.visibility,
      identifiers: {doi, version}, portfolioUrl: origin + portfolioPath,
      stewardship: {catalogue: 'Md. Razu Ahmed'},
      lineage: {sourceId: row.id, sourceUrl: row.url, policyReviewedOn: policy.policy_date, canonicalId},
      rights: {allowedUse: purpose, statedLicense: row.stated_license ?? null,
        evidenceUrl: row.license_evidence ?? null, note: row.rightsholder_note}
    };
  }).sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const dois = records.map(row => row.identifiers.doi).filter(Boolean).map(value => value.toLowerCase());
  assert.equal(new Set(dois).size, dois.length, 'Duplicate DOI across visible records');
  return {schemaVersion: 1, mode: 'public-metadata-reference', records};
}

// Local contract only: no remote API, writes, or private lookup paths.
// Private/approval-pending/withdrawn classifications never enter this view.
function read(catalogue, request) {
  if (!request || request.use !== purpose) return null;
  const publicOnly = catalogue.records.filter(record => record.visibility === 'public' && record.rights.allowedUse === purpose);
  if (request.operation === 'list' && Object.keys(request).sort().join(',') === 'operation,use') return publicOnly;
  if (request.operation === 'get' && Object.keys(request).sort().join(',') === 'id,operation,use') {
    return publicOnly.find(record => record.id === request.id) ?? null;
  }
  return null;
}

function selfTest(data, policy, researchTitle, output) {
  const pick = id => output.records.find(row => row.id === 'mra:' + id);
  assert.deepEqual(read(output, {operation:'list', use:purpose}), output.records);
  const dataset = pick('cafeteria-dataset-v2'), paper = pick('cafeteria-public-article');
  assert.equal(paper.title, dataset.title, 'Fixture has same-title, different-kind records');
  assert.notEqual(paper.id, dataset.id);
  assert.notEqual(paper.identifiers.doi, dataset.identifiers.doi);
  const request = {operation:'get', use:purpose, id:dataset.id};
  assert.deepEqual(read(output, request), dataset);
  assert.equal(read(output, {...request, id:'mra:not-reviewed'}), null);
  assert.equal(read(output, {...request, text:'fixture'}), null);
  for (const operation of ['put','search','export','ingest']) assert.equal(read(output, {...request, operation}), null);
  for (const use of ['full_text','embed','train','external_model','private_corpus']) assert.equal(read(output, {...request, use}), null);
  for (const visibility of lifecycle.filter(v => v !== 'public')) {
    assert.equal(read({records:[{...dataset, visibility}]}, request), null);
    const altered = structuredClone(policy);
    altered.records.find(r => r.id === dataset.lineage.sourceId).visibility = visibility;
    assert.throws(() => catalog(data, altered, researchTitle), /Non-public/);
  }
  const changed = structuredClone(data);
  requireOne(changed.outputs, 'dib').bucket = 'under-review';
  assert.throws(() => catalog(changed, policy, researchTitle), /Unpublished/);
  const versionDrift = structuredClone(data);
  requireOne(versionDrift.outputs, 'pust-cafeteria-dataset').version = '3';
  assert.throws(() => catalog(versionDrift, policy, researchTitle), /version drift/);
  assert.match(pick('dengue-code-deposit').identifiers.version, /^\d+\.\d+\.\d+$/);
  const unversioned = structuredClone(data);
  requireOne(unversioned.outputs, 'dengue-forecast').codeRepository.version = '';
  assert.throws(() => catalog(unversioned, policy, researchTitle), /deposit version/);
  const duplicate = structuredClone(policy);
  duplicate.records.push(duplicate.records[0]);
  assert.throws(() => catalog(data, duplicate, researchTitle), /duplicate approved/);
  const changedSource = structuredClone(policy);
  changedSource.records.find(r => r.id === dataset.lineage.sourceId).url += '/changed';
  assert.throws(() => catalog(data, changedSource, researchTitle), /URL drifted/);
}

module.exports = {read};

function main() {
  const context = vm.createContext({window:{}}, {codeGeneration:{strings:false,wasm:false}});
  for (const file of canonicalInputs) {
    new vm.Script(fs.readFileSync(path.join(root, file), 'utf8'), {filename:file}).runInContext(context, {timeout:5000});
  }
  const data = context.window.MRA_V2;
  const policy = JSON.parse(fs.readFileSync(path.join(root, policyFile)));
  const researchTitle = fs.readFileSync(path.join(root,'research.html'),'utf8').match(/<title>([^|<]+)/)?.[1].trim();
  const output = catalog(data, policy, researchTitle);
  selfTest(data, policy, researchTitle, output);
  for (const record of output.records) assert(fs.statSync(path.join(root,new URL(record.portfolioUrl).pathname)).isFile());
  const encoded = JSON.stringify(output, null, 2) + '\n';
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--write') fs.writeFileSync(artifact, encoded);
  else if (args.length === 0 || args.length === 1 && args[0] === '--check') {
    assert.equal(fs.readFileSync(artifact, 'utf8'), encoded, 'Public projection drift: review sources, then regenerate');
    console.log('PASS: ' + output.records.length + ' public references, exact export parity and deny-by-default fixtures');
  } else throw Error('Use --check (default) or --write');
}

if (require.main === module) main();
