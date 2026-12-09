(() => {
  'use strict';
  // Only fixed, public prompts can be opened from a link. A legacy query can
  // already be in the initial request; remove it from this entry, not server logs.
  const address = new URL(window.location.href);
  const legacyQuestion = address.searchParams.get('ask');
  const publicCommands = Object.freeze({
    '#command=datasets': '/count datasets',
    '#command=bibtex': '/cite bibtex',
    '#command=dengue': '/search dengue'
  });
  const publicQuestion = address.hash === '#topic=shap' || legacyQuestion === 'Which studies used SHAP?'
    ? 'Which studies used SHAP?' : (Object.hasOwn(publicCommands,address.hash) ? publicCommands[address.hash] : '');
  if (address.searchParams.has('ask')) {
    address.searchParams.delete('ask');
    try { window.history.replaceState(window.history.state, '', address.pathname + address.search + address.hash); }
    catch (_) { /* Browser history can be unavailable; never restore the raw question. */ }
  }
  const markup = `<section class="section ask-ui-section" data-ask-release="public-core-v1" aria-labelledby="ask-ui-heading">
  <div class="container">
    <header class="ask-ui-head"><div><p class="ask-ui-eyebrow"><span aria-hidden="true"></span> RESEARCH PORTFOLIO GUIDE</p><h1 id="ask-ui-heading">Ask Razu AI</h1><p>Explore the academic record, one question at a time. Ask about research methods, projects, publications or academic experience. This is a guided, browser-based assistant using curated public information—not a generative AI service.</p></div><a class="ask-ui-back" href="projects.html#ask-razu-ai-project">About this project <span aria-hidden="true">↗</span></a></header>
    <div class="ask-ui-shell">
      <div class="ask-ui-main">
        <div class="ask-ui-panel-top"><div class="ask-ui-brand"><span class="ask-ui-logo" aria-hidden="true">A</span><div><strong>Ask Razu AI</strong><small>Guided academic portfolio assistant</small></div></div><span class="ask-ui-engine"><span aria-hidden="true"></span> Browser only · Read-only</span></div>
        <div class="ask-ui-content">
          <div class="ask-ui-welcome"><span class="ask-ui-welcome-label">WELCOME</span><h2>What would you like to explore?</h2><p>Use a suggested question or write your own. Supported English, Bangla and Banglish phrases return brief answers with links to public records.</p></div>
          <form id="askForm" class="ask-ui-form" aria-label="Ask a portfolio question">
            <label for="askInput">Your question</label>
            <div class="ask-ui-input-row"><input id="askInput" type="search" maxlength="240" autocomplete="off" spellcheck="true" placeholder="e.g., Which studies used SHAP?" aria-describedby="askInputHelp" required><button type="submit" id="askSend" disabled>Get answer <span aria-hidden="true">↗</span></button></div>
            <p id="askInputHelp">Enter a name, journal abbreviation, DOI, or a question in your own words. Lookups are read-only and run in your browser.</p>
          </form>
          <section class="ask-ui-command-section" aria-labelledby="askCommandHeading">
            <h2 id="askCommandHeading">Quick commands</h2>
            <div class="ask-ui-command-list">
              <button id="command=datasets" class="ask-ui-command" type="button" data-ask-query="/count datasets">Count datasets <code>/count datasets</code></button>
              <button id="command=bibtex" class="ask-ui-command" type="button" data-ask-query="/cite bibtex">Find BibTeX export <code>/cite bibtex</code></button>
              <button id="command=dengue" class="ask-ui-command" type="button" data-ask-query="/search dengue">Search dengue records <code>/search dengue</code></button>
            </div>
          </section>
          <div class="ask-ui-answer-panel" id="askAnswerPanel" role="region" tabindex="-1" aria-labelledby="askAnswerHeading" aria-describedby="askAnswerBadge askAnswer">
            <div class="ask-ui-answer-header" id="topic=shap"><span class="ask-ui-answer-icon" aria-hidden="true">A</span><div><strong id="askAnswerHeading">Portfolio answer</strong><small id="askAnswerBadge">Ready for a question</small></div></div>
            <p id="askAnswer">Try “Which studies used SHAP?”, “Show first-author papers”, or one of the guided topics.</p>
            <a id="askAnswerSource" class="ask-ui-source" href="research.html" hidden>Explore related public record <span aria-hidden="true">↗</span></a>
            <ul id="askRetrievedSources" class="ri-source-list" aria-label="Supporting public records" hidden></ul>
            <button type="button" id="askAgain" class="ask-ui-again" hidden>Ask another question</button>
          </div>
          <div class="ask-ui-example-wrap"><p class="ask-ui-section-label">SUGGESTED QUESTIONS</p><div class="ask-ui-examples"><button type="button" class="ask-ui-example" data-ask-query="Which studies used SHAP?">Which studies used SHAP? <span aria-hidden="true">↗</span></button><button type="button" class="ask-ui-example" data-ask-query="Show first-author papers">Show first-author papers <span aria-hidden="true">↗</span></button><button type="button" class="ask-ui-example" data-ask-query="What machine-learning coursework did Razu take?">Machine-learning coursework <span aria-hidden="true">↗</span></button><button type="button" class="ask-ui-example" data-ask-query="Who collaborated on dengue?">Dengue collaborations <span aria-hidden="true">↗</span></button><button type="button" lang="bn" class="ask-ui-example" data-ask-query="রাজু কতটি পিয়ার রিভিউ করেছেন?">রাজু কতটি পিয়ার রিভিউ করেছেন? <span aria-hidden="true">↗</span></button><button type="button" class="ask-ui-example" data-ask-query="Ami publication dekhte chai">Ami publication dekhte chai <span aria-hidden="true">↗</span></button></div></div>
        </div>
      </div>
      <aside class="ask-ui-aside" aria-label="Guided topics and system scope">
        <section><p class="ask-ui-section-label">EXPLORE BY TOPIC</p><h2>Nine starting points</h2><div class="ask-ui-topics"><button type="button" class="ask-ui-topic" data-ask-query="Research">Research</button><button type="button" class="ask-ui-topic" data-ask-query="Publications">Publications</button><button type="button" class="ask-ui-topic" data-ask-query="Methods">Methods</button><button type="button" class="ask-ui-topic" data-ask-query="Experience">Experience</button><button type="button" class="ask-ui-topic" data-ask-query="Collaborators">Collaborators</button><button type="button" class="ask-ui-topic" data-ask-query="Metrics">Metrics</button><button type="button" class="ask-ui-topic" data-ask-query="Coursework">Coursework</button><button type="button" class="ask-ui-topic" data-ask-query="Conferences">Conferences</button><button type="button" class="ask-ui-topic" data-ask-query="Training">Training</button></div></section>
        <section class="ask-ui-aside-divider"><p class="ask-ui-section-label">RESPONSE WORKFLOW</p><ol class="ask-ui-how"><li><span>01</span><div><strong>Question</strong><p>Enter a question or guided subject</p></div></li><li><span>02</span><div><strong>Keyword matching</strong><p>Rank matching public records</p></div></li><li><span>03</span><div><strong>Evidence-linked response</strong><p>Read record extracts and supporting links</p></div></li></ol></section>
        <section class="ask-ui-scope"><p class="ask-ui-section-label">IMPORTANT LIMITATION</p><p>This release looks up public portfolio records in your browser. Ask Razu does not store what you type, search the live web, call an AI provider, or access private research. Please do not enter confidential information. See <a href="privacy.html">Privacy</a> and <a href="copyright.html#portfolio-copyright">Copyright &amp; Reuse</a>.</p></section>
      </aside>
    </div>
  </div>
</section>`;
  let resumeFallbackFocus = false;
  window.MRA_ASK_APP = () => {
    const core = window.MRA_ASK_PUBLIC_CORE;
    if (core?.version !== 1 || !core.readiness()) {
      const staticPage = document.getElementById('askLiteIntro')?.cloneNode(true);
      const status = staticPage?.querySelector('#askLiteStatus');
      if (status) status.textContent = 'Interactive questions are unavailable right now. You can still open these public records.';
      return core?.fallback?.() || staticPage?.outerHTML || '';
    }
    resumeFallbackFocus = !!document.activeElement?.closest('#askLiteIntro a');
    return markup;
  };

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
    const outcome = route(matched.target,false);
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
      `${snapshot.presentations} presentation${snapshot.presentations===1?'':'s'} delivered by Md. Razu Ahmed, with ${snapshot.contributions+snapshot.acceptedConferenceAbstracts} documented conference contributions (${snapshot.contributions} prior and ${snapshot.acceptedConferenceAbstracts} accepted oral abstracts). Accepted abstracts do not increase the delivered count.`,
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

  function route(query, allowReformulation) {
    const router = capability('intent-routing') && window.MRA_ASK_INTENTS;
    const request = router && router.classify(query);
    if (!router || !router.valid(request)) return scope('no-match');
    if (request.type === 'guidance') {
      const revised = allowReformulation && reformulate(query,request,window.MRA_ASK_LANGUAGES);
      return revised || scope(request.reason);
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

  window.MRA_ASK_ACTIVATE = () => {
    const form = document.getElementById('askForm');
    const input = document.getElementById('askInput');
    const answer = document.getElementById('askAnswer');
    const badge = document.getElementById('askAnswerBadge');
    const source = document.getElementById('askAnswerSource');
    const panel = document.getElementById('askAnswerPanel');
    const list = document.getElementById('askRetrievedSources');
    const again = document.getElementById('askAgain');
    if (!form || !input || !answer || !badge || !source || !panel || !list || !again || form.dataset.ready === 'true') return;
    form.dataset.ready = 'true';

    const initial = answer.textContent;
    const choices = [...document.querySelectorAll('[data-ask-query]')];
    const mark = picked => choices.forEach(entry => entry.classList.toggle('is-picked', entry === picked));
    const reply = (value, focus = false) => {
      const q = typeof value === 'string' ? value : '';
      const outcome = choose(q);
      // Only a suggested/public prompt replaces the input; never write its
      // normalized match key back into what the visitor typed.
      if (input.value !== q) input.value = q;
      answer.textContent = outcome.answer;
      if (outcome.matchRule) panel.dataset.matchRule = outcome.matchRule;
      else delete panel.dataset.matchRule;
      answer.lang = source.lang = outcome.lang || 'en';
      badge.textContent = outcome.kind === 'retrieved' ? 'Retrieved public records' : outcome.kind === 'curated' ? 'Curated topic response' : outcome.kind === 'ambiguous' ? 'Multiple public matches' : 'Topic guidance';
      list.replaceChildren();
      (outcome.sources || []).forEach(item => {
        const entry = document.createElement('li');
        const link = document.createElement('a');
        link.href = item.href;
        link.textContent = item.title;
        entry.append(link);
        list.append(entry);
      });
      list.hidden = !list.children.length;
      source.href = outcome.page;
      source.firstChild.textContent = outcome.label + ' ';
      source.hidden = false;
      panel.classList.add('has-answer');
      again.hidden = false;
      if (focus) panel.focus();
    };

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!input.value.trim()) {
        input.setCustomValidity('Enter a portfolio question or choose a quick command.');
        input.reportValidity();
        return;
      }
      mark(null);
      reply(input.value, true);
    });
    choices.forEach(button => {
      button.addEventListener('click', () => {
        input.setCustomValidity('');
        mark(button);
        reply(button.getAttribute('data-ask-query'), true);
      });
    });
    input.addEventListener('input', () => {
      input.setCustomValidity('');
      mark(null);
    });
    panel.addEventListener('keydown', event => {
      if (event.key === 'Escape' && panel.classList.contains('has-answer')) {
        event.preventDefault();
        event.stopPropagation();
        input.focus();
      }
    });
    again.addEventListener('click', () => {
      form.reset();
      input.setCustomValidity('');
      mark(null);
      answer.textContent = initial;
      answer.lang = source.lang = 'en';
      badge.textContent = 'Ready for a question';
      delete panel.dataset.matchRule;
      source.hidden = true;
      source.href = 'research.html';
      list.replaceChildren();
      list.hidden = true;
      again.hidden = true;
      panel.classList.remove('has-answer');
      input.focus();
    });

    const submit = document.getElementById('askSend');
    if (submit) submit.disabled = false;
    if (publicQuestion) reply(publicQuestion);
    if (resumeFallbackFocus) {
      resumeFallbackFocus = false;
      input.focus({preventScroll:true});
    }
  };
})();
