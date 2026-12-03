# Phase 18.29: Reproducible scientific computing checks

This standalone suite broadens research coverage without changing Ask Razu or
its source policy. Existing publication-card references identify the topics.
No study inputs, model weights, audio recordings, images, patient records,
provider calls, analytics changes, or deployment are needed.

| Portfolio topic | What the invented fixture checks |
| --- | --- |
| FastICA audio separation | Evaluate alignment using absolute correlation, one-to-one matching, sign/scale/order invariance, and rejection of invalid inputs. No ICA model is fitted. |
| CKD prediction | Detect group overlap, verify training-only imputation, and independently check Brier score and a simple mean calibration gap. Fixed toy scores are not fitted predictions; prevalence is calculated from the toy evaluation labels as a descriptive reference, not a deployable model. |
| Cafeteria image dataset v2 | Keep variants of an image together and reject duplicate IDs, unknown labels, or invalid bounding boxes in a simplified one-box-per-image fixture. This does not audit the real dataset or polygon labels. |

Run from the repository root:

```sh
python3 -I scripts/phase18-29-scientific-computing.py --check
```

Use `--write-report` only after intentionally updating the tests or expected
results, and review the JSON diff. The report is deterministic and pins the
script with SHA-256. CI also reruns the Phase 18.28 and source-policy checks.
A passing report is software verification, not a replication, a claim about
paper performance, a clinical recommendation, or operational decision support.
Real-data validation and any public-facing integration remain separate.
