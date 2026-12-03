# Phase 19.5: Open research and reproducibility guide

The [public guide](../open-reproducibility.html) distinguishes what can
be accessed, which versions can be cited, and what cannot be reproduced
from the public materials alone. Four cases reuse existing portfolio
records: FastICA, CKD, cafeteria images, and dengue forecasting.

- FastICA and CKD point to the existing public guides and benchmark
  resources. The local record does not pin an immutable code release for
  either project, and does not present their notebooks as independent
  replication. Participant audio remains restricted; CKD results are
  not clinical validation.
- The cafeteria dataset is linked as Mendeley Data version 2. Its
  dataset licence notice is separate from the article and not evidence
  about newer experimental data splits.
- Dengue analysis code is linked as Zenodo version 1.0.0. The recorded
  code licence is not a grant to use every surveillance input or article
  figure.
- The guide publishes a portable JSON discovery index derived from the
  existing records and links to the already-public synthetic test
  report. The report reruns locally without contacting the original
  studies or processing restricted inputs.

These are source links and portfolio-generated metadata, not mirrors of
datasets, publisher files, or source repositories. No new licence is
granted. No new catalogue reference was approved, no files were fetched
from publisher or dataset sources, and Ask Razu, OCR and uploads were
not changed.

Validate from the repository root:

```sh
python3 -I scripts/phase18-29-scientific-computing.py --check
node scripts/phase19-5-reproducibility.cjs --check
```

If evidence changes intentionally, regenerate with `--write`, review
the HTML and JSON diff and rerun CI. The tests validate stable inputs,
the two version links, and both no-JavaScript downloads. They do not
exercise offsite repositories or assert independence of the original
research results.
