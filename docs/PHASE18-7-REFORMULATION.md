# Phase 18.7: Bounded query expansion and reformulation

Ask Razu can match more ways of asking an existing portfolio question
without changing the visitor's input. “What’s the peer-review tally?”
routes to the public review count; “How many publicly available datasets
are listed?” routes to the dataset-only count; “Where do I find the BibTeX
files?” routes to the citation export centre. A journal-specific paraphrase
still uses the named journal's count, not the portfolio-wide count.

The rule table in `ask-reformulation.js` contains 11 families of equivalent
wordings, including reviewed Bangla and Banglish examples. Each maps a
whole phrase to a fixed, already-supported query. It never appends
guessed keywords, substitutes names, auto-corrects identifiers, uses a
model, or chains reformulations. A successful rewrite uses the existing
typed router and evidence links. The answer panel records only the rule
ID while the answer is displayed, not the original or rewritten query in
storage, reporting or analytics.

## Precedence and limits

Exact multilingual aliases, typed commands and explicit entity lookups
retain their existing routes. An exact entity record or an ambiguity
between two records is handled before reformulation. Only ordinary
keyword queries and no-match guidance are eligible. Explicitly private
or action requests, ambiguous count requests, quoted queries, slash
commands, identifiers, negated English queries and queries with numeric
qualifiers are not rewritten. Unrecognized language remains unsupported
rather than guessed. This is not general synonym or semantic search.

## Verify

Run the standard portfolio test server on port 8765 with Playwright
1.56.1. `node scripts/phase18-7-reformulation.cjs` checks 11 successful
reformulations and 12 protected queries on phone and desktop layouts.
It verifies sources, original input, unchanged URL, and no network or
storage changes while answering. All prior Ask Razu regression suites
remain in CI. The shared site search and public Data Hub are unchanged.
The next checkpoint concerns what sources may be ingested and how their
rights and provenance are recorded; this phase imports no source content.
