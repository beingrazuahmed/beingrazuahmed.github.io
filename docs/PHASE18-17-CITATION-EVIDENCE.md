# Phase 18.17: citation validation, evidence explanations and abstention

This offline test checks exact answers from the five already approved public
portfolio metadata records. It does not call a model or change the public
Ask Razu site.

A supported answer needs a uniquely identified record, an approved metadata
field, an exact value, and the matching citation URL, record, section and
digest from the rebuilt source manifest. A real citation is not sufficient
if the proposed claim is wrong or mixes in an extra fact. An article and
dataset with the same title still require disambiguation.

Abstentions use short English, Bangla or Banglish explanations for ambiguous
matches, unsupported claims or fields, withdrawn records, and citation
mismatches. An abstention does not echo the unverified claim or citation.
Explanations are based on the approved local metadata, not publisher
re-verification or evidence of external indexing.

Run `python3 scripts/phase18-17-citation-evidence.py --check` from the repository
root. Tests use no visitor questions, browser storage, external service,
billing or credentials.
