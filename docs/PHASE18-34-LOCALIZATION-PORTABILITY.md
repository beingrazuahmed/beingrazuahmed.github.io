# Phase 18.34: Localization and adapter portability

This offline rehearsal has explicit English/Bangla display preferences and
standard/plain-text presentation. Preferences are separate per fixture
session, can be reset, and do not infer identity or retain pasted text.
Messages have a language and direction and the same verified public link
in either display mode. This is a response contract, not a new live UI,
assistive-technology certification, or a visitor profile.

A migration rehearsal swaps two bundled deterministic lookup adapters
that expose the same output contract. A 36-case parity suite checks both
display languages, both presentation modes, three input language styles
and no-match cases. An unverified output, unexpected link or missing
supported phrase blocks migration. The plan requires an exact review of
the parity report, supports rollback and rejects stale review after reset.
The review is an in-memory test, not production identity or authorization.

Only the two local fixture implementations can pass parity; no model
weights, customer or visitor data, browser storage, remote provider,
production switch, background job, learning run or payment is involved.
This verifies the migration mechanics only, not portability across real
providers or accuracy of a trained model. The public voice release is
unchanged; OCR and file selection remain off.

Run from repository root:

```sh
node scripts/phase18-34-localization-portability.cjs --check
```

Use `--write-report` after intentional changes and review the JSON diff.
