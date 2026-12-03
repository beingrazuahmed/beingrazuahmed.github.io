# Phase 19.8: Final Phase 19 evidence acceptance

The candidate is the exact public Phase 19.7 revision
`9ce75a4c62f3446f8251093f5152284c95653350`. This checkpoint adds
an audit script, a byte-level record, and a CI workflow. It does not
change public pages or the Data Hub scope.

## What acceptance verifies

- Rerun all seven preceding Phase 19 checks: catalogue, editorial status,
  relationships, citation/metadata exports, reproducibility, preservation,
  and impact observations. Run the source and public boundaries as well.
- Materialize a separate local Git archive of the exact candidate.
  Remove fourteen derived files from that temporary directory, rebuild
  them from canonical data and historical snapshots, and compare the
  regenerated SHA-256 values with both the archived candidate and the
  branch under review.
- Exercise catalogue search, public relationships, citation and metadata
  downloads, reproducibility and manifest downloads, and the dated
  comparison view with existing desktop and mobile browser tests.
- Retain the five-record permission boundary. A report reflecting
  an existing manuscript status is not an independent journal check.
  Portability is not permission to redistribute source files. No private
  workspace, publisher ingestion, hosting subscription or automated sync
  is enabled.

Rebuild takes place in a disposable directory, never in production or the
worktree being reviewed. Git history is needed for dated observations
and the restoration rehearsal. This report does not certify third-party
counts, external links, paper replication, clinical use, or a separately
stored backup.

Use `node scripts/phase19-8-evidence-acceptance.cjs --check` from a
checkout with the exact candidate revision. Update the pinned revision
and regenerate the report only after an intentional new acceptance review.
