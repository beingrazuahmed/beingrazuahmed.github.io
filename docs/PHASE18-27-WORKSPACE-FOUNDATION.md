# Phase 18.27: optional Digital Command Center foundation

This is an invented in-memory prototype, **off by default**. It does not
deploy a workspace, connect accounts, create a login, expose a public
administrative route, or import private data. The browser-only public
Ask Razu release is unchanged. A future live workspace would need separate
owner approval and would start owner-only, following the Phase 17.4 boundary.

The fixture tests four least-privilege roles across two invented projects:

| Fixture role | Permitted operations |
| --- | --- |
| Viewer | Read approved project summaries and a minimal record view |
| Drafter | Create a reviewable checklist and read only their own tasks |
| Reviewer | Review a draft from a separate identity within the assigned project |
| Steward | Record an internal metadata review state, not publish it |

The prototype rejects cross-project reads and self-approval even if the
same identity has two roles. A changed or withdrawn record blocks review.
Expired grants and revoked identities fail closed. The kill switch removes
active grants without modifying public features. Audit data is limited to
counts by outcome; the committed report contains no user identity, private
records, credentials or task text.

Opaque fixture grants are **not** production authentication, and approval
never writes a real catalogue, sends a message, or starts a sync. No service,
billing, or schedule was created. Reproduce with
`python3 scripts/phase18-27-workspace-foundation.py --check`.
