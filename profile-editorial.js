(() => {
  'use strict';
  const main = document.querySelector('body[data-page="profile"] main.profile-flow');
  const front = main && [...main.querySelectorAll(':scope > [data-profile-front]')];
  if (!front || front.length !== 4) return;

  const chapters = [
    ['Full research statement and working style', ['#profile-identity','#profile-strengths']],
    ['Leadership, memberships, and service evidence', ['#leadership-innovation','#profile-engagement']],
    ['Academic communication and personal interests', ['#profile-communication','#profile-interests']],
  ];

  function reveal(hash, scroll = false) {
    if (!hash.startsWith('#')) return;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    const disclosure = target?.closest('details.profile-record-group');
    if (!disclosure || !main.contains(disclosure)) return;
    const opened = !disclosure.open;
    disclosure.open = true;
    if (opened && scroll) requestAnimationFrame(() => target.scrollIntoView({block:'start'}));
  }

  function mount() {
    const previous = main.querySelector(':scope > .dossier-opening');
    if (!previous) return;
    previous.replaceWith(...front);
    main.querySelectorAll(':scope > .dossier-section.alt').forEach(section => section.classList.remove('alt'));

    const oldNav = main.querySelector(':scope > .dossier-section-nav');
    const detailLinks = main.querySelector('.profile-outline-detail-links');
    const more = main.querySelector('.profile-outline-more');
    const links = oldNav && [...oldNav.querySelectorAll('a[href]')];
    if (detailLinks && more && links?.length) {
      detailLinks.append(...links);
      more.hidden = false;
      oldNav.remove();
    }

    const closing = main.querySelector(':scope > .dossier-closing');
    const archive = document.createElement('div');
    archive.className = 'profile-original-record profile-wrap';
    archive.setAttribute('role','group');
    archive.setAttribute('aria-label','Original profile records');
    for (const [title, selectors] of chapters) {
      const items = selectors.map(selector => main.querySelector(selector)).filter(Boolean);
      if (!items.length) continue;
      const panel = document.createElement('details');
      panel.className = 'profile-record-group';
      const summary = document.createElement('summary');
      summary.textContent = title;
      panel.append(summary,...items);
      archive.append(panel);
    }
    if (closing) closing.before(archive);
    else main.append(archive);

    const leadership = main.querySelector('[data-profile-leadership]');
    if (leadership && main.querySelector('#leadership-innovation')) {
      leadership.setAttribute('href', '#leadership-innovation');
    }
    main.classList.add('profile-editorial-mounted');
    reveal(location.hash,true);
  }

  document.addEventListener('mra:page-rendered', mount);
  window.addEventListener('hashchange', () => reveal(location.hash,true));
  main.addEventListener('click', event => {
    const link = event.target.closest?.('a[href^="#"]');
    if (link) reveal(link.hash);
  });
  mount();
})();
