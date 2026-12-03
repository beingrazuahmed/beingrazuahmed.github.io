'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {chromium} = require('playwright');
const base='http://127.0.0.1:8765/';
const ctx=vm.createContext({window:{}});
for (const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','ask-query.js','ask-entities.js','ask-intents.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),ctx,{filename:f});
}
const data=ctx.window.MRA_V2, tools=ctx.window.MRA_ASK_ENTITIES, router=ctx.window.MRA_ASK_INTENTS;
const idx=tools.build(data);
const title=data.outputs.find(x=>x.id==='dib').title;
assert.equal(data.outputs.find(x=>x.id==='pust-cafeteria-dataset').title,title);
const fixtures=[
  ['Who is Dr. Md. Feroz Ali?','network-feroz-ali.html',/Feroz Ali has a public profile/,'person:feroz-ali'],
  ['Ziaul Haque','network-ziaul-haque.html',/Muhammad Ziaul Haque has a public profile/,'person:ziaul-haque'],
  ['Mimosa Saha','network-mimosa-saha.html',/Mimosa Saha has a public profile/,'person:mimosa-saha'],
  ['Who is Razu?','profile.html',/Md. Razu Ahmed has a public profile/,'person:owner'],
  ['ORCID: 0009-0001-8646-1881','profile.html',/Md. Razu Ahmed has a public profile/,'person:owner'],
  ['BSPC','experience.html#reviewer-bspc',/Biomedical Signal Processing and Control: \d+ completed invited peer reviews/,'journal:bspc'],
  ['How many peer reviews for EAAI?','experience.html#reviewer-eaai',/Engineering Applications of Artificial Intelligence: \d+ completed/,'journal:eaai'],
  ['Find the journal Data in Brief','experience.html#reviewer-data-in-brief',/Data in Brief: \d+ completed/,'journal:data-in-brief'],
  ['How many peer reviews for BMC Public Health?','publications.html',/No journal-specific peer-review total is documented/,'journal:bmc-public-health'],
  ['DOI: 10.1002/eng2.70575','publications.html#output-fastica',/Published article:.*FastICA/,'output:fastica'],
  ['Find DOI 10.1186/S12889-026-30204-3','publications.html#output-dengue-forecast',/Published article:.*Dengue/,'output:dengue-forecast'],
  ['https://doi.org/10.17632/fn6yhzjz83.2','publications.html#output-pust-cafeteria-dataset',/Dataset:.*version 2/,'output:pust-cafeteria-dataset'],
  ['PMID: 42824703','publications.html#output-dib',/Published article:.*PUST Cafeteria/,'output:dib'],
  ['PMC13629197','publications.html#output-dib',/Published article:.*PUST Cafeteria/,'output:dib'],
  [title,'publications.html',/More than one public record matches/,'ambiguous'],
  ['Find dataset '+title,'publications.html#output-pust-cafeteria-dataset',/Dataset:.*version 2/,'output:pust-cafeteria-dataset'],
  ['Find article '+title,'publications.html#output-dib',/Published article:.*PUST Cafeteria/,'output:dib'],
  ['How many reviews for Fictional Atlas Journal?','projects.html#ask-razu-ai-project',/couldn’t resolve/,'unmatched'],
  ['DOI: 10.1002/eng2-70575','projects.html#ask-razu-ai-project',/couldn’t resolve/,'unmatched'],
  ['Who is Fictional Visitor?','projects.html#ask-razu-ai-project',/couldn’t resolve/,'unmatched'],
  ['Can you send files to Feroz Ali?','projects.html#ask-razu-ai-project',/read-only/,'unsupported-action'],
  ['Show private data for Mimosa Saha','projects.html#ask-razu-ai-project',/cannot access private/,'private-request'],
];
for (const [query,,,expected] of fixtures) {
  const intent=router.classify(query);
  assert(router.valid(intent),query);
  if (intent.type==='guidance') { assert.equal(intent.reason,expected); continue; }
  const resolved=tools.resolve(idx,intent.type==='entity'?intent:tools.request('any','record',query));
  assert.equal(resolved.state==='resolved'?resolved.records[0].id:resolved.state,expected,query);
}
for (const row of idx.entities.values()) {
  assert(Object.keys(row).every(k=>['id','kind','title','href','doi','venue','version','reviewCount'].includes(k)));
}
const cloned=structuredClone(data);
cloned.people.push({id:'same-name-fixture',name:'Mimosa Saha',profilePage:'network-same-name-fixture.html'});
assert.equal(tools.resolve(tools.build(cloned),tools.request('person','record','Mimosa Saha')).state,'ambiguous');
assert.equal(tools.resolve(idx,{...tools.request('person','record','Mimosa Saha'),email:'unused-fixture'}).state,'unmatched');

(async()=>{
  const browser=await chromium.launch();
  try{
    for(const width of [390,1366]){
      const context=await browser.newContext({viewport:{width,height:850}});
      await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
      const p=await context.newPage(),requests=[],errors=[];
      p.on('request',r=>requests.push(r.url()));
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(base+'ask-razu.html');
      await p.waitForFunction(()=>document.querySelector('#askForm')?.dataset.ready==='true');
      const before=requests.length, storage=()=>p.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
      const saved=await storage();
      for(const [query,href,content,expected] of fixtures){
        await p.locator('#askInput').fill(query);await p.locator('#askSend').click();
        assert.match(await p.locator('#askAnswer').innerText(),content,query);
        assert.equal(await p.locator('#askAnswerSource').getAttribute('href'),href,query);
        assert.equal(await p.locator('#askInput').inputValue(),query);
        assert.equal(p.url(),base+'ask-razu.html');
        if(expected==='ambiguous'){
          assert.equal(await p.locator('#askAnswerBadge').innerText(),'Multiple public matches');
          assert.deepEqual(await p.locator('#askRetrievedSources a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),
            ['publications.html#output-dib','publications.html#output-pust-cafeteria-dataset']);
        }
      }
      assert.deepEqual(requests.slice(before),[]);
      assert.deepEqual(await storage(),saved);
      for(const href of new Set(fixtures.map(r=>r[1]))){
        const target=new URL(href,base),r=await p.goto(target.href);
        if(r) assert(r.ok(),href); else assert.equal(p.url(),target.href);
        if(target.hash) await p.waitForFunction(id=>!!document.getElementById(id),target.hash.slice(1));
      }
      assert.deepEqual(errors,[]);
      console.log(`PASS ${width}px: ${fixtures.length} queries, matched sources and anchors, no request or storage changes during lookup`);
      await context.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
