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
    const articles = (data.outputs || []).filter(item => item.bucket === 'published' &&
      item.type === 'Journal Article' && item.outputKind !== 'dataset');
    const counts = {
      articles: articles.length,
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

    const dataset = data.datasets?.[0];
    const detail = {
      articles: articles.filter(paper => paper.role === 'First Author').length + ' as first author',
      conferences: ((data.conferences || []).length + new Set(accepted.map(paper => String(paper.event || paper.full || paper.id || '').trim().toLowerCase())).size) + ' conference events',
      datasets: counts.datasets === 1 && dataset.repository ? dataset.repository +
        (dataset.version ? ' · v' + dataset.version : '') : 'Data and documentation',
      reviews: 'Across ' + journals.length + (journals.length === 1 ? ' journal' : ' journals')
    };
    for (const node of profile.querySelectorAll('[data-detail]')) {
      node.textContent = detail[node.dataset.detail];
    }

    const ris = (data.impactMetrics || []).find(m => m.label === 'Research Interest Score' && m.source === 'ResearchGate');
    const impact = profile.querySelector('.ra-impact-note');
    if (impact && ris && Number.isFinite(Number(ris.value)) && ris.date) {
      impact.querySelector('[data-ris-value]').textContent = Number(ris.value).toLocaleString('en', {maximumFractionDigits: 2});
      impact.querySelector('[data-ris-source]').textContent = 'ResearchGate · recorded ' + ris.date;
      impact.hidden = false;
    }
    const figure = profile.querySelector('.ra-reviews');
    const rows = figure.querySelector('ul');
    rows.replaceChildren();
    figure.querySelector('[data-review-total]').textContent = counts.reviews.toLocaleString('en');
    figure.querySelector('[data-review-journals]').textContent = 'Across ' + journals.length + (journals.length === 1 ? ' journal' : ' journals');
    const publishers = new Map();
    for (const journal of journals) {
      const row = document.createElement('li');
      const identity = document.createElement('span');
      identity.className = 'ra-service-journal';
      const name = element('span', journal.journal);
      name.className = 'ra-service-journal-name';
      const meta = document.createElement('span');
      meta.className = 'ra-service-journal-meta';
      const publisher = journal.publisher || 'Publisher not specified';
      const shortPublisher = publisher === 'Public Library of Science (PLOS)' ? 'PLOS' : publisher;
      meta.append(element('span', shortPublisher));
      if (journal.evidenceHref) {
        const certificate = element('a', 'Certificate');
        certificate.href = journal.evidenceHref;
        certificate.setAttribute('aria-label', 'Reviewing certificate for ' + journal.journal);
        meta.append(certificate);
      }
      identity.append(name, meta);
      const bar = document.createElement('span');
      bar.setAttribute('aria-hidden', 'true');
      bar.className = 'ra-measure';
      bar.style.setProperty('--amount', (100 * journal.reviews / journals[0].reviews) + '%');
      row.append(identity, bar, element('strong', Number(journal.reviews).toLocaleString('en')));
      rows.append(row);
      publishers.set(shortPublisher, (publishers.get(shortPublisher) || 0) + Number(journal.reviews));
    }
    figure.querySelector('[data-review-publishers]').textContent = [...publishers]
      .sort((a,b) => b[1] - a[1]).map(([name,total]) => name + ' · ' + total.toLocaleString('en')).join('   |   ');
    figure.hidden = !journals.length;

    // Refresh the static fallback lists from the same public records used by
    // the other pages. Keep participation separate from formal affiliations.
    const partnerList = profile.querySelector('[data-partners]');
    const memberList = profile.querySelector('[data-memberships]');
    if (data.engagement?.length) {
      partnerList.replaceChildren();
      memberList.replaceChildren();
      for (const item of data.engagement) {
        const [role, ...details] = item.split(' · ');
        const list = role === 'Member' ? memberList : role === 'Affiliate Partner' ? partnerList : null;
        if (list) list.append(element('li', details.join(' · ')));
      }
    }
    const archive = profile.querySelector('[data-activities]');
    const shown = new Set(Array.from(profile.querySelectorAll('[data-activities] a, #leadership-innovation a'),
      link => link.getAttribute('href')));
    for (const record of data.engagements || []) {
      if (!record.evidenceHref || shown.has(record.evidenceHref)) continue;
      const link = element('a', record.title);
      link.href = record.evidenceHref;
      const li = document.createElement('li');
      li.append(link);
      archive.append(li);
    }
  }

  // The source links remain usable with JavaScript disabled. Load a full-sized
  // photograph only when someone opens it, with the preview as a fallback.
  function connectGallery() {
    const dialog = profile.querySelector('.ra-gallery');
    if (typeof dialog?.showModal !== 'function') return;
    const links = Array.from(profile.querySelectorAll('a[data-photo]'));
    const viewer = document.createElement('img');
    dialog.querySelector('.ra-photo-view').append(viewer);
    const title = dialog.querySelector('h2');
    const caption = dialog.querySelector('#ra-photo-caption');
    const original = dialog.querySelector('.ra-original');
    let active = 0;
    function show(i) {
      active = (i + links.length) % links.length;
      const link = links[active];
      const preview = link.querySelector('img');
      title.textContent = link.dataset.photo;
      caption.textContent = (active + 1) + ' / ' + links.length + ' · ' + link.dataset.caption;
      original.href = link.href;
      viewer.alt = preview.alt;
      viewer.onerror = () => {
        viewer.onerror = null;
        viewer.src = preview.currentSrc || preview.src;
      };
      viewer.src = link.href;
    }
    links.forEach((link, i) => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button) return;
        event.preventDefault();
        show(i);
        dialog.showModal();
      });
    });
    for (const control of dialog.querySelectorAll('[data-step]')) {
      control.addEventListener('click', () => show(active + Number(control.dataset.step)));
    }
    dialog.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      show(active + (event.key === 'ArrowLeft' ? -1 : 1));
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      viewer.onerror = null;
      viewer.removeAttribute('src');
    });
  }

  // Keep the motion of the original portrait subtle. Touch and keyboard
  // activation go directly to the photograph.
  function connectPortrait() {
    const frame = profile.querySelector('.ra-orbit');
    const allowed = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const rest = () => {
      frame.style.removeProperty('--rx');
      frame.style.removeProperty('--ry');
    };
    frame.addEventListener('pointermove', e => {
      if (!allowed.matches || e.pointerType === 'touch' ||
          ['off', 'reduced'].includes(document.documentElement.dataset.motion)) return rest();
      const r = frame.getBoundingClientRect();
      frame.style.setProperty('--rx', ((.5 - (e.clientY - r.top) / r.height) * 6).toFixed(2) + 'deg');
      frame.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 8).toFixed(2) + 'deg');
    }, {passive: true});
    for (const event of ['pointerleave', 'pointercancel', 'click', 'blur']) frame.addEventListener(event, rest);
    allowed.addEventListener?.('change', rest);
  }

  // Reserve the active state for the section currently being read. On narrow
  // screens scroll the local navigation only, never the document or the focus.
  let current;
  function followReadingPosition() {
    const boundary = Math.max(114, Math.min(175, innerHeight * .25));
    let selected = entries[0];
    for (const entry of entries) {
      if (entry.section.getBoundingClientRect().top > boundary) break;
      selected = entry;
    }
    // The final sections can be shorter than the viewport. Keep the
    // selected link truthful even when the browser clamps the scroll position.
    if (Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1) {
      const requested = entries.find(entry => entry.link.hash === location.hash);
      selected = requested && requested.section.getBoundingClientRect().top >= 0 ?
        requested : entries[entries.length - 1];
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
    } else {
      const sidebar = index.closest('.ra-index');
      if (sidebar && sidebar.scrollHeight > sidebar.clientHeight) {
        const item = current.link.getBoundingClientRect(), frame = sidebar.getBoundingClientRect();
        if (item.top < frame.top || item.bottom > frame.bottom) sidebar.scrollTop += item.top - frame.top - (frame.height - item.height) / 2;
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
    connectGallery();
    connectPortrait();
    profile.addEventListener('toggle', queuePosition, true);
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
