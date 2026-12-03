# Phase 18.36: Exact-revision release acceptance

The release review pins the Ask Razu entry, its directly loaded scripts
and styles, the publications page and the boundary policies in the JSON
acceptance record. The candidate is the portfolio revision immediately
before adding this acceptance record. Its public behavior is unchanged
by this commit. The hashes protect the reviewed set, not every file or
transitive request on the entire portfolio.

The public release stays browser-based and read-only: public answers,
public navigation and optional on-device voice where supported. Scope
remains metadata-only. No online model, external inference, OCR, uploads,
query storage, or private workspace is enabled by this acceptance.
The private command center, model and agent workflows remain offline
fixtures, not a production integration or certified live security setup.

## Recovery rehearsal

Browser checks temporarily block the voice script then the public core.
Typed questions remain available without voice. Without the core,
keyboard-accessible static links still reach public records. Restoring
the tested files and reloading brings back the full public controls
without a production rollback. The suite also reruns public fallback,
device simulation, query privacy, integrated approval and repository
boundary checks.

If a live release regresses, first verify the deployed files against
the acceptance record and determine whether the CDN or a newly changed
asset is responsible. Retain public static links when interactive assets
are unavailable. Restore only the affected, known-good public runtime
files after comparing the current main revision; do not reset the entire
branch or roll back unrelated portfolio content. Recheck the browser
behavior and live hashes after recovery. This rehearsal makes no change
to the running site.

Run from the repository root:

```sh
node scripts/phase18-36-release-acceptance.cjs --check
```

This is a point-in-time gate. A purposeful change to the pinned scope
requires a new reviewed candidate and refreshed artifact, not silently
regenerating the old record. The checklist does not establish physical
microphone compatibility or certify any feature that has not gone live.
