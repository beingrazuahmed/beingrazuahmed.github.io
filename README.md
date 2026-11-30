# Md. Razu Ahmed — Academic & Research Portfolio

Production repository for the public academic portfolio of Md. Razu Ahmed.

## Current architecture

- `index.html` — main portfolio experience
- `v2-data.js` — active Network profiles, academic records and composed page data
- `v2-app.js` — active page rendering, navigation, profiles, search and interactions
- `v2.css` + `v2-extra.css` — active responsive visual system
- `data.js` — shared public research, conference, recognition and gallery records
- `extra-data.js` — dashboard metrics, latest updates, ongoing work, research evolution and skills
- `coursework-data.js` — coursework and curriculum data
- `collection-views.js` + `collection-views.css` — collection layouts and view controls
- `network.html` + `network-*.html` — Network cards and individual academic profiles
- `dashboard-live.html` — current research/impact dashboard
- `search.html` — global portfolio search
- `research.html?id=<record-id>` — dynamic public research detail page
- `cv.html` — print-friendly public CV view
- `copyright.html` — current copyright and reuse page
- `script.js`, `styles.css`, `enhancements.css`, `dashboard.html`, `privacy.html` — legacy/supporting files; inspect actual page references before changing
- `asset-manifest.json` — canonical binary-asset locations and privacy exclusions
- `robots.txt`, `sitemap.xml`, `site.webmanifest`, `favicon.svg` — production/SEO support

## Public content coverage

The structured site covers published/online articles, accepted work, public-safe submitted manuscripts, the Mendeley dataset, conference contributions, presentations, awards, training/certificates, research experience, education, academic guidance, collaborators, junior research network, scholarly service, academic/scientific engagement, ongoing work, technical skills, research evolution, metrics and gallery/evidence records.

## Asset policy

Verified original visual assets should be stored under `assets/` following `asset-manifest.json`. The website intentionally uses graceful placeholders if a referenced binary has not yet been uploaded. Do not substitute generic or inferred images for research evidence.

## Academic visibility and integrity

- `sitemap.xml` lists public canonical routes and reading-library entries.
- Homepage and publications include static identity and scholarly JSON-LD. Metadata does not guarantee search ranking or scholarly-index inclusion.
- `resources.html#research-media` separates original news, syndication, monitoring and publisher discovery.
- `node scripts/portfolio-integrity.cjs` validates DOI formats, ORCID checksums, duplicate records, certificate evidence, static links, sitemap targets and metadata consistency. Use `--remote` for advisory external reachability checks; blocked responses require review. The GitHub workflow runs on relevant pushes and every Monday at 03:15 UTC, with a downloadable audit artifact.

## Academic application package

The Academic Application Centre lives at `cv.html#academic-application-centre`. `scripts/application-data.cjs` derives document content from public records; `scripts/build-application-package.py` generates editable DOCX, text-extractable PDFs, a ZIP and a SHA-256 manifest. The dated package preserves earlier editions. Run the `Build academic application package` workflow to regenerate; verify its document checks and deployed manifest before advertising downloads.

## Research collaboration intelligence

`collaboration-intelligence.js` derives named authors and affiliations from public research records and keeps incomplete editorial profile references separate from author-list positions. The network hub is `network.html#collaboration-intelligence`. Current profile affiliations and publication-time affiliations are not institutional partnership claims.

## Scholarly service intelligence

`scholarly-service-intelligence.js` derives journal and publisher totals from public `service` records and links verified gallery certificates by their exact evidence IDs. Historical totals are parsed from dated Scholarly Service activity titles, not inferred monthly counts. The aggregate CSV excludes manuscript-level information. See `experience.html#scholarly-service-intelligence`.

## Annual academic report

`annual-report-data.js` separates explicit 2026 records from cumulative totals. The web report lives at `dashboard-live.html#annual-academic-report`. The dated document build preserves the 30 November 2026 year-to-date edition; it does not infer December achievements or use subsequent-year totals as 2026 results.

## Production quality engineering

The read-only `Production quality browser and performance audit` runs on relevant main-branch pushes and each Monday at 03:35 UTC. It tests the checked-out site using Chromium at desktop and mobile viewport widths, checks rendered local links, captures selected screenshots, runs axe-core WCAG A/AA rule scans, and exercises key application interactions. The Lighthouse job records mobile and desktop laboratory results on the home, publications and dashboard routes. Reports and screenshots are workflow artifacts, not public analytics or real-user metrics. Script exceptions and failed core interactions fail the browser audit; link findings, overflow and automated accessibility findings are advisory until individually reviewed. The separate identifier-monitoring workflow also probes scholarly profiles and journal links on its remote runs. HTTP reachability does not establish indexing, affiliation or authorship.

## Performance optimization

The 30 November 2026 browser baseline identified a search false positive, one rendered anchor finding and accessibility contrast and semantics defects. Phase 11 corrects these at source, defers ordered local scripts on the three benchmark pages, loads the Google Fonts stylesheet non-blockingly with a no-script fallback, and preserves original evidence assets. Performance regression monitoring compares equivalent Lighthouse laboratory runs with the original baseline; a drop exceeding five points fails the benchmark job. The 90+ performance score remains a target, not a claimed result. The WebP delivery derivatives are generated by `scripts/optimize-web-assets.py`; `assets/optimized/manifest.json` records their original and optimized sizes and checksums. Browser tests confirm the optimized portrait decodes, the survey preview remains linked to the original workflow figure and original asset sizes remain unchanged.

## Privacy

The public repository intentionally excludes confidential manuscripts, reviewer reports, editorial correspondence, manuscript IDs, phone numbers, private files and collaborator material that could reveal non-public research. In particular, the confidential BDHS cesarean manuscript and related figures are not part of this repository.

## Deployment

Primary GitHub Pages URL:

https://beingrazuahmed.github.io/

Production updates publish from `main` through GitHub Pages. Verify the Pages run
for the exact commit before reporting that a change is live.

## Maintenance with ChatGPT or Codex

Read [AGENTS.md](AGENTS.md) and the [maintenance guide](docs/MAINTENANCE.md).
Use the full current source; never replace a bundled file from a truncated chat
excerpt. These local commands require Node.js and no package installation:

```bash
node scripts/portfolio.mjs check
node scripts/portfolio.mjs people
node scripts/portfolio.mjs person abdur-rakib
```

The guide explains connection diagnosis, complete-file editing, concurrent
updates, asset cache refreshes and deployment verification.

© 2026 Md. Razu Ahmed. All rights reserved.
