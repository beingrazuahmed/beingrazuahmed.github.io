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
  const markup = "<section class=\"section ask-ui-section\" aria-labelledby=\"ask-ui-heading\">\n  <div class=\"container\">\n    <header class=\"ask-ui-head\"><div><p class=\"ask-ui-eyebrow\"><span aria-hidden=\"true\"></span> RESEARCH PORTFOLIO GUIDE</p><h2 id=\"ask-ui-heading\">Explore the academic record, one question at a time.</h2><p>Ask about research methods, projects, publications or academic experience. This is a guided, browser-based assistant using curated public information—not a generative AI service.</p></div><a class=\"ask-ui-back\" href=\"projects.html#ask-razu-ai-project\">About this project <span aria-hidden=\"true\">↗</span></a></header>\n    <div class=\"ask-ui-shell\">\n      <div class=\"ask-ui-main\">\n        <div class=\"ask-ui-panel-top\"><div class=\"ask-ui-brand\"><span class=\"ask-ui-logo\" aria-hidden=\"true\">A</span><div><strong>Ask Razu AI</strong><small>Guided academic portfolio assistant</small></div></div><span class=\"ask-ui-engine\"><span aria-hidden=\"true\"></span> Local portfolio retrieval</span></div>\n        <div class=\"ask-ui-content\">\n          <div class=\"ask-ui-welcome\"><span class=\"ask-ui-welcome-label\">WELCOME</span><h3>What would you like to explore?</h3><p>Use a suggested question or write your own. Supported terms return brief, curated answers with links to related portfolio sections.</p></div>\n          <form id=\"askForm\" class=\"ask-ui-form\" aria-label=\"Ask a portfolio question\">\n            <label for=\"askInput\">Your question</label>\n            <div class=\"ask-ui-input-row\"><input id=\"askInput\" type=\"search\" maxlength=\"240\" autocomplete=\"off\" spellcheck=\"true\" placeholder=\"e.g., Which studies used SHAP?\" required><button type=\"submit\" id=\"askSend\" disabled>Get answer <span aria-hidden=\"true\">↗</span></button></div>\n            <p>Answers use ranked public portfolio records and structured summaries. No external AI endpoint is used.</p>\n          </form>\n          <div class=\"ask-ui-answer-panel\" id=\"askAnswerPanel\" aria-label=\"Assistant answer\" aria-live=\"polite\" aria-atomic=\"true\">\n            <div class=\"ask-ui-answer-header\" id=\"topic=shap\"><span class=\"ask-ui-answer-icon\" aria-hidden=\"true\">A</span><div><strong>Portfolio answer</strong><small id=\"askAnswerBadge\">Ready for a question</small></div></div>\n            <p id=\"askAnswer\">Try “Which studies used SHAP?”, “Show first-author papers”, or one of the guided topics.</p>\n            <a id=\"askAnswerSource\" class=\"ask-ui-source\" href=\"research.html\" hidden>Explore related public record <span aria-hidden=\"true\">↗</span></a>\n          </div>\n          <div class=\"ask-ui-example-wrap\"><p class=\"ask-ui-section-label\">SUGGESTED QUESTIONS</p><div class=\"ask-ui-examples\"><button type=\"button\" class=\"ask-ui-example\" data-ask-query=\"Which studies used SHAP?\">Which studies used SHAP? <span aria-hidden=\"true\">↗</span></button><button type=\"button\" class=\"ask-ui-example\" data-ask-query=\"Show first-author papers\">Show first-author papers <span aria-hidden=\"true\">↗</span></button><button type=\"button\" class=\"ask-ui-example\" data-ask-query=\"What machine-learning coursework did Razu take?\">Machine-learning coursework <span aria-hidden=\"true\">↗</span></button><button type=\"button\" class=\"ask-ui-example\" data-ask-query=\"Who collaborated on dengue?\">Dengue collaborations <span aria-hidden=\"true\">↗</span></button></div></div>\n        </div>\n      </div>\n      <aside class=\"ask-ui-aside\" aria-label=\"Guided topics and system scope\">\n        <section><p class=\"ask-ui-section-label\">EXPLORE BY TOPIC</p><h3>Nine starting points</h3><div class=\"ask-ui-topics\"><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Research\">Research</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Publications\">Publications</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Methods\">Methods</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Experience\">Experience</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Collaborators\">Collaborators</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Metrics\">Metrics</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Coursework\">Coursework</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Conferences\">Conferences</button><button type=\"button\" class=\"ask-ui-topic\" data-ask-query=\"Training\">Training</button></div></section>\n        <section class=\"ask-ui-aside-divider\"><p class=\"ask-ui-section-label\">RESPONSE WORKFLOW</p><ol class=\"ask-ui-how\"><li><span>01</span><div><strong>Question</strong><p>Enter a question or guided subject</p></div></li><li><span>02</span><div><strong>Keyword matching</strong><p>Rank matching public records</p></div></li><li><span>03</span><div><strong>Evidence-linked response</strong><p>Read record extracts and supporting links</p></div></li></ol></section>\n        <section class=\"ask-ui-scope\"><p class=\"ask-ui-section-label\">IMPORTANT LIMITATION</p><p>This version matches public portfolio records in your browser. It does not search the live web, send your question to an AI provider, or access private research. Please do not enter confidential information. See <a href=\"privacy.html\">Privacy</a> and <a href=\"copyright.html#portfolio-copyright\">Copyright &amp; Reuse</a>.</p></section>\n      </aside>\n    </div>\n  </div>\n</section>";
  window.MRA_ASK_APP = () => markup;

  const items = [
    { match: /media|press|scienmag|bioengineer/i, answer: 'The media centre documents one Scienmag news report, its syndicated appearance on Bioengineer.org, an automated monitoring entry and a publisher-affiliated Springer Medizin listing. These are not scholarly citations.', page: 'resources.html#research-media', label: 'Explore media and press records' },
    { match: /open science|reproducib|source code|github|zenodo|open dataset|data availability/i, answer: 'The Open Science hub connects public FastICA and CKD research repositories, the dengue forecasting Zenodo analysis-code record, Mendeley Data V2 and the BazarBondhu AI demonstration. Each record distinguishes access conditions, documented limitations and publication status.', page: 'resources.html#open-science', label: 'Explore open science resources' },
    { match: /research statement|research philosophy|research interests/i, answer: 'The research statement describes statistics as the methodological foundation, with responsible AI, rigorous validation, interpretability, reproducibility and decision relevance as guiding priorities.', page: 'research.html#research-statement', label: 'Read the research statement' },
    { match: /methods explorer|methodology|method family|imputation|fastica|causal discovery/i, answer: 'The Methods Explorer links documented statistical learning, deep learning, inference and data-quality methods to the corresponding research case and editorial status.', page: 'research.html#research-methods-explorer', label: 'Explore methods and evidence' },
    { match: /leadership|team leader|course ambassador|stat4change/i, answer: 'Md. Razu Ahmed served as Team Leader of Team SocioNova, Course Ambassador for AI Navigator, CEO and Team Leader of Stat4Change, and Campus Ambassador at the International Agri-Art Festival 2020. Supporting records are linked from the leadership section.', page: 'profile.html#leadership-innovation', label: 'Explore leadership and innovation' },
    { match: /bazarbondhu|socionova/i, answer: 'BazarBondhu AI is the Team SocioNova capstone jointly developed by course partners Md. Razu Ahmed (Team Leader) and Muhammad Ziaul Haque during AI Navigator Autumn Cohort 2026 (AU26SA2). It is a working demonstration prototype for household budgeting and grocery planning.', page: 'projects.html#bazarbondhu-ai', label: 'Explore Team SocioNova capstone' },
    { match: /ai navigator|au26sa2|cert-2026-2018|course partner/i, answer: 'Md. Razu Ahmed successfully completed the AI Navigator Programme, Autumn Cohort 2026, by Send a Little Hope (Batch/Group AU26SA2; Certificate ID CERT-2026-2018), demonstrating AI literacy, responsible AI use and AI ethics in higher education.', page: 'gallery.html#ai-navigator-2026-certificate', label: 'View AI Navigator certificate' },
    { match: /shap/i, answer: 'SHAP appears in the CKD, HCV and public-health / explainability research records where public-approved details are available.', page: 'research.html', label: 'Explore research methods' },
    { match: /first[- ]author/i, answer: 'First-author research is documented in the public publications list and individual project records. Please consult those pages for the current publication and review statuses.', page: 'publications.html', label: 'Explore publications and authorship' },
    { match: /course|machine.learning coursework/i, answer: 'Relevant coursework includes Data Mining, Machine Learning, Deep Learning for Computer Vision, Programming with Python and R, Numerical Analysis and Simulation, and supporting statistics and mathematics courses.', page: 'academic.html#academic-curriculum', label: 'Explore the academic curriculum' },
    { match: /dengue/i, answer: 'The public portfolio documents dengue forecasting and preparedness research, including collaborations with Md. Ziaul Haque and additional co-authors. Individual studies and their statuses appear in the research record.', page: 'research.html', label: 'Explore dengue research' },
    { match: /review|peer.review/i, answer: 'Peer-review activity is listed across journals including PLOS ONE, Biomedical Signal Processing and Control, Engineering Applications of Artificial Intelligence, Array and Data in Brief. See the recognition record for the latest verified totals.', page: 'recognition.html', label: 'Explore scholarly peer-review service' },
    { match: /^research$/i, answer: 'Research areas include applied statistics, interpretable machine learning, medical-image analysis, environmental forecasting and data-driven public-health research. Browse the research page for project-level details.', page: 'research.html', label: 'Explore research areas' },
    { match: /^publications?$/i, answer: 'The public publications page separates published, accepted and under-review work. It includes full citations, available DOI links and public research outputs.', page: 'publications.html', label: 'Explore scholarly outputs' },
    { match: /^methods?$/i, answer: 'Methods documented in public projects include classification, feature selection, model explainability, bootstrap uncertainty analysis and numerical modelling. See the underlying studies for exact protocols.', page: 'research.html', label: 'Explore methods in research' },
    { match: /^experience$/i, answer: 'Research appointments, academic experience and other public professional roles are listed chronologically on the Experience page.', page: 'experience.html', label: 'Explore research experience' },
    { match: /^collaborators?$/i, answer: 'Public collaborators and co-authors are credited in project and publication records. Browse the Network and Publications pages to explore those connections.', page: 'network.html', label: 'Explore research collaborations' },
    { match: /^metrics?$/i, answer: 'Public research impact and scholarly-service figures are documented in the portfolio dashboard and recognition pages. Counts can change as records are updated.', page: 'dashboard.html', label: 'Explore research metrics' },
    { match: /^conferences?$/i, answer: 'Conference contributions and presentations are documented in the Conferences section, with event details and available public materials.', page: 'conferences.html', label: 'Explore conference contributions' },
    { match: /^training$/i, answer: 'Public training, workshops and professional-development activities can be found in the Academic and Workshops sections.', page: 'workshops.html', label: 'Explore workshops and training' }
  ];

  function choose(query) {
    const text = String(query || '').trim();
    if (!text) return null;
    const retrieved=window.MRA_INTELLIGENCE?.answer(text);
    if(retrieved?.sources?.length)return {...retrieved,page:retrieved.sources[0].href,label:'Open primary record',retrieved:true};
    const item = items.find(entry => entry.match.test(text));
    return item || {
      answer: 'This version supports a defined set of public-portfolio topics. Try research, publications, methods, coursework, peer-review service, conferences or one of the suggested questions. Open-ended questions may not have a matching answer.',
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
      const q = String(value || '').trim().slice(0, 240);
      if (!q) { input.focus(); return; }
      const outcome = choose(q);
      input.value = q;
      answer.textContent = outcome.answer;
      badge.textContent = outcome.retrieved ? 'Retrieved public records' : items.includes(outcome) ? 'Curated topic response' : 'Topic guidance';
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
