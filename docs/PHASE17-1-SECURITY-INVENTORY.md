# Phase 17.1: Repository permissions and trust boundary audit

Status: initial read-only inventory, not a completed vulnerability audit. Baseline: `25a7e2be9a6f91ceeee811f9ec68508f3e7366ea`, before adding the audit workflow.

## Trust boundaries

1. **Owner and collaborators → GitHub:** repository identity and approval determine who can alter tracked public material and workflows. Repository administration and branch rules are separate from public source evidence.
2. **GitHub Actions → repository → GitHub Pages:** distinguish checks that only report, jobs that stage a candidate, and jobs that can update the production branch. A workflow's declared write permission is a capability, not a finding of unauthorized access.
3. **Published portfolio → browser and Ask Razu:** assets committed to the published site are public. The checked Ask Razu path retrieves records from the browser-local public data model; no model API call was observed in that inspected path. Future automated ingestion must have a separately verified public allowlist and must not consult private manuscripts, reviews, credentials or owner-only records.
4. **Browser → vendors:** public HTML references externally hosted fonts, icons and Cloudflare Web Analytics. The current privacy page discloses that analytics. Verify actual requests and ownership during the privacy work; do not expand collection during this audit.
5. **Future Data Hub and Command Center:** keep privileged storage and actions server-side, isolated from public hosting. Validate publishing and retrieval boundaries before bringing private data into those systems.

## Initial evidence

- 54 tracked workflow definitions, 82 jobs; 20 showed an effective declared write scope.
- Eight jobs contained a direct push to the production branch, confirmed by reading the checked source. All eight trigger on specified main-branch changes and support manual dispatch. Verify repository protection settings and job requirements before choosing a change.
- No `pull_request_target` workflow and no write job paired with the selected review-trigger types were found by this static inventory. This does not rule out other risks, inherited organization rules, or indirect steps.
- 216 referenced action instances were not pinned to full commit SHAs at this baseline. Prioritize narrowing exposure in publish-capable jobs rather than mass-changing dependencies.

## Verification and next decision

Re-run `python3 scripts/phase17-1-security-inventory.py --self-test` and the inventory from a trusted checkout with PyYAML installed. The branch CI is read-only and uploads aggregate counts only. A push statement is a triage signal, not evidence of abuse or proof of branch access.

Next: confirm the protected-branch and deployment settings, then review whether direct production-writing jobs can generate branch-only output without disrupting publishing. Pick one candidate workflow for a guarded pilot. Separately check content classification and permitted integrations before advancing. No GitHub settings, production files, access grants or tracking were changed in this step.

References: [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use) and [GitHub token permissions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/automatic-token-authentication).

## First write-path pilot: annual report

The annual report is a useful first pilot because report generation and publication were combined. On this audit branch, the workflow runs with read-only contents permissions, does not persist checkout credentials, and has no commit or push step. It generates and validates the same public report, packages only the four allowed report files, records the source revision, and emits checksums and previews for review. A candidate artifact does not update the dated public report.

Acceptance: reproduce the initial inventory, confirm that this workflow drops from the declared write and direct-production-push sets, obtain a successful build and checksum check, and visually review the resulting report before electing to adopt the pilot. Keep the main-branch rules and all other publishing jobs unchanged during evaluation.

The first pilot run stopped at a pre-existing date safeguard: the November 30 report cannot be rebuilt against current data. The revised pilot rebuilds that dated edition in a temporary directory using its immutable original source commit `8c80c4a3dbdf8fe559cf728bd8a6eb97489c5c40`. It checks full structured-data equality against the published November report, records the source and workflow commits separately, and leaves tracked files untouched. A current edition would require a new reporting date and an independently reviewed release.

## December edition and two-edition replay

The pilot now reproduces both dated editions from immutable inputs. The November generator, source data and public report are taken from the November release. December's public input snapshot is `25a7e2be9a6f91ceeee811f9ec68508f3e7366ea`, while its generator and published structured data are taken from `3b3a4f4d297899923baa22a4b297d062e11a6060`. The replay compares each candidate's complete structured data with its corresponding publication, produces separately named previews and checksum lists, and makes no public release. PDF and Word bytes can differ between builds because of tool versions and document metadata; the checksum lists verify each generated artifact, not byte-for-byte reproducibility across machines.
