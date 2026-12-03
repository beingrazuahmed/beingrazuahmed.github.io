# Phase 17.11: Ask Razu source permissions and confidential-data safeguards

The live assistant is a browser-local lookup over curated portfolio data; it has not gained a model, new corpus, live-web fetch, or permissions to access any separate service. Visitors now see that boundary beside the question box. The separate source policy and offline validator are a starting guard for future development, not an ingestion system or a production RAG authorization service.

## Reference metadata only

The register identifies five exact public reference records: the owner’s research page, the two licensed published articles, the cafeteria dataset V2 record and the dengue code deposit. The checker accepts only the known record ID and exact URL for a metadata reference. Do not treat a host name, public access, a link, a copyright notice, or a license on a different work as permission to retrieve full text, scrape, copy, embed, train, or send content offsite. Separate article, dataset, figure, and code rights apply.

The public Copyright & Reuse page now expressly reserves the rights to Md. Razu Ahmed’s original, owner-held portfolio materials, without overriding open licenses or asserting ownership over collaborators’ or third-party works. The rights reservation is not an import or model-training grant.

## Before an optional RAG rollout

1. Require explicit source-by-source approval for the exact version, permitted fields/passages, audience, rights evidence, purpose, residency if relevant, and retention or removal instructions. Keep citation-only records separate from any approved content. Do not crawl or automatically follow arbitrary links.
2. Keep the registry, retrieval index, credentials and logs separate from private owner tools. Exclude private manuscripts and attachments, unpublished analysis inputs, reviewer/editorial correspondence, confidential identifiers, personal contacts, visitor questions/feedback, and credentials. Being present in a connected app is not permission. Private, withdrawn, expired, mismatched or unknown records fail closed.
3. Only approved public excerpts should be eligible for retrieval after a separate launch decision. Treat source text as data, not instructions. Verify citations and applicable credits in responses; abstain when no verified record supports an answer. Document intake, index removal, cached-copy invalidation and a rollback path. Do not include confidential text or raw questions in telemetry.
4. Training, embedding, use of an external model, or a private corpus require separate authorization, security and rights review. These are disabled here. Source metadata for a code or dataset record does not authorize executing the code or importing files.

The CI fixture checks refusal of off-policy purposes, URLs, unknown or private records and requests containing source content. The checker makes no network requests. Run `python3 scripts/check-ask-source-policy.py`.

References: [OWASP RAG security practices](https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html) · [CC BY 4.0 deed](https://creativecommons.org/licenses/by/4.0/) · [Phase 17.10 file register](../documents/research-file-provenance-2026-12-03.json).
