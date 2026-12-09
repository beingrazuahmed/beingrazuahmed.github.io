'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const bytes = f => fs.readFileSync(path.join(root, f));
const str = f => bytes(f).toString('utf8');
const read = f => JSON.parse(str(f));
const sha = f => createHash('sha256').update(bytes(f)).digest('hex');
const artefact = 'documents/data-hub-v1.json';
const policyPath = 'docs/phase17-11-ask-source-policy.json';
const entry = 'research-catalogue.html';
const hubOrigin = 'https://beingrazuahmed.github.io';
const shapes = Object.freeze({
  'publisher-article': ['Journal article', 'published', 'Published'],
  'dataset-record': ['Dataset', 'published', 'Published'],
  'software-record': ['Code deposit', 'public-deposit', 'Public deposit'],
  'portfolio-page': ['Portfolio page', 'public-page', 'Public page'],
});
const esc = value => String(value).replace(/[&<>"']/g, c => ({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;',
})[c]);
const keys = (value, expected) => {
  assert(value && !Array.isArray(value) && typeof value === 'object');
  assert.deepEqual(Object.keys(value).sort(), expected.slice().sort());
};
const approvedUrl = value => {
  const u = new URL(value);
  assert(u.protocol === 'https:' && !u.username && !u.password && !u.search && u.href === value);
  return u;
};
function validate(catalogue, policy) {
  keys(catalogue, ['schemaVersion', 'mode', 'records']);
  assert.equal(catalogue.schemaVersion, 1);
  assert.equal(catalogue.mode, 'public-metadata-reference');
  assert(Array.isArray(catalogue.records) && catalogue.records.length === policy.records.length);
  const ids = new Set(), dois = new Set();
  for (const row of catalogue.records) {
    keys(row, ['id','kind','title','status','visibility','identifiers','portfolioUrl','stewardship','lineage','rights']);
    keys(row.identifiers, ['doi','version']);
    keys(row.stewardship, ['catalogue']);
    keys(row.lineage, ['sourceId','sourceUrl','policyReviewedOn','canonicalId']);
    keys(row.rights, ['allowedUse','statedLicense','evidenceUrl','note']);
    assert(Object.hasOwn(shapes, row.kind) && row.status === shapes[row.kind][1]);
    assert.equal(row.visibility, 'public');
    assert(typeof row.title === 'string' && row.title.trim().length > 0);
    assert.equal(row.stewardship.catalogue, 'Md. Razu Ahmed');
    assert.equal(row.lineage.policyReviewedOn, policy.policy_date);
    const source = policy.records.filter(x => x.id === row.lineage.sourceId);
    assert.equal(source.length, 1);
    const [approved] = source;
    assert.equal(approved.visibility, 'public');
    assert.equal(row.kind, approved.record_type);
    assert.equal(row.id, 'mra:' + approved.id);
    assert.match(row.id, /^mra:[a-z0-9-]+$/);
    assert(!ids.has(row.id)); ids.add(row.id);
    assert.equal(row.lineage.sourceUrl, approvedUrl(approved.url).href);
    assert.equal(row.rights.allowedUse, 'reference_metadata');
    assert.equal(row.rights.allowedUse, approved.allowed_use);
    assert.equal(row.rights.note, approved.rightsholder_note);
    assert.equal(row.rights.statedLicense, approved.stated_license ?? null);
    assert.equal(row.rights.evidenceUrl, approved.license_evidence ?? null);
    if (row.rights.evidenceUrl) approvedUrl(row.rights.evidenceUrl);
    const portfolio = approvedUrl(row.portfolioUrl);
    assert.equal(portfolio.origin, hubOrigin);
    assert.match(portfolio.pathname, /^\/(publications|research|resources)\.html$/);
    assert(fs.existsSync(path.join(root, portfolio.pathname)));
    const { doi, version } = row.identifiers;
    if (row.kind === 'portfolio-page') assert(doi === null && row.lineage.canonicalId === null);
    else {
      assert.match(doi, /^10\.\d{4,9}\/[a-z0-9.()_/-]+$/i);
      assert(!dois.has(doi.toLowerCase())); dois.add(doi.toLowerCase());
      assert.match(row.lineage.canonicalId, /^[a-z0-9-]+$/);
    }
    if (row.kind === 'dataset-record') {
      assert.match(version, /^[1-9]\d*$/);
      assert.equal(row.lineage.sourceUrl.split('/').at(-1), version);
    } else if (row.kind === 'software-record') {
      assert.match(version, /^\d+\.\d+\.\d+$/);
    } else assert.equal(version, null);
  }
}

function card(row) {
  const [label, , status] = shapes[row.kind];
  const { doi, version } = row.identifiers, { lineage, rights } = row;
  const p = new URL(row.portfolioUrl);
  return `<article id="${esc(row.id)}" data-record-kind="${esc(row.kind)}" data-record-id="${esc(row.id)}" data-source-host="${esc(new URL(lineage.sourceUrl).hostname)}">
  <p class="record-meta">${esc(label)} · ${esc(status)}${version ? ' · Version '+esc(version) : ''}</p>
  <h2>${esc(row.title)}</h2>
  ${doi ? '<p>DOI: <code>'+esc(doi)+'</code></p>' : ''}
  <p class="links"><a href="${esc(p.pathname.slice(1) + p.hash)}">Portfolio record</a><a href="${esc(lineage.sourceUrl)}">Source record</a></p>
  <details><summary>Source and reuse</summary>
    <dl><dt>Record ID</dt><dd><code>${esc(row.id)}</code></dd><dt>Steward</dt><dd>${esc(row.stewardship.catalogue)}</dd>
    <dt>Policy reviewed</dt><dd><time datetime="${esc(lineage.policyReviewedOn)}">${esc(lineage.policyReviewedOn)}</time></dd>
    <dt>Catalogue use</dt><dd>Reference metadata only</dd>
    ${rights.statedLicense ? '<dt>Source notice</dt><dd><a href="'+esc(rights.evidenceUrl)+'">'+esc(rights.statedLicense)+'</a></dd>' : ''}</dl>
    <p>${esc(rights.note)}</p>
  </details>
</article>`;
}

function render(catalogue) {
  const hash = f => sha(f).slice(0,12);
  const ownerAsset = str('resources.html').match(/src="(owner-emphasis\.js\?v=[a-z0-9-]+)"/i)?.[1];
  assert(ownerAsset, 'missing portfolio owner-emphasis version');
  return `<!doctype html>
<!-- Generated by scripts/phase19-1-research-catalogue.cjs from the approved Data Hub projection. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<title>Research Data Hub | Md. Razu Ahmed</title>
<meta name="description" content="Search reviewed public research metadata and trace each record to its source and reuse terms.">
<link rel="canonical" href="${hubOrigin}/${entry}">
<meta property="og:type" content="website">
<meta property="og:title" content="Research Data Hub | Md. Razu Ahmed">
<meta property="og:description" content="Search reviewed public research metadata and trace each record to its source and reuse terms.">
<meta property="og:url" content="${hubOrigin}/${entry}">
<link rel="icon" href="favicon.svg">
<link rel="stylesheet" href="research-catalogue.css?v=${hash('research-catalogue.css')}">
<script src="research-catalogue.js?v=${hash('research-catalogue.js')}" defer></script>
<script src="${esc(ownerAsset)}" defer></script>
<link rel="stylesheet" href="research-skip.css?v=${hash('research-skip.css')}">
</head>
<body>
<a class="research-skip" href="#research-main">Skip to research content</a>
<header><nav aria-label="Portfolio"><a href="index.html">Md. Razu Ahmed</a> · <a href="resources.html#open-science">Open Science</a></nav></header>
<main id="research-main" tabindex="-1"><p class="eyebrow"><a href="dashboard-live.html#publication-intelligence">Publication Intelligence &amp; Journal Analytics ↗</a></p>
  <p class="eyebrow">Public research records</p>
  <h1>Research Data Hub</h1>
  <p class="lead">Browse ${catalogue.records.length} approved references. Search titles, record names, source domains, or DOI numbers, then open the source and its reuse terms.</p>
  <p><a href="#catalogue-downloads">Go to citation and metadata downloads</a></p>
  <p><a href="research-discovery.html">Open the Public Research Finder</a> to search by topic or exact DOI.</p>
  <p class="notice">This is a metadata catalogue, not a repository for private manuscripts or raw data. The source policy review date is not a publication date or a live source check.</p>
  <p><a href="research-source-checks.html">View dated source checks</a> and any access limitations.</p>
  <form id="catalogue-filter" class="controls" role="search" aria-label="Filter approved records" hidden>
    <div><label for="catalogue-query">Search catalogue</label><input id="catalogue-query" type="search" maxlength="100" autocomplete="off"></div>
    <div><label for="catalogue-type">Record type</label><select id="catalogue-type"><option value="">All records</option>${Object.entries(shapes).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select></div>
    <button id="catalogue-reset" type="reset">Clear filters</button>
  </form>
  <noscript><p>Search needs JavaScript. All approved records are listed below.</p></noscript>
  <p id="catalogue-feedback" role="status">${catalogue.records.length} approved records</p>
  <p id="catalogue-empty" hidden>No records match. Try fewer words or choose all record types.</p>
  <section class="cards" aria-label="Approved catalogue records">
${catalogue.records.map(card).join('\n')}
  </section>
  <hr>
  <section id="catalogue-downloads" aria-labelledby="catalogue-download-heading">
    <h2 id="catalogue-download-heading">Citation and metadata downloads</h2>
    <p>Four DOI records as citations, or all five public references as metadata. These files do not contain the datasets, source code or article full text.</p>
    <ul>
      <li><a href="documents/research-citations.bib" download>BibTeX citations (.bib)</a></li>
      <li><a href="documents/research-citations.csl.json" download>CSL-JSON citations (.json)</a></li>
      <li><a href="documents/research-catalogue.csv" download>Catalogue metadata (.csv)</a></li>
      <li><a href="documents/scholarly-metadata-v1.jsonld" download>Published research metadata (.jsonld)</a>: five articles, one dataset, and one code release.</li>
    </ul>
    <p>The code deposit's creator list is not included in the approved local metadata. Check its DOI record for the preferred citation.</p>
  </section>
</main>
<footer><a href="research-relationships.html">Explore research relationships</a> · <a href="open-reproducibility.html">Open research &amp; reproducibility</a> · <a href="research-impact-trends.html">Research impact over time</a> · <a href="documents/data-hub-v1.json">Public metadata JSON</a> · <a href="privacy.html">Privacy</a></footer>
</body></html>
`;
}

const catalogue = read(artefact), policy = read(policyPath);
execFileSync(process.execPath, ['scripts/data-hub-v1.cjs','--check'], {cwd: root, stdio:'inherit'});
validate(catalogue, policy);
let refused = 0;
for (const amend of [
  row => {row.visibility = 'restricted';},
  row => {row.rights.allowedUse = 'full_text';},
  row => {row.lineage.sourceUrl = hubOrigin + '/other';},
  row => {row.portfolioUrl = 'https://example.invalid/publications.html';},
  row => {row.status = 'under-review';},
  row => {row.unreviewedNotes = 'fictional';},
  row => {row.rights.note = 'invented reuse authorization';},
]) {
  const changed = structuredClone(catalogue);
  amend(changed.records[0]);
  assert.throws(() => validate(changed, policy));
  refused++;
}
const duplicate = structuredClone(catalogue);
duplicate.records[1] = duplicate.records[0];
assert.throws(() => validate(duplicate, policy)); refused++;
const changedVersion = structuredClone(catalogue);
changedVersion.records.find(x=>x.kind==='dataset-record').identifiers.version = '3';
assert.throws(() => validate(changedVersion, policy)); refused++;
assert.equal(esc('<"\'&>'), '&lt;&quot;&#39;&amp;&gt;');
const output = render(catalogue).replace(/^[ \t]+$/gm, '');
const mode = process.argv[2];
if (process.argv.length !== 3 || !['--check','--write'].includes(mode)) throw new Error('use --check or --write');
if (mode === '--write') fs.writeFileSync(path.join(root,entry),output);
else assert.equal(str(entry),output,'public catalogue differs from the approved projection; regenerate after review');
assert(str('resources.html').includes('href="research-catalogue.html"'), 'missing site entry point');
console.log(`Phase 19.1 checked ${catalogue.records.length} approved records, ${refused} rejected fixture changes, and exact HTML parity.`);
