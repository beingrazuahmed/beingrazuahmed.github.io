'use strict';
(() => {
  const normalize = s => s.normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  const hasPhrase = (s, term) => (' ' + s + ' ').includes(' ' + term + ' ');
  function discover(value, data) {
    const raw = value.normalize('NFKC').trim().toLowerCase();
    if (!raw) return data.records.map(row => ({id: row.id, reason: ''}));
    if (raw.length > 120) return [];
    const doi = raw.replace(/^https?:\/\/(?:dx\.)?doi\.org\//, '').replace(/^doi:\s*/, '');
    if (/^10\.\d{4,9}\/[\w.()/-]+$/.test(doi)) {
      return data.records.filter(r => r.doi === doi).map(r => ({id: r.id, reason: 'Exact DOI match'}));
    }
    const query = normalize(raw);
    if (!query) return [];
    const matches = data.concepts.filter(c =>
      c.aliases.some(alias => hasPhrase(query, normalize(alias))));
    const facets = new Set(matches.map(c => c.facet));
    // An explicit subject and record type both have to match; a type alone is
    // never allowed to override an incompatible topic. No generative fallback.
    return data.records.flatMap(row => {
      const found = matches.filter(c => row.concepts.includes(c.id));
      if (facets.size && [...facets].every(f => found.some(c => c.facet === f))) {
        return [{id: row.id, reason: 'Matched: ' + found.map(c => c.label).join(', ')}];
      }
      if (!facets.size && query.length >= 4 && hasPhrase(normalize(row.title), query)) {
        return [{id: row.id, reason: 'Matched the public title'}];
      }
      return [];
    });
  }
  if (typeof module === 'object' && module.exports) module.exports = { discover };
  if (typeof document === 'undefined') return;
  const form = document.getElementById('discovery-form');
  const field = document.getElementById('discovery-query');
  const status = document.getElementById('discovery-status');
  const dataNode = document.getElementById('discovery-data');
  const cards = new Map(Array.from(document.querySelectorAll('[data-discovery-id]'),
    card => [card.dataset.discoveryId, card]));
  if (!form || !field || !status || !dataNode || !cards.size) return;
  const data = JSON.parse(dataNode.textContent);
  function update() {
    const results = new Map(discover(field.value, data).map(r => [r.id, r.reason]));
    for (const [id, card] of cards) {
      card.hidden = !results.has(id);
      const reason = card.querySelector('[data-match-reason]');
      reason.textContent = results.get(id) || '';
      reason.hidden = !reason.textContent;
    }
    status.textContent = field.value.trim()
      ? results.size + (results.size === 1 ? ' matching approved record.' : ' matching approved records.')
      : cards.size + ' approved public records.';
    document.getElementById('discovery-empty').hidden = results.size !== 0;
  }
  form.addEventListener('submit', event => { event.preventDefault(); update(); });
  form.addEventListener('reset', event => { event.preventDefault(); field.value = ''; update(); field.focus(); });
  for (const button of form.querySelectorAll('[data-example]')) {
    button.addEventListener('click', () => { field.value = button.dataset.example; update(); });
  }
  form.hidden = false;
  update();
})();
