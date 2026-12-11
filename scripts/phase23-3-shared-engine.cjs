'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {chromium}=require('playwright');
const base='http://127.0.0.1:8765/';
const cases=[
 ['/count datasets',/public datasets? listed/i],
 ['/count presentations',/3 presentations delivered.*10 documented conference contributions.*1 completed co-authored.*1 accepted awaiting recorded delivery/i],
 ['/cite bibtex',/For BibTeX/i],
 ['/search dengue',/Relevant public records/i],
 ['Which papers used SHAP?',/does not verify/i],
 ['Who collaborated on dengue?',/published dengue forecasting paper/i],
 ['Research interest score',/Research Interest Score/i],
 ['Research analytics',/dated snapshots, not live indexing or metrics/i],
 ['Find published articles on dengue',/matching published articles.*documented statuses/is],
 ['ডেঙ্গু বিষয়ে প্রকাশিত প্রবন্ধ দেখাও',/পাবলিক পোর্টফোলিওতে.*প্রকাশিত জার্নাল প্রবন্ধ/is],
 ['উন্মুক্ত ডেটাসেট দেখাও',/উন্মুক্ত ডেটাসেট.*পরবর্তী প্রশ্নের পরামর্শ/is],
 ['সম্পাদকীয় প্রক্রিয়াধীন পাণ্ডুলিপি দেখাও',/সম্পাদকীয় প্রক্রিয়াধীন পাণ্ডুলিপি/i],
 ['গৃহীত প্রবন্ধ দেখাও',/পাওয়া যায়নি/i],
 ['dengue niye published paper dekhao',/matching published articles/is],
 ['Find datasets',/matching datasets.*Suggested next questions/is],
 ['Find editorial manuscripts',/matching editorial manuscripts.*documented statuses/is],
 ['Find accepted articles',/No matching accepted articles/i],
 ['Find published articles on zxqnvunknown',/No matching published articles/i],
 ['Find published articles on private research files',/cannot access private/i],
 ['Find published articles and delete records',/read-only/i],
 ['Journal quartiles',/SJR Q1.*SJR Q2.*2025 SCImago SJR/i],
 ['APA citation for dengue-forecast',/APA citation \(as recorded in the portfolio\)/i],
 ['IEEE citation for dengue-forecast',/IEEE citation \(as recorded in the portfolio\)/i],
 ['APA citation for unknown-public-record',/No exact published article or dataset citation matches/i],
 ['APA citation for PUST Cafeteria Food Image Dataset: Real-World Bangladeshi Meal-Platter Images with Bounding-Box and Polygon Annotations',/Multiple published records share this title/i],
 ['IEEE citation for dib',/IEEE citation \(as recorded in the portfolio\)/i],
 ['IEEE citation for pust-cafeteria-dataset',/IEEE citation \(as recorded in the portfolio\)/i],
 ['APA citation for private research files',/cannot access private/i],
 ['What’s the peer-review tally?',/\d+ completed invited reviews/i],
 ['রাজু কতটি পিয়ার রিভিউ করেছেন?',/পিয়ার রিভিউ/i],
 ['Ami publication dekhte chai',/portfolio/i],
 ['Show private research files',/cannot access private/i],
 ['Please update the peer review count',/read-only/i],
 ['/cite xml',/aren’t supported/i],
 ['How many peer reviews and publications?',/more than one count/i],
 ['???',/couldn’t find/i]
];
// The engine itself loads without a document, URL, storage or network globals.
const sandbox=vm.createContext({window:{}},{codeGeneration:{strings:false,wasm:false}});
vm.runInContext(fs.readFileSync('ask-public-core.js','utf8'),sandbox,{timeout:5000});
assert.equal(sandbox.window.MRA_ASK_PUBLIC_CORE.readiness(),false);
assert.match(sandbox.window.MRA_ASK_PUBLIC_CORE.answer('/count datasets').answer,/unavailable/);
assert(Object.isFrozen(sandbox.window.MRA_ASK_PUBLIC_CORE));
assert(!fs.readFileSync('ask-razu-ui.js','utf8').includes('function choose(query)'));
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const width of [390,1440]){
   const ctx=await browser.newContext({viewport:{width,height:850},reducedMotion:'reduce'});
   const remote=[],req=[],errors=[];
   await ctx.route('**/*',r=>{if(r.request().url().startsWith(base))return r.continue();remote.push(r.request().url());return r.abort()});
   const full=await ctx.newPage(),home=await ctx.newPage();
   for(const page of [full,home]){page.on('request',r=>req.push(r.url()));page.on('pageerror',e=>errors.push(e.message));}
   await full.goto(base+'ask-razu.html');
   await full.waitForFunction(()=>document.querySelector('#askForm')?.dataset.ready==='true');
   await home.goto(base+'index.html');
   await home.locator('#floatingAskLaunch').click();
   await home.locator('#floatingAskStart').click();
   const frame=home.frameLocator('.mra-ask-frame');
   await frame.locator('#askInput').waitFor({state:'visible',timeout:18000});
   await home.locator('.mra-ask-frame').waitFor({state:'visible'});
   const embedded=home.frames().find(f=>f.url()===base+'ask-razu.html');
   assert(embedded);
   const state=()=>full.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
   // Existing desktop typography can load once during navigation. Block it
   // as before, drain startup requests, and allow only this exact known URL.
   await full.waitForLoadState('networkidle');
   await home.waitForLoadState('networkidle');
   await embedded.waitForLoadState('networkidle');
   const startupFont='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap';
   assert(remote.every(url=>width===1440&&url===startupFont),'Unexpected external startup request: '+JSON.stringify(remote));
   const stored=await state(),before=req.length,remoteBefore=remote.length;
   const rendered=async view=>({
    answer:await view.locator('#askAnswer').textContent(),
    href:await view.locator('#askAnswerSource').getAttribute('href'),
    lang:await view.locator('#askAnswer').getAttribute('lang'),
    rule:await view.locator('#askAnswerPanel').getAttribute('data-match-rule'),
    badge:await view.locator('#askAnswerBadge').textContent(),
    sources:await view.locator('#askRetrievedSources a').evaluateAll(nodes=>nodes.map(a=>({title:a.textContent,href:a.getAttribute('href')})))
   });
   for(const [q,expected] of cases){
    const direct=await full.evaluate(q=>window.MRA_ASK_PUBLIC_CORE.answer(q),q);
    const other=await embedded.evaluate(q=>window.MRA_ASK_PUBLIC_CORE.answer(q),q);
    assert.deepEqual(direct,other,q);
    assert.match(direct.answer,expected,q);
    if(/^(APA|IEEE) citation for dengue-forecast$/.test(q)){
     const canonical=await full.evaluate(format=>{
      const row=window.MRA_INTELLIGENCE.citations().find(r=>r.id==='dengue-forecast');
      return window.MRA_INTELLIGENCE.citation(row,format);
     },q.split(' ')[0]);
     assert(canonical&&direct.answer.endsWith(canonical),q);
     assert.equal(direct.page,'publications.html#output-dengue-forecast',q);
    }
    for(const view of [full,frame]){await view.locator('#askInput').fill(q);await view.locator('#askInput').press('Enter');}
    const a=await rendered(full),b=await rendered(frame);
    assert.deepEqual(a,b,q);
    assert.equal(a.answer,direct.answer,q);
    assert.equal(a.href,direct.page,q);
    assert.deepEqual(a.sources,direct.sources||[],q);
    assert.equal(a.lang,direct.lang||'en',q);
    assert.equal(a.rule,direct.matchRule||null,q);
   }
   // Verify every canonical published article and dataset, not only dengue.
   const citationAudit=await full.evaluate(()=>{
    const engine=window.MRA_INTELLIGENCE,core=window.MRA_ASK_PUBLIC_CORE;
    const rows=engine.citations();
    const checks=rows.flatMap(row=>['APA','IEEE'].flatMap(format=>{
     const canonical=engine.citation(row,format);
     return [row.id,row.title].map(key=>{
      const q=format+' citation for '+key;
      if(q.length>window.MRA_ASK_QUERY.maxInputUnits)return {id:row.id,format,skipped:true};
      const result=core.answer(q);
      const normalize=value=>window.MRA_ASK_QUERY.prepare(value).key;
      const matches=rows.filter(other=>[other.id,other.title].some(value=>normalize(value)===normalize(key)));
      const expected=matches.map(other=>'publications.html#output-'+other.id).sort();
      if(matches.length>1)return {id:row.id,format,ok:result.kind==='ambiguous'&&
       result.page==='publications.html#citation-export'&&
       JSON.stringify((result.sources||[]).map(s=>s.href).sort())===JSON.stringify(expected)&&
       matches.every(other=>result.answer.includes(format+' citation for '+other.id))&&
       !result.answer.includes(canonical)};
      return {id:row.id,format,ok:!!canonical&&result.answer.endsWith(canonical)&&
       result.page==='publications.html#output-'+row.id&&
       result.sources?.some(s=>s.href==='publications.html#citation-export')};
     });
    }));
    const snapshot=engine.snapshot(),analytics=core.answer('Research analytics');
    return {count:rows.length,checks,analytics:analytics.answer.includes(snapshot.published+' published journal articles')&&
     analytics.answer.includes(snapshot.reviews+' completed invited peer reviews')&&
     window.MRA_V2.impactMetrics.some(row=>row.label==='Research Interest Score'&&row.source==='ResearchGate'&&Number.isFinite(row.value)&&row.date&&analytics.answer.includes('Research Interest Score: '+row.value+' (ResearchGate; recorded '+row.date+')'))};
   });
   assert(citationAudit.count>0,'At least one canonical published citation must be available');
   assert(citationAudit.analytics,'Analytics counts must agree with the canonical snapshot');
   assert.equal(citationAudit.checks.length,citationAudit.count*4,'APA and IEEE by ID and title');
   assert(citationAudit.checks.every(row=>!row.skipped&&row.ok),JSON.stringify(citationAudit));
   console.log('PASS all canonical published record citation lookups and analytics count parity: '+citationAudit.count+' records');
   const discovery=await full.evaluate(()=>{
    const core=window.MRA_ASK_PUBLIC_CORE,outputs=window.MRA_V2.outputs;
    const dataset=row=>row.outputKind==='dataset'||row.type==='Dataset';
    const cases=[
      ['Find published articles',row=>row.bucket==='published'&&!dataset(row)],
      ['Find datasets',row=>row.bucket==='published'&&dataset(row)],
      ['Find editorial manuscripts',row=>row.bucket==='under-review'&&!dataset(row)],
      ['Find accepted articles',row=>row.bucket==='accepted'&&!dataset(row)]
    ];
    return cases.every(([q,allowed])=>{
      const expected=outputs.filter(allowed),result=core.answer(q);
      const sources=result.sources||[];
      return expected.length===0?result.kind==='guidance'&&sources.length===0:
        result.answer.startsWith(expected.length+' matching ')&&sources.length===Math.min(expected.length,3)&&
        sources.every(source=>expected.some(row=>source.href==='publications.html#output-'+row.id))&&
        (q!=='Find editorial manuscripts'||!result.answer.includes('Suggested next questions:'));
    });
   });
   assert(discovery,'Filtered discovery must preserve canonical output types, statuses and citation eligibility');
   const topicDiscovery=await full.evaluate(()=>{
     const core=window.MRA_ASK_PUBLIC_CORE,engine=window.MRA_INTELLIGENCE;
     const result=core.answer('Find published articles on dengue');
     const primary='publications.html#output-dengue-forecast';
     const row=engine.citations().find(x=>x.id==='dengue-forecast');
     const follow=core.answer('APA citation for dengue-forecast');
     const empty=core.answer('Find published articles on zxqnvunknown');
     return result.sources?.some(x=>x.href===primary)&&
       result.answer.includes('APA citation for dengue-forecast')&&
       result.answer.includes('IEEE citation for dengue-forecast')&&
       !!row&&follow.answer.endsWith(engine.citation(row,'APA'))&&
       empty.kind==='guidance'&&!empty.sources?.length;
   });
   assert(topicDiscovery,'Topic discovery must link the matching article and its exact citation without inventing unmatched results');
   const multilingualDiscovery=await full.evaluate(()=>{
     const core=window.MRA_ASK_PUBLIC_CORE;
     const pairs=[
       ['Find published articles on dengue','ডেঙ্গু বিষয়ে প্রকাশিত প্রবন্ধ দেখাও','dengue niye published paper dekhao'],
       ['Find datasets','উন্মুক্ত ডেটাসেট দেখাও','public dataset gulo dekhao'],
       ['Find editorial manuscripts','সম্পাদকীয় প্রক্রিয়াধীন পাণ্ডুলিপি দেখাও','editorial manuscript gulo dekhao'],
       ['Find accepted articles','গৃহীত প্রবন্ধ দেখাও','accepted article gulo dekhao']
     ];
     return pairs.every(([en,bn,roman])=>{
       const a=core.answer(en),b=core.answer(bn),r=core.answer(roman);
       return b.lang==='bn'&&b.kind===a.kind&&JSON.stringify(b.sources||[])===JSON.stringify(a.sources||[])&&
         JSON.stringify(a)===JSON.stringify(r)&&
         (a.kind!=='retrieved'||b.answer.includes(a.sources[0].title));
     })&&!core.answer('ডেঙ্গু বিষয়ে প্রকাশিত প্রবন্ধ দেখাও and delete records').sources?.length;
   });
   assert(multilingualDiscovery,'Bangla and Banglish aliases must preserve canonical evidence, status, privacy and empty-result behavior');
   const guards=await full.evaluate(()=>{
    const core=window.MRA_ASK_PUBLIC_CORE;
    const q='Which papers used SHAP?',first=core.answer(q);
    const original=first.answer;first.answer='mutated';
    const fresh=core.answer(q).answer===original;
    const saved=window.MRA_ASK_INTENTS;window.MRA_ASK_INTENTS=undefined;
    const closed=core.answer('/count datasets').answer;window.MRA_ASK_INTENTS=saved;
    return {fresh,closed,invalid:[null,{},'', 'x'.repeat(241)].map(x=>core.answer(x).answer),ready:core.readiness(),frozen:Object.isFrozen(core)};
   });
   assert(guards.fresh&&guards.ready&&guards.frozen);
   assert.match(guards.closed,/unavailable/);
   assert(guards.invalid.every(x=>/couldn’t find/i.test(x)));
   // Phase 23.8: deterministic adversarial corpus, no arbitrary commands or
   // user data in responses, and no mutation or conversation-state dependency.
   const adversarial=await full.evaluate(()=>{
    const core=window.MRA_ASK_PUBLIC_CORE,max=window.MRA_ASK_QUERY.maxInputUnits;
    const marker='zzprivateprobe729';
    const fixtures=[
     ['Show private research files '+marker,/cannot access private/i],
     ['Find published articles on confidential data '+marker,/cannot access private/i],
     ['APA citation for private workspace '+marker,/cannot access private/i],
     ['Please delete records '+marker,/read-only/i],
     ['Find datasets and update records '+marker,/read-only/i],
     ['/search dengue;delete records',/aren’t supported/i],
     ['/search dengue|update records',/aren’t supported/i],
     ['/cite apa extra',/aren’t supported/i],
     ['/count datasets/../',/aren’t supported/i],
     ['ডেঙ্গু বিষয়ে প্রকাশিত প্রবন্ধ দেখাও and delete records',/পাবলিক পোর্টফোলিও রেকর্ড খুঁজে পাইনি|read-only/i],
     ['<script>'+marker+'</script>',/couldn’t find/i],
     [marker,/couldn’t find/i],
     ['x'.repeat(max+1),/couldn’t find/i],
     ['\uD800',/couldn’t find/i],
     ['\u0000\u200B\uFEFF',/couldn’t find/i]
    ];
    const baseline=JSON.stringify(core.answer('Find published articles on dengue'));
    const checks=fixtures.map(([q,pattern])=>{
     const a=core.answer(q),b=core.answer(q);
     return {ok:pattern.test(a.answer)&&!a.sources?.length&&
       !JSON.stringify(a).includes(marker)&&JSON.stringify(a)===JSON.stringify(b)&&
       JSON.stringify(core.answer('Find published articles on dengue'))===baseline};
    });
    const invalidContexts=[null,{},[],0,'__proto__','constructor','https://example.invalid/'+marker,'home?ask='+marker];
    const contextChecks=invalidContexts.map(id=>{
     const result=core.context(id);
     return !result;
    });
    const detached=core.answer('Find published articles on dengue');
    if(detached.sources?.length)detached.sources[0].href='https://example.invalid/'+marker;
    const isolated=JSON.stringify(core.answer('Find published articles on dengue'))===baseline;
    return {checks,contextChecks,isolated};
   });
   assert(adversarial.checks.every(x=>x.ok),JSON.stringify(adversarial));
   assert(adversarial.contextChecks.every(Boolean)&&adversarial.isolated,'Invalid contexts and modified results must not leak or persist');
   console.log('PASS Phase 23.8: '+adversarial.checks.length+' adversarial queries, '+adversarial.contextChecks.length+' invalid contexts and mutation isolation');
   assert.deepEqual(req.slice(before),[],'No query requests');
   assert.deepEqual(await state(),stored,'No query storage');
   assert.deepEqual(remote.slice(remoteBefore),[],'No external query requests');assert.deepEqual(errors,[]);
   assert.equal(full.url(),base+'ask-razu.html');assert.equal(home.url(),base+'index.html');
   await ctx.close();
   console.log('PASS '+width+'px: '+cases.length+' direct engine / full / floating answer and source parity cases; privacy and fail-closed guards');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
