# Phase 18.15: research, publication, recommendation and collaboration audit

This offline maintainer harness adds controlled research topic discovery,
publication lookup, evidence-linked companion suggestions, and explicit
authorship checks. It is not a public Ask Razu feature or an external lookup.

- Three reviewed topics have exact English, Bangla, and Banglish aliases.
- Lookup uses the five previously approved public metadata references. The same
  title does not merge the cafeteria publication and the versioned dataset.
  Accepted, editorial and out-of-policy items are not promoted to publications.
- Suggestions follow a link in the canonical publication record: the dengue
  paper's code deposit and the cafeteria article's dataset. If the link is
  missing, there is no suggestion. The code and dataset remain distinct records.
- The collaboration audit checks only authorship supported by a matching
  local work record and author list, not people with similar names, general
  co-development, rankings, or inferred partnerships. The report does not
  export people or extra research metadata.

The gate verifies the catalogue and policy hashes and checks that the citation
targets exist in the local pages or their existing render templates. There is
no full-text ingestion, account access, provider call, billing, or change to
the public runtime. These checks do not assert independent publisher verification.
Run `node scripts/phase18-15-research-intelligence.cjs --check`.
