# Phase 18.13: Model and prompt versioning (offline)

The offline portion of this checkpoint is implemented. **Live LLM
integration is pending approval and not enabled.** The fixture uses a
deterministic mock, not a trained language model. It does not accept
free-form prompts, make network calls, open a server endpoint, send
portfolio data, or change Ask Razu's live browser logic.

The fixture registry pins two synthetic model–prompt pairs. Each prompt
has a stable release ID, explicit version and SHA-256 digest. Only the
trusted test harness can select the older pinned pair for rollback.
An unknown model or changed prompt cannot silently replace the reviewed
pair. The fixture binds a reply to the exact release, model, prompt
digest and evidence digest. It rejects an unsupported claim even if
the reply gives an otherwise valid citation. Only the three reviewed
invented answer cases run; absent or conflicting evidence produces no
answer. These checks validate a small closed contract, not whether a
real LLM can reliably ground arbitrary text.

Run `python3 scripts/phase18-13-versioned-fixture.py --check`. The
[report](../quality-artifacts/phase18-13-versioned-fixture.json) records
25 deterministic checks, including rollback, version and context
drift, malformed replies, unsupported claims, and defaults that
keep the fixture off. CI also reruns the upstream evidence and
backend contract checks and confirms that no provider can be
selected through the command line.

## Approval gate for a future pilot

Before connecting a provider, record the exact provider and model
version, cost ceiling and limits, approved data fields and purpose,
processing and retention terms, and a way to disable or roll back the
pilot. Check the existing metadata-only source policy rather than
treating a published source as permission to send its contents.
Phase 18.12's real authentication, transport timeout, access control and
egress requirements still apply. No provider account, credentials,
endpoint or billing is configured by this checkpoint. Phase 18.14 can
evaluate retrieval and fallback offline without bypassing these gates.
