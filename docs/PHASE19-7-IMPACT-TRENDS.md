# Phase 19.7: Dated research impact and service observations

[Research Impact Over Time](../research-impact-trends.html) groups
observations already recorded in the public portfolio. It provides
separate charts and accessible tables for ResearchGate interest score
and Mendeley dataset v2 usage, and a two-observation table for completed
year-to-date peer-review assignments. A downloadable JSON contains the
observations, source commits or report editions, and superseded values.

## Comparable observations only

- ResearchGate values are Research Interest Score points, not citations.
  The generator reads the recorded date rather than the commit timestamp.
  If the same recorded day has two values, the later version on the
  same Git history replaces the earlier one in the plotted series. The
  older record remains listed in the JSON, not counted as a second date.
- Dataset usage only compares the same Mendeley dataset DOI and version.
  Usage must equal views plus downloads at each observation, and those
  are event counts, not unique people. The last recorded snapshot used
  PlumX to report Mendeley activity. The page does not add PlumX
  numbers to Mendeley numbers or compare cross-platform totals.
- Completed review assignments compare two 2026 year-to-date report
  editions, not the portfolio's lifetime total. Two dates are not
  sufficient for forecasting.

The charts scale horizontally by elapsed calendar time. Dots mark the
only observed values; the connecting lines have no interpolated data
points. Each summary reports the first and last dated value and their
absolute arithmetic difference. No attribution, causal effect, rankings,
growth-rate claims, or estimates of future values are made.

All source revisions were already public. The build only reads local
Git and checked-in reports, validates matching metrics against current
canonical records and the latest report, and generates static files.
Viewing the page makes no external data request, enables no tracking,
and changes no Ask Razu source permissions or old report contents.
This is not an independent verification of current platform counters.

After a reviewed update to the historical snapshot references, run from
a checkout with those revisions:

```sh
node scripts/phase19-7-impact-trends.cjs --write
node scripts/phase19-7-impact-trends.cjs --check
```

CI checks the exact HTML/JSON, rejects mismatched source or inconsistent
counts, and verifies every table against the actual download at four
screen widths without JavaScript.
