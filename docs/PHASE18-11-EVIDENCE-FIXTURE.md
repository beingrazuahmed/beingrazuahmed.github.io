# Phase 18.11: Offline reranking and evidence assembly

This checkpoint takes invented candidate passages through a deterministic
reranker and assembles a small, traceable evidence packet. It does not
generate an answer, send a prompt to any model, embed any portfolio
source, or change live Ask Razu.

## Method

- Start with the upstream retrieval decision. An abstention cannot be
  revived, and the accepted result must identify the same record as
  the evidence request.
- Verify the candidate against the fixture registry and its checksum.
  Remove unapproved sources, duplicates, mismatched facts, and
  mismatched revisions. A request for the current revision cannot use an
  older one; an explicit historical request is kept separate.
- When approved, in-scope sources disagree on the claim, withhold a
  context instead of letting a score choose the winning fact. For
  agreeing evidence, move higher-priority sources ahead of generic or
  lower-priority results; preserve rank to break ties.
- Attach source, record, fact scope, revision and checksum to each
  included section. Include at most two independent source sections
  and keep the complete structured packet within 700 UTF-8 bytes.
  A mirror from the same origin is not independent confirmation.
  Overlong sections are skipped whole; they are not cut mid-claim.

The source registry, ranking assumptions and rights are all synthetic.
The byte budget is a test setting, not a production prompt or token limit.
Conflict detection here uses labeled synthetic facts, not an inference
that arbitrary prose agrees.

## Results and reproduction

In six answerable hand-built challenges, the unfiltered first result
contained the expected evidence in one case. The guarded reranker found
the expected first evidence in all six. It withheld context in all five
unsuitable challenge cases and preserved the ten abstentions from the
Phase 18.10 hybrid fixture. This setup deliberately places decoys near
the top. It is not a general measure of retrieval or answer accuracy.

Run `python3 scripts/phase18-11-evidence-fixture.py --check`. It also
tests tampered text, malformed requests and upstream record mismatch.
The [report](../quality-artifacts/phase18-11-evidence-fixture.json)
publishes fixture identifiers, checksums and byte counts, not evidence
bodies. CI checks that the code has no command-line corpus input and
that the existing source policy remains metadata-only. Phase 18.12
defines the secure backend and provider-independent interfaces, without
activating a provider or authorizing a new data scope.
