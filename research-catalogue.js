(() => {
  'use strict';
  const form = document.getElementById('catalogue-filter');
  const query = document.getElementById('catalogue-query');
  const type = document.getElementById('catalogue-type');
  const feedback = document.getElementById('catalogue-feedback');
  const empty = document.getElementById('catalogue-empty');
  const cards = Array.from(document.querySelectorAll('[data-record-kind]'));
  if (!form || !query || !type || !feedback || !empty || cards.length === 0) return;
  const normalize = value => value.normalize('NFKC').toLocaleLowerCase('en').trim();
  const rows = cards.map(card => ({
    card, kind: card.dataset.recordKind,
    text: normalize([card.dataset.recordId, card.dataset.sourceHost, card.textContent].join(' ')),
  }));
  const filter = () => {
    const terms = normalize(query.value.slice(0, 100)).split(/\s+/u).filter(Boolean);
    const kind = type.value;
    let visible = 0;
    for (const row of rows) {
      const show = (kind === '' || row.kind === kind) && terms.every(word => row.text.includes(word));
      row.card.hidden = !show;
      visible += Number(show);
    }
    feedback.textContent = `${visible} of ${rows.length} records shown`;
    empty.hidden = visible !== 0;
  };
  form.addEventListener('submit', event => { event.preventDefault(); filter(); });
  query.addEventListener('input', filter);
  type.addEventListener('change', filter);
  form.addEventListener('reset', event => {
    event.preventDefault();
    query.value = '';
    type.value = '';
    filter();
    query.focus();
  });
  form.hidden = false;
  filter();
})();
