# Phase 17.14: Portfolio security regression and dependency review

Baseline: `65d93ed9084db3079896609a1afdebec99bcaf79`. This is a scoped acceptance checkpoint, not a penetration test or security certification. It does not enable an LLM, ingest material, change visitor-facing page content, permissions, analytics settings, or add a polling schedule.

## Retained checks

- Source validation, exact optimized assets and critical CSS parity; scoped CSP and analytics source checks; public credential-pattern guard using defensive synthetic fixtures; approved dependency origins; research provenance and exact file hashes.
- Ask Razu metadata-only source policy and denied nonpublic/full-text/training uses; current reporting links, contact expiry and local serving; workflow advisory inventory and invalid-response fixtures.
- Chromium, Firefox and WebKit exercise the CSP routes at narrow and desktop widths with Playwright 1.56.1. The Chromium job additionally exercises question privacy, no browser storage of typed questions, visitor display preference export/reset, opt-in analytics and revocation, copyright notice readability, research credit links and downloads. External test requests are intercepted or blocked; no email or visitor analytics is sent by the browser checks.

## Dependency changes and deferred work

- Six scoped Phase 17 browser workflows now use **Playwright 1.56.1** instead of 1.51.1. See the [upstream advisory](https://github.com/advisories/GHSA-7mvr-c777-76hp). The combined matrix tests the replacement before promotion. Older independent experiment workflows are not migrated in this change.
- **Pillow 13.0.0:** a scratch copy of the image optimizer produced byte-identical portrait and workflow WebP derivatives, with the same dimensions. Only the scratch checkout was written. The existing image workflow can push generated files to production and also rewrites app references, so its pin and trigger remain unchanged until a separate guarded release audit.
- **PostCSS 8.5.34** round-tripped the two canonical stylesheets byte-for-byte, and **Terser 5.51.4** minified and parsed the canonical renderer in an isolated check. Those are smoke checks, not full compatible-release evidence. Keep the older generation pins until a complete regenerated candidate is tested across routes and failure modes.
- OSV did not return matches for the four screened replacement versions at the prior check. That is not an assurance about transitive dependencies, binaries, or future advisories. Retain the Phase 17.13 monitoring results rather than marking all remaining pins resolved.

The visible public site is unchanged by this checkpoint. The broader production audit found a missing social-preview title on the terms page; the title and related share metadata are now present, and this matrix runs the same integrity check to catch recurrence. Outstanding work includes the permissions pilot from Phase 17.1 on its review branch, remaining build-tool upgrades, site-wide security header limitations on the current host, and per-asset rights items that need evidence. Phase 18.1 can start with an audit of the existing browser-local assistant and a public baseline; the next phase does not authorize connecting an LLM, private sources, or services.
