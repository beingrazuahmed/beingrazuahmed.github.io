# Phase 18.3: Local Ask Razu query preprocessing

Curated topics and keyword retrieval previously normalized the same question
in different ways. Discretionary hyphens in copied `SHAP`, direction marks
inside `BibTeX`, and decomposed accents in a topic could prevent the expected
match. Leading/trailing whitespace was also stripped from the visible field.

The Ask page now builds one working match key in `ask-query.js` and uses it
for both routes. The public `prepare(string)` contract returns a normalized
key and ordered tokens without retaining the original. It bounds processing
by the input's 240 UTF-16 code units, normalizes compatibility characters,
handles discretionary hyphens and direction marks, folds Latin accents,
and recognizes punctuation and whitespace as token boundaries. Bengali
combining marks and joiners survive preprocessing. Unsupported and
punctuation-only queries receive scope guidance, not a fabricated answer.

The search engine elsewhere on the site is unchanged. A user-typed question
remains in the field as typed, including surrounding spaces; a suggested
question still populates the field when selected. The local processing
does not send or persist a question, and the legacy public demo URL behavior
remains unchanged. Normalization does not translate or infer intent.
Bengali/Banglish matching, entity resolution, RAG, and LLM generation
are separate checkpoints and are not enabled here.

`scripts/phase18-3-query.cjs` validates the normalization contract and
exercises supported and unsupported questions at 390 and 1366 pixels with
expected answers, evidence links, untouched original input, and no URL,
network or storage changes when answering. Use the standard local test
server on port 8765 and Playwright 1.56.1. CI also reruns the 23-question
Phase 18.1 baseline and Phase 17.5 query privacy regression.
