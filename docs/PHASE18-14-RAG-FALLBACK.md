# Phase 18.14: offline retrieval and deterministic fallback

The regression harness uses two separate lanes. It does not change the live
Ask Razu script, create an endpoint, use Cloudflare, or make an inference request.

- **Public metadata:** Rebuilds the Phase 18.8 intake manifest and checks the
  export against the canonical catalogue. Returns a local citation only for a
  unique exact match among the five approved metadata records. The two
  same-title cafeteria records must remain distinct. This lane never uses a model.
- **Synthetic retrieval:** Rebuilds the Phase 18.11 evidence fixtures from the
  verified hybrid baseline, checks the citation against the exact reviewed
  record, facet, source, revision and hash, and runs the Phase 18.12 gateway
  and Phase 18.13 model fixture in-process. Provider absence, quota, timeout or
  an unsupported fixture claim may fall back to the independently verified
  local value. Missing or conflicting evidence, a policy denial, and a
  model/version mismatch cannot fall back to an answer.

Run `python3 scripts/phase18-14-rag-fallback.py --check` from the repository root
with Python 3 and Node available (no dependencies to install). The report
records 38 checks and re-verifies the 10 inherited retrieval abstentions. It
does not establish production answer quality or permission to send visitor
questions, portfolio data, or full text to a provider. Keep the $0 ceiling and
existing browser-based answers; any hosted preview is separate from this work.
