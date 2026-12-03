# Phase 18.31: Research project operations

An offline rehearsal maps research work to milestones and shows which
tasks are ready or blocked, including the exact unfinished prerequisites.
For example, a fictional handoff remains blocked until both a draft
outline and a results table have current reviewed evidence. Completion
requires a matching review revision; it cannot bypass a prerequisite.
Unknown, circular and cross-project dependencies are rejected.

The same fixture checks what a proposal for a **one-time internal
milestone review** would need. It must name a ready task and exact
UTC time, carry current owner approval for that project and plan
version, and remain in its test window. Changes to the plan or date,
expired approval and attempts to reuse approval are denied. A passing
rehearsal is not a scheduled task.

No real manuscripts, calendars, reminders, background checks, accounts,
external messages, or paid services are connected. The owner and reviewed
artifact metadata are simulated, not production identity or approval
records. The 30-day bound, sample dates and single-run replay check are
fixture rules, not a live policy or durable scheduler. Ask Razu is
unchanged; the portfolio work remains manual.

Run from the repository root:

```sh
python3 -I scripts/phase18-31-research-operations.py --check
```

After an intentional change, `--write-report` regenerates the deterministic
JSON for review. CI also reruns the academic draft-review checks.
