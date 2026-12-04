# Phase 22.5: Maintenance checks and incident decisions

Run `python3 -I scripts/phase22-5-maintenance.py` from the repository, or use the
read-only **Phase 22.5 maintenance evidence** workflow. The report records
the check time, each outcome, and one decision per affected area. The CI run
ties the report to an exact commit. There is no new scheduled job, external
scan, notification, storage, or paid integration. The reporting script does
not change files or contact people. Public portfolio pages stay unchanged.

| Area | Local evidence | Separate evidence, not inferred |
| --- | --- | --- |
| Release | Portfolio structure and local assets | Exact Pages run and live file comparison, or the existing production browser audit |
| Security and privacy | Public boundary, reporting routes and expiry, Ask source policy | Existing browser privacy tests and account-level review |
| Dependencies | Declaration policy and inventory | Dated Phase 17.13 direct-dependency advisory report; neither the offline inventory nor an unavailable report is a clean scan |
| Rights and data | Research file provenance, approved index and provider policy | Publisher clearance and existing copyright/attribution browser tests |
| Operations | Source and approval review dates, provider restrictions | Field uptime, hosting quotas, actual billing and independent recovery |

Pass means only that the named check passed. Missing or contradictory
evidence is not a clean result. A failing local gate means hold release;
an unavailable gate means verify before release. A stale source review asks
for a manual review, not an automatic refresh or a claim that links are broken.
The first two decisions return a nonzero exit code; a stale review alone
does not. Use `--review-as-of YYYY-MM-DD` to replay only the source review dates.
The reporting contact's expiry is always validated against the real UTC clock.

## When something fails

1. Compare the result with the exact commit and, for visitor impact, check the
   deployed release. Record only a minimal private note: time, area, revision,
   impact, review owner and next step. Child output isn't copied into the summary.
2. Confirm severity before acting. P0 is reserved for credible compromise,
   exposure, loss or a site-wide outage; P1 for a broken release, core route or
   materially wrong academic record; P2 for localized defects or stale evidence;
   P3 for backlog improvements. The checker does not declare a real incident.
3. Route internally to the portfolio maintainer for validation and then to the
   owner for decisions involving release, credentials, billing or recovery.
   The existing academic correction and private security reporting paths are
   separate. Nothing here sends a notification or opens a public ticket.
4. Reproduce once using the named check if appropriate, preserve unrelated
   updates, validate the candidate and check live files before closing a release
   incident. Do not repeatedly retry a deterministic failure or apply an automatic
   rollback. Independent recovery coverage belongs to Phase 22.6.

The budget for additional spend is **$0**. Stop if a step would require a payment
method, paid provider, unverified usage-based billing, new access, or an external
notification. This is a limit on authorized spend, not a reading of an account's
actual charges. Existing workflow schedules and public reporting remain unchanged.

See the [maintenance plan](PORTFOLIO-4-SYSTEM-MAINTENANCE.md) and
[maintenance runbook](MAINTENANCE.md).
