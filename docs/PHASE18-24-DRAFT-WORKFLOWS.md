# Phase 18.24: productivity and task workflow architecture

Four offline templates turn an exact approved portfolio reference into a
reviewable checklist: citation verification, a research outline, planning a
portfolio update, and preparing for a potential collaboration. They do not
infer contributor roles or accept free-form requests, private records, or
contact details.

The workflow is **draft → evidence checked → awaiting review → approved
draft**. A distinct reviewer can decline it; the owner can cancel it while
pending. An approval applies to one task and revision. An edit requires a
fresh review, and a withdrawn or changed evidence record invalidates the
draft. The fixture tests a 30-second review window; this does not configure
a timer or a live workflow.

No UI or live integration is provided. No inbox, external messages, site
edits, background jobs, provider calls, or payments. An approved draft is
still a draft. Reproduce with
`python3 scripts/phase18-24-draft-workflows.py --check`.
