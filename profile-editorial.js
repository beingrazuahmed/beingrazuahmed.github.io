(() => {
  'use strict';
  // The first three sections are real HTML. Keep them across shared navigation
  // hydration, while retaining the existing profile records and section IDs.
  const main = document.querySelector('body[data-page="profile"] main#page-content');
  const front = main && [...main.querySelectorAll(':scope > [data-profile-front]')];
  if (!front || front.length !== 3) return;
  function mount() {
    const previous = main.querySelector(':scope > .dossier-opening');
    if (!previous) return;
    previous.replaceWith(...front);
    main.querySelectorAll(':scope > .dossier-section.alt').forEach(section => section.classList.remove('alt'));
    // Preserve the original section links, but put them in the only page index.
    const oldNav = main.querySelector(':scope > .dossier-section-nav');
    const detailLinks = main.querySelector('.profile-outline-detail-links');
    const more = main.querySelector('.profile-outline-more');
    const links = oldNav && [...oldNav.querySelectorAll('a[href]')];
    if (detailLinks && more && links?.length) {
      detailLinks.append(...links);
      more.hidden = false;
      oldNav.remove();
    }

    const leadership = main.querySelector('[data-profile-leadership]');
    if (leadership && main.querySelector('#leadership-innovation')) {
      leadership.setAttribute('href', '#leadership-innovation');
    }
    main.classList.add('profile-editorial-mounted');
  }
  document.addEventListener('mra:page-rendered', mount);
  mount();
})();
