# Phase 19.1: Central Data Hub research catalogue

[Research Data Hub](../research-catalogue.html) is the searchable public view
of the existing Data Hub v1 contract. It indexes exactly the five already
approved metadata references and does not expand the Ask Razu source set.
Terms match titles, source domains, IDs, and visible metadata such as DOI.
Visitors can combine search with a record type. With JavaScript off, all
five records and their source links are still available.

## Canonical lifecycle contract

The authoritative research facts come from the portfolio data modules.
Source scope, review dates and reuse notes come from the source policy.
The existing Data Hub JSON projects those two inputs, and the HTML is
generated from that reviewed projection. Do not edit the public copy to
change a fact, fix a link or grant permission.

Each approved record has a stable source ID and kind, status, DOI where
applicable, dataset version where applicable, portfolio link, source URL,
policy review date, catalogue steward and permitted use. Stewardship does
not imply copyright ownership. Titles may coincide across kinds: the
cafeteria paper and dataset v2 are distinct records with different DOIs,
links and reuse notes. A new dataset version needs a separately reviewed
record and stable identity rather than overwriting an earlier version.

This first release lists only public metadata with approved states.
Pending, restricted, withdrawn and unreviewed source material does not
enter the public projection. The lifecycle transitions for manuscript
status are a separate phase (19.2); project and output relationships are
19.3. The catalogue has no database server, analytics, uploads, API keys,
background sync, model calls or new data ingestion.

## Check and regenerate

1. Review the canonical record and any rights evidence. Keep source
   permissions separate from bibliographic status.
2. Run the existing policy check and regenerate the Data Hub JSON with
   `node scripts/data-hub-v1.cjs --write` when sources change.
3. Regenerate the static view with
   `node scripts/phase19-1-research-catalogue.cjs --write`.
4. Run both with `--check`, review the diff and verify the site in browser
   tests. CI rejects source, status, visibility, rights, duplicate and
   version drift, and checks mobile to desktop search and no-JavaScript
   browsing. A removed approval cannot retract copies already downloaded.

This is a public metadata catalogue, not a private workspace, live status
tracker, rights transfer, or citation validation by the external publisher.
