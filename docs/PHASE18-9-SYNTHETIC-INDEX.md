# Phase 18.9: Offline semantic embeddings and index experiment

This experiment builds a six-dimensional latent semantic index in memory
for six **invented** records. It has no input path for a portfolio corpus,
no provider or model download, and no integration with Ask Razu. It does
not create or persist vectors for any real source. The Phase 17.11
permissions and Phase 18.8 metadata-only intake policy remain unchanged.

## Method and result

The calibration set contains 12 synthetic passages, distinct from the
six indexed descriptions and 18 evaluation prompts. The experiment
weights terms with TF-IDF, reduces the calibration matrix with latent
semantic analysis, and ranks records by cosine similarity. A plain
token-overlap ranker runs on the same six records as the comparison.
The full [fixture report](../quality-artifacts/phase18-9-synthetic-index.json)
records the configuration, fixture checksum, rank results and
abstention decisions. It saves no vectors or external content.

| Measure | Result |
| --- | --- |
| Expected record present in first 3 results (12 answerable prompts) | Lexical 8/12; semantic 12/12 |
| Mean reciprocal rank at 3 | Lexical 0.666667; semantic 1.0 |
| Correct top answer after the semantic abstention checks | 12/12 |
| Correct abstentions (4 out-of-scope, 2 mixed-topic prompts) | 6/6 |

A high top similarity alone was not enough: the initial ranker chose the
archive for a prompt that also clearly asked about stargazing. The guarded
result abstains when a second result has strong support even if its score
is not close to the top score. It also checks known vocabulary coverage;
an unrelated question merely containing “telescope” must not be answered
as an observatory question.

These are small, deliberately constructed fixtures with calibration
terms that bridge the test paraphrases. They establish reproducibility
and exercise failure handling. They do **not** estimate public Ask Razu
quality, support a production threshold, or demonstrate a trained model's
generalization.

## Reproduce

Run `python3 scripts/phase18-9-synthetic-index.py --check`. The standard
library is sufficient. The checks validate eigenvector residuals and
normalization, exact-match retention, paraphrase recovery, ambiguity and
out-of-scope behavior, and deterministic report generation. The CI job
also checks that the real Data Hub catalogue cannot be supplied to the
experimental command, and that the existing intake policy still denies
embeddings. Phase 18.10 can compare lexical and dense fusion offline;
production inference and indexing remain separate approval decisions.
