# Phase 18.4: English, Bangla and Banglish Ask Razu matching

Ask Razu recognizes a reviewed list of complete Bengali-script and Banglish
phrases. These map to the same verified destinations as the corresponding
English topics: publications, peer-review totals, ResearchGate research
interest score, the SHAP evidence boundary, the published dengue paper's
authors, machine-learning coursework, conferences and citation export.

Examples include “রাজু কতটি পিয়ার রিভিউ করেছেন?”, “Research Interest Score
কত?”, and “Ami publication dekhte chai”. Supported Bengali-script prompts
show a Bangla answer and link label marked with the right language for a
screen reader. Supported Banglish prompts use the existing English answers.
Facts come from existing public records, not translated guesses or a second
store of metrics. Bengali-script questions that don't match a reviewed phrase
return scope guidance in Bangla, including mixed-script text, rather than
running on an isolated English keyword. Unmatched Banglish uses the ordinary
English fallback. This isn't open-ended multilingual NLP or translation.

The alias lookup is exact after Phase 18.3 preprocessing. There is no fuzzy
transliteration, trained classifier, RAG, LLM, private source, or network
request to process a question. The input stays as typed. The two new example
buttons demonstrate Bangla and Banglish without changing the legacy public
SHAP link. No existing data file or portfolio search path is rewritten.

## Verify

Serve the site locally on port 8765 with `scripts/benchmark-gzip-server.cjs`.
With Playwright 1.56.1, run `node scripts/phase18-4-languages.cjs`: eight
topics tested in all three forms, seven no-match cases, two new example
buttons, and no network or storage changes at phone and desktop widths.
The Phase 18.1, 18.3 and 17.5 regressions remain in the workflow. The earlier
publication examples now match by design; unrelated requests still use the
fallback. Phase 18.5 will formalize intent classification and typed routing.
