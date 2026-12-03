# Phase 21 final acceptance

The audit replays visitor journeys against the current candidate without
writing to any forms, sending email or applying to opportunities. The
benchmark repeats the same four Chromium profiles and five actions used at
the start of Phase 21. The recorded number of actions is a scripted result,
not user study data or measured completion time.

- The 21.1 historical snapshot is unchanged. Its live regression check now
  permits additional routes and improvements, while rejecting reduced route
  coverage, worse document overflow, more heading findings, or longer
  scripted visitor paths.
- The production audit now waits for the deferred annual report to mount
  before inspecting the dashboard. A separate test loads the annual report
  hash directly on mobile and notebook, deliberately delays the report
  script, and checks all three dated download targets. It does not replace
  the link check with an exception or change the annual report.
- The release tests check the earlier Phase 21 journeys and validate the
  four dated application downloads, the sources they cite, and the separate
  classification of a forthcoming article. They also repeat the Phase 20
  output validation and verify that the public Ask Razu source limit is
  unchanged.
- The automated browser and CSS overflow checks are not a screen-reader
  assessment, field performance measurement, or WCAG certification. Open
  legacy findings are the first visible Tab position on five landing pages,
  one missing visible top-level heading in the enhanced Ask Razu view, and
  duplicate top-level headings on 16 detailed Network profiles.

See the [machine-readable release receipt](../quality-artifacts/phase21-8-acceptance.json)
and [four-profile benchmark snapshot](../quality-artifacts/phase21-8-visitor-benchmark.json).
