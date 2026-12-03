# Phase 18.1: Ask Razu assistant baseline

## What runs today

`ask-razu.html` loads the public portfolio data and feature modules from the
site. `research-intelligence.js` projects that data into a browser-side record
list, uses lexical ranking and structured summaries, and is also used by the
site search. `ask-razu-ui.js` adds curated routes for defined topics, renders
plain-text answers and source links, and gives scope guidance when it finds no
match. The observed snapshot contained 307 records spanning 21 record types.
These are public-site index entries, not unique publications or records
independently cleared for a new ingestion or model-training purpose.

`ask-capabilities.js` is the shared v1 capability inventory and is used by the
UI to select live answer paths. It declares browser-only public read and scope
guidance, with no network or persistent query storage. Planned multilingual
processing, semantic retrieval and model generation cannot run. The private
workspace is disabled. A registry row is not an access grant; future adapters
must enforce permissions independently.

## Findings and fixes

Base revision: `a763671990e074f31ebc83d35403b205bb19309a`.

- Six of 11 unsupported examples received misleading answers because broad
  patterns matched substrings or unrelated requests. Example: “What shape is
  the moon?” matched SHAP. Curated matching now uses whole, normalized
  question or topic aliases. Unmatched cases get scope guidance, not an answer.
- The guided study-level SHAP query returned a toolkit record as though that
  established study use. The answer now explicitly says the current index
  cannot verify individual studies, and links to the toolkit.
- The dengue collaboration prompt now links to the published forecasting paper
  and reads authors from its portfolio record. It does not infer collaborators
  on other dengue projects.

## Reproduce and interpret

Run `scripts/benchmark-gzip-server.cjs` on port 8765, then run
`node scripts/phase18-1-ask-baseline.cjs` with Playwright 1.56.1 and Chromium
installed. The test covers 23 synthetic prompts (12 portfolio questions and
11 no-match/unsupported cases), the four suggested buttons, answer-source
destinations including fragment IDs, and requests during answering. Both
390px and 1366px viewports use the same fixtures; these are not independent
samples. The existing Phase 17.5 regression separately verifies URL and
storage behavior, including the public SHAP demo link.

This is a small repeatable baseline, not a general benchmark, a multilingual
accuracy result or a claim that all possible queries abstain correctly. Free
paraphrases can still miss and broad terms can return relevant extracts rather
than an answer. Browser navigation to a source is separate from processing a
question. The next phase is the canonical public-approved Data Hub contract:
stable IDs, ownership, provenance and public/private classification. No new
intake, private data, hosted AI, embeddings, or LLM/RAG has been enabled.
