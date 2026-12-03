# Phase 17.13: Security monitoring and incident response

Baseline: `a64d9ec4dc88fce04ada668ee1d37652879152ce`. This is a read-only GitHub Actions check on changes to the production branch, plus a manual run option. It does not create an interval schedule, scan other sites, publish fixes automatically, change repository rules, or contact people.

## What the check measures

1. The existing public-boundary guard checks tracked paths and selected secret-like patterns without echoing matched values. The dependency-origin register and public reporting contact are validated separately.
2. The advisory check recognizes literal direct npm and PyPI declarations in workflows; it does not execute those declarations. Only the **public ecosystem, package name and exact version** are sent to the [OSV batch API](https://google.github.io/osv.dev/post-v1-querybatch/). The GitHub artifact lists workflow locations and matching advisory identifiers. These identifiers do not establish an exploitable production condition or an incident.
3. A failed/unavailable or incomplete advisory response is not a clean scan. Existing matches are flagged for review, with no automatic package upgrades. The check is not a replacement for an approved lockfile/SBOM, transitive, runner/browser or full historical secret scan.

Initial observation, 3 December 2026: 10 recognized exact version pairs and 3 floating package names. Five exact version pairs matched advisory records: Pillow 11.3.0, Playwright 1.51.1, PostCSS 8.5.3 and 8.5.6, and Terser 5.39.0. These are build/test or image-processing dependencies, not evidence of a compromise or of a live site serving those packages. Prioritize publication-capable image processing and browser setup before broad upgrades. Test candidate tools, generated output parity and deployment in isolated review branches. Do not treat this baseline as an exception list; matches are refreshed on later runs.

## Response plan

- **Credible exposed secret or private file:** Stop promotion; preserve the relevant commit, run ID and time privately without copying the secret into reports. Ask the owner to revoke/rotate the affected credential through the provider. Remove the source of exposure and check generated copies and cache separately. A source deletion alone does not revoke credentials or remove old copies. Verify that the old credential is no longer valid through approved owner process, and confirm the corrected site before closing.
- **Suspicious production change:** Record exact source and production revisions and relevant deployment evidence. Escalate to the portfolio owner, freeze unrelated publishing, and verify an approved known-good revision before a guarded rollback. Check the deployed pages, reporting route and access logs or provider notices as appropriate. Do not share unverified accusations or sensitive details publicly.
- **Dependency advisory with no exposure evidence:** Confirm the exact package/version and workflow scope; distinguish build-only tools from browser code. Identify a fixed release from a primary advisory, test changes on a review branch, and check rendering, downloads and data parity before promotion. Track unresolved findings, without reproducing vulnerabilities.
- **After containment:** Record the timeline, impact, decision and recovery proof privately. Decide owner/provider and any user communication with authorization. The public [reporting page](../terms.html#security-reporting) remains the route for initial reports; do not create a public issue with confidential data.
