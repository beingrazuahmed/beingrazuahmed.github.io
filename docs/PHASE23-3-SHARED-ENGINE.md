# Phase 23.3 — Shared intelligence engine integration

10 December 2026 — candidate, not yet deployed. Based on production commit 280661c4268c62154493de1c49dbda8fba2ffaaf.

Move the existing deterministic answer-routing, public metadata retrieval,
language matching, scope guidance, entity resolution and curated responses out
of the presentation layer and into the existing public core. Both the full
assistant and the lazy same-origin floating frame call the same versioned
answer(query) contract. The existing layout, fallback, source anchors and
navigation are retained. The frame remains the interface transport; this is
not a new backend or an LLM.

The core returns a detached result, never caches a visitor query, checks
readiness before answering, and rejects non-string, empty and oversized
direct API inputs. The existing capability registry and five-record metadata
reference policy are unchanged. No new scripts on the public page, model
provider, API credential, storage, remote call, external full-text ingestion,
or billing. The engine is initialized without a document; the static fallback
uses the document only when invoked by the interface.

Acceptance: exact hashed assets, current release contract, existing public
core fallback, intent and reformulation regression tests, direct API and
both-interface parity on 15 questions at 390 and 1440 px, including private
request denial, Bangla/Banglish, no requests or storage mutations, detached
answer results, missing-module fallback and preserved Phase 23.2 experience.
Complete only after exact-revision candidate tests and live deployment.
