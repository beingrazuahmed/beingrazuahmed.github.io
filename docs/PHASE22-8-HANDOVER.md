# Portfolio 4.0: Final acceptance and handover

**Release scope:** the static academic portfolio and its verified public
deliverables, local research tools, and maintainership. The numbered roadmap
ends at **101 checkpoints** across phases 16–22. A checkpoint can conclude
with a tested implementation, a rehearsal, or an explicit decision not to
deploy an optional capability. Completion does not turn research proposals,
experimental adapters, or provisional targets into production features.

## What visitors get

- [Portfolio](https://beingrazuahmed.github.io/) and
  [research case studies](https://beingrazuahmed.github.io/research-case-studies.html):
  academic profile, a record of published work, and case studies that link
  methods and claims back to their evidence.
- [Academic CV and résumé](https://beingrazuahmed.github.io/cv.html#academic-application-centre):
  downloadable PDF and editable versions for applications. Nothing applies
  or sends emails on the owner's behalf.
- [Research Finder](https://beingrazuahmed.github.io/research-discovery.html)
  and [Ask Razu](https://beingrazuahmed.github.io/ask-razu.html): local search
  and read-only guidance over five approved metadata references, not a hosted
  LLM. This is narrower than the full publications portfolio. Static links
  remain available without the enhanced tools.
- Reader guides in [English](https://beingrazuahmed.github.io/portfolio-guide.html)
  and [Bangla](https://beingrazuahmed.github.io/portfolio-guide-bn.html),
  with separate academic correction and private security reporting routes.
  Md. Razu Ahmed reserves rights in his original portfolio work; separately
  licensed and co-authored material retains its own terms.

## Keep it current

| When | What to do | Who decides |
| --- | --- | --- |
| A publication, CV item, research metric or link changes | Verify it at source, update the canonical record, rebuild derived pages and compare the exact diff. Don't silently relabel forthcoming work as published. | Razu approves new academic facts and corrections; the maintainer checks and stages the update. |
| A release, missing page or stale deployment needs attention | Run the [maintenance checks](PHASE22-5-MAINTENANCE.md), then match the successful Pages run to the published commit and compare affected live bytes. Hold a bad release; reconcile before any rollback. | The maintainer checks and reports; authority, access, budget or destructive changes require separate owner approval. |
| Public source evidence reaches its review date | Review the dated [source and index evidence](PHASE22-4-PUBLIC-INDEX-LIFECYCLE.md) manually. The 3 December 2026 observation reaches its 30-day review threshold on 2 January 2027 unless refreshed with new evidence. | The owner or authorized maintainer reviews evidence. There is no automatic refresh. |
| A material update needs a new recovery checkpoint | Keep the Phase 22.6 backup ZIP on an owner-controlled device. Make a new reviewed snapshot when justified, verify its fingerprint and rehearse in a new directory. | Razu controls his copy; the maintainer runs the [isolated recovery procedure](PHASE22-6-RECOVERY.md). |

Additional spending is **$0**. No paid tools, new scheduled checks, always-on
alerting or storage agreements were introduced. Existing repository checks
retain their prior triggers. No secondary owner or 24/7 responder is
assumed.

## Evidence and open limits

The [release manifest](../quality-artifacts/phase22-8-handover.json) separates
historical receipts from the files selected for this release's live comparison.
The earlier workflow inventory measured six of eight scoped activities with
automated evidence. Live parity and the later 30-file independent research-core
restore were manually verified, not converted to automated coverage. The
[regression report](../quality-artifacts/phase22-7-regression.json) records 534
lab route visits and 90/90 scripted browser interactions passed. Proven
SQLite portability does not change the live JSON source.

- Full-site recovery, offsite redundancy, and production recovery
  time/data-loss objectives are not established. The owner backup excludes
  assets and records outside the approved core.
- No hosted LLM, visitor file uploads or OCR, private command centre, live
  database, background content sync, or automatic submissions are enabled.
- Automated accessibility checks and Chromium task replays do not certify
  WCAG compliance or field performance. The [Phase 21.8 notes](PHASE21-8-ACCEPTANCE.md)
  preserve known heading and first-Tab follow-ups. No independent user study,
  field uptime, model benchmark at scale, or admissions/ranking claim is made.

The manifest is historical once this release ships. **Do not rewrite it
for a later update.** Verify it from the accepted checkout with
`node scripts/phase22-8-release.cjs --check`. After a confirmed Pages run,
`node scripts/phase22-8-release.cjs --live RELEASE_SHA` compares published
bytes to the checked-out manifest and checks that the supplied SHA is the
checkout's revision. A later release should record its own evidence.
