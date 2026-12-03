# Phase 20.8: Final Phase 20 acceptance

The release verifies the seven Phase 20 checkpoints together:
technical discovery and accessibility, DOI/ORCID reconciliation,
scholarly metadata, the evidence graph, crawler integrity, public
research discovery, and dated source/freshness observations.

- Seventeen generated pages and exports were deleted and rebuilt in
  a clean copy, then compared byte-for-byte to the release.
- Catalogue, evidence graph, Finder and source checks now begin with
  a visible keyboard skip link once focused. It moves focus to main,
  including without JavaScript.
- The browser suite repeats the per-phase navigation, download,
  no-JavaScript, language, and rendered-metadata checks. This audit
  does not certify every browser, screen reader, or physical device.
- The five approved metadata references and the source policy did
  not change. No scheduler, provider, model, or billing was enabled.
  No new external source review was made in this acceptance step.

The shared legacy desktop menu can still capture the first Tab on the
five routes documented in 20.1. The skip link remains reachable on
those routes; changing the shared optimized renderer is separate
from the native bypass fix on the four static research entry points.
The acceptance suite also does not establish ranking or index coverage.

[Machine-readable verification results](../quality-artifacts/phase20-8-acceptance.json)
can be regenerated with `node scripts/phase20-8-acceptance.cjs --write`
and checked with the same command plus `--check` instead.
