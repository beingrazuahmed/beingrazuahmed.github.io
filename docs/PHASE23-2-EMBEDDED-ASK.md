# Phase 23.2 — Embedded conversational assistant

9 December 2026 — candidate, not deployed.

Adds an explicit Ask a question here action to the five validated floating
launchers. The existing public core runs within a lazily created same-origin
frame using the existing Ask Razu page and compact theme-aware presentation.
No duplicate retrieval implementation, new public routes, external model,
paid API, prompt URL parameters, persistent conversation storage or private
corpus. Questions are independent, not generative or context-retaining.
Closing or returning destroys the frame. Source links require an explicit
visitor action. The full assistant and static topic links remain available.
The frame has scripts and same-origin permissions for trusted first-party
code, not a boundary for untrusted code; it does not grant form submission,
popups or top-navigation permissions to the framed document.

Acceptance requires the existing 23.1 and general candidate checks, dedicated
question, privacy, reset, failure, keyboard and cross-device checks and visual
review of the resulting screenshots. No claim of completion until exact
revision tests, deployment and live verification succeed. No academic facts
changed; the last-updated date remains 9 December 2026.

## Corrected interaction and versioning

The sandbox intentionally omits allow-forms. Native submission was blocked
in the initial browser test; the embedded interface now forwards trusted
button clicks and non-composing Enter events to the existing local submit
handler without native navigation. The stylesheet is pinned by its actual
SHA-256 fingerprint and the release refresh helper updates that pin.
The browser suite covers both submission paths, forbidden native form
permissions and unchanged URL, storage and request state.
