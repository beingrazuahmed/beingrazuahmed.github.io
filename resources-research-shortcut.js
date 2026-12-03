(() => {
  'use strict';
  function mount() {
    if (document.body?.dataset.page !== 'resources') return;
    const nav = document.querySelector('main .academic-jump-nav-inner');
    const anchor = nav?.querySelector('a[href="#open-science"]');
    const catalogue = document.querySelector('aside[aria-label="Research Data Hub"] a[href="research-catalogue.html"]');
    if (!anchor || !catalogue || nav.querySelector('[data-research-hub-shortcut]')) return;
    const link = document.createElement('a');
    link.href = catalogue.getAttribute('href');
    link.textContent = 'Research Data Hub';
    link.setAttribute('data-research-hub-shortcut', '');
    anchor.after(link);
  }
  document.addEventListener('mra:page-rendered', mount);
  mount();
})();
