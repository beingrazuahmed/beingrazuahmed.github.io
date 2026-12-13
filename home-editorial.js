/* Home only. Keep the first-painted identity and let the shared renderer own
   the records, paths, navigation, settings and footer. */
(() => {
  'use strict';
  const main = document.querySelector('main');
  const template = document.querySelector('#rh-edition');
  if (!template || !main || document.body.dataset.page !== 'home') return;
  const d = window.MRA_V2;
  const node = (tag, text) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    return el;
  };
  const link = (href, label) => {
    const a = node('a', label);
    a.href = href;
    return a;
  };
  const icon = path => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const shape = document.createElementNS(svg.namespaceURI, 'path');
    shape.setAttribute('d', path);
    svg.append(shape);
    return svg;
  };

  // Curate one entry per subject. Scores have a separate, dated source.
  function news(view) {
    const entries = (d.latestUpdates || []).filter(x => !x.archiveOnly && x.href)
      .sort((a,b) => Date.parse(b.date) - Date.parse(a.date));
    const icps = entries.filter(x => x.type === 'Conference' && /^ICPS 2026:.*oral presentation completed/i.test(x.title));
    const topics = new Set();
    for (const item of entries) {
      if (!/^(Conference|Publication|Scholarly Service|Professional Development|Media Coverage|Dataset|Research Data & Code)$/i.test(item.type)) continue;
      if (topics.has(item.type)) continue;
      let {title, href, type} = item;
      if (icps.length === 2 && icps.includes(item)) {
        title = 'Our team presented research on heart disease and sentiment analysis at ICPS 2026';
        href = 'conferences.html#conference-upcoming-icps-2026';
      } else if (item.type === 'Scholarly Service') {
        const journal = d.service.find(j => j.id === item.journalId);
        title = journal ? journal.reviews + ' reviews for ' + journal.journal : title.split(' — ')[0];
        if (journal?.evidenceHref) href = journal.evidenceHref;
      } else if (href.endsWith('#output-ai-employment')) {
        title = 'New paper on perceptions of AI and employment in Bangladesh';
      }
      const entry = node('li'), a = link(href), byline = node('span');
      byline.append(node('time', item.date), node('span', type));
      a.append(byline, node('strong', title));
      entry.append(a);
      view.querySelector('#rh-feed-list').append(entry);
      topics.add(type);
      if (topics.size === 3) break;
    }
    const metric = d.impactMetrics?.find(m => m.source === 'ResearchGate' && m.label === 'Research Interest Score');
    if (metric) {
      const score = view.querySelector('.rh-score-link');
      score.querySelector('strong').textContent = metric.value;
      score.querySelector('small').textContent = metric.date;
      score.hidden = false;
    }
  }

  function compare(view) {
    const picker = view.querySelector('#rh-compare');
    const bar = view.querySelector('#rh-bar'), label = view.querySelector('#rh-model');
    const score = view.querySelector('#rh-score'), result = view.querySelector('#rh-result');
    const district = Number.parseFloat(view.querySelector('.rh-series strong').textContent);
    const change = () => {
      const other = Number(picker.value);
      label.textContent = picker.selectedOptions[0].textContent;
      score.textContent = other.toFixed(2) + '%';
      // Both bars share a zero baseline and a fixed 20% maximum.
      bar.style.width = (other / 20 * 100) + '%';
      result.textContent = 'The district model’s error was ' + (other - district).toFixed(2) + ' percentage points lower.';
    };
    picker.addEventListener('change', change);
    change();
  }

  function metrics(view) {
    const records = [...main.querySelectorAll('.identity-metric-card')].map(card => ({
      label: card.querySelector('.identity-metric-label').textContent,
      count: card.querySelector('strong').textContent, href: card.getAttribute('href')
    }));
    const byName = label => records.find(r => r.label === label);
    const highlights = [
      ['Published journal articles', 'Journal articles', 'M4 3h12v17H4a2 2 0 0 1 0-4h12M2 18V5a2 2 0 0 1 2-2m2 5h6M6 11h4m10-5v15'],
      ['Conference contributions', 'Conference contributions', 'M3 4h18v12H3zM12 16v5m-4 0h8M7 12l3-3 3 2 4-4'],
      ['Completed peer reviews', 'Peer reviews', 'M10 3H5v18h14V8l-5-5h-4M14 3v6h5M8 14l3 3 5-6'],
      ['Public research datasets', 'Public dataset', 'M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0m0 0v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0']
    ];
    if (!highlights.every(([key]) => byName(key))) return;
    const impact = main.querySelector('#homeHero .hero-impact');
    impact.replaceChildren(...highlights.map(([key, label, path]) => {
      const {count, href} = byName(key);
      const a = link(key === 'Completed peer reviews' ? '#peer-review-record' : href);
      a.className = 'impact-chip';
      const caption = node('span', label === 'Public dataset' && count !== '1' ? 'Public datasets' : label);
      a.append(icon(path), node('strong', count), caption);
      return a;
    }));
    for (const label of ['Personal conference presentations', 'Documented certificates', 'JSR research award', 'Accepted / forthcoming']) {
      const record = byName(label);
      if (!record || Number(record.count) === 0) continue;
      const a = link(record.href);
      a.append(node('strong', record.count), node('span', label));
      view.querySelector('.rh-records').append(a);
    }
  }

  function publications(view) {
    const works = view.querySelectorAll('.feature-work-card');
    const names = {
      fastica: 'Separating voices in mixed audio with FastICA',
      ckd: 'Chronic kidney disease risk factors and prediction',
      dib: 'An annotated image dataset of Bangladeshi meals',
      'dengue-forecast': 'Forecasting dengue hospital admissions across Bangladesh'
    };
    for (const card of works) {
      const id = card.getAttribute('href').split('#output-')[1];
      const paper = d.outputs.find(x => x.id === id && x.bucket === 'published');
      if (!paper) continue;
      if (names[id]) card.querySelector('h3').textContent = names[id];
      card.querySelector('p').textContent = [paper.venue, paper.year].filter(Boolean).join(' · ');
      card.querySelector('.feature-work-footer span').textContent = 'Article';
    }
    const data = d.outputs.find(x => x.id === 'pust-cafeteria-dataset' && x.bucket === 'published');
    const resource = view.querySelector('#rh-dataset');
    if (data) {
      resource.querySelector('h3').textContent = 'PUST Cafeteria Food Image Dataset';
      resource.querySelector('p').textContent = 'Bounding boxes and polygon annotations for detecting and segmenting food on Bangladeshi meal platters.';
      if (data.doi) resource.querySelector('a:last-child').href = data.doi;
    } else resource.remove();
    for (const anchor of view.querySelectorAll('.compact-output-card')) {
      const heading = anchor.querySelector('h4');
      if (heading) heading.replaceWith(node('h3', heading.textContent));
    }
  }

  function reviewing(view) {
    const journals = [...d.service].sort((a,b) => b.reviews - a.reviews);
    const total = journals.reduce((n, j) => n + Number(j.reviews), 0);
    view.querySelector('#rh-review-total').textContent = total + ' peer reviews across ' + journals.length + ' journals';
    const list = view.querySelector('#rh-journals');
    for (const j of journals) {
      const li = node('li');
      const journal = link('experience.html#reviewer-' + j.id, j.journal);
      const track = node('span');
      track.className = 'rh-count-line';
      track.setAttribute('aria-hidden', 'true');
      track.style.setProperty('--share', 100 * j.reviews / journals[0].reviews + '%');
      li.append(journal, track, node('strong', j.reviews));
      list.append(li);
    }

    // Every preview, caption and link comes from one journal record. Only
    // journals with both a certificate and its gallery record are selectable.
    const certificates = journals.filter(j => j.evidenceAsset && j.evidencePdf &&
      d.gallery.some(g => g.verified && g.href === j.evidencePdf && g.asset === j.evidenceAsset &&
        j.evidenceHref === 'gallery.html#' + g.id));
    const figure = view.querySelector('#review-certificates');
    if (!certificates.length) return;
    const picker = figure.querySelector('select'), preview = figure.querySelector('img');
    const gallery = figure.querySelector('#rh-proof-gallery'), pdf = figure.querySelector('#rh-proof-pdf');
    const latest = (d.latestUpdates || []).find(e => e.journalId && certificates.some(c => c.id === e.journalId));
    for (const j of certificates) {
      const option = node('option', j.label + ' · ' + j.reviews + (j.reviews === 1 ? ' review' : ' reviews'));
      option.value = j.id;
      picker.append(option);
    }
    if (latest) picker.value = latest.journalId;
    const display = () => {
      const j = certificates.find(c => c.id === picker.value);
      preview.parentElement.href = gallery.href = j.evidenceHref;
      pdf.href = j.evidencePdf;
      preview.alt = j.journal + ' Certificate of Reviewing for Md. Razu Ahmed';
      preview.src = j.evidenceAsset;
      figure.querySelector('#rh-proof-credit').textContent = j.journal + ' · ' + j.publisher;
      gallery.setAttribute('aria-label', 'View in gallery, ' + j.journal);
      pdf.setAttribute('aria-label', 'Open PDF, ' + j.journal + ' reviewing certificate');
    };
    picker.addEventListener('change', display);
    display();
    figure.hidden = false;
  }

  function context(view) {
    reviewing(view);
    const practice = [
      'I keep future observations out of model training and use bootstrap samples to measure uncertainty.',
      'I use SHAP to examine how individual variables influence predictions and Grad-CAM++ to locate influential regions in medical images.',
      'In dengue forecasting, I ask how much warning a hospital would have before admissions rise and how large the forecast error could be.'
    ];
    for (const [index, item] of d.research.principles.entries()) {
      const block = node('div');
      block.append(node('h3', item.title), node('p', practice[index] || item.detail));
      view.querySelector('.rh-principles').append(block);
    }
    for (const [heading, list] of [['Methods', d.research.methods], ['Applications', d.research.applications]]) {
      const col = node('div');
      col.append(node('h3', heading), node('p', list.join(' · ')));
      view.querySelector('.rh-method-list').append(col);
    }
    for (const item of d.research.evolution || []) {
      const li = node('li'), copy = node('div');
      copy.append(node('h3',item.title), node('p', item.detail));
      li.append(node('strong', item.year), copy);
      view.querySelector('#rh-trajectory ol').append(li);
    }
    const roles = {
      socionova: 'I led Team SocioNova and co-developed BazarBondhu AI, a grocery budgeting prototype, with Muhammad Ziaul Haque.',
      'ai-navigator-ambassador': 'I represented the Department of Statistics and Data Science, PUST, in the AI Navigator programme.',
      stat4change: 'I led Stat4Change in the Hult Prize OnCampus competition at PUST.',
      ruac: 'I represented PUST at the International Agri-Art Festival and received a Certificate of Excellence.'
    };
    for (const item of d.leadership) {
      const li = node('li');
      li.append(node('small', item.period), link(item.href, item.role + ' · ' + item.organization),
        node('p', roles[item.id] || item.description));
      if (item.secondaryHref) li.append(link(item.secondaryHref, 'Programme certificate'));
      view.querySelector('#rh-roles').append(li);
    }
    const m = d.peerReviewMilestone;
    if (m) {
      const past = view.querySelector('.rh-milestone');
      past.append(node('p', 'On ' + m.achieved + ', I reached ' + m.count + ' completed reviews. The totals on that date were ' +
        m.journals.map(j => j.name + ' (' + j.reviews + ')').join(', ') + '.'), link('latest-activity.html#activity-history', 'Activity archive →'));
    }
    const captions = ['Journal articles, data and manuscripts', 'Applied research and prototypes', 'Degrees, coursework and fieldwork',
      'Appointments and mentoring', 'Contributions and presentations', 'Awards and certificates', 'Advisors, co-authors and mentees',
      'Research and service metrics', 'Methods and open science', 'Posters, events and credentials', 'Ask about the portfolio', 'Education and academic record'];
    view.querySelectorAll('.compass-card').forEach(card => {
      const i = d.compass.findIndex(c => c.href === card.getAttribute('href'));
      if (captions[i]) card.querySelector('p').textContent = captions[i];
      if (card.getAttribute('href') === 'conferences.html') card.querySelector('p').textContent = 'Contributions and presentations';
      card.querySelector('.arrow').replaceChildren(node('b', '↗'));
      card.querySelector('.arrow').setAttribute('aria-hidden', 'true');
    });
    const logos = {'Google Scholar':'google-scholar', ORCID:'orcid', ResearchGate:'researchgate-teal-brand-v2', GitHub:'github'};
    for (const [name, logo] of Object.entries(logos)) {
      const profile = d.profiles.find(p => p.label === name);
      if (!profile) continue;
      const a = link(profile.url, name), img = node('img');
      img.src = 'assets/academic/logos/contact/' + logo + '.svg';
      img.width = img.height = 20;
      img.alt = '';
      img.loading = 'lazy';
      a.prepend(img);
      view.querySelector('.rh-socials').append(a);
    }
  }

  // The shared analytics panels mount asynchronously. Put them beside the
  // corresponding records without recreating their handlers or the footer.
  function placePanels() {
    const journal = main.querySelector(':scope > #publication-intelligence');
    if (journal) {
      const details = main.querySelector('#rh-indexing');
      details.append(journal);
      details.hidden = false;
      if (location.hash === '#publication-intelligence' || location.hash === '#rh-indexing') reveal();
    }
    const annual = main.querySelector(':scope > #annual-report-shortcut');
    if (annual) {
      annual.querySelector('p')?.remove();
      main.querySelector('#knowledge-studio').append(annual);
    }
    const shortcuts = [['.ci-shortcut', '#research-collaborators'], ['#ssi-shortcut', '#peer-review-50-milestone']];
    for (const [selector, destination] of shortcuts) {
      const aside = main.querySelector(':scope > ' + selector);
      if (aside) main.querySelector(destination).append(aside);
    }
  }

  function reveal() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !main.contains(target)) return;
    let part = target;
    while (part && part !== main) {
      if (part.tagName === 'DETAILS') part.open = true;
      part = part.parentElement;
    }
    target.scrollIntoView({block: 'start'});
  }

  // The gutters can hold the floating controls on large screens only.
  // Move the original buttons so keyboard events and dialog focus still work.
  function fitControls() {
    const actions = document.querySelector('#site-header .nav-actions');
    const ask = document.querySelector('#floatingAskLaunch');
    const size = document.querySelector('#textSizeTrigger');
    if (!actions || !ask || !size) return;
    // Keep the named reading controls valid even when only Back to top remains.
    size.closest('.accessibility-dock')?.setAttribute('role', 'group');
    const narrow = window.matchMedia('(max-width:1080px)');
    const askSlot = document.createComment('Ask Razu');
    const sizeSlot = document.createComment('Reading controls');
    ask.before(askSlot);
    size.before(sizeSlot);
    const place = () => {
      const focus = document.activeElement;
      if (narrow.matches) {
        actions.prepend(ask, size);
      } else if (actions.contains(ask)) {
        askSlot.after(ask);
        sizeSlot.after(size);
      }
      if (focus === ask || focus === size) focus.focus({preventScroll:true});
    };
    place();
    narrow.addEventListener('change', place);
  }

  function present() {
    if (main.querySelector('.rh-front') || !d) return;
    const view = template.content.cloneNode(true);
    const sources = {
      works: '.selected-works-grid', directory: '.portfolio-compass-v3',
      review: '.home-under-review-work .home-status-output-grid', accepted: '.home-accepted-work .home-status-output-grid',
      survey: '.field-survey-card', network: '#research-collaborators'
    };
    const slots = Object.entries(sources).map(([key, selector]) => [key, main.querySelector(selector)]);
    if (slots.some(([key, element]) => !element && ['works','directory','survey','network'].includes(key))) return;
    news(view);
    compare(view);
    mediaLinks(view);
    for (const [key, element] of slots) {
      const slot = view.querySelector('[data-include="' + key + '"]');
      if (!element) { slot.closest('details').remove(); continue; }
      if (key === 'accepted') slot.closest('details').hidden = false;
      if (key === 'network') element.removeAttribute('id');
      slot.append(element);
    }
    publications(view);
    context(view);
    metrics(view);
    const previous = [...main.querySelectorAll(':scope > section.section:not(#publication-intelligence)')];
    main.querySelector('#homeHero').after(view);
    previous.forEach(el => el.remove());
    fitControls();
    new MutationObserver(placePanels).observe(main, {childList:true});
    placePanels();
    // The home renderer can finish after DOMContentLoaded on touch screens.
    // Install both optional collection views only after their tracks exist.
    const views = node('script');
    views.src = 'collection-views.js?v=20260926-mediafix13';
    views.addEventListener('load', reveal, {once:true});
    document.head.append(views);
    window.addEventListener('hashchange', reveal);
    if (location.hash) reveal();
  }

  function mediaLinks(view) {
    const labels = ['Scienmag', 'Bioengineer.org', 'Springer Medicine', 'Project coverage'];
    const press = main.querySelectorAll('#research-in-the-news article a');
    press.forEach((a,i) => view.querySelector('[data-media]').append(link(a.href, labels[i] || a.textContent)));
    view.querySelector('[data-media]').append(link('resources.html#research-media', 'All media'));
  }

  if (window.__MRA_PAGE_RENDERED__ === 'home') present();
  else document.addEventListener('mra:page-rendered', present, {once:true});
})();
