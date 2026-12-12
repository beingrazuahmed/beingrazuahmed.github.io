(() => {
  'use strict';
  const page = document.body?.dataset.page;
  const id = 'profile-research-specializations';
  // Capture the static, no-JS section before the profile renderer replaces main.
  const fallback = page === 'profile' ? document.getElementById(id)?.cloneNode(true) : null;
  if (page === 'research-focus') {
    const media = matchMedia('(prefers-color-scheme: dark)');
    function apply() {
      let choice = 'system';
      try { choice = localStorage.getItem('mra-mode') || 'system'; } catch {}
      document.documentElement.dataset.focusMode = ['light','dark'].includes(choice) ? choice : media.matches ? 'dark' : 'light';
    }
    apply();
    media.addEventListener?.('change', apply);
    addEventListener('storage', event => { if (event.key === 'mra-mode') apply(); });
    return;
  }
  function mount() {
    const isProfile = page === 'profile';
    const anchor = document.querySelector(isProfile
      ? 'main .dossier-section-nav-inner a[href="#profile-identity"]'
      : 'main .academic-jump-nav-inner a[href="#research-statement"]');
    if (!['profile','research'].includes(page) || !anchor) return;
    if (isProfile && !document.getElementById(id)) {
      const before = document.getElementById('profile-selected-research') || document.getElementById('profile-strengths');
      if (!fallback || !before) return;
      before.before(fallback.cloneNode(true));
    }
    if (anchor.parentElement.querySelector('[data-research-focus-entry]')) return;
    const link = document.createElement('a');
    link.href = isProfile ? '#' + id : 'research-focus.html';
    link.textContent = 'Research specializations';
    link.setAttribute('data-research-focus-entry', '');
    anchor.after(link);
    if (isProfile) {
      const sync = () => {
        if (location.hash === '#' + id) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      };
      addEventListener('hashchange', sync);
      sync();
      if (location.hash === '#' + id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({block:'start',behavior:'instant'}));
    }
  }
  document.addEventListener('mra:page-rendered', mount);
  mount();
})();
