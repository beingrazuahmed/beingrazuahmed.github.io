(() => {
  'use strict';
  const box = document.getElementById('privacy-device-controls');
  const result = document.getElementById('privacy-device-result');
  const exportButton = document.getElementById('privacy-export-prefs');
  const resetButton = document.getElementById('privacy-reset-prefs');
  if (!box || !result || !exportButton || !resetButton) return;
  box.hidden = false;
  const appearance = new Map([
    ['mra-theme', ['scientific', 'executive', 'quantum', 'mono']],
    ['mra-mode', ['system', 'light', 'dark']],
    ['mra-motion', ['balanced', 'reduced']],
    ['mra-text-scale', ['90', '100', '110', '120']],
    ['mra-text', ['normal', 'large']],
  ]);
  const collection = [
    'compass', 'selected-works', 'projects', 'awards', 'training',
    'gallery-conferences', 'gallery-training', 'gallery-awards',
    'gallery-academic-engagement', 'gallery-service-leadership',
  ].map(id => 'mra-collection-view-' + id);
  const views = ['grid', 'showcase'];
  const keys = [...appearance.keys(), ...collection].sort();
  const unavailable = 'This browser did not allow access to saved preferences. You can use its site-data settings instead.';
  exportButton.addEventListener('click', () => {
    try {
      const storage = window.localStorage;
      const saved = {};
      for (const key of keys) {
        const value = storage.getItem(key);
        if ((appearance.get(key) || views).includes(value)) saved[key] = value;
      }
      const file = new Blob([JSON.stringify({scope:'Portfolio display preferences in this browser',preferences:saved},null,2)+'\n'],
        {type:'application/json'});
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'portfolio-display-preferences.json';
      box.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      result.textContent = 'Your display preference download is ready.';
    } catch (_) {
      result.textContent = unavailable;
    }
  });
  resetButton.addEventListener('click', () => {
    try {
      const storage = window.localStorage;
      for (const key of keys) storage.removeItem(key);
      document.dispatchEvent(new Event('mra:reset-device-appearance'));
      // The appearance controller applies defaults immediately. Its default text
      // size write is an implementation detail, not a retained preference.
      for (const key of keys) storage.removeItem(key);
      result.textContent = 'Display preferences were reset for this browser.';
    } catch (_) {
      result.textContent = unavailable;
    }
  });
})();
