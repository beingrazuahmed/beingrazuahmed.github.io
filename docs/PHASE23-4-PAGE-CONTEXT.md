# Phase 23.4 — Context-aware portfolio intelligence

10 December 2026 — candidate, not yet deployed.

Baseline: `b3cb98e5c3b435c21ced9e205cc3631c61fd7f47`, tree `4a4a8f2a62559453e7769f541003214fd7087e54`. Phase 23.3, ICPS book/proceedings, citation downloads and current application package are accepted in production: Pages 48470496580; deployed bytes 48470498529; 61/61 associated production workflows succeeded.

Add a compact, explicit Explore this page action to the already-lazy floating
assistant on Home, Profile, Publications, Conferences and Dashboard. A fixed
public route ID is passed to the shared core through the trusted same-origin
frame; the engine rejects unknown IDs. The contextual response uses canonical
public counts, dated impact snapshots and existing source anchors. Conference
abstract publication is distinguished from presentation delivery. Ordinary
queries, guided prompts, ambiguity and private/action denials keep their
existing behavior. The full assistant does not infer context.

No raw URL, query parameters, fragment, page text, referrer, history, private
data, previous questions, persistent conversation state, new external
retrieval, external model, credentials or paid service. No new public scripts
or public-source policy expansion. Context is limited to this open frame and
destroyed when it closes. This phase does not implement conversational memory.

Acceptance: exact content pins, two viewport sizes × five route contexts,
rendered source/label checks, no query network/storage change, no forwarding
parent query/fragment, invalid-context rejection, scope denial, ordinary-query
parity, existing embedded experience and reviewed visual previews. Require
exact candidate and production verification before completion.

## Validation correction — 10 December 2026

Initial context test 48471988140 reached dialog teardown on the first route,
but checked iframe removal before the asynchronous native close event ran.
The corrected test explicitly waits for completed iframe removal and restored
launcher focus, then checks aria-expanded. It also independently visits each
suggested source and verifies any fragment exists in the rendered page.
No runtime, privacy policy or performance threshold changed.

The first standalone reproducibility check 48472013055 failed on the stale
preservation manifest. Candidate preparation 48471988039 regenerated the
manifest as the only generated change in e5d3ecb03d9a13b20987941db2fd6813958a1732, and its exact-revision browser
and Lighthouse jobs both passed. The test correction is based on that fully
generated candidate so independent release reproducibility can run again.

### Source-link navigation correction

Run 48490484294 reached the independent source checks after passing all five
mobile context/teardown/privacy cases. The first two links to distinct anchors
on publications.html were consecutive; the second returned null from
Playwright goto because it was a same-document fragment navigation, not a
failed HTTP request. Verify every link in a fresh page, requiring an actual
successful HTTP response, exact destination URL and any rendered fragment;
close each page afterwards. No source, runtime or test threshold is changed.
The three standalone reproducibility, academic and boundary checks all passed
on 2d8a029c33e3df86390c25771f4f8ce629265748.
