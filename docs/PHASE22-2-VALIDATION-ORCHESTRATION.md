# Phase 22.2: Shared integrity validation

The two workflows documented in the [22.1 inventory](PHASE22-1-WORKFLOW-INVENTORY.md)
now call the same [version 1 action](../.github/actions/portfolio-integrity-v1/action.yml).
The [validation contract](phase22-2-integrity-contract-v1.json) records the callers,
dependency, decision rules and unchanged report output.

- **Portfolio integrity:** scheduled runs retain their external reachability
  checks. A manual run keeps the existing advisory switch and its default.
  Ordinary pushes remain local-only.
- **Production quality:** its browser job remains local-only. The produced
  integrity report stays available to the existing artifact step.
  Browser and Lighthouse gates are preserved.
- **Concurrency:** the production audit still uses its existing latest-run
  policy. The integrity workflow keeps its separate audit history. Do not
  merge the schedules or cancel one workflow based on the other: they have
  different purposes and may use different validation modes.

This replaces duplicate wiring, not the two independent check executions.
Each sees the files from its own checked-out commit. The change grants no
write permission and adds no recurring run. No release or data update is
performed by the shared action.

The historical inventory is still regenerated against its original pinned
workflow files, not relabeled as a snapshot of this newer release. The
release test compares the orchestration to the previous workflow files,
checks the event/flag decision table, and tests the local report without
calling remote endpoints.
