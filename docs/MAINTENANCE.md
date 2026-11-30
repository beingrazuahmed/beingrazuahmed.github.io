# Maintaining the portfolio from ChatGPT or Codex

The source of truth is `main` in
`beingrazuahmed/beingrazuahmed.github.io`. This is a static HTML, CSS, and
JavaScript site hosted by GitHub Pages. There is no npm build or dependency
installation required for the maintenance commands below.

## Starting a future task

Use a coding session with the GitHub connection available and say:

> Update beingrazuahmed/beingrazuahmed.github.io. Read AGENTS.md and
> docs/MAINTENANCE.md from the latest main, make the requested changes, validate,
> publish them, and verify GitHub Pages. The requested changes are: …

Repository instructions travel with a checkout. They do not install an app,
authorize an account, or guarantee that a different chat has the same tools.

## Connection diagnosis

1. Check the authenticated GitHub login and access to this exact repository.
2. Read the current branch head and a known repository file.
3. Inspect the actual error before changing connection settings.

| Symptom | Appropriate next step |
| --- | --- |
| File output stops in the middle | Read the complete structured tool result or use a complete Git checkout. Print only the relevant section. Do not replace the source from an excerpt. |
| Authenticated account cannot access this repository | Inspect the app's selected repository access and the actual authorization error. Reauthorization may require the account owner. |
| Shell network access fails but the GitHub app works | Use the connected app's supported repository operations. Shell networking and connected-app authorization are separate. |
| Branch moved while editing | Fetch the new head, preserve others' changes, reapply the intended patch, and validate. Never force the branch back. |
| Commit exists but the live page is old | Check the Pages run for that exact commit, then check changed asset version queries and the live page. |
| A new chat lacks GitHub tools | Enable the GitHub connection in a supported coding/Work session. Repository files cannot change that chat's available tools. |

The 24 September 2026 maintenance session successfully retrieved the complete
`v2-data.js` source and published repository updates using the connected GitHub
app. A clipped display of that file was not evidence of an authorization failure.

## Complete-file editing

With a local checkout, inspect its status before fetching:

```bash
git status --short
git fetch origin main
```

If the checkout is clean and can advance without losing work, use
`git merge --ff-only origin/main`. Otherwise use an isolated worktree based on
the latest remote head. Do not discard another task's changes.

Read small, relevant sections instead of printing an entire bundle:

```bash
node scripts/portfolio.mjs people
node scripts/portfolio.mjs person abdur-rakib
rg -n 'abdur-rakib|cardPortraitPosition' v2-data.js
```

The person command reads the full source from disk and returns one complete
record. An unknown ID fails explicitly; it never guesses a person or overwrites
anything. With connector-only access, retain the complete structured file
content programmatically and select the needed excerpt for review. If a complete
response is unavailable, use another supported complete-file route before editing.

## Validate and publish

```bash
node scripts/portfolio.mjs check
git diff --check
git diff --stat
```

The check validates root JavaScript files, the four data files in browser load
order, inline JSON-LD, local HTML script/stylesheet/image references, unique
Network IDs, profile data shapes, local portraits and full-profile routes. It
does not test external websites, CSS rendering, interactive behavior, or factual
claims. Check the affected page in the browser for those concerns.

When a front-end asset changes, update its version query in every HTML consumer.
Keep unrelated content, original evidence, publication status, and current versus
historical roles intact.

For a supported GitHub connector, use one tree and commit containing only the
intended changed paths. Base it on the latest remote tree and commit. Update
`main` with a non-forced reference update. Keep large payloads programmatic;
avoid printing the entire source into chat. If a write is denied, report the
specific rejection and use an allowed route; do not bypass the access control.

After publishing, confirm the Pages workflow's head SHA matches the new commit
and its conclusion is `success`. Then verify the live affected page. A successful
commit alone is not a successful deployment.

## Production quality checks

Inspect the production-quality workflow artifacts for the exact revision being reviewed. The browser report includes page errors, responsive overflow, missing rendered targets, accessibility findings and functional smoke tests. Screenshots and functional checks cover six representative CSS viewport sizes (390, 768, 1024, 1280, 1366 and 1440 pixels wide). Lighthouse reports are laboratory measurements; compare equivalent environments and do not treat scores as field Core Web Vitals or certification of WCAG compliance. The browser job intentionally blocks third-party requests, so it does not test third-party widgets or cross-origin reliability. The separate external reachability audit is advisory.

## Relevant official documentation

- [Project instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
- [Work execution, connected apps, and permissions](https://learn.chatgpt.com/docs/enterprise/chatgpt-work-overview)

## Phase 11.1 performance and accessibility follow-up

The 30 November 2026 lab audit found remaining contrast defects in the BazarBondhu AI overview and substantial unused CSS/JS in the three benchmark routes. The follow-up darkens the affected text, loads below-fold feature styles without blocking initial rendering (with a noscript fallback), lowers the priority of noncritical feature scripts and analytics, removes the duplicate homepage clock, and provides a dashboard fallback. Core styles and data scripts keep their order. All academic records and original evidence are preserved. Lighthouse now reports change relative to both Phase 10 and a conservative Phase 11 reference (the lower score of the two successful audits on 30 November); a drop of more than five points from either reference fails the regression check. The 90-point target is reported separately, not treated as achieved. Browser CI now fails on accessibility rule or rendered-link findings as well as functional errors. These are laboratory checks; a successful workflow does not establish real-user Core Web Vitals or full accessibility compliance.

## Phase 11.2 stabilization

The Phase 11.1 audit (run 46374813401) measured homepage 55/90, publications 62/93, and dashboard 73/92 (mobile/desktop). All 20 interaction tests and 150 route visits completed without functional errors or rendered broken links, but the strict contrast gate still failed on two BazarBondhu AI viewports. Phase 11.2 extends the light-panel text contrast correction to the remaining meter legend, category rows, footer and other secondary copy. It also uses the existing system-font stack on mobile benchmark routes while preserving Inter on desktop, makes additional below-fold homepage styles non-blocking, and prioritizes core rendering scripts. Lighthouse logs include per-asset opportunity details to guide subsequent bundle optimization. No accessibility checks or regression thresholds were relaxed. Verify the new run before claiming the gate is clear or the 90+ mobile target is reached.

## Phase 11.3 — Cross-device responsive validation

The production browser matrix now covers desktop (1440×900), laptop (1366×768), compact notebook (1280×720), tablet landscape (1024×768), tablet portrait (768×1024), and mobile (390×844). Each viewport runs all discovered routes, core screenshots, automated accessibility checks, rendered-link validation and interaction tests including responsive primary navigation. Tablets and mobile use Chromium touch emulation; all browser contexts use device scale factor 1 and reduced motion. Horizontal overflow is reported by viewport. Lighthouse retains the original desktop/mobile profiles and adds four explicit screen profiles for the three benchmark routes; it verifies that the requested emulation was applied. New profiles establish initial baselines and report the 90 target without inventing historical scores or applying invalid comparisons. Existing performance regression thresholds and strict browser quality gates remain unchanged. These are representative Chromium emulations, not tests on physical devices or Safari/Firefox; compare lab scores only under matching profiles.

## Phase 11.4 — Route-specific asset delivery (staged)

The previous Lighthouse diagnostics identified large shared bundles and knowledge-library assets on the homepage. The homepage renderer does not use MRA_KNOWLEDGE or MRA_PROJECT_LEARNING; those features remain available on the resources, projects and learning-library routes. Remove the two unused homepage scripts and learning-library stylesheet, and use the same core CSS URL on the three benchmark pages for cross-page cache reuse. Add a regression test verifying the homepage does not load the learning assets while the resources page still renders its notes. Pull requests now run the production quality workflow in a separate concurrency group, without interrupting the main-branch audit. The larger shared bundles remain a separate optimization candidate; compare actual Lighthouse scores before merging or claiming performance improvement.

## Phase 11.5 — Contained sidebar and route-bundle experiment (staged)

Phase 11.4 run 46376771662 passed 72/72 interactions and 450 route visits, but still failed the compact-notebook sidebar contrast check and three smartphone performance regressions. Color alone was insufficient. The sidebar now has a contained scroll surface on non-phone layouts with non-shrinking children; a browser interaction verifies the footer is reachable and inside that surface. The separate optimization experiment uses pinned esbuild to generate three route-specialized renderer bundles and minified CSS in a disposable CI checkout. Original sources remain authoritative; benchmark HTML is rewritten only in that checkout. The experiment runs the same six-device browser and Lighthouse checks and uploads a generated-asset manifest. No production deployment, original-source audit or quality thresholds are changed. Compare both runs before deciding whether to adopt the generated assets.

## Phase 11.6 — Paired performance validation (isolated)

Use the manually triggered paired performance workflow once the existing source and specialized bundle audits complete. It compares the same committed source and generated candidate on the same runner, with three alternating-order pairs per benchmark route and profile (mobile and both tablet orientations). The report retains every individual score, median scores, paired changes, median LCP/FCP/TBT/CLS/Speed Index/byte weight, and the 90-point target. A median paired score drop greater than five points fails the experiment; a passing result does not replace the standard six-device regression or accessibility gates. No generated assets are deployed. This branch is staged separately to avoid cancelling Phase 11.5. The manual workflow must become available on the default branch before it can be dispatched through the standard Actions interface.

### Phase 11.6 execution

The Phase 11.5 generated build passed 78/78 interactions, 450 route visits, zero overflow, zero rendered-link failures and zero automated accessibility findings (run 46378486514, browser job 141711733133). Its core CSS reported a warning because the ID selector starts with a digit. Correct it to an exact ID attribute selector in the isolated benchmark branch and fail generation on CSS warnings. The branch-specific push trigger runs the paired benchmark without modifying main or cancelling the existing draft PR audits. This stylesheet correction is staged, not live; synchronize CSS cache versions across consumers before a production release. Benchmark results remain lab-only and the original release thresholds are unchanged.

## Phase 11.8 — Deeper renderer pruning experiment

Phase 11.6 mobile paired medians were 55→55 (home), 55→65 (publications), and 57→58 (dashboard), with no paired regression and approximately 97 KB less median measured payload per route. Tablet results were still pending when this isolated experiment was prepared. The renderer remains about 350 KB after esbuild because many declarations are nested inside an IIFE. Test pinned Terser compression with safe defaults, three passes, no name mangling at this stage, followed by the existing esbuild minifier. Compare against the esbuild-only candidate on the same runner rather than changing the original baseline; require a smaller renderer for each route, the full six-device browser audit, and three paired repetitions on each mobile/tablet route. Keep all generated assets disposable and retain all release gates. This branch is not a production release; it neither modifies main nor cancels Phase 11.6.
