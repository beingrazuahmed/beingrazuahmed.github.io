(() => {
  'use strict';
  function mount() {
    const anchors = {
      research: 'main .academic-jump-nav-inner a[href="#research-statement"]',
      profile: 'main .dossier-section-nav-inner a[href="#profile-identity"]',
    };
    const page = document.body?.dataset.page;
    const anchor = anchors[page] && document.querySelector(anchors[page]);
    if (!anchor || anchor.parentElement.querySelector('[data-research-focus-entry]')) return;
    const link = document.createElement('a');
    link.href = 'research-focus.html';
    link.textContent = 'Research specializations';
    link.setAttribute('data-research-focus-entry', '');
    anchor.after(link);
  }
  document.addEventListener('mra:page-rendered', mount);
  mount();
})();
