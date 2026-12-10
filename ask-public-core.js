(() => {
  'use strict';
  const activeIds=Object.freeze([
    'public-keyword','curated-topic','scope-guidance','multilingual','intent-routing',
    'entity-resolution','query-reformulation'
  ].map(x=>'portfolio.'+x));
  const readiness=()=>{
    const registry=window.MRA_ASK_CAPABILITIES;
    if(!registry||registry.version!==1||!Array.isArray(registry.entries)||!registry.byId) return false;
    const enabled=registry.entries.filter(x=>x?.status==='active');
    if(enabled.length!==activeIds.length||!activeIds.every(id=>
       enabled.some(x=>x.id===id&&registry.byId[id]===x))) return false;
    if(!registry.entries.every(x=>x?.network===false&&x.persistence===false&&
       (x.status==='active'?
        x.environment==='browser'&&(
          x.id==='portfolio.scope-guidance'?x.dataScope==='none'&&x.access==='none':
            x.dataScope==='public-portfolio'&&x.access==='read'):
        x.environment==='none'&&x.dataScope==='none'&&x.access==='none'))) return false;
    if(!window.PORTFOLIO_DATA||!window.PORTFOLIO_EXTRA||!window.COURSEWORK_DATA||
       !Array.isArray(window.MRA_V2?.outputs)||!window.MRA_V2.outputs.length) return false;
    const modules=[
      [window.MRA_ASK_QUERY,['prepare']],
      [window.MRA_ASK_LANGUAGES,['match']],
      [window.MRA_ASK_ENTITIES,['request','resolve']],
      [window.MRA_ASK_INTENTS,['classify','valid']],
      [window.MRA_ASK_REFORMULATION,['propose']],
      [window.MRA_INTELLIGENCE,['rank','snapshot','records']],
      [window.MRA_COLLABORATION,['build']],
      [window.MRA_SCHOLARLY_SERVICE,['build']],
      [window.MRA_ANNUAL_REPORT,['build']]
    ];
    return modules.every(([obj,keys])=>obj&&keys.every(key=>typeof obj[key]==='function'));
  };
  function fallback(){
    const existing=document.getElementById('askLiteIntro');
    if(!existing) return '';
    const selected=document.activeElement?.closest('#askLiteIntro a')?.getAttribute('href');
    const copy=existing.cloneNode(true);
    const help=copy.querySelector('#askLiteStatus');
    if(help) help.textContent='Interactive questions are unavailable right now. You can still open these public records.';
    if(selected) queueMicrotask(()=>{
      const link=[...document.querySelectorAll('#askLiteIntro a')].find(x=>x.getAttribute('href')===selected);
      link?.focus({preventScroll:true});
    });
    return copy.outerHTML;
  }
  const items = [
    { topics: ["media", "press", "media coverage", "scienmag", "bioengineer"], answer: 'The media centre documents one Scienmag news report, its syndicated appearance on Bioengineer.org, an automated monitoring entry and a publisher-affiliated Springer Medizin listing. These are not scholarly citations.', page: 'resources.html#research-media', label: 'Explore media and press records' },
    { topics: ["open science", "reproducibility", "source code", "github", "zenodo", "open dataset", "data availability"], answer: 'The Open Science hub connects public FastICA and CKD research repositories, the dengue forecasting Zenodo analysis-code record, Mendeley Data V2 and the BazarBondhu AI demonstration. Each record distinguishes access conditions, documented limitations and publication status.', page: 'resources.html#open-science', label: 'Explore open science resources' },
    { topics: ["research statement", "research philosophy", "research interests"], answer: 'The research statement describes statistics as the methodological foundation, with responsible AI, rigorous validation, interpretability, reproducibility and decision relevance as guiding priorities.', page: 'research.html#research-statement', label: 'Read the research statement' },
    { topics: ["methods explorer", "methodology", "method families", "imputation", "fastica", "causal discovery"], answer: 'The Methods Explorer links documented statistical learning, deep learning, inference and data-quality methods to the corresponding research case and editorial status.', page: 'research.html#research-methods-explorer', label: 'Explore methods and evidence' },
    { topics: ["leadership", "team leader", "course ambassador", "stat4change"], answer: 'Md. Razu Ahmed served as Team Leader of Team SocioNova, Course Ambassador for AI Navigator, CEO and Team Leader of Stat4Change, and Campus Ambassador at the International Agri-Art Festival 2020. Supporting records are linked from the leadership section.', page: 'profile.html#leadership-innovation', label: 'Explore leadership and innovation' },
    { topics: ["bazarbondhu", "bazarbondhu ai", "socionova", "team socionova"], answer: 'BazarBondhu AI is the Team SocioNova capstone jointly developed by course partners Md. Razu Ahmed (Team Leader) and Muhammad Ziaul Haque during AI Navigator Autumn Cohort 2026 (AU26SA2). It is a working demonstration prototype for household budgeting and grocery planning.', page: 'projects.html#bazarbondhu-ai', label: 'Explore Team SocioNova capstone' },
    { topics: ["ai navigator", "au26sa2", "cert 2026 2018"], answer: 'Md. Razu Ahmed successfully completed the AI Navigator Programme, Autumn Cohort 2026, by Send a Little Hope (Batch/Group AU26SA2; Certificate ID CERT-2026-2018), demonstrating AI literacy, responsible AI use and AI ethics in higher education.', page: 'gallery.html#ai-navigator-2026-certificate', label: 'View AI Navigator certificate' },
    { topics: ["shap", "which studies used shap"], answer: 'The research toolkit documents SHAP as a tool for feature attribution. The current assistant index does not verify which individual studies used it. Check each study’s methods before citing SHAP use.', page: 'resources.html#research-toolkit', label: 'Open the research toolkit' },
    { topics: ["first author", "first author papers", "show first author papers"], answer: 'First-author research is documented in the public publications list and individual project records. Please consult those pages for the current publication and review statuses.', page: 'publications.html', label: 'Explore publications and authorship' },
    { topics: ["machine learning coursework", "what machine learning coursework did razu take"], answer: 'Relevant coursework includes Data Mining, Machine Learning, Deep Learning for Computer Vision, Programming with Python and R, Numerical Analysis and Simulation, and supporting statistics and mathematics courses.', page: 'academic.html#academic-curriculum', label: 'Explore the academic curriculum' },
    { topics: ["dengue", "who collaborated on dengue", "who collaborated on dengue forecasting"], answer: 'The public portfolio documents dengue forecasting and preparedness research, including collaborations with Md. Ziaul Haque and additional co-authors. Individual studies and their statuses appear in the research record.', page: 'research.html', label: 'Explore dengue research' },
    { topics: ["review", "peer review", "peer reviews"], answer: 'Peer-review activity is listed across journals including PLOS ONE, Biomedical Signal Processing and Control, Engineering Applications of Artificial Intelligence, Array and Data in Brief. See the recognition record for the latest verified totals.', page: 'recognition.html', label: 'Explore scholarly peer-review service' },
    { topics: ["research"], answer: 'Research areas include applied statistics, interpretable machine learning, medical-image analysis, environmental forecasting and data-driven public-health research. Browse the research page for project-level details.', page: 'research.html', label: 'Explore research areas' },
    { topics: ["publication", "publications"], answer: 'The public publications page separates published, accepted and under-review work. It includes full citations, available DOI links and public research outputs.', page: 'publications.html', label: 'Explore scholarly outputs' },
    { topics: ["method", "methods"], answer: 'Methods documented in public projects include classification, feature selection, model explainability, bootstrap uncertainty analysis and numerical modelling. See the underlying studies for exact protocols.', page: 'research.html', label: 'Explore methods in research' },
    { topics: ["experience"], answer: 'Research appointments, academic experience and other public professional roles are listed chronologically on the Experience page.', page: 'experience.html', label: 'Explore research experience' },
    { topics: ["collaborator", "collaborators"], answer: 'Public collaborators and co-authors are credited in project and publication records. Browse the Network and Publications pages to explore those connections.', page: 'network.html', label: 'Explore research collaborations' },
    { topics: ["metric", "metrics"], answer: 'Public research impact and scholarly-service figures are documented in the portfolio dashboard and recognition pages. Counts can change as records are updated.', page: 'dashboard.html', label: 'Explore research metrics' },
    { topics: ["conference", "conferences"], answer: 'Conference contributions and presentations are documented in the Conferences section, with event details and available public materials.', page: 'conferences.html', label: 'Explore conference contributions' },
    { topics: ["training"], answer: 'Public training, workshops and professional-development activities can be found in the Academic and Workshops sections.', page: 'workshops.html', label: 'Explore workshops and training' }
  ];

  const capability = id => window.MRA_ASK_CAPABILITIES?.byId['portfolio.' + id]?.status === 'active';

  function localizedAnswer(matched) {
    if (!matched) return null;
    const outcome = route(matched.target,false,matched.lang);
    if (!outcome.kind) return null;
    const localized = matched.localized?.(outcome);
    return localized ? {...outcome,answer:localized,label:'পাবলিক রেকর্ড দেখুন',lang:'bn'} : outcome;
  }
  function reformulate(query, request, language) {
    const module = capability('query-reformulation') && window.MRA_ASK_REFORMULATION;
    const proposal = module && module.propose(query,request);
    if (!proposal) return null;
    const known = language && language.match(proposal.candidate);
    const outcome = known ? localizedAnswer(known) : route(proposal.candidate,false);
    // A rewrite is never a reason to guess between candidates or override a denial.
    return outcome && ['retrieved','curated'].includes(outcome.kind) ?
      {...outcome,matchRule:proposal.id} : null;
  }

  function choose(query) {
    const key = window.MRA_ASK_QUERY?.prepare(query).key || '';
    if (query.trim().startsWith('/')) return route(query,false);
    const language = capability('multilingual') && window.MRA_ASK_LANGUAGES;
    const matched = localizedAnswer(language && language.match(key));
    if (matched) return matched;
    // Do not let an unrelated Bengali question fall back to an English keyword
    // merely because it also contains a familiar acronym or name.
    if (language?.usesBanglaScript(key)) {
      const request = window.MRA_ASK_INTENTS?.classify(query);
      const revised = reformulate(query,request,language);
      if (revised) return revised;
      return {
        answer: 'এই প্রশ্নের সঙ্গে মেলে এমন কোনো পাবলিক পোর্টফোলিও রেকর্ড খুঁজে পাইনি। প্রকাশনা, পিয়ার রিভিউ বা নিচের উদাহরণ দিয়ে চেষ্টা করুন।',
        page: 'projects.html#ask-razu-ai-project',
        label: 'সহকারীর কাজের পরিধি দেখুন',
        lang: 'bn'
      };
    }
    return route(query,true);
  }

  const sourceLink = (title,href) => ({title,href});
  const cited = (answer,sources) => sources?.length ?
    {answer,sources,page:sources[0].href,label:'Open primary record',kind:'retrieved'} : null;
  const legacyAnswer = query => {
    // Only fixed, internal adapter keys reach the older shared engine.
    const result = window.MRA_INTELLIGENCE?.answer(query);
    return result && cited(result.answer,result.sources);
  };
  const supportedCommands = 'Try /count datasets, /cite bibtex, or /search dengue.';
  function scope(reason) {
    const messages = {
      'unsupported-action':'I couldn’t find a matching public portfolio record for that request. Ask Razu is read-only and cannot change records, send messages, or run commands.',
      'private-request':'I couldn’t find a matching public portfolio record for that request. Ask Razu cannot access private files, workspaces, or credentials.',
      ambiguous:'That question asks for more than one count. Pick one type of record, such as publications, reviews, or datasets.',
      'invalid-command':'That read-only command or its arguments aren’t supported. ' + supportedCommands,
      'no-match':'I couldn’t find a matching public portfolio record. Try research, publications, methods, coursework, peer-review service, conferences or one of the suggested questions. Open-ended questions may not have a matching answer.'
    };
    return {answer:messages[reason] || messages['no-match'],
      page:'projects.html#ask-razu-ai-project', label:'Review the project scope'};
  }

  function readCount(subject) {
    const snapshot = window.MRA_INTELLIGENCE?.snapshot();
    if (!snapshot) return null;
    if (subject === 'datasets') return cited(
      `${snapshot.datasets} public dataset${snapshot.datasets===1?'':'s'} listed in the portfolio. This count excludes journal articles and software deposits.`,
      [sourceLink('Public dataset records','publications.html#published-dataset')]);
    if (subject === 'presentations') return cited(
      `${snapshot.presentations} presentation${snapshot.presentations===1?'':'s'} delivered by Md. Razu Ahmed, with ${snapshot.contributions+snapshot.acceptedConferenceAbstracts} documented conference contributions (${snapshot.contributions} historical, ${snapshot.completedCoauthoredConferencePresentations} completed co-authored, ${snapshot.acceptedConferenceAbstracts-snapshot.completedCoauthoredConferencePresentations} accepted awaiting recorded delivery). Co-authored delivery is distinct from personal presentation credit.`,
      [sourceLink('Conference record','conferences.html')]);
    const adapters = {publications:'publications',reviews:'how many peer reviews',
      conferences:'conferences',certificates:'certificates'};
    return Object.hasOwn(adapters,subject) ? legacyAnswer(adapters[subject]) : null;
  }

  function readTopic(id) {
    if (id==='shap-studies') {
      const item = items.find(entry=>entry.topics.includes('which studies used shap'));
      return item && {...item,kind:'curated'};
    }
    if (id==='dengue-authors') {
      const published = window.MRA_V2?.outputs?.find(record => record.id === 'dengue-forecast' && record.bucket === 'published');
      const authors = (published?.publicationAuthors || published?.authors || [])
        .map(author => typeof author === 'string' ? author : author?.name).filter(Boolean);
      return authors.length ? {
        answer: 'The published dengue forecasting paper lists these authors: ' + authors.join('; ') + '. This is the author list for that paper, not a list for every dengue project.',
        page: 'publications.html#output-dengue-forecast',
        label: 'Open the published dengue forecasting record',
        authors,
        kind: 'curated'
      } : null;
    }
    const adapters = {'first-author':'show first author papers','annual-report':'annual report',
      'scholarly-service':'scholarly service intelligence',collaboration:'collaboration network'};
    return Object.hasOwn(adapters,id) ? legacyAnswer(adapters[id]) : null;
  }

  let entityData, entityIndex;
  const entityTools = () => capability('entity-resolution') && window.MRA_ASK_ENTITIES;
  function resolveEntity(request, explicit) {
    const tools = entityTools(), data = window.MRA_V2;
    if (!tools || !data) return explicit ? scope('no-match') : null;
    if (entityData !== data) {
      entityIndex = tools.build(data);
      entityData = data;
    }
    const result = tools.resolve(entityIndex,request);
    if (result.state==='unmatched') {
      if (!explicit) return null;
      return {...scope('no-match'),answer:'I couldn’t resolve that to a public portfolio record. Try an exact name, journal abbreviation, full title, or identifier.'};
    }
    const labels = {person:'Profile',journal:'Journal',article:'Published article',dataset:'Dataset'};
    if (result.state==='ambiguous') {
      const firstKind = result.records[0].kind;
      const mixed = new Set(result.records.map(row=>row.kind)).size>1;
      const destination = !mixed && firstKind==='person' ? 'network.html' : 'publications.html';
      const sources = result.records.map(row=>sourceLink(labels[row.kind]+': '+row.title+(row.version?' (v'+row.version+')':''),row.href));
      return {answer:'More than one public record matches. I won’t assume which one you mean. Choose a source below or give the record type or identifier.',
        sources,page:destination,label:'Browse public records',kind:'ambiguous'};
    }
    const row = result.records[0];
    let response;
    if (row.kind==='journal') {
      const count = row.reviewCount;
      response = count===null ? row.title+' is listed as a publication venue. No journal-specific peer-review total is documented for it.' :
        row.title+': '+count+' completed invited peer review'+(count===1?'':'s')+' recorded in the public portfolio.';
    } else if (row.kind==='person') {
      response = row.title+' has a public profile in the portfolio. Open the profile to see the documented information.';
    } else {
      response = labels[row.kind]+': '+row.title+(row.version?' (version '+row.version+')':'')+
        (row.venue?' · '+row.venue:'')+(row.doi?' · DOI: '+row.doi.replace(/^https:\/\/doi\.org\//i,''):'')+'.';
    }
    return cited(response,[sourceLink(labels[row.kind]+': '+row.title,row.href)]);
  }

  // Explicit public analytics and exact citation lookup; no new source or inference.
  function researchAnalytics() {
    const snapshot=window.MRA_INTELLIGENCE.snapshot();
    const metric=(window.MRA_V2.impactMetrics||[]).find(row=>row.label==='Research Interest Score'&&row.source==='ResearchGate');
    const score=metric&&metric.value!=null&&metric.date?
      ' Research Interest Score: '+metric.value+' (ResearchGate; recorded '+metric.date+').':'';
    return cited(snapshot.published+' published journal articles; '+snapshot.datasets+
      ' public dataset(s); '+snapshot.reviews+' completed invited peer reviews across '+snapshot.journals+
      ' journals; '+snapshot.presentations+' documented delivered presentations.'+score+
      ' These are portfolio records and dated snapshots, not live indexing or metrics.',
      [sourceLink('Research dashboard','dashboard-live.html'),
       sourceLink('Published articles','publications.html#published-articles'),
       sourceLink('Scholarly service','experience.html#editorial-peer-review'),
       sourceLink('Conference record','conferences.html')]);
  }

  function exactCitation(query) {
    const match=/^(apa|ieee) citation for (.+)$/.exec(query);
    if(!match)return null;
    const engine=window.MRA_INTELLIGENCE;
    const format=match[1]==='apa'?'APA':'IEEE';
    const normalize=value=>window.MRA_ASK_QUERY.prepare(value).key;
    const rows=typeof engine.citations==='function'&&typeof engine.citation==='function'?
      engine.citations().filter(row=>[row.id,row.title].some(value=>typeof value==='string'&&normalize(value)===match[2])):[];
    if(rows.length>1)return {
      answer:'Multiple published records share this title. Choose the article or dataset below, or use one of these exact requests: '+rows.map(row=>format+' citation for '+row.id).join('; ')+'.',
      page:'publications.html#citation-export',label:'Browse citation export centre',kind:'ambiguous',
      sources:rows.map(row=>sourceLink((row.outputKind==='dataset'||row.type==='Dataset'?'Dataset':'Journal article')+' — '+(row.venue||row.repository||row.id),'publications.html#output-'+row.id))
    };
    if(!rows.length)return {
      answer:'No exact published article or dataset citation matches. Use its exact public title or record ID (for example, APA citation for dengue-forecast).',
      page:'publications.html#citation-export',label:'Browse citation export centre',kind:'guidance'
    };
    const row=rows[0],reference=engine.citation(row,format);
    if(typeof reference!=='string'||!reference.trim())return scope('no-match');
    return cited(format+' citation (as recorded in the portfolio):\n'+reference,
      [sourceLink(row.title,'publications.html#output-'+row.id),
       sourceLink('Citation export centre','publications.html#citation-export')]);
  }

  // Phase 23.6: explicit status-filtered discovery over canonical public outputs.
  // No cross-session context, inferred publication status, or user-generated actions.
  function discoverResearch(key,lang='en') {
    const match=/^find (published articles|datasets|editorial manuscripts|accepted articles)(?: on (.+))?$/.exec(key);
    if(!match)return null;
    const [,,topic]=match,filter=match[1],engine=window.MRA_INTELLIGENCE;
    const isDataset=row=>row.outputKind==='dataset'||row.type==='Dataset';
    const allowed=row=>filter==='datasets'?row.bucket==='published'&&isDataset(row):
      !isDataset(row)&&row.bucket===({'published articles':'published','editorial manuscripts':'under-review','accepted articles':'accepted'}[filter]);
    const candidates=window.MRA_V2.outputs.filter(allowed);
    const byHref=new Map(candidates.map(row=>['publications.html#output-'+row.id,row]));
    const rows=topic?engine.rank(topic,{type:'Research output',limit:window.MRA_V2.outputs.length})
      .filter(hit=>hit.score>=3&&byHref.has(hit.href)).map(hit=>byHref.get(hit.href)):candidates;
    const destination='publications.html';
    const bn=lang==='bn',number=new Intl.NumberFormat('bn-BD',{useGrouping:false});
    const names={'published articles':'প্রকাশিত জার্নাল প্রবন্ধ','datasets':'উন্মুক্ত ডেটাসেট','editorial manuscripts':'সম্পাদকীয় প্রক্রিয়াধীন পাণ্ডুলিপি','accepted articles':'গৃহীত প্রবন্ধ'};
    if(!rows.length&&bn)return {answer:'পাবলিক পোর্টফোলিওতে মিলে যাওয়া '+names[filter]+' পাওয়া যায়নি। অন্য বিষয় দিয়ে চেষ্টা করুন। এর অর্থ অন্য কোথাও এমন গবেষণা নেই, তা নয়।',page:destination,label:'প্রকাশনা দেখুন',kind:'guidance',lang:'bn'};
    if(!rows.length)return {answer:'No matching '+filter+' in the public portfolio. Try another topic or browse the publication record. This does not establish absence of research elsewhere.',page:destination,label:'Browse publications',kind:'guidance'};
    const displayed=rows.slice(0,3);
    const citationIds=new Set(typeof engine.citations==='function'?engine.citations().map(row=>row.id):[]);
    const follow=displayed.filter(row=>citationIds.has(row.id)).map(row=>'APA citation for '+row.id+' or IEEE citation for '+row.id);
    const text=rows.length+' matching '+filter+' in the public portfolio; showing '+displayed.length+'. These are documented statuses, not live indexing.\n\n'+
      displayed.map(row=>row.title+' ['+row.status+']'+(row.venue||row.repository?' · '+(row.venue||row.repository):'')).join('\n\n')+
      (follow.length?'\n\nSuggested next questions: '+follow.join('; ')+'.':'');
    const sources=displayed.map(row=>sourceLink(row.title,'publications.html#output-'+row.id));
    if(bn){
      const summary='পাবলিক পোর্টফোলিওতে '+number.format(rows.length)+'টি মিলে যাওয়া '+names[filter]+' পাওয়া গেছে; '+number.format(displayed.length)+'টি দেখানো হচ্ছে। এগুলো নথিভুক্ত তথ্য, লাইভ ইনডেক্সিং নয়।';
      const details=displayed.map(row=>row.title+' ['+row.status+']'+(row.venue||row.repository?' · '+(row.venue||row.repository):'')).join('\n\n');
      return {...cited(summary+'\n\n'+details+(follow.length?'\n\nপরবর্তী প্রশ্নের পরামর্শ: '+follow.join('; ')+'.':''),sources),label:'মূল পাবলিক রেকর্ড দেখুন',lang:'bn'};
    }
    return cited(text,sources);
  }

  function route(query, allowReformulation, lang='en') {
    const router = capability('intent-routing') && window.MRA_ASK_INTENTS;
    const request = router && router.classify(query);
    if (!router || !router.valid(request)) return scope('no-match');
    if (request.type === 'guidance') {
      const revised = allowReformulation && reformulate(query,request,window.MRA_ASK_LANGUAGES);
      return revised || scope(request.reason);
    }
    // Only complete, normalized, non-command phrases reach these adapters.
    if(!query.trim().startsWith('/')&&capability('public-keyword')){
      const key=window.MRA_ASK_QUERY.prepare(query).key;
      if(key==='research analytics')return researchAnalytics();
      if(['journal analytics','journal quartiles','publication intelligence'].includes(key))
        return legacyAnswer('journal analytics')||scope('no-match');
      const discovery=discoverResearch(key,lang);
      if(discovery)return discovery;
      const reference=exactCitation(key);
      if(reference)return reference;
    }
    if (request.type === 'entity') return resolveEntity(request,true);
    if (request.type === 'count' && capability('public-keyword')) return readCount(request.subject) || scope('no-match');
    if (request.type === 'citation' && capability('public-keyword')) {
      const answer = legacyAnswer('citation export');
      if (!answer) return scope('no-match');
      const names = {apa:'APA',ieee:'IEEE',bibtex:'BibTeX',ris:'RIS'};
      return request.format==='all' ? answer :
        {...answer,answer:'For '+names[request.format]+', open the export centre and choose the format there. '+answer.answer};
    }
    if (request.type === 'topic' && capability('curated-topic')) return readTopic(request.id) || scope('no-match');
    if (request.type === 'lookup') {
      const tools = request.curated && entityTools();
      if (tools) {
        const hit = resolveEntity(tools.request('any','record',query),false);
        if (hit) return hit;
      }
      const revised = allowReformulation && reformulate(query,request,window.MRA_ASK_LANGUAGES);
      if (revised) return revised;
      // Untyped text can search public extracts, but cannot trigger the old
      // engine's embedded metric/citation rules as a substring side effect.
      const hits = capability('public-keyword') && window.MRA_INTELLIGENCE?.rank(request.key,{limit:3});
      if (hits?.length && hits[0].score>=3) return cited(
        'Relevant public records (not a generated interpretation): '+hits.map(r=>r.title+(r.status?' ['+r.status+']':'')+': '+r.summary.slice(0,260)).join('\n\n'),
        hits.map(r=>sourceLink(r.title,r.href)));
      const item = request.curated && capability('curated-topic') && items.find(entry => entry.topics.includes(request.key));
      if (item) return {...item,kind:'curated'};
    }
    return scope('no-match');
  }


  // Context contains only a fixed public route ID. Never read the URL's query,
  // fragment, referrer, visitor history, DOM content, or another session.
  const contexts=Object.freeze({
    home:Object.freeze({label:'Portfolio overview',page:'index.html',sources:[['Research portfolio','research.html'],['Publications','publications.html'],['Research dashboard','dashboard-live.html']]}),
    profile:Object.freeze({label:'Academic profile',page:'profile.html',sources:[['Academic profile','profile.html'],['Education and coursework','academic.html'],['Research experience','experience.html'],['Public academic network','network.html']]}),
    publications:Object.freeze({label:'Publications',page:'publications.html',sources:[['Published journal articles','publications.html#published-articles'],['Public dataset','publications.html#published-dataset'],['Citation export centre','publications.html#citation-export']]}),
    conferences:Object.freeze({label:'Conferences',page:'conferences.html',sources:[['Conference record','conferences.html'],['ICPS heart disease abstract','conferences.html#icps-2026-submission-238'],['ICPS sentiment abstract','conferences.html#icps-2026-submission-454']]}),
    dashboard:Object.freeze({label:'Research dashboard',page:'dashboard-live.html',sources:[['Research dashboard','dashboard-live.html'],['Research impact trends','research-impact-trends.html'],['Editorial peer review','experience.html#editorial-peer-review']]})
  });
  const contextQuestion='Explore this page';
  function context(id){
    return typeof id==='string'&&Object.hasOwn(contexts,id)?{id,label:contexts[id].label,question:contextQuestion}:null;
  }
  function contextAnswer(id){
    const selected=context(id);
    if(!selected)return {...scope('no-match'),answer:'No portfolio page context is selected. Open the floating assistant from a public portfolio page, or ask an explicit question.'};
    const item=contexts[id],snapshot=window.MRA_INTELLIGENCE.snapshot(),data=window.MRA_V2;
    const papers=(data.upcomingConferenceSubmissions||[]).filter(p=>p.abstractPublicationStatus==='Published conference abstract');
    const score=(data.impactMetrics||[]).find(m=>m.label==='Research Interest Score');
    const summaries={
      home:'Portfolio overview: '+snapshot.published+' published journal articles, '+snapshot.datasets+' public dataset(s), and '+snapshot.reviews+' completed invited peer reviews are recorded. Explore the research, publications, or dashboard for details.',
      profile:'Academic profile: explore documented education, coursework, research appointments, public professional roles and the academic network. Current and historical roles remain distinguished in their source records.',
      publications:'Publications: '+snapshot.published+' published journal articles and '+snapshot.datasets+' public dataset(s) are listed separately. Editorial records are not counted as published journal articles. Open the citation export centre for supported journal and dataset references.',
      conferences:'Conferences: '+papers.length+' published conference abstracts are recorded in the current abstract-book records. '+snapshot.presentations+' presentations are documented as delivered by Md. Razu Ahmed. Abstract publication and acceptance do not establish delivery. '+papers.filter(p=>p.presentationStatus==='Oral Presentation Completed').length+' ICPS co-authored oral presentation(s) are documented as completed. Open each ICPS record for its proceedings extract, deck and citations.',
      dashboard:'Research dashboard: '+snapshot.reviews+' completed invited peer reviews across '+snapshot.journals+' journals are recorded.'+(score?' Research Interest Score: '+score.value+' ('+score.source+'; recorded '+score.date+').':'')+' These are dated portfolio snapshots, not live metrics.'
    };
    return {answer:summaries[id],page:item.page,label:'Open '+item.label.toLowerCase(),kind:'retrieved',sources:item.sources.map(([title,href])=>sourceLink(title,href)),contextId:id};
  }

  // Stable public answer contract shared by the full and floating interfaces.
  // No query logging, stateful conversation, external calls or mutable cached answers.
  function answer(query,contextId){
    if(!readiness()) return {answer:'Interactive questions are unavailable right now. You can still open public portfolio records.',page:'publications.html',label:'Browse public publications'};
    if(typeof query!=='string'||!query.trim()||query.length>window.MRA_ASK_QUERY.maxInputUnits)return scope('no-match');
    const outcome=query.trim().toLowerCase()===contextQuestion.toLowerCase()?contextAnswer(contextId):choose(query);
    return JSON.parse(JSON.stringify(outcome));
  }
  window.MRA_ASK_PUBLIC_CORE=Object.freeze({version:1,readiness,fallback,answer,context});
  window.MRA_ASK_APP=fallback;
})();
