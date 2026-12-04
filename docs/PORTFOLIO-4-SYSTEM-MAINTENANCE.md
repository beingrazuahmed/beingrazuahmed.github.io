# Portfolio 4.0 — Intelligent System Maintenance & Operations Plan

## Mission, scope and current status

Maintenance is a continuous system-wide obligation from development through production and eventual migration/retirement, not a final cosmetic task. Establish an Intelligent System Maintenance Center as an operational capability within the optional separately authorized Digital Command Center, linked to the Central Data Hub, automation, visual engineering, intelligence registry and Backup & Recovery Center. Keep the public portfolio lightweight and preserve academic identity, authoritative data, evidence and functionality. No duplicate dashboard or backend unless the need is validated. Retain the 101 existing subphases.

Current evidence: main 95d5f5f363744c37fd1f70d3f8eb1a6efee4a9db has successful Pages, integrity, author/citation and production quality runs. Phase 16.6 candidate run 46781281248 failed; immediate task is diagnose and correct or reject it, not bypass the gate. Existing maintenance foundation includes 39 GitHub workflow files (including historical/candidate-only files; not 39 active jobs), existing docs/MAINTENANCE.md runbooks, automated validation, weekly integrity and quality checks. Audit and reuse these rather than replace proven infrastructure. This plan does not activate new cron jobs, monitoring services, backups, AI agents, private storage, privileged access, paid tools or support commitments.

## Maintenance disciplines and controls

| Discipline | Work and evidence |
|---|---|
| Preventive | Scheduled health and integrity checks, dependency inventory, resource/quotas, risk and technical-debt reviews, backups and restore checks; verify successful checks rather than assuming health |
| Corrective | Triage reproducible defects, isolate root cause, candidate repair, regression tests, reviewed release, live parity, incident review; preserve unrelated work |
| Predictive | Analyze genuine time-stamped failure, latency, resource and error history when enough data exists; calibrated alerts and false-positive review; no invented prediction or mandatory AI |
| Adaptive | Browser/OS/display standards, dependency/provider deprecations, schema/API changes, security and accessibility updates, progressive fallback and reversible migrations |
| Perfective | Task-oriented design, performance, usability, academic discoverability, maintainability and operational efficiency; compare baseline/candidate and reject ineffective changes |
| Security/privacy/rights | Credential and access review, secret/dependency scans, vulnerability triage, consent/retention/deletion, license/provenance verification, approved patching and incident containment |
| Data/knowledge | Data Hub integrity, duplicate/conflict/stale source detection, exact academic status/author/identifier and record consistency, versioning, lineage, verified synchronization, index/source parity; never silently mutate academic facts |
| Intelligence/models | Versioned prompts/indexes/models/tool permissions, held-out quality and citation regressions, drift and uncertainty monitoring where evidence exists, costs/latency and fallback, reviewed updates; no autonomous retraining or unconsented inputs |
| Visual/accessibility | Stable screenshot matrix, typography/spacing/theme/components, charts/evidence quality, keyboard, zoom, contrast and fallback tests, manual review of significant changes; do not mask regressions |
| Infrastructure | Host availability/deployment, DNS/domain/TLS where applicable, quotas/storage/compute, build and pipeline status, API/service compatibility, dependency pinning, bounded retry and recovery |
| Documentation | Keep architectural decisions, maintenance runbooks, owner/permissions, configuration references, known limitations, release evidence, backup and recovery instructions current; no secrets |

## Maintenance Center and operational registry

Maintain a versioned service/asset inventory with owner, authoritative input, dependencies, criticality, data classification, rights, revision/schema version, required checks, actual last successful verification, maintenance procedure, recovery prerequisites, known limitations, next review and lifecycle status. Include pages, datasets, original and derived media, public records, workflows, static hosting, optional authorized APIs/models/storage and documentation. Mark unsupported/not monitored/not tested/stale distinctly from healthy. Identify the responsible role and backup reviewer; do not assume a 24/7 team or commit to unsupported response SLA.

Proposed private administrative view: service health, Data Hub integrity, failed jobs and incident queue, dependency/security findings, performance and visual regression trends, model/index version and evaluated quality, resource costs/limits, backup and restore readiness, feedback backlog, change history, scheduled task status, approval/recovery queue and reviewed improvement proposals. Link to existing evidence and workflow runs. Public transparency may show sanitized actual release/status/changelog only, not sensitive telemetry, secrets, private records or detailed exploitable gaps. Read-only by default; writes require server-side authorization and exact-scope approval. No public admin interface with client-only security.

## Operating cadence (proposed, not newly activated)

| Frequency/trigger | Checks and action |
|---|---|
| Every approved change or release | Canonical/source integrity, generated artifacts, scoped tests, visual and accessibility regression where affected, dependency/security policy, rollback checkpoint/recovery readiness, exact candidate validation and live parity |
| Daily lightweight (if approved and affordable) | Read-only production reachability and release parity, critical local resource/status checks, failed scheduled jobs, authorized source freshness and backup status; incremental approved backup when changed |
| Weekly | Existing Monday integrity/identifier and browser/performance workflows; review failed jobs, vulnerabilities/dependency updates, links and stale sources, feedback triage, cost/resource trends; approved full recovery snapshot |
| Monthly | Data Hub reconciliation and quality review, visual/accessibility spot checks, model/index quality and version review if deployed, permissions/rights/retention review, restore verification, documentation/runbook and technical debt review |
| Quarterly | Independent restore/disaster-recovery exercise, migration/deprecation and compatibility review, representative load tests in isolated authorized environment, usability and benchmark reassessment, evaluate emerging technology and capacity/budget |
| Annually or major architectural change | Full architecture, security/privacy/rights, portability, preservation and lifecycle review; review operational objectives, ownership and independent backup access |
| Incident, security alert or upstream breaking change | Risk-based triage as soon as feasible, contain, verify, repair or disable optional affected feature, recover safely; no waiting for next routine cadence |

Document UTC/Asia-Dhaka schedule where applicable. GitHub schedule timing may vary; do not imply guaranteed frequency or always-on monitoring. Consolidate current jobs, deduplicate and use scoped dependency-aware execution; cheap deterministic checks before expensive browser/model calls. Set approved operational costs/quotas and stop/retry policies before adding schedules. Where a signal is unavailable, record gap and manual check rather than simulate continuous telemetry. New monitoring and notification channels require actual implementation and authorization.

## Incident management and bounded automation

Incident state: DETECTED -> TRIAGED -> CONTAINED (if necessary) -> DIAGNOSED -> CANDIDATE -> VERIFIED -> APPROVED/ELIGIBLE -> RELEASED -> LIVE_VERIFIED -> CLOSED/REVIEWED. Alternate terminal states include FALSE_POSITIVE, NO_CHANGE, REJECTED, FAILED, CONFLICT, RECOVERY_REQUIRED. Bind evidence and decisions to exact revision. Record severity, affected services, known facts, evidence, user impact, owner, next action and recovery; redact logs.

Severity classification (proposed, not guaranteed service response times):
- P0 critical: credible compromise, confidential disclosure, data corruption/loss, site-wide outage or unauthorized action. Stop affected writes or optional service via authorized procedure, preserve evidence, notify approved owner/channel, prioritize containment and recovery; never publish private incident details.
- P1 high: major route/function unavailable, broken release, material academic inaccuracy, serious accessibility defect, high-risk vulnerability. Block promotion, prioritize repair and validate related features.
- P2 medium: localized layout/interaction/quality problem, stale advisory metric, noncritical broken link or performance regression. Reproduce, classify and prioritize based on evidence.
- P3 low: enhancement, cosmetic issue, technical debt and experiments. Review backlog, compare measurable value, defer/reject if unjustified.

Automate read-only detection, deduplicated alerts, classification proposals, diagnostic collection, safe deterministic validation and bounded retry of idempotent transient operations. Generate isolated repair candidates where approved; test negative cases and exact provenance before promotion. Human review for new academic facts, permissions, security exceptions, major design/architecture changes, external actions, costs, deletion, irreversible recovery or ambiguous changes. No autonomous self-modification, unchecked direct main writes, force pushes, silent threshold weakening or hiding failures. Use compare-and-swap/guarded release, conflict detection, scoped retry with backoff and maximum attempts, no loop on deterministic integrity/security failures. Approved rollback is an exact verified candidate that reconciles newer academic updates and required deletions; never blindly restore old data.

## Operational measures and acceptance

Establish baseline and agreed service objectives from actual observations: availability of monitored endpoints (no claimed uptime without measurement), failed/successful eligible jobs, source/index freshness, record invariant pass rate, alert precision and missed incidents, time to detect/triage/recover, repeated defects, open risk and technical debt, dependency freshness, accessibility/visual regressions, error/latency/transfer/memory budget, model quality/cost, verified backup/restore coverage, measured RPO/RTO and maintenance effort. Provisional RPO <=24h and RTO <=4h for eligible core records/public recovery only under assumptions in the Data Hub/resilience annex; test rather than promise. No unsupported response SLA or absolute reliability.

Maintenance definition of done: current inventory and owner; reproducible evidence and risk/impact; verified candidate and exact scope; no unexpected academic, visual, accessibility, security or performance regression; updated documentation, backup/recovery readiness and live acceptance; incident closed only when actual evidence supports it. Record rejected changes and remaining limitations. Assess automation coverage by verified eligible tasks, not number of workflows. Innovation Lab follows controlled experiment review and deprecation/migration tests. Every significant new feature has an ongoing maintenance cost, version/ownership contract and graceful fallback before release.

## Integration into the 101-stage roadmap

16: ongoing performance/display/visual/accessibility maintenance, reproducible diagnostics and regression. 17: security/privacy/rights, supply chain, permission and incident policy. 18: data, model, provider/tool maintenance, quality/latency/cost, safe repair and optional admin controls. 19: canonical scholarly record maintenance, provenance and preservation. 20: discoverability, identifier/link and metadata freshness. 21: usability, professional visual quality, corrections and visitor feedback. 22.1 maintenance inventory and ownership; 22.2 orchestration and authorized operational interface; 22.3 Data Hub maintenance; 22.4 index/model/provider lifecycle; 22.5 maintenance center, observability, incident management; 22.6 independent backup and recovery; 22.7 end-to-end regressions, migration, Innovation Lab; 22.8 operational handover and recurring maintenance acceptance. Maintenance continues after 22.8 without creating additional numbered construction phases. Existing docs/MAINTENANCE.md remains the historical/runbook record; reconcile this planning annex in a verified release.

Status: documented proposal only. No new operational schedules or monitoring activated; existing verified production remains unchanged. Phase 16.6 correction is next.

### Phase 22.5 implementation

The [maintenance check and incident decisions runbook](PHASE22-5-MAINTENANCE.md)
implements a local, on-demand evidence summary and deduplicated manual
triage. The original proposal above describes a broader, unactivated
maintenance center; this release does not install a dashboard, uptime monitor,
notification channel, billing integration, or recovery service.
