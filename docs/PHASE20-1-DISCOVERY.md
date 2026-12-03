# Phase 20.1: Technical SEO and accessible discovery

Baseline: main at `2eb5da4c6567d548f280074fb941bd659adc9a85`.
The Phase 19.8 baseline regenerated all 14 evidence files byte-for-byte.
Historical acceptance remains tied to that Git snapshot; the following
metadata-only changes are validated separately on the current release.

## Findings and fixes

- Five public landing pages (Research, Projects, Research Blog, Academic Notes,
  Resources) loaded an empty main landmark without the renderer. They now
  include a heading, overview and useful links in initial HTML. The existing
  skip link transfers keyboard focus into main with or without JavaScript.
  The enhanced views still load as before; fallback links are not a duplicate
  copy of the dynamic collections.
- From the Resources open-science anchor, the catalogue, downloads,
  reproducibility guide, relationships and impact trends can now be reached
  without scripts.
- Four existing Phase 19 public evidence pages already had self-canonical
  URLs but were not listed in the sitemap. The sitemap now includes those
  four URLs. The four page generators now also emit matching social preview
  metadata, resolving the existing integrity check errors. The preservation
  manifest tracks the updated generator hash; all six download checksums
  and the referenced records are unchanged. No other indexing rules, robots file, data scopes or access
  settings changed. Search, the legacy dashboard redirect and the 404 page
  remain excluded and retain their noindex directives.

## Verification and limits

- The static gate checks sitemap structure, route targets, unique titles and
  descriptions, canonical URLs, the robots sitemap reference and preserved
  noindex directives. The 30 query-based reading URLs receive their titles,
  descriptions and canonical values from JavaScript and are checked in a browser.
- The browser gate checks the five changed pages at desktop and phone viewport
  sizes, both with and without JavaScript, including visible keyboard bypass
  and usable static links. Desktop Chromium with JavaScript can start Tab
  inside the shared navigation after its active item auto-centers. Backward
  keyboard navigation reaches the skip link, which transfers focus as expected.
  Fixing the shared renderer requires a separately verified update to the
  pinned release assets; initial desktop focus is not certified here. Several
  older app-shell routes still need progressive-enhancement work; the
  article bodies are still JavaScript-dependent. Wider crawler and
  sitemap integrity work belongs to 20.5.
- These changes improve discovery affordances. They do not prove indexing,
  ranking or crawler rendering. No submission, paid service or analytics
  change is included.

Reference: [Google Search developer guide](https://developers.google.com/search/docs/fundamentals/get-started-developers),
[Google canonicalization guidance](https://developers.google.com/search/docs/crawling-indexing/canonicalization),
and [W3C keyboard bypass technique](https://www.w3.org/WAI/WCAG21/Techniques/general/G1.html).
