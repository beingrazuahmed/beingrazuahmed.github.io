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
            <button id="askPageContext" type="button" class="ask-ui-context" hidden>Explore this page</button>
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
  let resumeFallbackFocus = false, activeContext = null;
  // Called by the trusted same-origin parent only after the user opens the frame.
  // The engine accepts only fixed public route IDs; raw parent URLs never enter it.
  window.MRA_ASK_SET_CONTEXT = id => {
    const selected=window.MRA_ASK_PUBLIC_CORE?.context(id)||null;
    activeContext=selected;
    const button=document.getElementById('askPageContext');
    if(button){button.hidden=!selected;button.textContent=selected?'Explore '+selected.label.toLowerCase():'Explore this page';}
    return !!selected;
  };
  window.MRA_ASK_APP = () => {
    const core = window.MRA_ASK_PUBLIC_CORE;
    if (core?.version !== 1 || typeof core.answer !== 'function' || !core.readiness()) {
      const staticPage = document.getElementById('askLiteIntro')?.cloneNode(true);
      const status = staticPage?.querySelector('#askLiteStatus');
      if (status) status.textContent = 'Interactive questions are unavailable right now. You can still open these public records.';
      return core?.fallback?.() || staticPage?.outerHTML || '';
    }
    resumeFallbackFocus = !!document.activeElement?.closest('#askLiteIntro a');
    return markup;
  };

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
      const outcome = window.MRA_ASK_PUBLIC_CORE.answer(q,activeContext?.id);
      // Only a suggested/public prompt replaces the input; never write its
      // normalized match key back into what the visitor typed.
      if (input.value !== q) input.value = q;
      answer.textContent = outcome.answer;
      if (outcome.matchRule) panel.dataset.matchRule = outcome.matchRule;
      else delete panel.dataset.matchRule;
      if(outcome.contextId)panel.dataset.contextId=outcome.contextId;
      else delete panel.dataset.contextId;
      answer.lang = source.lang = outcome.lang || 'en';
      badge.textContent = outcome.contextId ? 'Page-aware public records' : outcome.kind === 'retrieved' ? 'Retrieved public records' : outcome.kind === 'curated' ? 'Curated topic response' : outcome.kind === 'ambiguous' ? 'Multiple public matches' : 'Topic guidance';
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

    document.getElementById('askPageContext')?.addEventListener('click',()=>{
      if(!activeContext)return;
      input.setCustomValidity('');mark(null);reply(activeContext.question,true);
    });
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
      delete panel.dataset.contextId;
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
