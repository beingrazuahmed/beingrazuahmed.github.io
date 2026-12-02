# Portfolio 4.0 — Full lifecycle automation architecture

## Purpose

Automate all routine, deterministic, authorized and verifiable work across the digital academic ecosystem, not merely the assistant. The operating model is update once, validate automatically, synchronize relevant derived outputs, test, approve where required, release, monitor and recover. Full automation is the coverage ambition for eligible routine operations, not permission for unrestricted autonomy, automatic changes to scholarly truth, publication submissions, destructive operations or spending.

This is a planning document. No new schedules, external service connections, write permissions, AI agents or automatic production deployment have been activated. Existing repository automation remains unchanged. Retain 101 subphases in Phases 16–22 and distribute automation responsibilities across them.

## Current observed automation foundation

Inventory at main 95d5f5f363744c37fd1f70d3f8eb1a6efee4a9db: 39 YAML files in .github/workflows (including historical, candidate-only and current production jobs; the file count is not a count of active schedules).
- prepare-content-candidate.yml: existing guarded content-update branch preparation, isolated fixture tests for forbidden main branch, dirty source, stale revision, deterministic regeneration and no-op repeat. Review and reuse rather than introduce a parallel generator.
- content-release-safety.yml: independent regeneration and exact-byte checks, stale source and corrupt output fixtures, pull request/main checks.
- academic-data-audit.yml: academic consistency, provenance, metadata and exact revision summary; pull request and scoped pushes.
- portfolio-integrity.yml: main scoped pushes, weekly Monday 03:15 UTC integrity/remote advisory, manual dispatch.
- production-quality.yml: main scoped pushes, weekly Monday 03:35 UTC browser/accessibility and Lighthouse; fallback/first-render tests.
- optimize-web-assets.yml: current contents:write workflow can commit optimized assets and HTML/v2-app changes directly to main with git pull --rebase and push. This requires a specific write-path/concurrency review in Phase 17/22; do not silently expand or disable it before replacement is verified.
- Additional workflow files address publications/citations, academic network, research intelligence, annual reports, application packages, certificate previews, performance and asset generation. Audit triggers, permissions, dependency pinning, applicability, duplication, generated paths and release coverage before consolidation.
- Phase 16.6 resource-priority candidate run 46781281248 failed. The production release remains on the verified Phase 16.5 runtime; diagnose and correct that candidate first. The documentation branch is not production runtime.

## Target architecture

Authorized event or scheduled read-only check -> normalized request with unique event ID, source revision, evidence and scope -> classify data/action/risk -> validate and compare against canonical version -> deterministic candidate generation -> dependency-aware task graph -> independent test and evidence bundle -> approval policy -> exact-revision guarded release -> live parity and operational monitoring -> bounded retry/incident queue/approved rollback.

Use GitHub-native workflows and existing scripts where sufficient. Prefer versioned contracts, reusable jobs and explicit status, not an always-running model. A separate authenticated workflow service may be evaluated for approved private/AI tasks only after Phase 17 security review, provider and budget approval. Public assets and indices remain public-approved only. Reuse existing verified tooling before adding infrastructure.

## Automation policy

| Category | Automatic eligible behavior | Review boundary |
|---|---|---|
| Canonical academic updates | Parse owner-approved structured change requests, validate schema, identity, DOI, dates, status, rights, source and duplicate records; generate candidate | New, changed or disputed academic facts, personal details, authorship, reviewer counts and status require authorized evidence; no inference as fact |
| Derived artifacts | Generate affected page data, search indices, structured metadata, metrics, citations, CV and approved exports from canonical records; refresh affected asset versions | No generated rewrite of authored narrative without approval; new public claims require review |
| Evidence assets | Hash, validate, derive optimized copies and previews, confirm references and source integrity | Never overwrite original evidence or publish unapproved/private material; uncertain licenses or identity halt |
| External scholarly monitoring | Authorized read-only checks of public sources, source/date/conflict recording, stale record alerts and proposed changes | No scraping against restrictions, unauthorized account access, automatic publication status changes or invented metrics |
| Quality and security | Static checks, schemas, fixtures, browser/display/accessibility tests, paired performance benchmarks, dependency/security scans and secret detection | No automatic weakening of thresholds or suppression of findings; dependency upgrades and risk exceptions reviewed |
| Intelligence | Rebuild approved public search/indexes, evaluate versioned prompts/retrieval/model/tool outputs, abstain when evidence is missing | No autonomous mutation of canonical facts, private access, external tools or model spend without policy and explicit approval |
| Release | Build and test isolated candidate, record exact commit/tree and artifact hashes, produce review summary, deploy eligible approved revision, confirm live parity | Guard expected main head; no force push; review significant runtime or policy changes, failed tests or conflicts; no unchecked direct production writes |
| Operations | Read-only health checks, bounded retry of idempotent transient failures, deduplicated alerts, incident report and rollback candidate | Destructive rollback or user-visible reversal requires defined policy and approval; never overwrite concurrent academic updates |
| Backups and recovery | Versioned permitted records, tested restore in isolated environment, integrity/retention checks | No private data in public repo or public CI artifacts; retention, encryption, export and deletion policy before private backup |
| Owner productivity | Authorized templates, reproducible analysis jobs, draft reports, review matrices and task proposals; optional opt-in reminders | No automatic email/outreach, manuscript submission, application, publication or other material external action |

## Trigger and cadence design

- Event-driven: scoped canonical record or approved asset change, relevant code/config change, PR, explicit release request. Fan out only affected dependent artifacts and tests. Stop on unchanged inputs; use content hashes rather than timestamps as freshness proof.
- Scheduled: preserve existing weekly integrity and browser/performance checks. Proposed daily lightweight read-only live-health/freshness checks and weekly dependency/security review subject to CI budget and rate limits. Monthly reproducibility and isolated restore exercises where feasible. Use UTC schedules documented in Asia/Dhaka time; do not assert exact execution time for scheduled GitHub jobs. No new cron activation until implementation and approval.
- On-demand: repair candidate, complete regression suite, restore exercise, targeted diagnostics, evidence import and permitted manual override with reason and audit record.
- Avoid duplicate jobs, recursive workflow triggers and expensive blanket matrix runs for trivial changes. Use versioned dependency map, scoped paths, event deduplication and explicit downstream job dependencies. Use an approved dispatch mechanism where ordinary GITHUB_TOKEN pushes do not trigger follow-up workflows. Verify actual trigger semantics before release.
- Run lightweight deterministic checks before expensive browsers or LLMs; concurrency by target branch or artifact; release lock/compare-and-swap for main, cancellation only of superseded safe jobs, bounded retry with backoff and maximum attempts, dead-letter/incident queue for permanent failures. Separate workflow runtime budget from AI/provider budgets; report actual consumption.

## Machine-readable workflow contracts to implement

Event: event_id, source_kind, source_ref, actor/authorization class, revision, requested scope, evidence references, data classification, timestamp and policy version.
Plan: input digest, allowed changed paths, dependencies, risk class, required checks, expected output hashes or reproducibility rule, approval requirements, budgets, rollback plan.
Run: event/plan IDs, exact input/output revisions, job/tool versions, attempt count, task state, evidence/artifact references, test results and limits; do not store secrets or private content.
Release: approved candidate commit/tree, required-check evidence bound to that revision, expected main head, generated asset and content hashes, deployment ID, live parity result, previous verified release and recovery policy.

State machine: RECEIVED -> VALIDATED -> PLANNED -> BUILT -> TESTED -> REVIEW_REQUIRED or ELIGIBLE -> APPROVED -> DEPLOYING -> LIVE_VERIFIED. Terminal alternatives: NO_CHANGE, REJECTED, FAILED, CONFLICT, CANCELED, RECOVERY_REQUIRED. Every state transition validates authorization and prerequisites; failed or missing evidence cannot become success. A later correction generates a new candidate and evidence. No silent retries on integrity/security failures. Keep existing canonical source version immutable while deriving and testing outputs. Record only necessary metadata in public logs; sensitive workflows use separate protected storage.

## Delivery responsibilities within existing phases

| Phase | Automation deliverables |
|---|---|
| 16 | Repeatable performance and display matrices, regression gates, resource budgets, artifact summaries, exact-revision checks |
| 17 | Workflow/credential permissions audit, pinned/reviewed dependencies, secret detection, privacy/rights-aware data classes, security monitoring and incident policy |
| 18 | Approved-public knowledge sync, deterministic and model evaluation, scoped task orchestration, safe tool routing, opt-in private workflow capability only after authorization, cost/latency controls |
| 19 | Canonical scholarly lifecycle event model, evidence ingestion, stable IDs, derivative generation and provenance checks |
| 20 | Structured metadata, sitemap/discovery synchronization, public-only index validation and source freshness monitoring |
| 21 | Reusable CV/career artifact pipeline, consistent approved data, review-before-export and optional opportunity monitoring |
| 22.1 | Inventory existing workflows, ownership, trigger matrix, risk and duplication; establish eligible task denominator |
| 22.2 | Versioned orchestration contracts, dependency graph, reusable validation/release jobs and concurrency policy |
| 22.3 | Canonical update-once and derived artifact consistency, no-op/idempotency and conflict fixtures |
| 22.4 | Public knowledge/index synchronization and provenance; optional authorized integrations, no secret exposure |
| 22.5 | Security, dependency, rights, privacy and operational monitoring; alert routing and budget limits |
| 22.6 | Backup, isolated restore, rollback candidate and guarded recovery drills |
| 22.7 | End-to-end positive/negative regression, trigger coverage, duplicate events, races, stale revisions, outages, retries, permission escalation, cost and user approval tests |
| 22.8 | Exact-release system acceptance, live parity, operational documentation and explicit gaps, ongoing maintenance plan |

## Acceptance and measurement

Establish eligible routine workflow inventory with owner, input/output, expected behavior and risk. Define automation coverage = verified automated eligible workflows / eligible workflows * 100; aspire to 100% of routine eligible tasks, not 100% of human decisions. Record actual baseline and progress, not claims based on number of workflow files. Measure time to quality-matched completion, manual interventions, duplicate edits, deterministic consistency, no-op success, artifact reproducibility, successful valid events, false alarms, mean/p95 completion and recovery times, CI/provider costs, source freshness and operational errors. Proposed goals: >=25% median time reduction on representative owner tasks, 100% tested canonical invariants, zero observed unauthorized writes/disclosure in dedicated tests, no failed critical gate promoted. Test negative scenarios: duplicate event, corrupt evidence, conflicting records, stale main, invalid approval, missing required artifacts, expired token, unexpected file change, provider outage, budget exhaustion, untrusted input/prompt injection, failed live check, partial deployment, restart, recovery with newer concurrent update. Use isolated fixtures for destructive tests. Do not conflate code/check success with actual deployment, live operation or productivity benefit.

## Next action

Preserve production and resolve failed Phase 16.6 candidate. During Phase 17 inspect all workflows' triggers and write permissions (especially direct main write paths), and during Phase 22 consolidate rather than duplicate. Reconcile this documentation branch into the next verified release; no runtime change is made by this plan.

## Feedback-driven and multimodal automation

Integrate the [Advanced Capability Architecture](PORTFOLIO-4-ADVANCED-CAPABILITIES.md) into existing event/plan/run/release contracts. Feedback is an untrusted improvement proposal, not canonical truth or an execution command. Deduplicate, redact/minimize, moderate and classify before review; use only approved aggregates or curated de-identified evaluation fixtures. Voice, images, PDFs and other multimodal submissions require explicit scope and rights, separate permission and resource budgets. Sync conflicts, stale sources, model changes and feedback-derived changes require evidence, validation and guarded release. No autonomous retraining, privilege expansion or unattended publication of unverified content.

## Consolidated implementation reference

See the [final consolidated Portfolio 4.0 execution plan](PORTFOLIO-4-FINAL-PLAN.md) for all 101 subphases, cross-cutting capabilities, the optional private Digital Command Center, operational intelligence, independent comparative benchmarking, priority gates and release protocol. This annex retains detailed requirements; do not interpret planning as implementation or authorization to activate external services.

## Data Hub, visual quality and resilience requirements

The [Data Hub, visual engineering and resilience annex](PORTFOLIO-4-DATA-VISUAL-RESILIENCE.md) and updated [final implementation plan](PORTFOLIO-4-FINAL-PLAN.md) define the central governed Data Hub, public catalogue/private administration boundaries, independent backup and restore strategy, system-wide visual quality, ten final governance/engineering requirements and Innovation & Technology Evaluation Lab. Apply to relevant existing phases without increasing 101 subphases. Backup inventory and recovery readiness begin before structural migration; approved independent storage and actual restore validation are required before claiming backup coverage. Preserve verified canonical records and academic-first visual identity. Planning does not authorize external services or imply completed backups.

## Continuous system maintenance and operations

Apply the [Intelligent System Maintenance & Operations Plan](PORTFOLIO-4-SYSTEM-MAINTENANCE.md) throughout development and production, including maintenance inventory, operational ownership, preventive/corrective/predictive/adaptive/perfective disciplines, approved cadence, incident triage, visual/data/model/security maintenance and recovery evidence. Integrate the proposed maintenance center with the authorized Command Center, Data Hub and backup functions rather than duplicating services. Phase 22 consolidates continuous maintenance, not its beginning. No new schedules or write permissions activated by this document.
