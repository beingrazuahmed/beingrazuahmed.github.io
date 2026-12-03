# Phase 18.5: Deterministic intents and read-only commands

Ask Razu uses a versioned local router after query normalization and the
reviewed language aliases. The previous implementation let a familiar term
trigger a structured answer as a substring of an unrelated request. For
example, “Can you email my first-author papers?” returned the publication list,
and “How many datasets?” returned the broad publications summary.

## Routes

- `count(subject)`: a closed set of publication, dataset, review, conference,
  certificate or presentation counts from existing public records.
- `citation(format)`: directs visitors to the citation export centre. It
  doesn't start a download or send a citation.
- `topic(id)`: reviewed fixed routes for study evidence, authors, reports
  and collaboration. SHAP scope and published dengue authorship are unchanged.
- `lookup(key, curated)`: ranks public record extracts and, for ordinary
  questions, may use an exact curated topic. It does not pass raw text into
  the legacy engine's structured-answer regexes.
- `guidance(reason)`: no-match, ambiguity, unsupported action, private
  request or invalid command. No handlers can write, submit, send, execute
  code, access private records or make a network call.

Typed route objects have an exact field set and enum values. Slash syntax
offers `/count datasets`, `/cite bibtex`, and `/search dengue`. The
optional citation format is APA, IEEE, BibTeX or RIS. An invalid slash
command is not retried as a free-text query. The slash verbs name read-only
portfolio operations, not shell commands. The classification rules are
bounded heuristics for visitor guidance, not a safety authorization check.
Unknown or unreviewed phrasing can still miss or return a public extract
rather than an inferred answer.

English, Bangla and Banglish aliases continue to use their existing
public evidence routes. The input remains unchanged and local to the
browser. Shared site search and the public Data Hub export are unchanged.

## Verification

Run the standard portfolio test server on port 8765 with Playwright 1.56.1.
`node scripts/phase18-5-intents.cjs` exercises the five route types, rejects
malformed typed objects, and checks 23 prompts at 390px and 1366px for
response, source links, original input, URL, storage and network behavior.
CI also runs the existing multilingual, preprocessing, baseline and privacy
regressions. Entity recognition and resolution are Phase 18.6.
