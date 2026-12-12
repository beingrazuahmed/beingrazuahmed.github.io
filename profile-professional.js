// The shared renderer owns the header, footer and appearance settings. Keep one
// copy of the editorial content for the initial paint and the enhanced profile.
(() => {
  'use strict';
  const main = document.getElementById('page-content');
  const profile = main?.querySelector('.ra-profile');
  if (!profile) return;

  const data = window.MRA_V2;
  const index = profile.querySelector('.ra-nav-links');
  const entries = Array.from(index.querySelectorAll('a[href^="#"]'), link => ({
    link, section: profile.querySelector(link.hash)
  })).filter(entry => entry.section);
  const analytics = profile.querySelector('.ra-indexing');

  function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  function showRecords() {
    if (!data) return;
    const journals = (data.service || []).filter(item => Number(item.reviews) > 0)
      .sort((a, b) => b.reviews - a.reviews);
    // Match the home and conferences pages. An accepted abstract counts as
    // a contribution, regardless of which co-author gave the presentation.
    const papers = (data.conferences || []).flatMap(group => group.papers || group.items || []);
    const accepted = (data.upcomingConferenceSubmissions || []).filter(paper =>
      /^accepted for oral presentation$/i.test(String(paper.decisionStatus || paper.status || '').trim()));
    const counts = {
      articles: (data.outputs || []).filter(item => item.bucket === 'published' &&
        item.type === 'Journal Article' && item.outputKind !== 'dataset').length,
      conferences: papers.length + accepted.length,
      datasets: (data.datasets || []).length,
      reviews: journals.reduce((n, journal) => n + Number(journal.reviews), 0)
    };
    for (const node of profile.querySelectorAll('[data-count]')) {
      node.textContent = counts[node.dataset.count].toLocaleString('en');
      if (node.dataset.count === 'datasets' && counts.datasets !== 1) {
        node.nextElementSibling.textContent = 'Public datasets';
      }
    }

    const figure = profile.querySelector('.ra-reviews');
    const rows = figure.querySelector('ul');
    for (const journal of journals) {
      const row = document.createElement('li');
      const bar = document.createElement('span');
      bar.setAttribute('aria-hidden', 'true');
      bar.className = 'ra-measure';
      bar.style.setProperty('--amount', (100 * journal.reviews / journals[0].reviews) + '%');
      row.append(element('span', journal.journal), bar, element('strong', journal.reviews));
      rows.append(row);
    }
    figure.hidden = !journals.length;

    const memberships = profile.querySelector('[data-memberships]');
    for (const role of data.engagement || []) {
      if (/^(Member|Affiliate Partner) · /.test(role)) {
        memberships.append(element('li', role.replace(/^Member · /, '')));
      }
    }
    const activities = profile.querySelector('[data-activities]');
    for (const record of data.engagements || []) {
      if (!record.evidenceHref) continue;
      const link = element('a', record.title);
      link.href = record.evidenceHref;
      const li = document.createElement('li');
      li.append(link);
      activities.append(li);
    }
  }

  // Reserve the active state for the section currently being read. On narrow
  // screens scroll the local navigation only, never the document or the focus.
  let current;
  function followReadingPosition() {
    const boundary = Math.min(175, innerHeight * .25);
    let selected = entries[0];
    for (const entry of entries) {
      if (entry.section.getBoundingClientRect().top > boundary) break;
      selected = entry;
    }
    if (!selected || selected === current) return;
    current?.link.removeAttribute('aria-current');
    current = selected;
    current.link.setAttribute('aria-current', 'location');
    if (index.scrollWidth > index.clientWidth) {
      const item = current.link.getBoundingClientRect();
      const frame = index.getBoundingClientRect();
      if (item.left < frame.left || item.right > frame.right) {
        index.scrollLeft += item.left - frame.left - (frame.width - item.width) / 2;
      }
    }
  }
  let pending = false;
  function queuePosition() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      followReadingPosition();
    });
  }
  function restoreAnchor() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !profile.contains(target)) return;
    const disclosure = target.closest('details');
    if (disclosure) disclosure.open = true;
    target.scrollIntoView({block: 'start', behavior: 'instant'});
  }

  // The portfolio's independent statistics module appends its panel after the
  // page event. Move the original panel, keeping its public anchor and source.
  function placeAnalytics() {
    const panel = main.querySelector(':scope > #publication-intelligence');
    if (!panel) return false;
    analytics.hidden = false;
    analytics.append(panel);
    if (location.hash === '#publication-intelligence') analytics.open = true;
    return true;
  }
  function mount() {
    if (!profile.isConnected) main.replaceChildren(profile);
    if (!placeAnalytics()) {
      const observer = new MutationObserver(() => {
        if (placeAnalytics()) observer.disconnect();
      });
      observer.observe(main, { childList: true });
      window.addEventListener('load', () => observer.disconnect(), { once: true });
    }
    window.addEventListener('scroll', queuePosition, { passive: true });
    window.addEventListener('resize', queuePosition, { passive: true });
    window.addEventListener('hashchange', () => {
      if (location.hash === '#publication-intelligence') restoreAnchor();
      queuePosition();
    });
    requestAnimationFrame(() => {
      restoreAnchor();
      followReadingPosition();
    });
  }
  document.addEventListener('mra:page-rendered', mount, { once: true });
  showRecords();
})();
