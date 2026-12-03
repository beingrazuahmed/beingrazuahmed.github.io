# Phase 18.6: Public portfolio entity resolution

Ask Razu now resolves a bounded set of names, journals, published papers and
datasets before ordinary lexical lookup. “How many peer reviews for BSPC?”
uses only that journal's service record, not a portfolio-wide total. The
Data in Brief cafeteria article and its Mendeley dataset share a title. On
that exact title, Ask Razu displays both labeled links instead of picking the
first ranked match. An explicit record type or exact identifier selects one.

## Resolution contract

- People come from existing named public profile pages. Full names, versions
  without honorifics and a few reviewed aliases resolve to those pages. The
  owner's documented public ORCID is supported. The resolver projects names
  and public page links, not contact details, affiliations inferred from
  names, or identity links inferred from surnames or initials.
- Journal entities come from documented review-service rows or published
  article venues. Existing review counts are read from their own rows.
  A venue with no documented journal-specific total is not reported as zero.
- Papers and datasets come from the published records only. The resolver
  recognizes exact titles, reviewed aliases, exact DOI values, and
  record-level PubMed and PMC identifiers already present in the portfolio.
  An article's cross-link to a dataset does not make that dataset DOI an
  alternate article identifier. DOI punctuation is not folded together.
- Explicit entity requests use a validated, read-only route through the
  Phase 18.5 router. Unknown explicit entities do not fall back to a similar
  name or title. Ordinary unmatched text may still use public lexical
  lookup. Private or action requests remain guided by the existing router.

The index is a browser-memory projection of the published portfolio; it
does not fetch sources, copy them into a new canonical store, or upgrade an
accepted or editorial record to “published.” There is no open-ended name
recognition, translation, generative model, or fuzzy identity merge. Query
expansion belongs to Phase 18.7 and must preserve exact identifiers.

## Verify

Run the local benchmark server on port 8765 and
`node scripts/phase18-6-entities.cjs` with Playwright 1.56.1. It checks 22
queries on phone and desktop widths, validates link targets and fragment
IDs, and verifies no network or storage changes while asking. It also
tests a synthetic same-name collision and rejects requests containing
unrecognized fields. The earlier intent, language, preprocessing, baseline
and privacy suites remain in CI.
