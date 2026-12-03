# Phase 18.32: Career evidence and opportunity matching

This offline rehearsal checks that the CV data used by the portfolio agrees
with the public publication cards for five selected records. It compares
title, publication stage, author or contributor role, and record kind.
Published records must have the matching DOI; the cafeteria dataset keeps
its separate version and contributor role. Accepted and under-revision
articles cannot count as published. This checks internal consistency,
not independent confirmation from a publisher or a full CV certification.

A fictional opportunity must be open, reviewed within 14 days, have a future
calendar-date deadline, and be explicitly fee-free before it can be
shortlisted. All specified topic requirements must have public evidence.
The result explains the match by linking to the supporting records. A match
is for manual review: it does not establish eligibility, funding, or a
confirmed opening. The sample dates and freshness limit are test inputs,
not a live monitoring policy.

No opportunity source is contacted. Nothing is sent or submitted; no
analytics, provider, schedule, public UI, or Ask Razu scope is changed.

Run from the repository root:

```sh
node scripts/phase18-32-career-evidence.cjs --check
```

After an intentional change, regenerate with `--write-report` and review the
JSON diff. CI also reruns the prior milestone tests.
