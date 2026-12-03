# Phase 20.7: Source freshness and language access

[Research Source Checks](../research-source-checks.html) is a dated
manual check of the five approved references. It records four directly
confirmed sources and one DOI confirmed through an official registry.
The PubMed Central link was challenged by browser verification and
was not treated as directly confirmed or taken down. Crossref confirmed
the article DOI; the approved source URL did not change.

The publisher still describes the BMC article as an early, citable
version. The exact cafeteria dataset version 2 and archive version 1.0.0
were confirmed separately. These observations are not usage counts,
ranking checks, or proof that no newer release exists.

The Finder now shows Bangla examples with the correct language tag and a
Banglish button. Tests cover 320px, 390px, and 1440px with Bengali and English
browser locales. This is improved language access to the Finder; it is not
a full translation or a claim about regional search visibility.

## Repeat manually

1. Start with the five records in `documents/data-hub-v1.json`. Open the
   approved source or the record's cited evidence. Check the DOI, edition,
   and availability without downloading full text, data, or source code.
2. If the approved source is blocked, say so. A registry can substantiate
   the DOI but not direct access to that source. Do not infer a withdrawal,
   latest version, or rights change from reachability alone.
3. Update only the dated observation after reviewing the evidence, then run
   `node scripts/phase20-7-source-checks.cjs --write` and its browser tests.
   Material identity, rights, or approval changes need separate review.
4. Verify the deployed source-check page and its JSON. Do not submit URLs
   to search engines or claim indexing based on this check.

No schedules, alerts, external query logging, providers or costs were added.
