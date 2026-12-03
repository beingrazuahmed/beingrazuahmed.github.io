(() => {
  'use strict';
  const page = document.getElementById('page-content');
  if (!page) return;

  const section = document.createElement('section');
  section.className = 'section ask-local-voice';
  section.setAttribute('aria-labelledby', 'askLocalVoiceHeading');
  section.innerHTML = `<div class="container">
    <h2 id="askLocalVoiceHeading">Optional on-device voice</h2>
    <p>Try “show publications” or “show datasets”. Ask Razu only starts the microphone when you choose Start microphone. It requires a browser with an installed on-device speech language. Nothing you say is sent to Ask Razu or saved by this page.</p>
    <p><label for="askVoiceLanguage">Voice language</label>
      <select id="askVoiceLanguage"><option value="en-US">English</option><option value="bn-BD" lang="bn">বাংলা</option></select></p>
    <p><button class="btn" type="button" id="askVoiceCheck">Check voice input</button>
      <button class="btn" type="button" id="askVoiceStart" hidden>Start microphone</button>
      <button class="btn" type="button" id="askVoiceStop" hidden>Stop voice</button>
      <button class="btn" type="button" id="askVoiceRead">Read guide aloud</button></p>
    <p id="askVoiceStatus" role="status"></p>
    <p><a id="askVoiceMatch" class="btn" hidden></a></p>
    <p>Voice is optional. You can type above or browse <a href="publications.html#published-articles">publications</a> and <a href="publications.html#published-dataset">datasets</a> directly. This page does not accept images or other files.</p>
  </div>`;
  page.append(section);

  const find = id => section.querySelector('#' + id);
  const language = find('askVoiceLanguage'), check = find('askVoiceCheck');
  const start = find('askVoiceStart'), stop = find('askVoiceStop'), read = find('askVoiceRead');
  const status = find('askVoiceStatus'), match = find('askVoiceMatch');
  const route = {
    articles: ['publications.html#published-articles', 'Open publications'],
    datasets: ['publications.html#published-dataset', 'Open datasets'],
  };
  const commands = new Map([
    ['show publications', route.articles], ['show datasets', route.datasets],
    ['প্রকাশনা দেখাও', route.articles], ['ডেটাসেট দেখাও', route.datasets],
    ['publication dekhao', route.articles], ['dataset dekhao', route.datasets],
  ]);
  const guide = {
    'en-US': 'You can browse Razu’s publications and public datasets. You can also type a question.',
    'bn-BD': 'আপনি রাজুর প্রকাশনা ও উন্মুক্ত ডেটাসেট দেখতে পারেন। চাইলে প্রশ্ন লিখতে পারেন।',
  };
  let active, utterance, timer, ready, generation = 0;

  function clearMatch() {
    match.hidden = true;
    match.removeAttribute('href');
    match.textContent = '';
  }
  function cleanup() {
    generation += 1;
    clearTimeout(timer);
    const listening = active, speaking = utterance;
    active = utterance = null;
    if (listening) { try { listening.abort(); } catch {} }
    if (speaking) { try { window.speechSynthesis.cancel(); } catch {} }
    start.disabled = read.disabled = false;
    stop.hidden = true;
  }
  function finish(message) {
    cleanup();
    status.textContent = message;
  }
  function speakFallback() { finish('No matching on-device voice is available. Please use the text guide.'); }
  function micFallback() { finish('On-device voice input is unavailable. Please type or use the public links.'); }

  check.addEventListener('click', async () => {
    cleanup();
    clearMatch();
    ready = null;
    start.hidden = true;
    const capability = window.SpeechRecognition, lang = language.value, token = generation;
    if (!Object.hasOwn(guide, lang) || typeof capability?.available !== 'function' ||
        !('processLocally' in capability.prototype)) return micFallback();
    status.textContent = 'Checking for an installed on-device language…';
    try {
      const available = await capability.available({ langs: [lang], processLocally: true });
      if (token !== generation) return;
      if (available !== 'available') return micFallback();
      ready = { capability, lang };
      start.hidden = false;
      status.textContent = 'On-device input is available. Choose Start microphone to speak one command.';
    } catch { if (token === generation) micFallback(); }
  });

  start.addEventListener('click', () => {
    if (!ready || active || utterance || ready.lang !== language.value || document.hidden) return;
    clearMatch();
    const token = ++generation;
    try {
      const listening = new ready.capability();
      listening.processLocally = true;
      if (listening.processLocally !== true) return micFallback();
      listening.lang = ready.lang;
      listening.continuous = false;
      listening.interimResults = false;
      listening.maxAlternatives = 1;
      active = listening;
      listening.onresult = event => {
        if (token !== generation || active !== listening) return;
        const result = event.results?.[event.resultIndex], item = result?.[0], value = item?.transcript;
        const command = result?.isFinal && typeof value === 'string' && value.length <= 100 &&
          Number.isFinite(item.confidence) && item.confidence >= .85 && item.confidence <= 1 ?
          commands.get(value.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ')) : null;
        if (!command) return finish('I couldn’t match that command. Please type or use the public links.');
        finish('Command recognized. Choose the link to continue.');
        match.setAttribute('href', command[0]);
        match.textContent = command[1];
        match.hidden = false;
      };
      listening.onerror = () => { if (token === generation) micFallback(); };
      listening.onend = () => {
        if (token === generation) finish('Microphone stopped. You can try again or use the text options.');
      };
      start.disabled = read.disabled = true;
      stop.hidden = false;
      status.textContent = 'Microphone starting for one command…';
      timer = setTimeout(() => { if (token === generation) finish('Microphone timed out. Please try again or type.'); }, 10000);
      listening.start();
    } catch { micFallback(); }
  });

  read.addEventListener('click', () => {
    if (active || utterance || document.hidden) return;
    clearMatch();
    const synth = window.speechSynthesis, lang = language.value;
    if (!Object.hasOwn(guide, lang) || typeof synth?.getVoices !== 'function' ||
        typeof window.SpeechSynthesisUtterance !== 'function') return speakFallback();
    try {
      const local = synth.getVoices().filter(voice => voice.localService === true &&
        typeof voice.lang === 'string' && voice.lang.toLowerCase().split('-')[0] === lang.split('-')[0]);
      const voice = local.find(v => v.lang.toLowerCase() === lang.toLowerCase()) || local[0];
      if (!voice) return speakFallback();
      const token = ++generation, speech = new window.SpeechSynthesisUtterance(guide[lang]);
      speech.voice = voice;
      if (speech.voice !== voice) return speakFallback();
      speech.lang = voice.lang;
      speech.onend = () => { if (token === generation) finish('Guide finished.'); };
      speech.onerror = () => { if (token === generation) speakFallback(); };
      utterance = speech;
      start.disabled = read.disabled = true;
      stop.hidden = false;
      status.textContent = 'Reading the guide with a voice on this device.';
      timer = setTimeout(() => { if (token === generation) finish('Voice stopped. The guide is available as text.'); }, 20000);
      synth.speak(speech);
    } catch { speakFallback(); }
  });

  stop.addEventListener('click', () => {
    clearMatch();
    finish('Voice stopped.');
    (start.hidden ? read : start).focus();
  });
  language.addEventListener('change', () => {
    ready = null;
    start.hidden = true;
    clearMatch();
    finish('Language changed. Check voice input again or use the text options.');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) finish('Voice stopped while the page was hidden.');
  });
  window.addEventListener('pagehide', cleanup);
})();
