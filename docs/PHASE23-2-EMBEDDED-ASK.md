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

## First visual review and correction

All candidate workflows passed at e0b36419bc80f61ca9c7693f4bcd5a21ace134b8.
Review of mobile and desktop answer screenshots showed that focusing the
answer scrolled the composer out of view and repeated quick commands inside
the already guided dialog. The embedded view now omits those duplicated
sections, retains a stationary labelled question composer, and gives the
answer its own scrollable region. The full assistant is unchanged. Reserve
more room for the outer controls and scope notice at mobile heights. Test
composer visibility after each answer, contained answer bounds, zero document
scroll and capture both ready and answered states. New screenshots and all
exact-revision tests must pass before production acceptance.
