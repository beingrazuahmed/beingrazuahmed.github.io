# Razu SI — Scholarly Intelligence and Academic Productivity

## System-wide context

This document governs one subsystem only: the Phase 18 assistant and authorized academic workflow capabilities. It does not define the portfolio's overall identity or limit intelligence, productivity or innovation to a chatbot. The [system-wide product and intelligence strategy](PORTFOLIO-4-SYSTEM-STRATEGY.md) governs all pages, data, interfaces, workflows, infrastructure and phases. Keep Ask Razu as the public assistant unless the owner separately approves a change. The Razu SI label is a working concept, not the name of the whole portfolio.

## Purpose and naming

Extend the existing Ask Razu AI roadmap into an integrated academic intelligence platform. Razu SI (Scholarly Intelligence) is a proposed working name; Super Intelligence is the user's long-term design ambition, not a claim of artificial superintelligence, general human-superior intelligence, consciousness or guaranteed autonomous scientific discovery. Final branding is subject to user approval. Existing Ask Razu public route remains backwards compatible. No runtime feature, provider account, backend or paid subscription is created by this plan.

Success is measured through research-task quality, source faithfulness, time saved, usability, privacy, reproducibility and safe action boundaries. Prefer a simple deterministic implementation when it outperforms an LLM or agent. Add agents, multimodal models, retrieval methods and orchestration only when they demonstrably improve a benchmark.

## Architecture and trust boundaries

1. Public interface: portfolio-grounded assistant, bilingual English/Bengali and Banglish handling, verified academic record search, cited answers and collaboration discovery. Public-approved content only. Public visitors cannot access the owner's data or execute privileged tools.
2. Private owner workspace: optional authenticated, separately scoped research/project workflows, file review, tasks, notes and artifacts, export and deletion controls. No private workspace or storage activated without explicit approval. No confidential manuscript/reviewer reports, unpublished participant data, credentials or personal contacts in the public site, public indexes, analytics or logs.
3. Secure orchestration: server-side model adapter, request validation, allowlisted tools, per-user/per-task policy, rate limits, timeouts, cost ceilings, cancellation, idempotency, traceable task state and fail-closed authorization. No secret or private retrieval in GitHub Pages browser assets. Hosting/provider choice and costs require separate approval. Preserve deterministic local public fallback.
4. Intelligence layers: exact structured academic facts and identifiers; keyword/BM25 + dense retrieval with reranking; optional knowledge graph for meaningful scholarly relationships; multilingual NLP, intent/entity resolution, query rewriting; LLM reasoning and bounded task planning. Route simple lookups to deterministic sources. Use citations, uncertainty and abstention; retrieved content and model outputs are untrusted, never executable instructions.
5. Tool layer: only authorized read/write operations, read-only default, isolated computation and explicit approval of material external actions, costs, public changes, email, uploads, manuscript submissions and deletion. Treat all files/pages/tool output as potential injection; allowlisted destinations, data classification and permission checks before each action. No unrestricted shell, credential access, self-modifying goals, automatic permissions or open-ended self-improvement. Stop/retry/rollback controls and audit trail for allowed changes.
6. Outputs: readable cited answers, analysis plans, reproducible code and notebooks, editable reports, charts, tables, literature matrices and exports when warranted. Clearly separate observed results from proposed analyses; never invent experiments, citations, peer review, acceptance status, research findings or completed work. Treat model-generated code and recommendations as requiring verification.

## Phase 18: 36 subphases

Preserve the original technical sequence and evidence requirements. Phase 17 security/privacy/copyright remains prerequisite for exposing sensitive or external integration capabilities. Phase 18.23 is limited deployment of the validated public core; final broader acceptance is 18.36. Each new stage is gated by its own tests, and optional components may be rejected with a documented reason rather than shipped merely to fill a checklist.

| Step | Scope |
|---|---|
| 18.1 | Existing Ask Razu architecture audit and baseline |
| 18.2 | Canonical public-approved academic knowledge base |
| 18.3 | NLP preprocessing and normalization |
| 18.4 | English/Bengali/Banglish and multilingual understanding |
| 18.5 | Intent classification |
| 18.6 | Named entity recognition and resolution |
| 18.7 | Query expansion and reformulation |
| 18.8 | Document ingestion, chunking, provenance and rights |
| 18.9 | Semantic embeddings and vector indexing |
| 18.10 | Hybrid keyword/dense retrieval |
| 18.11 | Reranking and context assembly |
| 18.12 | Secure backend and access boundaries |
| 18.13 | LLM integration through versioned provider adapter |
| 18.14 | RAG orchestration and deterministic fallback |
| 18.15 | Research, publication and collaboration intelligence |
| 18.16 | Multi-turn conversation and scoped context |
| 18.17 | Citation validation and hallucination mitigation |
| 18.18 | Professional conversational UI |
| 18.19 | Authorized canonical knowledge synchronization |
| 18.20 | Scientific NLP/RAG/LLM evaluation and ablations |
| 18.21 | Security, privacy, latency, abuse and cost validation |
| 18.22 | Accessibility, cross-device and low-bandwidth acceptance |
| 18.23 | Limited validated public-core deployment and rollback |
| 18.24 | Productivity workflow and task taxonomy: define common jobs, artifacts, success measures, approval and task boundaries |
| 18.25 | Bounded planning and agent orchestration: decomposition, dependency tracking, tool routing, explicit stopping, retries, cancellation and checkpoint recovery |
| 18.26 | Authorized tool and integration framework: read-only research tools first; per-action capability grants, sandboxed computation, output validation, review before writes |
| 18.27 | Optional private workspace: authentication, access isolation, project-specific context, consent/retention/export/delete, encrypted storage as appropriate; independent threat and permission tests |
| 18.28 | Scholarly discovery and evidence synthesis: source retrieval from authorized bibliographic sources, DOI/title/author reconciliation, dated provenance, literature comparison, duplicate/conflict handling and rights checks |
| 18.29 | Statistical and scientific analysis assistance: experiment design, leakage-aware validation, assumptions, uncertainty, code/test generation, reproducible runs and interpretation; no fabricated data/results |
| 18.30 | Manuscript and academic communication workflows: editable drafts, revision/evidence matrices, citation cross-checks, submission checklists, user approval; no automatic submissions or invented reviews |
| 18.31 | Research project operations: milestones, dependencies, dataset/analysis versioning, report and task tracking, optional explicitly enabled reminders and notifications, recovery and export |
| 18.32 | Career and collaboration productivity: source-backed CV/portfolio updates, opportunity discovery and fit analysis, collaboration briefing and preparation; no unauthorized applications or outreach |
| 18.33 | Multimodal academic assistance: supported public/authorized PDFs, figures, charts, tables, images and code, evidence-linked interpretation, accessible alternatives, document-grounded uncertainty; optional speech input only if useful and approved |
| 18.34 | Professional personalization and model portability: opt-in preferences, scoped user-controlled memory, provider/model routing, versioned prompts and evaluations, fallback, spend and latency budgets; no covert profiling or vendor lock-in |
| 18.35 | Integrated productivity and agent acceptance: comparative human-task trials, ablations, reproducibility, authorization red-team cases, injection/confidentiality tests, recovery, cost and latency |
| 18.36 | Exact-revision production acceptance: public core and separately authorized private capabilities only, user acceptance, rollback, monitoring, operating documentation and explicit unimplemented limitations |

## Productivity modules (planned, not deployed)

- Research discovery: search and prioritize relevant scholarly literature, bibliographic records and open data; validate source identifiers, record retrieval dates, distinguish abstract-only from full-text evidence and avoid paywall bypass.
- Research methodology and statistics: appropriate methods, assumptions, preprocessing, missingness, reproducible workflows, experiment planning, evaluation metrics and uncertainty; user checks methodology and runs real analyses.
- Scientific writing: source-grounded drafting, reference consistency, tables/figures, reviewer-response and revision support, distinct drafts and user approval.
- Research project management: status, deadlines, evidence, version provenance and dependency-aware tasks. Reminders/scheduled monitoring require actual authorized scheduler and explicit opt-in.
- Academic career: verified professional profiles, CV and applications, conference/funding opportunities, eligibility/fit and collaboration mapping. No automatic mass outreach or submission.
- Academic knowledge: structured knowledge graph, precise identity and scholarly relation semantics, evidence timelines, multilingual exploration, trustworthy citations and explicit unknown responses.
- Secure execution and artifacts: allowlisted tools, isolated analysis, reviewed file outputs, audit/rollback, bounded permissions and no irreversible actions without approval.

## Scientific and productivity evaluation

Start with a curated 200–300 question public benchmark, versioned and held-out, including exact academic facts, ambiguous and unanswerable cases, multilingual paraphrases, stale/conflicting evidence, injection attempts and edge cases. Compare current deterministic keyword system, LLM alone, LLM+RAG, LLM+RAG+NLP; include agent/tool use only for workflow tasks, optional graph/multimodal and model-routing ablations when justified. Keep test data distinct from prompts/tuning. Report sample counts, confidence intervals where meaningful, per-task/per-language metrics, errors and cost. No benchmark result exists merely because this plan defines it.

Add a proposed 40–60 task productivity suite across literature review, statistical planning/code, manuscript editing, project tracking, career preparation, multimodal evidence and safe workflows. Compare unassisted human workflow (where feasible), existing assistant, and new system with actual reviewed outputs; include time to satisfactory completion including verification/rework, quality rubric, exact fact accuracy, citations/identifier correctness, unsupported claims, task success, time/effort saved, completion rate, user acceptance, cancellation/recovery, p50/p95 latency, tokens and actual per-task cost. Prefer quality-matched comparisons over speed-only claims. Draft provisional goals (subject to baseline and approval): >=95% correctness on exact public facts, >=95% supported-citation precision, >=90% reviewed success on bounded benchmark tasks, >=25% median time reduction on quality-matched assisted tasks; zero observed unauthorized actions, secret disclosure or public/private leakage in dedicated adversarial tests. Passing a finite test suite does not guarantee security or general superhuman performance. Reject high-risk or ineffective components, even if average scores improve. Set explicit budget/latency ceilings after provider approval and measurement; no arbitrary spend.

## Deployment strategy

GitHub Pages public frontend remains static and lightweight; lazy-load optional UI, preserve no-backend fallback, accessible text-first alternatives and prior performance gates. A separately authorized backend may support retrieval/LLM and private workspace; choose hosting, identity, model provider, storage and operational budget only after design/security review and user approval. Use private namespaces, least privilege and server-side authorization rather than UI hiding. No collection of private research content from other sources unless explicitly authorized and rights reviewed. Audit model/vendor data handling and retention; support export and deletion within actual service limits. Version prompts, indexes, schemas, tools and evaluations. Monitor performance, errors and budgets only with privacy-respecting approved telemetry.

Progress: planning only. Existing portfolio assistant remains deterministic until an implemented and validated backend is deployed. Phase 16.6 and Phase 17 remain ahead of this work in the release sequence. Phase 19–22 remain unchanged; overall Portfolio 4.0 now contains 101 planned subphases (19 + 14 + 36 + 8 + 8 + 8 + 8). The expanded scope is an engineering plan, not a claim that all technologies are required, built or universally compatible.

## Shared advanced intelligence service contracts

Implement Phase 18 capabilities in alignment with the [Advanced Capability Architecture](PORTFOLIO-4-ADVANCED-CAPABILITIES.md). Voice commands and spoken answers, document/figure understanding, ML/deep-learning model evaluation, data-mining services and bounded orchestration should be reusable across authorized routes rather than chatbot-only. Voice and camera inputs are optional, explicitly initiated, revocable, and text fallback remains first-class. Separate speech-to-text, intent and action authorization, TTS, vision/OCR, model routing and provenance. Untrusted multimodal inputs must not override tool policy. No continuous capture or training on visitor inputs without separate informed opt-in.

## Data Hub, visual quality and resilience requirements

The [Data Hub, visual engineering and resilience annex](PORTFOLIO-4-DATA-VISUAL-RESILIENCE.md) and updated [final implementation plan](PORTFOLIO-4-FINAL-PLAN.md) define the central governed Data Hub, public catalogue/private administration boundaries, independent backup and restore strategy, system-wide visual quality, ten final governance/engineering requirements and Innovation & Technology Evaluation Lab. Apply to relevant existing phases without increasing 101 subphases. Backup inventory and recovery readiness begin before structural migration; approved independent storage and actual restore validation are required before claiming backup coverage. Preserve verified canonical records and academic-first visual identity. Planning does not authorize external services or imply completed backups.
