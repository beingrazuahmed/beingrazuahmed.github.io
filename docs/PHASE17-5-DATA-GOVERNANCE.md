# Phase 17.5: Personal information and intelligent data governance

Baseline: `c512bb3a26f28d07524dcb5cb89640b01c3bfab3`. The inventory covers the checked-in public site and selected application data flows. It does not certify all historical attachments, vendor telemetry, private systems or compliance with any jurisdiction.

## Data inventory and ownership

| Class | Current scope and source | Use and retention |
| --- | --- | --- |
| Approved public academic records | Owner-maintained profile, publications, public identifiers, announced impact metrics, documented collaborations and the dated academic reports; derived from canonical files and cited public records. | Public pages, search and Ask Razu use these records. Verify provenance and permission before adding a new kind of personal record. Correct the canonical record and review dated archives separately; do not rewrite archived editions to make them look current. |
| Public contact and collaborator information | Published professional contact channels, institutional affiliations and collaborators as shown in the portfolio. | Maintain the approved display. Their presence in a public record is not a license to collect or ingest unrelated personal details. Review the source, consent or other documented basis, and necessity before adding personal contact, detailed individual records, or downloadable evidence. |
| Visitor search and Ask Razu text | Browser input and in-memory matching over public data. | Do not put raw text in a URL, store it in site-managed browser storage, forward it to analytics or use it as training material. Reload clears app state; browser behavior outside the application may vary. |
| Browser preferences | The site reads/writes a local theme preference and accepts local display-mode preferences for collections. | These are display settings, not a query history. Preferences can persist on the device until cleared. Do not repurpose those keys for visitor IDs or behavioral profiles. |
| Hosting, fonts, icons and analytics | Existing services referenced in the dependency register. | Provider observation and retention are separate from app-managed storage. No account access or retention setting was audited or changed. Review exact requests and disclosure/controls in Phase 17.6–17.7. |
| Nonpublic research and owner operations | Unpublished/private manuscript files, data, review content, IDs used for confidential editorial tracking, private correspondence, credentials and working drafts. | Keep out of the Pages repository, visitor index, downloads, analytics and public model adapters. Future private storage, expiry and access rules require separate design approval and review. |
| Future feedback, voice and vision | No deployment is enabled by this phase. | Default off. For future design, request explicit opt-in, prefer local processing, avoid raw recording/media retention by default, and require an approved purpose, retention/expiry, access and deletion process before collection. No automatic feedback-to-training pipeline. |

## Fix: prevent raw questions from opening through URLs

The project’s demonstration link now uses `#topic=shap`, a fixed public topic identifier. The visitor's question field has no form submission name and the button is disabled until the local handler attaches. An existing link with the one documented public SHAP question still works; any other legacy `ask` parameter is ignored and removed from the current entry where browser history permits. This cannot retract a query already sent in the initial request, logged by a server, or retained elsewhere. No new links should contain raw question text. The Ask Razu page also sets its outbound referrer policy to no-referrer; this does not control all JavaScript telemetry.

The automated test uses synthetic text at two widths and checks the actual project link, compatible old link, discarded arbitrary input, working local reply, unchanged address bar and local/session storage after submission, and absence of the synthetic question in observed submission requests. Third-party network requests are blocked in the test; no conclusions about vendor retention follow from it.

Planning and escalation: inventory any new data source before wiring it into retrieval or publishing. Record its owner, evidence, allowed fields, allowed audience, source revision, correction/removal path and retention. Route ambiguous or sensitive records to manual review; don't silently redact or republish previously approved academic evidence. This phase makes no changes to reports, academic records, analytics settings or collaborator profiles.

References: [Fetch Standard: URL fragments and requests](https://fetch.spec.whatwg.org/#concept-request-url) · [MDN: Referrer-Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy) · [Phase 17.4 access and credential boundary](PHASE17-4-PUBLIC-PRIVATE-BOUNDARY.md)
