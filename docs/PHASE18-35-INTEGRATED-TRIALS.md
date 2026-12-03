# Phase 18.35: Integrated research workflow trials

Six invented trials compare two local routes for a manuscript outline,
a response to reviews, and a coauthor update. The direct route stages a
draft for independent review. The milestone-gated route first checks
that the source verification prerequisite is complete. Both routes must
produce the same reviewed artifact. The report records operation counts,
not time or an estimate of productivity on actual manuscripts.

The trial combines the existing workspace permissions (18.27), academic
versioned drafts (18.30), and dependency check (18.31). It checks that a
viewer, a reviewer assigned to another project, the author's own reviewer
identity, or an expired or revoked grant cannot clear the independent
review. Changes to draft or evidence invalidate previews. An incomplete
prerequisite stops the milestone route before a draft is created. A
denied review cannot overwrite an existing decision. The disabled
workspace cannot grant access or open an existing draft.

CI also reruns the offline bounded planner, held-out model comparison,
and localization/portability checks. These are end-to-end fixture trials
and negative permission tests, not live agent or commercial model
benchmarks, a production identity system, or an evaluation against
private data. No accounts, APIs, sending, scheduling, or live workspace
were activated. Public Ask Razu stays unchanged.

Run from the repository root:

```sh
python3 -I scripts/phase18-35-integrated-trials.py --check
```

After an intentional change, use `--write-report` and review the JSON diff.
