# Phase 18.10: Offline hybrid retrieval comparison

This checkpoint reuses the six invented Phase 18.9 records and the same
18 prompts, then adds ten synthetic exact-identifier challenges. It does
not read a portfolio corpus, create real embeddings, call a provider,
or change the live Ask Razu engine.

| Fixture set | Keyword / lexical | Semantic / dense | Guarded hybrid |
| --- | ---: | ---: | ---: |
| Expected result in top 3, all 18 answerable questions | 14/18 | 14/18 | 18/18 |
| Expected result in top 3, original 12 answerable free-text questions | 8/12 | 12/12 | 12/12 |
| Correct first result, all 18 answerable questions | 14/18 | 14/18 | 18/18 |

The keyword comparison includes exact synthetic ID lookup. The dense
comparison is vector ranking without that lookup. Hybrid's gain comes
from retaining the dense results on free text while adding exact ID
resolution, not from outperforming dense on the original free-text set.

## Ranking and abstention

For free text, the experiment merges the lists using weighted reciprocal
rank fusion: each channel's weight is divided by 8 plus the candidate's
rank in that channel. Weights are 1/4 for lexical and 3/4 for dense;
record IDs break ties deterministically. These are fixture settings,
not production thresholds. Candidate scores below the dense evidence
floor do not qualify, and an uncertain dense result cannot be revived
by rank fusion alone.

A separate literal route preserves synthetic identifiers. Unknown or
malformed identifiers never fall back to a similar record. Two IDs
or a strong disagreement between the ID and the named subject lead to
abstention. The guarded version withheld an answer in all 10 no-answer
cases. Rank fusion without these checks would have returned a candidate
in seven of those cases.

## Reproduce

Run `python3 scripts/phase18-10-hybrid-fixture.py --check`. The command
rebuilds the Phase 18.9 baseline, compares the fixed fixture report,
and checks exact scoring, ordering, conflicts and abstentions. CI also
verifies that callers cannot supply a portfolio corpus through the
command line and that the Phase 18.8 metadata-only policy stays in
effect. The [report](../quality-artifacts/phase18-10-hybrid-fixture.json)
contains fixture IDs, ranks and decisions, not source text or vectors.

This deliberately small evaluation is not an estimate of live portfolio
performance. Phase 18.11 can use its candidate rankings to test reranking
and evidence-context assembly offline; it does not grant new source rights.
