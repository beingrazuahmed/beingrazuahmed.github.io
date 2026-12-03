# Phase 18.18: accessible Ask Razu commands and answers

Ask Razu makes three existing read-only commands discoverable as real buttons:
count datasets, find the BibTeX export, and search dengue records. The site-wide
Search page links to the same three reviewed commands. Only fixed fragment
identifiers open these shortcuts; raw questions do not become command links.

An explicit submission or quick action focuses the named answer region, so
keyboard visitors can read the result and tab to its source. Escape returns to
the question. **Ask another question** clears the prior answer and its source
links. Direct links do not steal focus. Commands and suggestions have larger
touch targets, visible focus, and room to wrap at phone widths.

No new provider or account integration. The existing read-only matching stays
in the browser. Regression tests cover 320 px, 393 px and 1366 px in Chromium:
keyboard handling, focus, source links, reset, Bangla answers, unsupported
commands, exact local-only links, and no requests during question handling.
This is not a complete screen-reader or WCAG conformance audit.

When either Ask Razu UI asset changes, refresh its `v=` value in
`ask-razu.html` to the first 12 characters of its SHA-256. The owner-citation
audit verifies these fingerprints so a stale asset cannot silently ship.
