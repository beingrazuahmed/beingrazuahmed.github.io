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

## Phase 11.7 — Verified accessibility maintenance release

The identical BazarBondhu sidebar correction passed the six-device standard and experimental browser jobs (141711729650 and 141711733133), each with 450 route visits, 78/78 interactions and zero accessibility, link, overflow, error or advisory findings. Promote only that tested demo HTML change and its sidebar containment test to main; keep route-payload changes, generated bundles and repeated performance experiments outside this release. The new main audit will rerun all six profiles on the exact production revision (72 planned interactions, since the separate learning-asset experiment test is not included). No performance gate is relaxed and no new Lighthouse score is claimed. Production deployment and the release-specific audit must be independently verified.

## Phase 11.9 — Controlled optimized release candidate

Phase 11.8 run 46379999744 passed all four jobs: 450 route visits, 78/78 interactions, zero accessibility or overflow findings, and all nine paired median performance regressions within the existing tolerance. The route renderers were 80,429 / 64,158 / 56,482 bytes for home / publications / dashboard, compared with the 391,107-byte original. Prepare an isolated candidate from current main, preserve canonical source files, correct the invalid CSS ID selector, regenerate the three specialized bundles with pinned tools, synchronize the canonical stylesheet URL on HTML consumers, and record source/output hashes. The production source validation checks generated-asset freshness when a manifest exists. The candidate workflow runs the unchanged browser and 18 Lighthouse gates. It packages exact generated assets even if a gate fails; only on success may the stage job commit the tested files to the dedicated candidate branch (never main). The release still requires review and a non-forced production merge. The 90 target remains unmet in the mobile/tablet experiments. Regenerate assets whenever listed canonical sources change; do not manually edit generated files.

## Phase 11.10 — Production validator compatibility correction

Production release 34eb1ffe passed deployment, 450 route visits, 78/78 interactions and all Lighthouse regression gates (run 46385280647), but the owner/citations workflow 46385280678 failed because two assertions still required the literal legacy v2-app.js URL on publications.html. The deployed optimized publication renderer retains the official GitHub SVG asset path and canonical code links; its HTML uses the manifest-backed content hash. The corrected validator checks the actual renderer, rejects duplicate renderers, validates the exact manifest URL and hash, and checks the icon in the active publication bundle. The production browser suite additionally verifies both published repository links, decorative icon accessibility and successful SVG decoding at all six viewports. The owner workflow now monitors generated JS and the manifest and verifies source freshness before testing. No generated asset, publication record or release threshold was changed. Production scores at 34eb1ffe (home/publications/dashboard): desktop 92/94/94, laptop 93/95/93, notebook 93/94/93, landscape tablet 57/56/58, portrait tablet 58/38/53, mobile 57/61/61. Track tablet/mobile 90+ as ongoing performance debt. Confirm the corrected workflows before closure.

## Phase 11.11 — Mobile and tablet performance experiment

Production Lighthouse run 46385280647 identified 465 KB of blocking optimized CSS, 377–430 KiB unused during initial render, and about 1.9–2.6 s potential blocking-resource savings. Publications portrait tablet CLS was 0.544, with LCP 6.75 s. Test a coverage-derived initial stylesheet on the three benchmark routes, unioning six touch viewport profiles and preserving global at-rules. Both original full CSS assets remain available and activate together as soon as loaded; no timeout or artificial suppression, with noscript full-style fallback. Desktop keeps the original blocking CSS path; system-font policy extends to 1080px to align with responsive navigation. Capture layout-shift source rectangles and critical CSS hashes and sizes. The isolated candidate must pass the full browser/accessibility audit, existing 18 Lighthouse gates and 54 paired measurements versus current production. These are lab emulations. Do not promote until the actual size reduction and performance improvement are measured; 90+ is a target, not a guarantee. Main and its content-hashed assets remain unchanged.

## Phase 11.12 — Controlled mobile/tablet CSS release

Phase 11.11 run 46388197316 completed successfully (five jobs). All five generated identical critical CSS hashes. Browser audit: 450 route visits, 84/84 interactions, zero errors/overflow/accessibility/link findings. All 18 Lighthouse regression gates passed; all nine paired medians improved. Standard candidate scores (home/publications/dashboard): desktop 90/94/92, laptop 93/94/93, notebook 94/93/93, landscape tablet 61/64/66, portrait tablet 62/63/67, mobile 83/86/70. Paired mobile medians were 71/71/69; landscape tablet 62/66/67; portrait tablet 53/62/65. These are lab measurements, not field results. Promote exact tested HTML and CSS from browser artifact 15362355511, verify its audit provenance and all three file hashes, and verify canonical optimized assets and citation integration before materializing on the release branch only. The critical CSS manifest records its two full CSS source hashes and three output hashes. If full CSS changes, regenerate and retest the critical assets before publishing. Do not edit generated CSS manually. Final production merge and post-deployment audit remain separate; 90+ on smaller devices remains a target.

## Phase 11.13 — First-render and LCP stabilization candidate

The production audit on commit 95f276d found 6.9–7.7 s mobile/tablet LCP, with 93–94% render delay. The LCP candidates were the hydrated hero H1 on Publications/Dashboard, the homepage live clock, and the portrait. The three benchmark pages initially contained a smaller generic fallback, then replaced the main element with the larger hydrated hero after all deferred data scripts. The candidate makes the initial HTML hero visually match the hydrated hero, includes the already-preloaded high-priority portrait, and reserves the homepage impact-row height so early content is useful before hydration and should remain the largest paint. The live Dhaka clock changes to minute precision (rather than every second) to avoid repeated text mutation and reduce unnecessary main-thread work. The publications/dashboard research-intelligence data script moves after the page renderer but remains before its UI consumer. A dedicated no-JavaScript test checks all three first-render fallbacks at six device profiles. Lighthouse summaries now include the LCP element and phase breakdown. Do not promote until the 18-route Lighthouse audit and browser/no-JS tests pass and paired mobile/tablet comparisons show no regressions. This is a lab candidate, not a promise of 90+ scores.

## Phase 11.13 — LCP root-cause correction (candidate iteration 2)

The first static-fallback candidate passed browser/no-JS tests but did not improve repeated mobile/tablet performance. Lighthouse still reported 6.6–7.3 s render delay. The candidate report exposed two causes: (1) `render()` replaced the entire `#page-content`, removing the initially painted hero and inserting a new H1/portrait after deferred data scripts; (2) the homepage portrait/aura used long-running 6.2–7.5 s decorative animations on touch-sized viewports. The next candidate preserves the initial hero/H1/portrait DOM nodes for home, publications and dashboard, replacing only content below the hero; it hydrates the homepage metric row in place. A small head-level rule disables nonessential hero/portrait animations up to 1080px and for reduced-motion users, while leaving desktop animation intact. A 18-case Playwright identity test asserts that the exact initially painted hero and H1 remain connected through hydration, that the portrait is preserved, and that the mobile/tablet portrait animation is disabled. Do not promote unless repeated paired LCP and Lighthouse scores improve and all browser/accessibility/no-JS checks pass.


## Phase 11.13 — first-render pipeline correction (candidate iteration 3)

The 30 November candidate run exposed a route-renderer specialization defect: the build script replaced dynamic page-map calls but left the full route map reachable, producing 349 KB publications/dashboard builds. The builder now removes the dynamic route map, specializes every route-render call and enforces a 140 KB output ceiling. The annual academic report UI now waits for the `mra:page-rendered` event (or the already-published page-ready flag), preventing the dashboard renderer from deleting the report section. The mobile CSS loader now activates only the mobile stylesheet pair on touch-sized viewports and only the desktop pair on larger screens, eliminating duplicate full stylesheet requests. The critical-CSS extractor now derives rules from both full production stylesheets rather than from the previous critical stylesheet, then compares computed styles, geometry and pseudo-elements against the full stylesheet before accepting the compact output. Keep all performance gates strict; do not promote on functional success alone.

### Phase 11.13 — 1 December candidate reconciliation

The 30 November candidate passed 84 browser checks, 18 no-JavaScript fallback checks, 18 first-render identity checks and paired smartphone performance. The tablet dashboard and historical Lighthouse regression gates failed. The 1 December candidate incorporates the current production academic-network redesign, ResearchGate score 15.7, and white-background optimized survey derivative. Tablet and desktop publication/dashboard styles are requested immediately, while smartphone critical delivery is retained. Dashboard hydration no longer waits an extra animation frame once full styles are available. The network interaction checks explicitly open the secondary explorer and matrix. Paired audits compare against the exact current production commit `9e5dbfedcbb35b8aeb9ace7e0abc8bf41e5d0cac`; historical Lighthouse reference thresholds remain unchanged. No production promotion until all gates pass.

### Phase 11.13 — follow-up repair (1 December)

Run 46568318237 passed both paired tablet profiles and the 18-profile Lighthouse non-regression gate. It failed smartphone paired homepage (-8) and dashboard (-6) checks and Network contrast/interaction checks. This revision makes smartphone full CSS non-render-blocking during transfer, preserves first-painted content, generates accurate homepage metrics at build time to eliminate guessed layout placeholders, fixes profile foreground/background contrast in both themes, and derives the interaction test count from the authoritative 16-profile data. No regression thresholds or accessibility gates are relaxed. The 90-point performance target remains unmet on several lab profiles.

### Phase 11.13 — layout stability correction (1 December)

Run 46569713769 passed the full browser gate (84 interactions, zero accessibility findings), both 18-case first-render suites, paired mobile and paired portrait-tablet checks. It failed landscape-tablet publications (paired median -6) and desktop publications/dashboard Lighthouse checks; desktop CLS was 0.679/0.653 respectively. The next candidate prevents premature footer paint before real content, reserves initial header geometry, keeps publication fallback content in noscript, makes the desktop stylesheet pair parser-discoverable, and uses nonblocking tablet stylesheet delivery with a synchronized application of both stylesheets. Added footer-order checks and layout-shift diagnostics. Existing score gates are unchanged; improvement must be verified by CI.

### Phase 11.13 — homepage first-paint architecture (1 December)

Run 46570672994 passed 84 interactions, zero accessibility violations, both first-render suites, all 18 Lighthouse regression profiles and both paired tablet profiles. Only the paired smartphone homepage failed (median paired score change -18; LCP +1.96 s; FCP +1.71 s). This correction generates static navigation from the canonical template, preserves it during hydration, inlines the exact hashed homepage critical CSS after full/critical parity verification, moves portrait preloading earlier, removes explicit high priority from deferred data, and applies the validated compact-route stylesheet handoff to the homepage. Publication and dashboard behavior is otherwise retained. Existing regression gates are unchanged; 90+ targets remain outstanding where measured below target.

### Phase 11.13 — portable homepage workload (1 December)

Run 46571532558 passed browser, accessibility, first-render, Lighthouse, smartphone and portrait tablet gates. Only landscape-tablet homepage regressed (median paired -6; LCP improved by 524 ms, CLS 0, FCP +1.48 s). The Lighthouse diagnostic attributed 6.64 s of the tablet LCP to render delay, not image transfer. The homepage now generates a route-specific compact data payload: full non-profile records are retained, while profile properties are projected to those needed by the homepage and collaboration model. The build requires exact canonical home markup and collaboration-model parity before shipping the projection, hashes all canonical inputs, and checks its size reduction. Initial appearance is resolved before paint, mobile/tablet constellation uses a static frame, and costly compositing filters are removed from the portable homepage only. Full collaborator records remain unchanged on dedicated pages. CI regression thresholds are unchanged.

### Phase 11.13 — verified release and production handoff (1 December 2026)

Run 46572689481 passed all five verification suites and the final staging job. Candidate `8cc4d9a13aa6c250fd53e84812f9a84311ea34b6`, generated release `ca789331c8a9707c894e66bb7a4d208443c59d0e`, previous production `9e5dbfedcbb35b8aeb9ace7e0abc8bf41e5d0cac`. The three renderer hashes and all critical stylesheet hashes matched across every verification job and staging. Browser audit: 84/84 interactions; zero accessibility rule findings; 18/18 no-JS checks and 18/18 identity checks. All 18 Lighthouse non-regression profiles and all nine paired comparisons passed the unchanged gates. Lighthouse performance (home/publications/dashboard): desktop 94/95/95, laptop 94/96/95, notebook 94/95/95, smartphone 67/69/84, portrait tablet 68/69/69, landscape tablet 70/69/83. Nine paired LCP medians improved by 0.15–1.28 s. Smartphone paired score changes -3/-2/-3 remain within the original five-point non-regression threshold; this is not an across-the-board score increase. All nine desktop/notebook target scores reach 90; none of the nine portable-device single-run scores reach 90. Homepage Lighthouse accessibility is 98, publications/dashboard 100. The mobile and tablet performance target is deferred to a separate Phase 11.14 optimization candidate, not represented as achieved. Lab data only.

Promote the exact staged runtime tree to main with only release provenance/documentation changes. Preserve the pre-release commit as rollback reference. Production-quality CI and GitHub Pages deployment must be checked independently before declaring the production handoff verified. The new data bundle is derived from canonical sources, so future content edits must regenerate and validate the renderer/data bundle and critical styles before publication; never manually patch generated files or stale hash manifests.

## Phase 11.14 — Advanced portable performance candidate

Phase 11.13 production and final citation validation passed (production runtime 7222975, test-only closure 7d29d44). The 90+ target is still unmet across smartphone and tablet routes. Freeze 7d29d44830867bbf26cc2b8ffd654c8e86d5c584 as the paired baseline. Iteration 1 reuses one compact data bundle across Home, Publications and Dashboard; all three canonical render outputs and research records, counts, citations, timeline, collaboration, service and annual-report models must be identical to the full data. Detailed profile pages retain original data. All three routes receive static canonical navigation and content-hashed inline critical CSS, verified against full styles at three portable widths. Portable compact-route initial appearance and lightweight header paint are applied before hydration. Keep previous regression thresholds; add citation and integrity checks to the candidate browser job. Stage only on the new branch; review paired metrics and remaining 90+ targets before promotion. No measured improvement claims until CI reports results.

### Phase 11.14 iteration 2 — benchmark data and scoped styles

Run 46575899928 passed all five suites and staging (staged 5d56a5d). Paired smartphone Publications/Dashboard rose to 88/88 (+3/+3); homepage 68 (-2), landscape tablet 63/68/73, portrait tablet 67/69/70. All nine paired candidate CLS medians were zero. Single-run mobile dashboard reached 90, but no portable paired median reached 90. Full CSS still accounted for 465 KB, while shared data added about 7 KB to homepage relative to production. Iteration 2 removes unused dedicated-route top-level data while preserving the complete identity/footer/profile IDs and all nested data, and retains three-render/seven-model parity gates. Generates a separate shared benchmark stylesheet pair by removing only selectors with an explicit foreign leading body[data-page=...] qualifier; original styles remain authoritative and used on other routes. All ambiguous/global rules remain. Full DOM computed-style and geometry equivalence across six viewports and both themes is a new mandatory browser check; critical CSS continues to be compared against canonical full styles. Existing gates and production baseline unchanged. No release before the actual verification results.

### Iteration 2 verification repair

Run 46577296470 passed all 18 Lighthouse regression profiles, all three paired portable suites, 84 browser interactions and both 18-case first-render suites. Only the newly added benchmark CSS parity check failed: changing link media and immediately sampling produced an unstyled candidate snapshot (default body margin and Times New Roman), while the canonical inline style was applied. The repaired test explicitly verifies the live page cascade, then compares candidate/canonical text in identical inline stylesheet positions with paint/font settlement and a styled-body sentinel for both variants. No parity assertion or regression threshold is removed. Build-generated data was 225,273 bytes versus 375,038 canonical input bytes; benchmark full CSS 445,505 versus 465,071 bytes. Production remains unchanged.

### Iteration 3 — static scholarly directory

Run 46578121599 passed full browser verification (84 interactions, 36 first-render and 36 CSS parity checks), all 18 Lighthouse regression profiles, and landscape tablets. Paired Publications failed smartphone (-12) and portrait tablet (-11), with LCP medians worsening by 1.50 s and 1.05 s despite a 166 KB transfer reduction. Home improved on all paired portable profiles and Dashboard improved on mobile and landscape. Rather than changing the five-point tolerance, pre-render the complete canonical publication directory and citation export markup in HTML, preserve the exact existing DOM during hydration, and extend the critical cascade to the real initial publication content. Require generated-markup hash integrity, unchanged canonical render/model parity, no-JavaScript published records and DOI access, and first publication card/directory identity after hydration. Existing full CSS parity and all regression gates remain in force. This is a candidate experiment, not a verified speedup.

### Iteration 3 first-paint animation correction

Run 46579172812 stopped before any performance tests because the critical/full publication geometry snapshots differed by 4.5 px in vertical position (930.5 versus 935 px, same 366 px width and 5536.5 px height). The canonical .publication-status-group entrance animation explicitly starts at translateY(5px) and opacity 0, and runs for 200 ms. Static publication content should be immediately visible and must not restart that entrance effect at stylesheet handoff. The builder now emits an idempotent, scoped animation:none override for pre-rendered publication groups only; full and critical geometry and computed-style equality remain strict. The first-render stability audit asserts that the static publication group animation is disabled. The production baseline and all performance/visual thresholds are unchanged.

### Iteration 3 staging correction

Run 46579942711 passed all five verification suites; only stage failed during git diff --check because the canonical publication template emitted 86 whitespace-only lines. Paired score changes (Home/Publications/Dashboard): smartphone +3/+2/+6, portrait +2/+6/+3, landscape -2/+18/+9. Mobile Dashboard repeated median reached 90; all nine portable median CLS values were zero. Normalize whitespace-only template lines before hashing the generated publication main content; require no trailing whitespace in the asset checker and check every generated file for whitespace errors before expensive audits. No performance, content, geometry or accessibility gate removed. The verified production baseline remains unchanged.

### Phase 11.14 verified incremental release and Phase 11.15 entry criteria

Run 46581432952: all five verification jobs and staging succeeded. Tested commit b3571049b46b1d859866e1233f603c6dbfa2d413; staged runtime 50332b4c2fba89155ab5fcbdf368ad0e71be08bc. Every verification and staging job reported identical hashes for the three optimized renderer bundles, compact data, two scoped benchmark stylesheets, and three critical stylesheets. Browser 84/84 interactions, zero axe findings, 18/18 no-JS fallbacks, 18/18 first-render identity checks, 36/36 full-CSS parity checks; citation and portfolio integrity passed. All 18 Lighthouse regression checks passed. Paired portable source/candidate median scores (Home, Publications, Dashboard): phone 69/67,85/84,89/90; tablet portrait 66/67,81/82,69/74; tablet landscape 65/67,67/83,69/78. Median paired score changes respectively -2/0/+1, +3/-2/+5, +2/+17/+10. All nine candidate median CLS values zero. Candidate transfer savings per route approximately 70.6 KB Home, 64.8 KB Publications, 166.0 KB Dashboard. Single-run desktop/laptop/compact-notebook performance 93–99; smartphone 73/85/79, portrait 67/82/75, landscape 72/83/72. Accessibility 98/100/100, SEO 100. Lab scores vary; the aspirational 90+ portable-device target is NOT achieved across every route. Promote the verified incremental release without relaxing any regression gate, rather than discarding demonstrated stability and transfer improvements. Phase 11.15 starts with production deployment and release audit, then targets remaining portable LCP/render delay, especially homepage, against the new production baseline. Do not declare 90+ certification until repeated tests support it. If production integrity or quality gates fail, diagnose against the exact release; rollback to 7d29d44830867bbf26cc2b8ffd654c8e86d5c584 if runtime regression is confirmed. Runtime assets are identical to staged output; only provenance and maintenance documentation differ in promotion commit.

### Phase 11.15 — portable paint isolation, iteration 1

Production release 866803b6b74bd0f7cd7cbd8e399b7b582f9e9012 passed Pages deployment (46582701334), production browser and Lighthouse audit (46582703310), identifier integrity and citation checks. The production mobile homepage report recorded 71 performance, 6009 ms LCP, 5557 ms LCP render delay, 168 ms TBT and zero CLS. Candidate 6d621d328fed2fd58d0bc8afb05453e9f8b8e4fe preserves the static hero and permits a paint opportunity after full CSS activation before generating below-fold home DOM, with a bounded 120 ms fallback and unchanged desktop behavior. Paired reports also retain available LCP diagnostic details. Compare three repetitions per route/profile against exact production 866803b, preserve all previous integrity, accessibility, CSS parity and regression gates. Candidate stage is isolated from main. Do not certify portable 90+ unless repeated measurements demonstrate it, and do not promote if no meaningful measured improvement or if a quality gate fails.

### Phase 11.15 — iteration 2: mobile regression and render-resource scheduling

Run 46585369954 passed four of five suites. Mobile Dashboard failed the existing median paired regression gate (-10; baseline 90, candidate 80; LCP 3.60 to 5.55 s). Its generated renderer SHA-256 was identical to production (3cc8c52a7ec8683a9a2199c719c5a1fe4f1fe71cc2a6243816d4f4a2b6b4df85); measured transfer differed by one byte. Variance is plausible but not proven. Homepage change was small and tablet landscape TBT increased. Keep the -5 regression gate, all browser and integrity checks, and the 90+ aspirational target unchanged. Increase paired samples from three to five for all portable profiles, counterbalance initial variant order across routes, include LCP diagnostics in paired output, and report exact baseline/candidate revisions. Test restoring normal fetch priority for the asynchronously activated full CSS on Home and Dashboard (no blocking stylesheet added), since below-fold rendering depends on its readiness. Publications remains an unchanged priority control. No release until evidence supports improvement and all existing gates pass.

### Phase 11.15 — iteration 3: compact first-paint CSS and responsive image priority

Iteration 2 run 46586282159 passed all five verification suites and staging. Staged commit 22fd7c3aada96054a069ed6ae8b253d77fd2c3f2. All nine paired gates passed; mobile Dashboard recovered to 90, mobile Home median 68 to 71, portrait Home 71 to 68, landscape Home 66 to 67. Landscape Publications marginal medians 83 to 77 although the median paired difference was zero; do not conflate these two statistics. All nine median CLS values remained zero. Home LCP remained approximately six seconds, with the introductory paragraph (not the portrait) identified as the largest contentful element and roughly 92% render delay in several smartphone traces. The results do not justify production promotion or 90+ certification. Keep exact production baseline 866803b6b74bd0f7cd7cbd8e399b7b582f9e9012. Iteration 3 conservatively minifies the generated inline critical CSS whitespace using the already pinned esbuild version, records before/after sizes, preserves every existing computed-style, geometry, pseudo-element, accessibility and performance gate, and limits the high-priority portrait preload to viewports above 760px while keeping the portrait eager and normally prioritized everywhere. Fix the production LCP element-selector diagnostic for the actual Lighthouse detail shape. Five paired runs per route/profile remain mandatory. No content removal or layout redesign. No production promotion unless the new evidence supports a meaningful improvement and existing gates pass.

### Phase 11.15 — iteration 4: portable font and background scheduling

Iteration 3 run 46587581103 passed all five verification suites and staging (306e9a783621f4d11d4a7dd18ff5815f5d271d49). CSS whitespace minification saved 5196/5931/2692 bytes on Home/Publications/Dashboard. Portable five-run medians: phone 73/84/80, tablet portrait 65/81/76, tablet landscape 65/82/74; all median CLS zero. Desktop, laptop and compact notebook single-run scores 95–99. All nine paired gates passed, but mobile Dashboard marginal median fell from 90 to 80, and Home LCP remains about six seconds. Do not promote. Iteration 4 retains the successful CSS minification and changes desktop-only Inter stylesheet delivery on the three benchmark pages: no Google font CSS or speculative preconnection on initial portable visits, one nonblocking request on desktop or resize to desktop, no-JS stylesheet fallback retained. Add a browser test of request counts and resize behavior. Preserve the desktop animation and keep the existing static constellation artwork on all portable benchmark layouts (rather than animating on tablets above 720px). Keep the exact production baseline 866803b6b74bd0f7cd7cbd8e399b7b582f9e9012, five-run paired comparisons and every existing gate; assess marginal median regressions separately before promotion. This is an incremental experiment, not a claim that the identified text LCP delay is fully explained or resolved.

### Phase 11.15 — iteration 4 font-delivery correction

Run 46589052464 browser job 142442035878 failed the new exact-count check after resizing from tablet to desktop: two font stylesheet requests instead of one. Initial phone/tablet zero-request checks passed; asset generation, full/critical CSS parity and integrity preflight passed. The probable cause is the print-to-desktop media mutation under intercepted, cache-disabled browser traffic, not proven independently. Replace the media-switching loader with a single dynamically inserted, desktop-media stylesheet with a stable ID and no post-load media mutation. Dynamic insertion is not parser-blocking; the no-JS fallback remains. The test now waits for the actual CSSStyleSheet and verifies a single active link before and after repeated resize, retaining strict zero portable and exactly one desktop request assertions. Keep all previous quality gates and exact baseline unchanged. A superseding push may cancel still-running jobs from the rejected candidate; this is not a test failure in those jobs.

### Phase 11.15 — iteration 5: Publications stylesheet request isolation

Iteration 4 correction run 46589405031 passed all five suites and staging at 2bfcdfb0ee4b364932c80afc4d5fc523587af3c1. All three font request and resize checks passed. Portable medians (Home/Publications/Dashboard): mobile 77/84/90; tablet portrait 76/70/74; landscape 67/72/80. Home paired improvements +5 mobile and +8 portrait; portrait Publications marginal median 78 to 70, despite median paired difference zero. All CLS medians zero. Keep production unchanged. Tablet Publications LCP traces consistently identify the static h1 and 90–93% render delay. Iteration 5 removes eager href attributes from the two inactive desktop stylesheet links on Publications only, allowing the existing viewport-selective loader to request exactly one stylesheet pair; the desktop branch already initializes href when missing. Remember the selected pair through viewport changes during loading. The existing no-JS links and atomic full-style activation remain unchanged. Add tests for initial phone, tablet and desktop, both active stylesheet URLs and no inactive pair href, and responsive activation after resize. Report marginal-median deltas separately from paired deltas in the audit summary without changing the existing gate. Baseline remains 866803b6b74bd0f7cd7cbd8e399b7b582f9e9012. This targets an unnecessary resource path, not a proven complete explanation of the LCP delay.

### Phase 11.15 — iteration 5 build-contract correction

Run 46592230721 failed all five preparation jobs before browser or Lighthouse execution because the existing release builder required four stylesheet URL occurrences per route. Publications intentionally has three under the viewport-selective loader (two data-mra-href references and one no-script href). Correct the builder's route-specific count, verify both unique viewport markers and absence of eager hrefs, and extend the post-build critical CSS checker to assert the same invariant. Other routes continue to require four references; preserve all prior checks and no-script fallbacks. No production release or quality gate bypass.

### Phase 11.15 — iteration 5 rollback to verified stylesheet contract

Run 46592528273 passed asset preparation, browser/accessibility (84 interactions, 18+18 first-render checks, 36 CSS parity checks), full Lighthouse, phone and portrait-tablet paired suites. Landscape Publications failed with baseline/candidate marginal medians 84/71, median paired delta -13 (individual paired differences -13, 0, -7, -14, -13), LCP 4.43/6.23 s, FCP 1.49/3.33 s. All nine median CLS values remained zero. Exclusive stylesheet request architecture passed functional tests but did not meet the performance gate. Reject that experiment; restore Publications HTML, release builder, critical CSS validator and font-delivery browser test byte-for-byte from verified staged Iteration 4 commit 2bfcdfb0ee4b364932c80afc4d5fc523587af3c1. Preserve the additional marginal-median reporting in paired-performance.cjs, all five-run paired gates and exact production baseline. Do not lower thresholds, remove academic functionality or promote the rejected candidate. Reverify the restored candidate; portable 90+ certification remains unmet. Prioritize a bounded evidence-based release decision rather than indefinite speculative loading changes. No production mutation.

### Phase 11.15 — verified incremental release and certification limitation

Run 46595761678 completed successfully including staging; the exact tested and materialized candidate is a9f62ceef013deb63a501e8a2f317761c3f33f03, tree d4fc324b41ed85d5187cba0c8fd7977198609293. All five verification suites passed, including all nine repeated portable regression gates. Each route/profile was measured in five paired runs against 866803b6b74bd0f7cd7cbd8e399b7b582f9e9012. Marginal medians (source/candidate, Home/Publications/Dashboard): phone 68/68, 85/86, 89/90; portrait tablet 71/68, 71/82, 76/76; landscape tablet 70/68, 71/72, 76/80. Median paired changes respectively -3/+1/+1, -2/+11/-1, +2/+3/+4. All nine median CLS values zero; all marginal declines within five points. Portrait Publications LCP fell 6.39 to 4.73 s. Local median transferred bytes decreased about 6.0 KB Home, 6.6–7.0 KB Publications and 3.7 KB Dashboard. Desktop/laptop/compact notebook single-run scores 94–99; accessibility 98–100 and SEO 100 across the 18 profiles. Release verified incremental font delivery, compact critical CSS, static portable background and homepage scheduling; rejected Publications loader is not included. Keep 866803b6b74bd0f7cd7cbd8e399b7b582f9e9012 as the rollback point. Phase 11.15 incremental release approved; universal portable 90+ certification is explicitly NOT achieved. These are lab results, not field-user measurements.

### Phase 11.16 — production acceptance and sustained performance follow-up

Begin by checking GitHub Pages deployment and all production quality, citation, integrity and dataset case-study workflows on the exact release commit. Confirm source hashes, published route behavior and all three benchmark pages; do not equate candidate staging with live acceptance. If a genuine production regression is confirmed, use the recorded rollback point. Preserve academic content and all controls. Defer remaining portable LCP optimization to a bounded, trace-led investigation after acceptance, prioritizing reproducible improvements over repeated speculative changes. No claims of real-user Core Web Vitals without field evidence.

### Phase 11.16 and 11.17 — diagnostic conclusions

Phase 11.16 run 46598373618 (fd5f03d08d23850ead8e9175fdd33e9cadc23a92) passed 9/9 live hash checks and 39 browser observations. Phase 11.17 run 46599248363 (037cc91a135cfe4e9f45645aa4d8712d265f25a8) passed 54 observations and nine decoded-hash checks; live hosting already returned gzip on all nine tested assets. Under the matched local throttled experiment, gzip median page readiness was 1.41–1.86 s versus 4.86–5.38 s identity. The experiments are laboratory evidence, not field-user certification; no production runtime modification was made in those branches.

### Phase 11.18 — academic data synchronization and release validation

Production advanced independently to 335b06c3a6383f747cf5c4fdf59c1c14f1f3c9ba through commits 5b9093bbf472ac89ceb993502db80ae4661156c6 and 335b06c3a6383f747cf5c4fdf59c1c14f1f3c9ba, updating Ruhul's academic results/project and Rakib, Marufa and Protiva's merit positions in v2-data.js. Pages run 46604353320 and integrity run 46604355294 passed, but citation run 46604355276 and production browser job 142493235163 in run 46604355207 failed because v2-data.js changed without regenerating the optimized release manifest. Preserve the canonical academic updates in full. Start a candidate directly from the newest main, not the older diagnostic branches; use the existing verified builder to regenerate projected data, static pages, specialized assets and critical CSS, with model parity, exact source hashes, no-JS fallbacks, all 84 interaction checks, all 18 Lighthouse profiles, nine repeated regression gates and staging. Compare against the last fully verified production release 64c9309e47b183553f1eff224003cd17fe48c4c0. Do not bypass stale-source assertions or manually change only the expected hash. No production promotion before successful verification; subsequent content edits must include generated asset regeneration before promotion. Defer the compressed Lighthouse reference experiment until the data-synchronized release is verified.

### Phase 11.18 — verified academic data synchronization release

Run 46605622978 passed all six jobs; staged 1e3fc3f34d9afddf885ab0fba143783fd5d920c4, tree 082fbee645d067376791d8e1be990f40b0a7430c. Existing canonical profile records are preserved byte-for-byte from 335b06c3a6383f747cf5c4fdf59c1c14f1f3c9ba. Full regeneration, not a manually changed expected hash, established that the modified education details are projected out of the shared benchmark data and all generated runtime assets are unchanged. Only the generated manifest source hash and original source byte count changed. All 84 interactions, 18 no-script checks, 18 first-render identity checks, 36 CSS parity checks, citation checks and nine paired performance gates passed. Marginal portable medians (baseline/candidate, Home/Publications/Dashboard): phone 77/71, 87/87, 77/90; portrait tablet 69/70, 83/83, 76/80; landscape tablet 76/69, 82/84, 75/79. Median paired deltas respectively 0/0/+13, +2/+1/+7, -2/+1/+4; all median CLS zero. Disclose phone and landscape Home marginal declines of 6 and 7 despite paired gates passing; unchanged benchmark runtime content makes a new code regression unsupported by this comparison. Promote the synchronization to repair production validation, not as a performance gain. Verify production workflows on the new main before acceptance. Phase 11.19 will establish a supplemental gzip-delivery Lighthouse reference without replacing historical uncompressed safeguards. No universal 90+ or field-user certification.

### Phase 11.18 — deployment confirmation and remaining audit trigger

Release 605d85ef6b3ce19e3cee90758bd9e76e49d33dc1 deployed successfully (Pages 46607398543), citation validation 46607400212 passed. Production quality did not trigger because only optimized-assets-manifest.json and documentation/workflow were changed by the release. The complete candidate audit was green; do not represent an untriggered fresh production audit as passed. Phase 11.19 adds the missing manifest path to production-quality.yml and repeats the exact released website browser checks on a separate branch before promoting workflow changes.

### Phase 11.19 — compressed Lighthouse reference

Keep the historical uncompressed production-quality workflow and its thresholds unchanged except for the added optimized manifest trigger. Use the verified Phase 11.17 local gzip server implementation for three complete 18-profile Lighthouse repetitions (54 audits) against the unchanged release 605d85ef6b3ce19e3cee90758bd9e76e49d33dc1; pin browser and Lighthouse versions and retain the existing historical gate. Record median and range for each profile, accessibility/SEO minima, median timing/CLS metrics and 90+ attainment, without treating single runs as certification. Require local and live gzip plus decoded SHA-256 matches for the nine benchmark assets and canonical v2-data.js (20 checks). Separately re-run the six-device browser, font, fallback, and first-render tests on the exact release content. No production runtime change, no artificial lowering of thresholds, no field-user claim. Results are pending; the gzip reference will supplement, not replace, the historical uncompressed baseline. Promote only verified workflow/documentation changes after acceptance.

### Phase 11.19 — iteration 2: cacheable benchmark and complete failure reporting

Run 46609115137 passed all 20 live/local gzip and decoded hash checks plus the exact-release browser suite. First compressed Lighthouse repetition failed historical desktop Publications gate (78 vs Phase 11 reference 93); CLS 0.5612 despite LCP 642 ms. Home mobile and portrait tablet CLS 1.1373 and 1.0674; laptop Home CLS 1.0339. Lighthouse flags body movement, unsized portrait and desktop font shifts; causality remains to be investigated. The no-store server also produced repeated transfers of identical CSS URLs in Lighthouse reports. Change only the diagnostic server cache policy to public, max-age=600, allowing same-navigation reuse while each independent Lighthouse launch retains cold-start behavior. Record both actual live and modeled local Cache-Control headers; do not assert exact hosting equivalence without evidence. Collect and archive all three repetitions even if a historical regression occurs; preserve the original strict per-run historical gate, final nonzero status on any failed audit and source/hash checks. Aggregate individual gate failures and CLS exceedances as explicit evidence rather than aborting at the first poor score. No production website edits or threshold relaxation. If large layout shifts persist under the revised benchmark, prioritize an isolated first-render geometry correction with validated portrait dimensions and trace evidence rather than certifying the current results.

### Phase 11.19 — verified reference and workflow release

Run 46610339426 at dcc5357fb5fcc63e85d149e7ee12c2e721b03414 passed both jobs, all 20 decoded hash/delivery checks and 54 Lighthouse observations, with no historical gate failures and no CLS above 0.1 in any observation. Three-run compressed medians (Home/Publications/Dashboard): mobile 94/99/100, tablet portrait 88/97/98, tablet landscape 88/98/98, compact notebook 99/100/100, laptop 97/100/100, desktop 99/100/100. Accessibility 98–100 and SEO 100. This establishes a supplemental local gzip reference, not real-user measurements, with 16/18 median scores at least 90. The revised modeled cache policy removed observed large layout shifts in this run; it does not prove causation or exact equivalence to production HTTP behavior. Promote workflow and diagnostic infrastructure only; website assets are unchanged from 605d85ef6b3ce19e3cee90758bd9e76e49d33dc1. Re-run historical production audit via the corrected manifest trigger/workflow change; keep uncompressed safeguards. Phase 11.20 targets only tablet Home initialization: median LCP 2.63/2.75 s, text intro LCP, median TBT 326/356 ms (portrait/landscape), zero median CLS. Test changes against the exact released baseline with both historical and compressed paired suites.

### Phase 11.20 — iteration 1: tablet Home initialization scheduling

Start from exact Phase 11.19 release 06ab274015e9520a1d13b1bf6ce036077d9d3e37. Preserve the static first-painted hero, canonical content, feature order, footer timing, no-JavaScript fallbacks and all controls. Only Home at initial widths 761–1080 CSS px in visible documents splits the six actual feature initialization stages into sequential zero-delay timer tasks; all stages execute in their original order and mra:page-rendered is announced only after the last stage. Other widths/routes retain synchronous feature initialization. This is a bounded scheduling experiment for tablet median TBT 326/356 ms; it may not help if the dominant task is outside these stages. No change to visual design, copy, data, fonts or CSS. Regenerate all renderer assets with the established builder and check source hashes, CSS parity and six-device interaction/fallback/citation checks. Retain the full historical uncompressed 18-profile and five-run paired regression suites. Add cacheable gzip six-device Lighthouse audit and five matched repetitions per portable profile against the same exact baseline, requiring existing paired regression gates plus candidate median 90+ and median CLS <=0.1 for all nine portable route-device combinations. Do not promote or claim universal certification without successful gates, exact staged output verification and production acceptance. No automatic deployment.
