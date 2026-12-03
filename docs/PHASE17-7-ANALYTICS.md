# Phase 17.7: Optional visitor analytics and feedback boundaries

Baseline: `5b809ca8aa1cb1f425c191744e2ccd45214a72bc`. The source had 42 direct Cloudflare Web Analytics tags that did not ask for a preference. The public provider script was inspected and run in a synthetic, intercepted browser session: no real measurement was sent. One sampled POST to Cloudflare's manual RUM endpoint contained page and referrer fields, a page-load identifier, performance timings, event/version fields and a memory field. This describes that sample, not all browsers or every possible payload. Provider retention and internal processing were not audited.

## Visitor choice and minimization

- Off by default. The Privacy page lets a visitor explicitly allow it in this browser or turn it off. The site saves only one versioned consent preference on opt-in. No cookie, cross-site identifier or feedback collector was added. A browser Global Privacy Control signal overrides a stored opt-in; inaccessible storage fails closed.
- The original tag was removed from all 42 pages. On 36 eligible pages, the same vendor and existing public site identifier are used only after opt-in. The privacy preference page, Ask Razu, contact, reading, search and error pages are excluded even when enabled. Existing unmeasured pages remain unmeasured.
- Skip entry URLs with queries/fragments and referring URLs with queries/fragments or detailed external paths. Set the beacon's SPA mode off and request the script without an HTTP Referer. The script may still read approved page and referrer fields after opt-in. None of this controls GitHub hosting logs, third-party font/image requests, or removes already received measurements.
- Turning analytics off applies to fresh page loads and reloads; an already-open page may still have the script in memory until closed/reloaded. The Privacy page itself never loads it. Returning through browser history reloads a previously measured document if its stored permission is no longer valid, where the browser restores it from cache. Historical pre-deployment pages or locally cached old copies are not modified retroactively.
- No site/provider account settings were changed. Lower counts after this phase are expected: numbers reflect opted-in, measured visits, not all visitors.

## Feedback moderation design only

No new visitor form, feedback tracker, or database is enabled. Keep the existing voluntary academic enquiry route separate from analytics. Before building feedback, approve a narrow purpose and fields, use an optional contact channel, tell people not to submit confidential material, and review privacy, retention and abuse limits. Suggestions enter a private moderation queue, are not automatically public, and do not go into training or retrieval. Decide retention and deletion rights before launch. Clinical, confidential manuscript or private collaborator information should not be collected there.

## Acceptance

Static check: no direct analytics tags and no hidden beacon configuration in public HTML. Browser checks at 390/1366 px cover default off, opt-in, no request on excluded or parameterized routes, a granular local preference, revocation, GPC, blocked storage, and prior Ask Razu and display controls. The automated browser checks intercept and simulate analytics traffic; they do not populate provider dashboards.

References: [Cloudflare Web Analytics FAQ and manual endpoint](https://developers.cloudflare.com/web-analytics/faq/) · [Cloudflare Core Web Vitals and storage](https://developers.cloudflare.com/web-analytics/data-metrics/core-web-vitals/) · [Global Privacy Control specification](https://w3c.github.io/gpc/)
