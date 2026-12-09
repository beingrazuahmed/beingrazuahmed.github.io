# Phase 20.3: Scholarly metadata and semantic web contract

[Published research metadata v1](../documents/scholarly-metadata-v1.jsonld)
is a downloadable, metadata-only file linked from the Research Data Hub.
It uses [W3C JSON-LD 1.1](https://www.w3.org/TR/json-ld11/) and
Schema.org [ScholarlyArticle](https://schema.org/ScholarlyArticle),
[Dataset](https://schema.org/Dataset), [SoftwareSourceCode](https://schema.org/SoftwareSourceCode)
and Person. Its inline context allows expansion and RDF conversion without
fetching a remote context.

The export lists five public articles, the portfolio’s cafeteria dataset
(version 2), and the separate Zenodo deposit (version 1.0.0). Each work uses
its exact DOI URL as its stable identifier, and links to its portfolio record.
Byline order in JSON is derived from the public publication records;
RDF alone does not represent that order. Existing verified byline ORCIDs
and the owner's existing person ID are used. The software record does not
copy the related article's byline. The third-party UCI dataset, in-progress
records and confidential manuscripts are not portfolio outputs in this file.
This is not an addition to the five-reference Ask Razu policy.

| Work | Date used in this export | Evidence |
|---|---|---|
| FastICA | 2025-12-29, first online | [Wiley](https://onlinelibrary.wiley.com/doi/10.1002/eng2.70575); the citation remains the 2026 journal issue |
| CKD | 2025-12-17, published online | [Crossref deposit](https://api.crossref.org/works/10.3329/ijss.v25i2.85732) |
| Data in Brief | 2026-08, month only | [Crossref deposit](https://api.crossref.org/works/10.1016/j.dib.2026.113262) |
| BMC Public Health | 2026-11-09 | [Publisher](https://link.springer.com/article/10.1186/s12889-026-30204-3) |
| AI employment | 2026-12-06 | [Author-supplied portfolio publication record](../publications.html#output-ai-employment); independent DOI reconciliation tracked in the identifier receipt |
| Cafeteria dataset, v2 | 2026-08-28 | [DataCite deposit](https://api.datacite.org/dois/10.17632/fn6yhzjz83.2) |
| Code deposit, v1.0.0 | 2026-11-04 | [DataCite deposit](https://api.datacite.org/dois/10.5281/zenodo.23928401) |

This contract is a new metadata export, not a change to the existing page
schema, citations, deposit versions, source access or rights. No article
text, files, or private content is bundled. Existing citation downloads
remain byte-identical. Search engine indexing and ingestion are not asserted.
