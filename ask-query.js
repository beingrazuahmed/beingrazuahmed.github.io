(() => {
  'use strict';
  const maxInputUnits = 240; // Match the HTML input's UTF-16 maxlength.
  const prepare = input => {
    const original = typeof input === 'string' ? input.slice(0, maxInputUnits) : '';
    // Replace unmatched surrogate halves in the working copy only.
    const wellFormed = original.replace(/[\uD800-\uDFFF]/gu, '\uFFFD');
    // Remove discretionary hyphens and direction formatting; treat zero-width
    // spaces as word boundaries. Keep joiners and marks inside script words.
    const folded = wellFormed.normalize('NFKD').toLowerCase()
      .replace(/[\u00AD\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/gu, '')
      .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
      .normalize('NFC');
    const tokens = folded.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}\u200C\u200D]*/gu) || [];
    return {key: tokens.join(' '), tokens};
  };
  window.MRA_ASK_QUERY = Object.freeze({version: 1, maxInputUnits, prepare});
})();
