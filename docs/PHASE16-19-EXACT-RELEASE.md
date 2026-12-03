# Phase 16.19: Exact-revision release verification

Start from the accepted Phase 16.18 revision. Correct the long dengue-chart labels found in visual review, provide a research-case-study link into the figure and a clear link onward to the separate theoretical density example, and replace draft labels. Keep published values, CSV, model and general renderer unchanged.

Re-run the integrated 12-profile acceptance matrix and verify the new visitor path and label geometry at the exact candidate SHA. Generate a SHA-256 manifest before promotion. Promote only after the complete candidate matrix passes and the production branch can advance without discarding any commits. Confirm the GitHub Pages deployment and compare the public URLs byte-for-byte against the accepted checkout. Then record the release and only then move to Phase 17.1. No change to deployment configuration is needed.

## Closure retest

The original candidate shipped, but its WebKit desktop-keyboard job was
cancelled. The other 11 browser profiles passed in the original
[acceptance run](https://github.com/beingrazuahmed/beingrazuahmed.github.io/actions/runs/47026314705).
Retest the current main snapshot (`72bc8edc4c50daca7a2279ba4621d7763316985f`) rather than
reverting newer portfolio content. The closure branch may change only
this record, its read-only verification workflow, and the accessibility test harness. The workflow uses
the repo's reviewed newer Playwright pin and retains all 12 original profiles.
The production file comparison is a separate read-only check. Browser
emulation remains distinct from physical-display certification.

The first current-revision retest exposed an outdated test step: it tried
to insert the accessibility checker as an inline page script, which the
scientific pages now correctly block. Load the checker as browser test
instrumentation before navigation. Keep the site's content security policy,
public files, accessibility rules and failure thresholds unchanged.
