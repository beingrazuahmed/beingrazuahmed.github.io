# Phase 18.8: Rights-aware intake, chunking and provenance

This checkpoint stages only previously approved public **reference metadata**
from the canonical [Data Hub catalogue](../documents/data-hub-v1.json).
The existing [Phase 17.11 source policy](phase17-11-ask-source-policy.json)
is still the authority for permission. A public URL or listed license does
not itself grant permission to import a source. The checkpoint does not
fetch a publisher page, download a dataset, import a manuscript or grant
any new use. Ask Razu's public answer engine is unchanged.

## What the intake checks

1. The local catalogue must match a fresh projection of the canonical
   portfolio data byte for byte. A stale or unapproved catalogue fails.
2. Admission requires the exact approved source ID, canonical URL, public
   classification and `reference_metadata` purpose. Field shape, identity,
   record status, policy review date, source lineage and rights evidence are
   checked before any chunk is created. Unknown or extra fields fail.
3. Split each record into two short structured sections: **citation** (title,
   kind, status, identifiers and portfolio locator) and **provenance**
   (source lineage, visibility and the recorded rights). Preserve identifiers
   without splitting them. Each section is capped at 2,048 UTF-8 bytes;
   over-limit sections are rejected, not silently truncated.
4. The [published digest manifest](../documents/data-hub-intake-v1.json)
   records 10 section IDs and SHA-256 digests for five sources, plus the
   exact input file hashes and each source's lineage. It does not republish
   the chunk bodies or article text. Stable IDs identify the record and
   section; the digest changes when its metadata changes. Digests cover
   local metadata, not the external page, dataset or its authenticity.

## Recheck and boundary

Run `python3 scripts/phase18-8-metadata-intake.py --check` with Node
available. The check also verifies a positive reference, rejection of
unsupported purposes, altered URLs, extra fields, stale approvals,
non-public states, fabricated rights and oversized metadata. It verifies
stable section IDs, digest changes, and deterministic ordering. Use
`--write` only after reviewing authorized changes to the upstream
catalogue or policy; then review the manifest diff and rerun CI. A stale
manifest is not permission and must not bypass a fresh policy check.

Full-text ingestion and chunking, embeddings, model-provider processing,
training, and private corpora remain disabled under the current policy.
Phase 18.9 must not assume permission to embed these references or their
linked material. A separate approved scope would be required before
enabling more than an offline synthetic evaluation.
