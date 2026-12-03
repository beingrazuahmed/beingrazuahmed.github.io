# Phase 19.3: Public research relationships

[Research Relationships](../research-relationships.html) is a static,
keyboard-accessible view linked from the Research Data Hub. It covers
four existing public cases: FastICA audio separation, CKD prediction,
the cafeteria image dataset, and dengue forecasting. It links each
documented method to its project and exact output, with public author
or contributor credit and companion catalogue records where approved.

The generator reads the existing Methods Explorer mappings, public
publication cards, and the Open Science records. Stable output IDs and
exact DOI links are used, not approximate titles. The cafeteria paper
and dataset have separate entries even though they share a title.
Dengue analysis code is linked as its own approved deposit. A verified
portfolio profile is linked from a byline only when the public ORCID
matches exactly; otherwise the published name appears without a guessed
profile match. Names and byline order are checked against the existing
publication cards. Authorship alone does not establish participation in
a particular method or task.

FastICA and CKD links cite public pages already on the site; they do not
grant those records permission to enter the five-reference Data Hub
metadata export or Ask Razu. The view requires no database, login,
remote imports, telemetry, hosted model or background sync. This is a
curated relationship view, not a complete research graph or a claim of
independent paper replication.

If the canonical sources change, review the mapping and regenerate with:

```sh
node scripts/phase19-3-research-relationships.cjs --write
node scripts/phase19-3-research-relationships.cjs --check
```

Run the Phase 19.1 and 19.2 checks before shipping. CI also exercises four
screen widths, the actual local destination anchors, and the static view
without JavaScript.
