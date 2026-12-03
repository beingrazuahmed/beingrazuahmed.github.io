# Phase 17.4: Public identity, private controls and API boundaries

**Scope:** Design acceptance and a tracked-source guard. This phase does not activate sign-in, an API, a model provider, a private store, or any paid service. Baseline: `d75970a3dcea91df2ede451d4929e77e87d507f5`. The site currently links to public researcher profiles; those links provide public identity evidence, not authentication or permission grants.

## Separate surfaces

| Surface | Access | Boundary |
| --- | --- | --- |
| Public GitHub Pages and browser-local Ask Razu | Anonymous, read-only | Publish only approved public records. No provider keys, owner tokens, private routes or records, background writes, camera/microphone access, or reliance on hiding URLs. Existing local answers remain available without sign-in. |
| Future public API for Ask Razu | Anonymous, read-only, optional | Separate origin and deployment with only a published, approved corpus. Cannot reach private storage or owner APIs. Validate input type and size, return safe error messages, and keep the current browser-local fallback. |
| Future owner Command Center and Data Hub management | Owner only at launch | Separate authenticated origin, private store and identity service. Server-side authorization on every operation and record. Default deny. Use phishing-resistant MFA where available and short-lived sessions. Treat publishing as a separate approved operation, not a side effect of saving a draft. |
| Future build and publishing services | Dedicated service identities | Separate read-only candidates from publish permission. Use narrowly scoped, short-lived credentials through an approved secret store. Do not persist credentials in Git checkout, copy secrets into generated files or expose them in CI output. Keep private storage credentials separate from the release identity. |

Potential future collaborators are not granted access by this plan. If approved later, use explicit roles with read-only or draft-only access; the owner reviews visibility changes and privileged actions. Verify ownership or assignment on the server rather than trusting a record ID or role from the browser. For a cookie-authenticated owner application, protect state-changing requests against CSRF and restrict cookies to their intended origin; do not use permissive cross-origin credentials. Keep public and private source indexes separate at ingestion, storage and retrieval; never use labels alone as the separation.

## Activation gates for optional services

- **Budget and abuse:** Start disabled with no approved spend. Require owner-approved request size, per-client and aggregate quotas, a concurrency cap, timeouts and a provider spend ceiling before enablement. Apply limits before upstream calls; when limited, return an appropriate retry response or the local fallback. Disable upstream requests if enforcement fails or the budget is exhausted.
- **Audit and recovery:** Record operation type, outcome and approved actor identifier without credentials, manuscript content, raw prompts, or unnecessary personal data. Verify revocation, key rotation, emergency disablement, and release rollback without disrupting the public static site.
- **Acceptance before enabling:** Demonstrate that an anonymous visitor cannot reach owner routes or private data; a restricted test account cannot modify other records or publish; budget and over-quota requests do not reach the upstream provider; public files and build output contain no injected secrets; Ask Razu works with the optional service disabled. Test with synthetic data and separate test credentials. Do not create accounts or deploy a new service without scoped approval.

## Guard now in GitHub checks

`python3 scripts/check-public-boundary.py` inspects tracked paths and common text formats, including HTML, JavaScript, JSON, workflow files and documentation. It flags reserved private paths, key containers, selected credential formats and hard-coded authorization values. It reports only path, rule, and line where available. Generic public configuration identifiers such as the existing analytics identifier are not confidential authorization credentials. The synthetic fixtures verify that a prohibited value is detected without printing it.

This is a targeted guard, not proof of absence. It does not inspect binary document contents, archives, image metadata, Git history, generated artifacts from a different checkout, or data access on an undeployed service. A read-only GitHub check reports failure on a finding; it does not modify branch protection or by itself block the existing Pages deployment. Treat a confirmed exposed credential as an incident: stop the release, revoke/rotate the credential at its provider, and verify cleanup before resuming.

References: [GitHub Pages publication](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) · [OWASP REST Security](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) · [OWASP Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
