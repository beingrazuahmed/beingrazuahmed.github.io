# Phase 18.19: authorized synchronization and source freshness

This is an offline preflight for the five already approved public metadata
references. It rebuilds their local policy-gated manifest and validates the
citation and provenance digests. It neither connects to external services nor
changes public records.

- The 30-day threshold is for reviewing the **local approval**, not evidence
  that a publication, dataset, DOI or provider has been checked externally.
  Missing, invalid or future review dates are treated as uncertain.
- A digest change requires human review. A missing baseline, withdrawn source,
  substituted URL, broader use or request to fetch, publish or schedule does
  not authorize an update.
- Only a read-only inspection of an exact approved reference is allowed.
  No background schedule, automatic synchronization, credentials, billing
  changes, provider calls, or writes to the catalogue are part of this phase.

Run `python3 scripts/phase18-19-source-freshness.py --check` from the repository
root with Python and Node installed. The report uses a fixed historical date
for reproducibility, not as a claim that the sources were just checked.
