# Phase 18.23: limited public Ask Razu release

**Public core v1** publishes only browser-based, read-only portfolio lookup:
curated answers, supported English/Bangla/Banglish phrases, local citation
links, and three fixed read-only commands. It explicitly does not enable an
LLM, new external retrieval, full-text ingestion, private data, visitor query
storage, background synchronization or billing.

Before the answer form is displayed, the page verifies the expected active
browser capabilities, their no-network/no-persistence scope, and required
local modules. Missing assets leave the static browse links available; the
page does not present an interactive form that cannot answer. This is a
startup guard and a regression check, not a browser security boundary. CSP
and the source-policy checks remain separate protections.

The release manifest records the limited scope and the last known good commit.
The browser canary checks the actual Ask Razu entry point at phone and desktop
widths with example queries. It verifies no requests or storage changes during
answers and disables one startup asset at a time to exercise degraded modes.

If release checks fail after publishing, use a normal reviewed revert of the
release changes and verify the served HTML and asset fingerprints. Do not
reset the branch or enable a provider as a fallback. The supported fallback
remains local links, with a hard $0 budget.
