# Phase 19.2: Editorial status and evidence review

This gate checks every public publication card against the canonical
portfolio record: stable ID, title, display label, editorial bucket and
published DOI where applicable. A journal article in production remains
accepted, not published. Dataset entries form a separate kind and cannot
stand in for a paper. The three published article/dataset rows in the
approved Data Hub also reconcile to their canonical DOI and approved scope.

The checked-in snapshot records what the portfolio already displays. It
does not independently confirm journal dashboards or represent new
editorial notices. An unsupported label, missing card, mismatched bucket,
or changed status snapshot fails review. Correct the canonical record and
its displayed card together only after checking the source and what may
be made public. Do not refresh the snapshot just to silence a failed gate.

## Transition rehearsal

Invented records demonstrate review, revision, acceptance, production,
publication and withdrawal. A proposal must match the exact record and
revision, supply the appropriate type of reviewed evidence, and have a
valid date. Publication requires a publisher record with a DOI in this
catalogue contract. An acceptance or production notice is not sufficient.
A separate fixture reviewer approves the exact proposal; changes invalidate
that approval. Rejection, correction of a published item, and any
retraction require a separately reviewed treatment rather than automatic
downgrades. No real manuscript status changed.

No journal login, email intake, unpublished identifier import, external
lookup, synchronization, schedule or new access is part of this release.
Private evidence can be reviewed separately without committing the
underlying correspondence to a public repository.

Recheck after reviewing source and display parity:

```sh
node scripts/phase19-2-editorial-status.cjs --check
```

For a reviewed change, regenerate with `--write-report` and inspect the
status snapshot diff before shipping. The test receipt is not production
authentication and does not publish anything.
