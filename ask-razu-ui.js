(() => {
  'use strict';
  // Only fixed, public prompts can be opened from a link. A legacy query can
  // already be in the initial request; remove it from this entry, not server logs.
  const address = new URL(window.location.href);
  const legacyQuestion = address.searchParams.get('ask');
  const publicQuestion = address.hash === '#topic=shap' || legacyQuestion === 'Which studies used SHAP?'
    ? 'Which studies used SHAP?' : '';
  if (address.searchParams.has('ask')) {
    address.searchParams.delete('ask');
    try { window.history.replaceState(window.history.state, '', address.pathname + address.search + address.hash); }
    catch (_) { /* Browser history can be unavailable; never restore the raw question. */ }
  }
  const markup = "<section class=\"section ask-ui-section\" aria-labelledby=\"ask-ui-heading\">\n  <div class=\"container\">\n    <header class=\"ask-ui-head\"><div><p class=\"ask-ui-eyebrow\"><span aria-hidden=\"true\"></span> RESEARCH PORTFOLIO GUIDE</p><h2 id=\"ask-ui-heading\">Explore the academic record, one question at a time.</h2><p>Ask about research methods, projects, publications or academic experience. This is a guided, browser-based assistant using curated public information—not a generative AI service.</p></div><a class=\"ask-ui-back\" href=\"projects.html#ask-razu-ai-project\">About this project <span aria-hidden=\"true\">↗</span></a></header>\n    <div class=\"ask-ui-shell\">\n      <div class=\"ask-ui-main\">\n        <div class=\"ask-ui-panel-top\"><div class=\"ask-ui-brand\"><span class=\"ask-ui-logo\" aria-hidden=\"true\">A</span><div><strong>Ask Razu AI</strong><small>Guided academic portfolio assistant</small></div></div><span class=\"ask-ui-engine\"><span aria-hidden=\"true\"></span> Local portfolio retrieval</span></div>\n        <div class=\"ask-ui-content\">\n          <div class=\"ask-ui-welcome\"><span class=\"ask-ui-welcome-label\">WELCOME</span><h3>What would you like to explore?</h3><p>Use a suggested question or write your own. Supported English, Bangla and Banglish phrases return brief answers with links to public records.</p></div>\n          <form id=\"askForm\" class=\"ask-ui-form\" aria-label=\"Ask a portfolio question\">\n            <label for=\"askInput\">Your question</label>\n            <div class=\"ask-ui-input-row\"><input id=\"askInput\" type=\"search\" maxlength=\"240\" autocomplete=\"off\" spellcheck=\"true\" placeholder=\"e.g., Which studies used SHAP?\" required><button type=\"submit\" id=\"askSend\" disabled>Get answer <span aria-hidden=\"true\">↗</span></button></div>\n            <p>Answers use ranked public portfolio records and structured summaries. No external AI endpoint is used.</p>\n          </form>\n          <div class=\"ask-ui-answer-panel\" id=\"askAnswerPanel\" aria-label=\"Assistant answer\" aria-live=\"polite\" aria-atomic=\"true\">\n            <div class=\"ask-ui-answer-header\" id=\"topic=shap\"><span class=\"ask-ui-answer-icon\" aria-hidden=\"true\">A</span><div><strong>Portfolio answer</strong><small id=\"askAnswerBadge\">Ready for a question</small></div></div>\n            <p id=\"askAnswer\">Try “Which studies used SHAP?”, “Show first-author papers”, or one of the guided topics.</p>\n            <a id=\"askAnswerSource\" class=\"ask-ui-source\" href=\"research.html\" hidden>Explore related public record <span aria-hidden=\"true\">↗</span></a>\n          </div>\n          <div class=\"ask-ui-example-wrap\"><p class=\"ask-ui-section-label\">SUGGESTED QUESTIONS</p><div class=\"ask-ui-examples\"><button type=\"button\" class=\"ask-ui-example\" data-ask-query=\"Which studies used SHAP?\">Which studies used SHAP? <span aria-hidden=\"true\">↗</span></button><button type=\"button\" class=\"ask-ui-example\" data-ask-query=\"Show first-author papers\">Show first-author papers <span aria-hidden=\"true\">↗</span></button><button type=\"button\" class=\"ask-ui-example\" data-ask-query=\"What machine-learning coursework did Razu take?\">Machine-learning coursework <span aria-hidden=\"true\">↗</span></button><button type=\"button\" class=\"ask-ui-example\" data-ask-query=\"Who collaborated on dengue?\">Dengue collaborations <span aria-hidden=\"true\">↗</span></button><button type=\"button\" lang=\"bn\" class=\"ask-ui-example\" data-ask-query=\"রাজু কতটি পিয়ার রিভিউ করেছেন?\">রাজু কতটি পিয়ার রিভিউ করেছেন? <span aria-hidden=\"true\">↗</span></button><button type=\"button\" class=\"ask-ui-example\" data-ask-query=\"Ami publication dekhte chai\">Ami publication dekhte chai <span aria-hidden=\"true\">↗</span></button></div></div>\n        </div>\n      </div>\n      <aside class=\"ask-ui-aside\" aria-label=\"Guided topics and system scope\">\n        <section><p class=\"ask-ui-section-label\">EXPLORE BY TOPIC</p><h3>Nine starting points</h3><div class=\"ask-ui-topics\"><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Research\">Research</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Publications\">Publications</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Methods\">Methods</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Experience\">Experience</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Collaborators\">Collaborators</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Metrics\">Metrics</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Coursework\">Coursework</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Conferences\">Conferences</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Training\">Training</button></div></section>\n        <section class=\"ask-ui-aside-divider\"><p class=\"ask-ui-section-label\">RESPONSE WORKFLOW</p><ol class=\"ask-ui-how\"><li><span>01</span><div><strong>Question</strong><p>Enter a question or guided subject</p></div></li><li><span>02</span><div><strong>Keyword matching</strong><p>Rank matching public records</p></div></li><li><span>03</span><div><strong>Evidence-linked response</strong><p>Read record extracts and supporting links</p></div></li></ol></section>\n        <section class=\"ask-ui-scope\"><p class=\"ask-ui-section-label\">IMPORTANT LIMITATION</p><p>This version matches public portfolio records in your browser. It does not search the live web, send your question to an AI provider, or access private research. Please do not enter confidential information. See <a href=\"privacy.html\">Privacy</a> and <a href=\"copyright.html#portfolio-copyright\">Copyright &amp; Reuse</a>.</p></section>\n      </aside>\n    </div>\n  </div>\n</section>";
  window.MRA_ASK_APP = () => markup;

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

  function choose(query) {
    const key = window.MRA_ASK_QUERY?.prepare(query).key || '';
    const language = capability('multilingual') && window.MRA_ASK_LANGUAGES;
    const matched = language && language.match(key);
    if (matched) {
      const outcome = chooseTopic(matched.target);
      if (outcome.kind && matched.localized) {
        const localized = matched.localized(outcome);
        if (localized) return {...outcome, answer: localized, label: 'পাবলিক রেকর্ড দেখুন', lang: 'bn'};
      }
      if (outcome.kind) return outcome;
    }
    // Do not let an unrelated Bengali question fall back to an English keyword
    // merely because it also contains a familiar acronym or name.
    if (language?.usesBanglaScript(key)) {
      return {
        answer: 'এই প্রশ্নের সঙ্গে মেলে এমন কোনো পাবলিক পোর্টফোলিও রেকর্ড খুঁজে পাইনি। প্রকাশনা, পিয়ার রিভিউ বা নিচের উদাহরণ দিয়ে চেষ্টা করুন।',
        page: 'projects.html#ask-razu-ai-project',
        label: 'সহকারীর কাজের পরিধি দেখুন',
        lang: 'bn'
      };
    }
    return chooseTopic(key);
  }

  function chooseTopic(topic) {
    const item = capability('curated-topic') && items.find(entry => entry.topics.includes(topic));
    // The question asks for study-level evidence; a toolkit hit does not establish study use.
    if (item && topic === 'which studies used shap') return {...item, kind: 'curated'};
    if (item && ['who collaborated on dengue', 'who collaborated on dengue forecasting'].includes(topic)) {
      const published = window.MRA_V2?.outputs?.find(record => record.id === 'dengue-forecast' && record.bucket === 'published');
      const authors = (published?.publicationAuthors || published?.authors || [])
        .map(author => typeof author === 'string' ? author : author?.name).filter(Boolean);
      if (authors.length) return {
        answer: 'The published dengue forecasting paper lists these authors: ' + authors.join('; ') + '. This is the author list for that paper, not a list for every dengue project.',
        page: 'publications.html#output-dengue-forecast',
        label: 'Open the published dengue forecasting record',
        authors,
        kind: 'curated'
      };
    }
    const retrieved = topic && capability('public-keyword') && window.MRA_INTELLIGENCE?.answer(topic);
    if (retrieved?.sources?.length) return {...retrieved, page: retrieved.sources[0].href, label: 'Open primary record', kind: 'retrieved'};
    if (item) return {...item, kind: 'curated'};
    return {
      answer: 'I couldn’t find a matching public portfolio record. Try research, publications, methods, coursework, peer-review service, conferences or one of the suggested questions. Open-ended questions may not have a matching answer.',
      page: 'projects.html#ask-razu-ai-project',
      label: 'Review the project scope'
    };
  }

  window.MRA_ASK_ACTIVATE = () => {
    const form = document.getElementById('askForm');
    const input = document.getElementById('askInput');
    const answer = document.getElementById('askAnswer');
    const badge = document.getElementById('askAnswerBadge');
    const source = document.getElementById('askAnswerSource');
    const panel = document.getElementById('askAnswerPanel');
    if (!form || !input || !answer || !badge || !source || !panel || form.dataset.ready === 'true') return;
    form.dataset.ready = 'true';

    const reply = value => {
      const q = typeof value === 'string' ? value : '';
      const outcome = choose(q);
      // Only a suggested/public prompt replaces the input; never write its
      // normalized match key back into what the visitor typed.
      if (input.value !== q) input.value = q;
      answer.textContent = outcome.answer;
      answer.lang = source.lang = outcome.lang || 'en';
      badge.textContent = outcome.kind === 'retrieved' ? 'Retrieved public records' : outcome.kind === 'curated' ? 'Curated topic response' : 'Topic guidance';
      let list=document.getElementById('askRetrievedSources');if(!list){list=document.createElement('ul');list.id='askRetrievedSources';list.className='ri-source-list';source.after(list);}list.replaceChildren();(outcome.sources||[]).forEach(item=>{const li=document.createElement('li'),a=document.createElement('a');a.href=item.href;a.textContent=item.title;li.append(a);list.append(li);});
      source.href = outcome.page;
      source.firstChild.textContent = outcome.label + ' ';
      source.hidden = false;
      panel.classList.add('has-answer');
    };

    form.addEventListener('submit', event => {
      event.preventDefault();
      reply(input.value);
    });
    document.querySelectorAll('[data-ask-query]').forEach(button => {
      button.addEventListener('click', () => {
        reply(button.getAttribute('data-ask-query'));
        document.querySelectorAll('[data-ask-query]').forEach(entry => entry.classList.toggle('is-picked', entry === button));
      });
    });
    input.addEventListener('input', () => {
      document.querySelectorAll('[data-ask-query]').forEach(button => button.classList.remove('is-picked'));
    });

    const submit = document.getElementById('askSend');
    if (submit) submit.disabled = false;
    if (publicQuestion) reply(publicQuestion);
  };
})();
