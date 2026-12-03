'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {reportedVersion}=require('./exact-source-version.cjs');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const json=file=>JSON.parse(read(file));
const hash=file=>createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
const origin='https://beingrazuahmed.github.io';
const sources={
  authority:'docs/phase17-11-ask-source-policy.json', hub:'documents/data-hub-v1.json',
  intake:'documents/data-hub-intake-v1.json', finder:'documents/research-discovery-v1.json',
  finderHtml:'research-discovery.html', sourceReceipt:'quality-artifacts/phase20-7-source-observations.json',
  identifierReceipt:'quality-artifacts/phase20-2-identifier-receipt.json',
  freshness:'quality-artifacts/phase18-19-source-freshness.json',
  publicCore:'docs/phase18-23-public-core.json', registry:'docs/phase18-20-model-registry.json',
  governance:'docs/phase18-21-governance.json', workspace:'docs/phase18-27-workspace-policy.json'
};
const output='quality-artifacts/phase22-4-public-index-release.json';
const input=Object.fromEntries(Object.entries(sources).map(([k,f])=>[k,k==='finderHtml'?read(f):json(f)]));

function date(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const n=Date.parse(value+'T00:00:00Z');
  return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n:null;
}
function review(on,asOf,window){
  const first=date(on), current=date(asOf);
  if(first===null||current===null||first>current) return {status:'uncertain-review-date',ageDays:null};
  const ageDays=(current-first)/86400000;
  return {status:ageDays>=window?'manual-review-due':'within-review-window',ageDays};
}
function byId(rows,key){
  const index=new Map(rows.map(r=>[r[key],r]));
  assert.equal(index.size,rows.length,'duplicate approved reference');
  return index;
}
function keys(o,values){assert.deepEqual(Object.keys(o).sort(),values.split(' ').sort());}
function validate(v){
  const gates=['external_fetch','document_ingestion','embedding','external_model','training','private_corpus'];
  assert.deepEqual(Object.keys(v.authority.active_capabilities).sort(),gates.sort());
  assert(gates.every(k=>v.authority.active_capabilities[k]===false),'approval scope widened');
  assert.equal(v.authority.mode,'metadata-references-only');
  assert.equal(v.hub.mode,'public-metadata-reference');
  assert.equal(v.intake.mode,'public-metadata-digests-only');
  assert.equal(v.finder.scope,'Approved public reference metadata only');
  assert.equal(v.finder.schemaVersion,1);
  const policies=byId(v.authority.records,'id'), hub=byId(v.hub.records,'id');
  const finder=byId(v.finder.records,'id'), intake=byId(v.intake.records,'recordId');
  const observation=byId(v.sourceReceipt.records,'id');
  assert.equal(policies.size,5);
  assert.deepEqual([...hub.keys()].sort(),[...policies.keys()].map(k=>'mra:'+k).sort());
  for(const index of [finder,intake,observation]) assert.deepEqual([...index.keys()].sort(),[...hub.keys()].sort());
  const embedded=[...v.finderHtml.matchAll(/<script type="application\/json" id="discovery-data">([\s\S]*?)<\/script>/g)];
  assert.equal(embedded.length,1);
  assert.deepEqual(JSON.parse(embedded[0][1]),v.finder,'embedded and downloaded index differ');
  assert.equal(v.intake.inputs.catalogueSha256,hash(sources.hub),'metadata digest manifest is stale');
  assert.equal(v.intake.inputs.sourcePolicySha256,hash(sources.authority),'policy digest manifest is stale');
  assert.equal(v.sourceReceipt.method,'manual');
  assert.notEqual(date(v.sourceReceipt.observedOn),null);
  for(const [id,r] of hub){
    const approval=policies.get(r.lineage.sourceId), item=finder.get(id), obs=observation.get(id), staged=intake.get(id);
    assert.equal(id,'mra:'+r.lineage.sourceId);
    assert.equal(approval.visibility,'public');
    assert.equal(approval.allowed_use,'reference_metadata');
    assert.equal(r.visibility,'public');
    assert.equal(r.rights.allowedUse,'reference_metadata');
    assert.equal(r.kind,approval.record_type);
    assert.equal(r.lineage.sourceUrl,approval.url);
    assert.equal(r.lineage.policyReviewedOn,v.authority.policy_date);
    assert.equal(r.rights.statedLicense,approval.stated_license??null);
    assert.equal(staged.allowedUse,'reference_metadata');
    assert.deepEqual(staged.lineage,r.lineage);
    assert.deepEqual(staged.chunks.map(c=>c.section),['citation','provenance']);
    for(const section of staged.chunks){
      keys(section,'id section byteLength sha256');
      assert.match(section.sha256,/^[a-f0-9]{64}$/);
    }
    keys(item,'id title kind doi version concepts catalogueUrl sourceUrl related');
    assert(item.concepts.every(k=>v.finder.concepts.some(c=>c.id===k)));
    assert.deepEqual([item.title,item.kind,item.doi,item.version,item.sourceUrl,item.catalogueUrl],
      [r.title,r.kind,r.identifiers.doi,r.identifiers.version,approval.url,origin+'/research-catalogue.html#'+id],
      'index record is stale or outside its approval');
    const versions=r.identifiers.version;
    if(versions){
      const normalized=v.identifierReceipt.dois[r.identifiers.doi];
      if(r.kind==='software-record')assert.equal(normalized.version,versions);
      assert.equal(reportedVersion(obs.detail),versions,'observation did not verify the exact release version');
    }
    assert(['confirmed','alternate'].includes(obs.result));
    if(obs.result==='alternate'){
      assert.equal(obs.evidenceUrl,'https://api.crossref.org/works/'+r.identifiers.doi);
      assert.equal(r.kind,'publisher-article');
    }else assert.equal(obs.evidenceUrl,r.kind==='software-record'?r.rights.evidenceUrl:approval.url);
  }
  assert.equal(v.freshness.reviewIntervalDays,30);
  for(const k of ['externalRefresh','writes','scheduled','live'])assert.equal(v.freshness[k],false);
  assert.equal(v.publicCore.mode,'browser-read-only');
  assert(v.publicCore.allowed.includes('static-browse-fallback'));
  for(const name of ['external-model','automatic-sync','external-fetch','writes','billing','private-research','full-text-ingestion','visitor-query-storage','background-jobs']){
    assert(v.publicCore.disabled.includes(name),'browser deny flag missing: '+name);
  }
  assert.equal(v.registry.deploymentAllowed,false);
  assert.equal(v.registry.scope,'offline-synthetic-benchmark-only');
  const registry=byId(v.registry.models,'id');
  assert.equal([...registry.values()].filter(x=>x.status==='not-evaluated').length,2);
  assert([...registry.values()].every(x=>['measured','fixture-only','not-evaluated'].includes(x.status)));
  for(const k of ['externalProvider','externalDataTransfer','writes','billingChanges','persistQueries'])assert.equal(v.governance[k],false);
  assert.equal(v.governance.budgetCents,0);
  for(const k of ['liveEnabled','privateDataConnection','realIdentityProvider','networkIntegrations','scheduledWork','publicRoutes'])assert.equal(v.workspace[k],false);
  assert.equal(v.workspace.chargedCents,0);
}
function runNegative(){
  const cases=[
    ['embedded-index-drift',v=>{v.finderHtml=v.finderHtml.replace('{"schemaVersion":1','{"schemaVersion":2');},/embedded and downloaded/],
    ['matching-but-outdated-index-copies',v=>{
      const before=JSON.stringify(v.finder).replaceAll('<','\\u003c');
      v.finder.records[0].title='Outdated public index fixture';
      v.finderHtml=v.finderHtml.replace(before,JSON.stringify(v.finder).replaceAll('<','\\u003c'));
    },/index record is stale/],
    ['duplicate-index-record',v=>{v.finder.records.push(v.finder.records[0]);},/duplicate/],
    ['outdated-intake-digest',v=>{v.intake.inputs.catalogueSha256='0'.repeat(64);},/stale/],
    ['unapproved-source',v=>{v.hub.records[0].lineage.sourceUrl='https://example.invalid/';},/Expected values/],
    ['restricted-source',v=>{v.authority.records[0].visibility='restricted';},/Expected values/],
    ['software-version-prefix',v=>{v.sourceReceipt.records.find(r=>r.id==='mra:dengue-code-deposit').detail='Observed software version 11.0.0.';},/exact release version/],
    ['ambiguous-version-observation',v=>{v.sourceReceipt.records.find(r=>r.id==='mra:cafeteria-dataset-v2').detail='Observed version 2 and version 3.';},/exact release version/],
    ['provider-deployment',v=>{v.registry.deploymentAllowed=true;},/Expected values/],
    ['external-provider-connection',v=>{v.governance.externalProvider=true;},/Expected values/],
    ['automatic-sync-removed-from-deny-list',v=>{v.publicCore.disabled=v.publicCore.disabled.filter(x=>x!=='automatic-sync');},/deny flag missing/]
  ];
  return cases.map(([name,change,expected])=>{
    const copy=structuredClone(input);
    change(copy);
    assert.throws(()=>validate(copy),expected);
    return name;
  });
}
const mode=process.argv[2];
assert(['--write-receipt','--check','--review-as-of'].includes(mode));
assert.equal(process.argv.length,mode==='--review-as-of'?4:3);
validate(input);
const negatives=runNegative();
assert.equal(reportedVersion('Archived version 1.0.0.'),'1.0.0');
assert.equal(reportedVersion('Archived version 1.0.0.1.'),'1.0.0.1');
assert.equal(reportedVersion('Archived version 1.0.0-beta.'),null);
assert.equal(reportedVersion('Archived version 1 and version 2.'),null);
const window=input.freshness.reviewIntervalDays;
assert.deepEqual(review('2026-12-03','2027-01-01',window),{status:'within-review-window',ageDays:29});
assert.deepEqual(review('2026-12-03','2027-01-02',window),{status:'manual-review-due',ageDays:30});
assert.equal(review('2026-12-03','2026-12-02',window).status,'uncertain-review-date');
assert.equal(review('2026-02-30','2026-12-03',window).status,'uncertain-review-date');
const asOf=mode==='--review-as-of'?process.argv[3]:input.sourceReceipt.observedOn;
assert.notEqual(date(asOf),null,'use a real YYYY-MM-DD date');
const checked={
  schemaVersion:1,phase:'22.4',scope:'Offline source, index and provider-policy verification. No automatic refresh or external source check.',
  asOf,manualSourceObservationOn:input.sourceReceipt.observedOn,reviewWindowDays:window,
  observationAge:review(input.sourceReceipt.observedOn,asOf,window),
  sourceApprovalAge:review(input.authority.policy_date,asOf,window),
  verifiedSourcesSummary:{approvedPublicReferences:input.hub.records.length,
    directObservations:input.sourceReceipt.records.filter(x=>x.result==='confirmed').length,
    alternateRegistryObservations:input.sourceReceipt.records.filter(x=>x.result==='alternate').length},
  releaseAssetsSha256:Object.fromEntries(Object.values(sources).sort().map(f=>[f,hash(f)])),
  activeServingMode:'browser-only curated public metadata and static links',
  fixtureModelEvaluation:'offline only; not a deployment authorization',
  externalProviderEnabled:false, automaticSyncEnabled:false, budgetCents:0,
  rejectedFixtures:negatives,
  note:'A dated observation does not prove current reachability, index ranking, new publication status or provider availability.'
};
const encoded=JSON.stringify(checked,null,2)+'\n';
if(mode==='--write-receipt')fs.writeFileSync(path.join(root,output),encoded);
else if(mode==='--check')assert.equal(read(output),encoded,'review the release before writing a new receipt');
else process.stdout.write(encoded);
if(mode!=='--review-as-of') console.log('Phase 22.4: 5 approved references, identical embedded and downloadable index, 11 rejected drift or authority fixtures.');
