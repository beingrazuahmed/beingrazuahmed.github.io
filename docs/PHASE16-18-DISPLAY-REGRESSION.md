# Phase 16.18: Integrated display and interaction regression

Run Chromium, Firefox and WebKit under desktop keyboard, compact touch, delayed compact touch and forced-colors keyboard profiles. Observe Home, Publications, Dashboard, Network, the 2D scientific figure and the 3D example's 2D fallback (72 route observations). Repeat four user tasks per shard (48 checks): find publications, change reading text size, read and download figure data, and use the scientific fallback. Collect screenshots, keyboard evidence, exact CSV payload parity, page/HTTP errors, axe findings, and measured task durations.

The degraded-network profile adds deterministic request latency; it is not cellular throughput or native device calibration. Fail actionable serious or critical axe findings and preserve advisory/manual-review entries. Manual review before release still includes visual inspection of the screenshots, screen-reader journeys, actual devices and any unresolved automated findings; no participant HCI or WCAG certification is implied. No runtime changes.

## Result and visual follow-up

[Run 47025028763](https://github.com/beingrazuahmed/beingrazuahmed.github.io/actions/runs/47025028763) passed its static checks and all 12 browser jobs for `5d9d98f6158556da376704314231824fca8e4b61`: 72 route observations and 48 task checks. Representative desktop, delayed-touch and forced-color artifacts showed no axe violations in their sampled six routes; manual-review items remain. Visual inspection showed that a model label crossed into a dengue chart bar. Phase 16.19 wraps long labels and verifies their rendered positions before release. No certification of actual devices or screen-reader use is implied.
