# Phase 22.4: Public index and provider lifecycle

The [release receipt](../quality-artifacts/phase22-4-public-index-release.json)
records the hashes of the approved source policy, Data Hub, digest manifest,
both Finder copies, dated verification evidence, and provider policies. The
embedded Finder index and its download must match all five approved metadata
references. The test rejects a mismatch even when both Finder copies agree
with each other but disagree with the Data Hub.

## When a review is needed

- Keep the publication, DOI, version, and rights evidence in the reviewed
  source. Rebuild the public outputs from it rather than editing the Finder
  by hand. A stale digest, mismatched observation, or unapproved record
  fails the release check.
- Source approval and observed public reachability are separate dated facts.
  The existing 30-day window is a manual review aid, not a freshness
  guarantee or a schedule. An alternate registry confirmation remains
  distinct from direct confirmation.
- A version statement must match the complete release number. For example,
  version 11.0.0 cannot confirm version 1.0.0, and two different versions in
  one observation do not count as confirmation.
- For an unavailable optional component, retain browser-local lookup and
  static public links. The model registry remains an offline benchmark
  record. External AI providers, automatic sync, query storage, and billing
  remain disabled. Connecting a provider would require separate approval
  and independent evidence about its cost, data scope, and fallback.

Run `node scripts/phase22-4-index-release.cjs --check` to verify the receipt.
To assess recorded evidence as of a specific date without changing any
files, use `node scripts/phase22-4-index-release.cjs --review-as-of YYYY-MM-DD`.
Neither command visits outside sources or activates a provider. The
public pages, research facts and published index files are unchanged.
