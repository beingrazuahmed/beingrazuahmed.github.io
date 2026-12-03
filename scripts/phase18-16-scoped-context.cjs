#!/usr/bin/env node
'use strict';
// In-process fixture only. No browser storage, network, or user-message logging.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'), read=f=>fs.readFileSync(path.join(root,f),'utf8');
const hash=s=>createHash('sha256').update(s).digest('hex');
const catalogueFile='documents/data-hub-v1.json', policyFile='docs/phase17-11-ask-source-policy.json';
const manifest=JSON.parse(read('documents/data-hub-intake-v1.json'));
const catalogue=JSON.parse(read(catalogueFile));
assert.equal(hash(read(catalogueFile)),manifest.inputs.catalogueSha256);
assert.equal(hash(read(policyFile)),manifest.inputs.sourcePolicySha256);
assert(Object.values(JSON.parse(read(policyFile)).active_capabilities).every(x=>x===false));
const ids=new Set(manifest.records.filter(x=>x.allowedUse==='reference_metadata').map(x=>x.recordId));
const original=catalogue.records.filter(x=>ids.has(x.id)&&x.visibility==='public'&&x.rights.allowedUse==='reference_metadata');
assert.equal(original.length,ids.size);
const prepared=new Map(original.map(x=>[x.id,Object.freeze({id:x.id,kind:x.kind,doi:x.identifiers.doi,
  version:x.identifiers.version,citation:x.portfolioUrl,token:manifest.records.find(y=>y.recordId===x.id).chunks[0].sha256})]));
const TTL_MS=120_000, MAX_FOLLOWUPS=3;
const normalize=x=>typeof x==='string'&&x.length<=160?x.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase():'';
const aliases=new Map([
  ['doi','doi'],['এর ডিওআই কী?','doi'],['etar doi ki?','doi'],
  ['citation','citation'],['এর সূত্র কী?','citation'],['etar citation ki?','citation'],
  ['version','version'],['এর সংস্করণ কী?','version'],['etar version ki?','version'],
  ['type','kind'],
]);

// Owner and session handles are trusted opaque fixture objects, never inferred
// from a string or passed in a request object. State is scoped to this engine.
function setup({owners,now,resolve}){
  const bindings=new WeakMap(), memory=new WeakMap();
  function authorized(owner,session){
    const binding=bindings.get(session);
    return !!binding && binding.owner===owner && owners.has(owner) && owners.get(owner)===binding.grant;
  }
  return Object.freeze({
    open(owner){
      if(!owners.has(owner))return null;
      const handle=Object.freeze({});
      bindings.set(handle,{owner,grant:owners.get(owner)});
      return handle;
    },
    close(owner,session){
      if(!authorized(owner,session))return false;
      memory.delete(session);
      return bindings.delete(session);
    },
    turn(owner,session,request){
      if(!authorized(owner,session))return {route:'denied'};
      if(!request||Object.getPrototypeOf(request)!==Object.prototype)return {route:'invalid'};
      const keys=Object.keys(request).sort().join(',');
      const stamp=now();
      if(!Number.isSafeInteger(stamp)||stamp<0){memory.delete(session);return {route:'invalid-clock'};}
      if(request.op==='reset'&&keys==='op'){
        memory.delete(session);return {route:'reset'};
      }
      if(request.op==='select'&&keys==='field,op,value'){
        // New selection intent cannot inherit the previous response on failure.
        memory.delete(session);
        const matches=resolve(request.field,request.value);
        if(matches.length!==1)return {route:matches.length?'clarify':'not-verified'};
        const r=matches[0];
        memory.set(session,{id:r.id,token:r.token,selectedAt:stamp,remaining:MAX_FOLLOWUPS});
        return {route:'selected',id:r.id,citation:r.citation};
      }
      if(request.op!=='follow' || keys!=='op,value')return {route:'invalid'};
      const facet=aliases.get(normalize(request.value));
      if(!facet)return {route:'clarify'};
      const state=memory.get(session);
      if(!state)return {route:'needs-selection'};
      if(stamp<state.selectedAt || stamp-state.selectedAt>=TTL_MS || state.remaining<=0){
        memory.delete(session);return {route:'context-expired'};
      }
      const current=resolve('id',state.id);
      if(current.length!==1||current[0].token!==state.token){
        memory.delete(session);return {route:'context-invalidated'};
      }
      state.remaining--;
      const r=current[0];
      if(r[facet]===null || r[facet]===undefined)return {route:'not-verified'};
      return {route:'follow-up',id:r.id,value:r[facet],citation:r.citation};
    },
  });
}

const a=Object.freeze({}), b=Object.freeze({}), grants=new Map([[a,Object.freeze({})],[b,Object.freeze({})]]);
const approved=new Map(prepared), dengue='mra:bmc-dengue-article',dataset='mra:cafeteria-dataset-v2',
      article='mra:cafeteria-public-article', research='mra:portfolio-research';
let time=0;
function resolve(field,value){
  const raw=normalize(value);
  if(!raw||!['id','doi','title'].includes(field))return [];
  if(field==='id')return approved.has(raw)?[approved.get(raw)]:[];
  if(field==='doi')return [...approved.values()].filter(r=>r.doi===raw.replace(/^https:\/\/doi\.org\//,''));
  return original.filter(r=>approved.has(r.id)&&normalize(r.title)===raw).map(r=>approved.get(r.id));
}
const engine=setup({owners:grants,now:()=>time,resolve});
const s=engine.open(a), other=engine.open(a), outsider=engine.open(b);
const select=(id,session=s,owner=a)=>engine.turn(owner,session,{op:'select',field:'id',value:id});
const follow=(value,session=s,owner=a)=>engine.turn(owner,session,{op:'follow',value});
const clear=(session=s)=>engine.turn(a,session,{op:'reset'});
const checks=[];
function check(id,fn){fn();checks.push(id);}
function route(result,expected){assert.equal(result.route,expected);}
check('no-unselected-context',()=>route(follow('doi'),'needs-selection'));
check('no-untrusted-owner',()=>assert.equal(engine.open({}),null));
check('no-forged-session',()=>route(follow('doi',{}),'denied'));
check('no-missing-owner-or-session',()=>route(engine.turn(undefined,undefined,{op:'follow',value:'doi'}),'denied'));
check('select-with-verified-citation',()=>assert.deepEqual(select(dengue),{
  route:'selected',id:dengue,citation:prepared.get(dengue).citation}));
check('follow-english-doi',()=>assert.deepEqual(follow('doi'),{route:'follow-up',
  id:dengue,value:prepared.get(dengue).doi,citation:prepared.get(dengue).citation}));
check('follow-bangla-doi',()=>assert.equal(follow('এর ডিওআই কী?').value,prepared.get(dengue).doi));
check('follow-banglish-doi',()=>assert.equal(follow('Etar DOI ki?').value,prepared.get(dengue).doi));
check('follow-up-budget',()=>route(follow('doi'),'context-expired'));
check('context-erased-after-budget',()=>route(follow('doi'),'needs-selection'));
check('route-can-change-record',()=>{
  select(dengue);select(dataset);
  assert.equal(follow('এর সংস্করণ কী?').value,'2');assert.equal(follow('type').id,dataset);
});
check('does-not-cross-sessions-same-owner',()=>route(follow('doi',other),'needs-selection'));
check('does-not-cross-owners',()=>{route(follow('doi',outsider,b),'needs-selection');route(follow('doi',s,b),'denied');});
check('unauthorized-reset-cannot-clear',()=>{
  select(dataset);route(engine.turn(b,s,{op:'reset'}),'denied');assert.equal(follow('doi').id,dataset);
});
check('deny-overridden-owner-value',()=>route(engine.turn(a,s,{op:'follow',value:'doi',owner:'a'}),'invalid'));
check('deny-free-form-follow-up',()=>route(follow('same author and personal contact?'),'clarify'));
check('reset-clears-active-record',()=>{route(clear(),'reset');route(follow('doi'),'needs-selection');});
check('expired-at-exact-boundary',()=>{
  select(dataset);time=TTL_MS-1;route(follow('doi'),'follow-up');time=TTL_MS;route(follow('doi'),'context-expired');
});
check('clock-regression-clears',()=>{
  time=TTL_MS+1;select(dataset);time--;route(follow('doi'),'context-expired');
});
check('invalid-clock-clears',()=>{
  select(dengue);time=NaN;route(follow('doi'),'invalid-clock');time=0;route(follow('doi'),'needs-selection');
});
check('ambiguous-title-does-not-reuse-context',()=>{
  select(dengue);route(engine.turn(a,s,{op:'select',field:'title',value:original.find(r=>r.id===article).title}),'clarify');
  route(follow('doi'),'needs-selection');
});
check('unapproved-record-clears-active-context',()=>{
  select(dengue);route(select('mra:unknown'),'not-verified');route(follow('doi'),'needs-selection');
});
check('no-answer-for-missing-facet',()=>{select(research);route(follow('doi'),'not-verified');});
check('withdrawn-source-invalidates-context',()=>{
  select(dengue);approved.delete(dengue);route(follow('doi'),'context-invalidated');
  approved.set(dengue,prepared.get(dengue));route(follow('doi'),'needs-selection');
});
check('source-revision-drift-invalidates-context',()=>{
  select(dataset);approved.set(dataset,{...prepared.get(dataset),token:'changed'});
  route(follow('version'),'context-invalidated');approved.set(dataset,prepared.get(dataset));
});
check('owner-revocation-denies-existing-context',()=>{
  select(dataset);grants.delete(a);route(follow('doi'),'denied');assert.equal(engine.open(a),null);
  grants.set(a,Object.freeze({}));
});
check('regrant-does-not-revive-session',()=>{
  route(follow('doi'),'denied');route(follow('doi',engine.open(a)),'needs-selection');
});
check('closed-object-cannot-be-reused',()=>{
  const session=engine.open(a);
  select(dataset,session);assert.equal(engine.close(a,session),true);route(follow('doi',session),'denied');
  route(follow('doi',engine.open(a)),'needs-selection');
});
check('new-instance-has-no-history',()=>{
  const newEngine=setup({owners:grants,now:()=>time,resolve});
  route(newEngine.turn(a,other,{op:'follow',value:'doi'}),'denied');
  route(newEngine.turn(a,newEngine.open(a),{op:'follow',value:'doi'}),'needs-selection');
});

const file=path.join(root,'quality-artifacts/phase18-16-scoped-context.json');
const report=JSON.stringify({schemaVersion:1,scope:'offline-approved-public-reference-fixture',
  ttlMillis:TTL_MS,maxFollowups:MAX_FOLLOWUPS,sessionStorage:'process-local-opaque-handles',
  rawQueriesStored:false,externalCalls:false,live:false,checks},null,2)+'\n';
const args=process.argv.slice(2);
if(args.length!==1||!['--check','--write-report'].includes(args[0]))throw Error('Use --check or --write-report only.');
if(args[0]==='--check')assert.equal(fs.readFileSync(file,'utf8'),report,'Report drift');
else fs.writeFileSync(file,report);
console.log('Phase 18.16:',checks.length,'offline context and isolation checks.');
