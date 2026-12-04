# Phase 22.7: End-to-end regression and migration rehearsal

The [lab receipt](../quality-artifacts/phase22-7-regression.json) records the
baseline revision and observed results. The new read-only workflow checks a
scoped push or manual run. It has no schedule, provider integration or write
permission. All browser and transfer assertions use a loopback site. Existing
weekly workflows and production pages are unchanged.

## What was replayed

- The four-profile visitor benchmark repeats the 55 layouts and five scripted
  tasks per profile compared with Phase 21.8. It fails on worse overflow,
  reduced coverage, more heading findings or additional task actions.
- The browser replays Finder with and without JavaScript, Ask without voice
  or its local core, and delayed dashboard report links. The production suite
  checks routes, interactions, rendered targets and automated accessibility
  rules. Existing heading and initial Tab-order findings are not waived or
  claimed fixed. These tests are not field usability or WCAG certification.
- Existing caller-mode tests, Data Hub replay, and governance and planner
  fixtures cover duplicate operations, stale sources, missing evidence,
  local failures, deadlines, restricted scopes, spending and human approval.
  These are controlled tests, not evidence of an active privileged agent.

## Innovation evaluation: portable metadata

Question: can a standard embedded SQL format preserve the five approved
public references without losing order, IDs, versions, or rights? The
baseline is the checked-in JSON; the comparison uses a disposable SQLite
database. The exported JSON is byte-identical after import and reopen.
Duplicate operations don't write again. The experiment verifies atomic
rollback, rejects a competing stale update and rejects unapproved schema,
IDs or rights. No production write or external system is involved.

Decision: **defer SQL adoption**. Portability is proven in this narrow
rehearsal, but five approved references do not justify adding a database to
the static website. Retain JSON and use the same checks if a separately
approved backend is ever needed.

## Payload check

Three public text assets were requested in both identity and gzip modes,
four at a time, with a fixed request count and timeout. All decompressed
responses matched their source bytes. The results compare transfer bytes
only; compression in this local benchmark is not a measurement of energy,
server capacity, production CDN behavior or visitor speed.
