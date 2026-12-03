# Phase 18.2: Public Data Hub contract

The existing portfolio data remains the canonical source for academic facts.
The Phase 17.11 [source policy](phase17-11-ask-source-policy.json) remains
canonical for reference permissions and rights notes. The
[public catalogue](../documents/data-hub-v1.json) is a deterministic projection
from those sources. Do not edit the projection to change facts or grant access.

## Version 1

The export contains five reviewed metadata references: one portfolio page, two
published articles, one versioned dataset record and one software deposit.
The Data in Brief article and Mendeley dataset share a title but have different
identifiers and rights scopes. An unlisted output is not approved for the Data
Hub by being public elsewhere on the portfolio.

- **Identity:** `mra:<source-policy-id>` is immutable. Keep the stable ID across
  corrections. A separately reviewed new dataset version gets its own source
  policy ID and link; never overwrite a prior version or recycle an ID.
- **Lineage:** Each row carries a canonical ID (null for the research page),
  source ID, source URL, portfolio link and policy review date. The review date
  is not a publication date or a live reachability check.
- **Ownership:** Razu is the catalogue steward, not the asserted sole
  rightsholder of linked works. Rights evidence and use restrictions come
  from the source policy and apply to the specific linked record.
- **Classification:** `public` admits only explicit metadata references.
  `approval-pending`, `withdrawn` and `restricted` are non-public to this
  export. Do not check in private records, approval queues or private
  identifiers. Removing an approval requires a coordinated binding and
  export update; the gate rejects stale or unbound approvals rather than
  regenerating an apparently valid export.
- **Service contract:** The read-only local adapter accepts exactly
  `{operation:"list",use:"reference_metadata"}` or
  `{operation:"get",use:"reference_metadata",id:"mra:..."}` against the
  validated catalogue. Unknown IDs/uses/operations return no result. The
  public JSON is already filtered; there is no live service or authentication
  endpoint. Consumers route visitors to the public record, not to private
  storage or external providers.

## Maintenance and limits

Review canonical changes and proof of permitted use first. Run
`python3 scripts/check-ask-source-policy.py`, regenerate via
`node scripts/data-hub-v1.cjs --write`, review the diff and run
`node scripts/data-hub-v1.cjs --check`. CI checks exact export parity,
duplicates, status/version/source drift, non-public classification and denied
operations. Keep revoked rows out of the current export; a public release
cannot retract copies already downloaded or cached.

This metadata export does not enable full-text fetching, ingestion,
embeddings, model access, training, synchronization, backups, or a private
workspace. Ask Razu does not consume this export yet. Future catalogue UI
and assistant integration have their own approval and validation checkpoints.
