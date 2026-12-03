# Phase 22.3: Update once, verify every affected export

In an isolated copy, the rehearsal changes one portfolio-page title at its
source. It runs the existing public builders in dependency order. Nine
outputs reflect that one change; the other nine stay byte-for-byte the same,
including the bibliographic citations. No actual portfolio title, publication,
dataset version, DOI, rights notice or approved source changed in this release.

The Finder’s version labels now come from the reviewed Data Hub records rather
than repeated version literals. The Methods generator checks the version against
both the reviewed record and scholarly metadata before rendering it. This release
does not change the version shown on either page.

## Checks and recovery

- Rebuilding the unedited candidate reproduces all 18 public outputs exactly.
- Replaying the same edit is a no-op. Regenerating afterward produces identical
  bytes. An edit based on stale source bytes stops before overwriting anything.
- If a derived file has drifted, regenerate it from the reviewed source.
  The rehearsal introduces drift in one Finder export, catches the mismatch,
  and confirms the repair does not change the other outputs.
- A code version that conflicts with its dated verification record is rejected.
  Resolve the source and evidence in the reviewed candidate; do not edit one
  downstream label to conceal the mismatch.
- The intake manifest verifies only a changed citation digest for the affected
  record. Other records and all provenance digests remain intact. The synthetic
  title is not stored in the manifest or delivered as a new public data record.

Run `node scripts/phase22-3-data-hub-rehearsal.cjs --check` to replay the
[recorded checks](../quality-artifacts/phase22-3-data-hub-rehearsal.json).
An optional `--write-receipt` refreshes only the test report. The exercise uses
a temporary copy and makes no network requests. It adds no runtime sync,
background schedule, remote write route or broader Ask Razu access.
