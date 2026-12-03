(() => {
  'use strict';
  const choice = 'mra-analytics-consent';
  const value = 'allow-v1';
  const source = 'https://static.cloudflareinsights.com/beacon.min.js';
  // The existing public site identifier is not an authorization credential.
  const site = '8e38e3d52901442599013f5df746252b';
  const loader = document.currentScript;
  const allow = document.getElementById('analytics-allow');
  const off = document.getElementById('analytics-off');
  const status = document.getElementById('analytics-status');
  const controls = document.getElementById('analytics-controls');
  const browserSignal = () => navigator.globalPrivacyControl === true;
  const allowed = () => {
    try { return !browserSignal() && localStorage.getItem(choice) === value; }
    catch (_) { return false; }
  };

  if (allow && off && status && controls) {
    controls.hidden = false;
    const render = () => {
      allow.disabled = browserSignal();
      if (browserSignal()) {
        status.textContent = 'Analytics is off because your browser sends Global Privacy Control.';
      } else {
        status.textContent = allowed() ? 'Analytics is allowed on eligible pages in this browser.' : 'Analytics is off in this browser.';
      }
    };
    render();
    allow.addEventListener('click', () => {
      if (browserSignal()) return render();
      try { localStorage.setItem(choice, value); render(); }
      catch (_) { status.textContent = 'This browser did not save your choice. Analytics stays off.'; }
    });
    off.addEventListener('click', () => {
      try { localStorage.removeItem(choice); render(); }
      catch (_) { status.textContent = 'This browser did not allow the setting to be cleared. Use its site-data controls.'; }
    });
    window.addEventListener('storage', event => {
      if (event.key === choice || event.key === null) render();
    });
    window.addEventListener('pageshow', render);
    return;
  }

  if (loader?.dataset.analyticsSrc !== source || !allowed() || location.search || location.hash) return;
  if (document.referrer) {
    try {
      const referrer = new URL(document.referrer);
      if (referrer.search || referrer.hash || (referrer.origin !== location.origin && referrer.pathname !== "/")) return;
    } catch (_) { return; }
  }

  const script = document.createElement('script');
  script.src = source;
  script.type = 'module';
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.fetchPriority = 'low';
  script.setAttribute('data-cf-beacon', JSON.stringify({token:site,spa:false}));
  document.head.append(script);
  // A prior document restored from browser history may still contain the vendor
  // script. Reload only that restored document if consent was since revoked.
  window.addEventListener('pageshow', event => {
    if (event.persisted && !allowed()) location.reload();
  });
})();
