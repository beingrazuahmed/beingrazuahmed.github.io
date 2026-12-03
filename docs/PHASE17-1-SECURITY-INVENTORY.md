# Phase 17.1: Repository permissions and trust boundaries

This checkpoint is a read-only source inventory and a scoped
least-privilege change, not a penetration test or security certification.
It supersedes the original review branch without bringing over old
portfolio files.

## Scope and findings

- Treat GitHub repository access, Actions jobs, and public Pages delivery
  as separate layers. Workflow token scopes are declarations, not proof
  that a job can change settings or that a protection rule is absent.
- Inventory workflow triggers, job/workflow token permissions, checkout
  credential retention, and pinned actions. Flag direct repository writes
  for review, and record only external resource origins from static HTML.
  The script does not execute workflows, contact those origins, read or
  print credentials, or establish permissions enforced outside the repo.
- The main baseline had 99 workflow definitions and 128 jobs, 20 jobs
  declaring write capability, and eight jobs containing a literal direct
  push to main. After adopting the annual-report change and adding this
  inventory, the candidate has 100 workflows and 129 jobs, 19 write jobs
  and seven literal main pushes. Counts are conservative static indicators,
  not proof of all possible writes or effective GitHub policy.
- Public Pages and browser-local Ask Razu must not use private manuscript,
  reviewer, or credential data. Production use of new integrations, paid
  inference or a private workspace requires separate review. This change
  does not enable them, change repository settings, or add a schedule.

## Annual-report hardening

The November and December annual-report builders now produce candidate
artifacts and preview pages, not commits. The workflow uses a read-only
contents token, does not persist checkout credentials, and has no direct
production write. Immutable historical sources reproduce both published
editions and compare the complete structured data. Checksums verify
each generated candidate; PDF and Word bytes need not reproduce across
platforms. The existing public reports, navigation, generator source,
and report data are unchanged. A new publication requires a separate
reviewed update.

Run the inventory in a trusted repository checkout with PyYAML 6.0.3:

```sh
python3 scripts/phase17-1-security-inventory.py --self-test
python3 scripts/phase17-1-security-inventory.py
```

Remaining repository-wide hardening is separate: review the other
production-writing jobs, older dependency pins, and repository-level
protections one change at a time so report publishing and asset generation
are not disrupted. This inventory uploads no private records or secrets.
