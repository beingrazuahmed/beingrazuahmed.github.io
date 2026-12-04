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
    const leadership = main.querySelector('[data-profile-leadership]');
    if (leadership && main.querySelector('#leadership-innovation')) {
      leadership.setAttribute('href', '#leadership-innovation');
    }
    main.classList.add('profile-editorial-mounted');
  }
  document.addEventListener('mra:page-rendered', mount);
  mount();
})();
