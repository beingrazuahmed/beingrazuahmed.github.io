# Phase 18.20: offline scientific comparison and model registry

A fixed, authored synthetic benchmark compares lexical NLP, statistical LSA,
a tiny two-hidden-layer neural classifier, and guarded hybrid retrieval. The
26 retrieval questions were held out from both the reused training corpus
and the earlier development fixtures, but were not independently blinded or
drawn from visitor traffic. The separate 10-case typed-evidence track checks
exact claims, citations and safe abstention; it is not free-form retrieval
or LLM quality evaluation.

| Retrieval method | Correct selections (16) | Correct abstentions (10) |
| --- | ---: | ---: |
| Lexical | 12 | 5 |
| LSA | 11 | 7 |
| Tiny MLP | 0 | 10 |
| Guarded hybrid | 15 | 10 |

A model that refuses everything is not useful: the MLP found some good
candidates but never passed the fixed confidence gate in this run. The
hybrid includes an exact-identifier route, unlike standalone LSA and MLP;
that is a product-level difference, not evidence that one underlying model
is intrinsically better. The typed-evidence track returned five exact
answers with their reviewed citations and abstained on five unsupported
cases. Read ranking, wrong-answer and slice counts in the committed report.

The registry pins method versions and separates measured methods,
the Phase 18.13 mock contract, and unmeasured hosted models. No hosted
LLM was called and no benchmark winner was deployed. English invented
fixtures do not establish Bangla/Banglish, real portfolio, or production
quality. No weights, visitor data, provider credentials or billing changes
are involved. Run `python3 scripts/phase18-20-heldout.py --check`.
