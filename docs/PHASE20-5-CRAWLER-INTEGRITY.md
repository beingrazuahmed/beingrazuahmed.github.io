# Phase 20.5: Crawler, sitemap and structured public data

The sitemap inventory remains at 77 canonical URLs: 47 static route targets
and 30 reading URLs. The crawler check validates XML shape, canonical route
inventory, declared sitemap location, crawl access, and preserved noindex
exclusions for Search, the legacy dashboard and 404. No URLs or crawler
directives were added to robots.txt, and no external submission was made.

The reading route originally created per-item canonicals for recognized
articles and notes, but leftover general social descriptions misdescribed
individual pages. Unknown or missing articles produced an HTTP 200 shell
with no indexing instruction. Now each valid rendered reading page exposes
one canonical URL, matching social title and description, and no noindex
directive. Tracking parameters do not change the canonical. Missing, unknown,
and ambiguous queries receive rendered noindex and no canonical; GitHub
Pages still returns the shared shell as HTTP 200. Without JavaScript the
shell shows labelled links to Blog, Notes and Research Data Hub rather
than an empty page. Individual article bodies still require JavaScript.

The machine-readable Data Hub, scholarly JSON-LD and graph are linked
from their respective pages and checked against each other. The seven exact
work identities agree across JSON-LD and graph; the public five-reference
Data Hub remains unchanged. Metadata artifacts are linked and downloadable,
not treated as pages in the sitemap.

The audit uses [the XML sitemap protocol](https://www.sitemaps.org/protocol.html),
[Google's sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
and [the robots meta tag reference](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag).
Passing these tests does not establish search-engine rendering, indexing,
or ranking. No scheduled monitoring or paid service was added.
