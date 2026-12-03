# Phase 16.11: 4K, 5K and 8K display acceptance

Measure before changing production styles or scripts. Run seven profiles across Chromium, Firefox and WebKit on the verified Phase 16.10 baseline. Use native CSS viewport dimensions for 4K, 5K and 8K and four representative effective viewport/DPR pairs (4K at 125% and 150%, 5K and 8K at 200%). These are browser emulations, not physical display or operating system scaling certification.

Preserve the Phase 16.10 acceptance contracts: 13 routes in two appearance/text-size settings, 26 observations and three interactions per shard, no unexpected local HTTP or script errors, no horizontal document overflow above 2px, complete navigation reachability, academic content parity and working resize without reload. Across all 21 shards this is 546 observations and 63 interaction checks. Record full layout geometry in JSON, while saving centered top screenshots capped at 1920×1080 CSS pixels. No claims of field performance or WCAG certification.

Start with a read-only diagnostic branch. Fix only measured issues; keep the verified public revision and acceptance criteria unchanged during diagnosis.

## Native 8K WebKit navigation diagnostic

Initial acceptance run 47007263711 passed 20 of 21 display jobs, with the static gate green. Native 8K WebKit failed 2 of 26 observations, both on the Dashboard (light/100% and dark/120%). All three interaction scenarios passed; the two observations had zero document overflow and no local HTTP or script errors. The right navigation button timed out during automated locator actionability. This does not establish a runtime root cause. The targeted candidate uses native mouse input on the already visible, hit-tested button and records pre-click geometry/state if it shifts. It retains enabled-state checks, measurable directional movement, endpoint visibility and keyboard focus requirements. Rerun all 21 jobs without changing production assets or acceptance thresholds.

Run 47008768448 again passed 20 of 21 configurations. In the native 8K shard, the harness rejected pointer input even when both the scroll state and enabled state matched, because it required the button center to remain within 0.25 CSS pixels after hover. The navigation button's hover rule translates it vertically by one CSS pixel. Validate the actual mouse coordinate against the live hit target after hover instead. Keep pointer actionability, stable scroll state, measurable post-click movement, endpoint geometry, and keyboard reachability mandatory. This corrects a test assertion; no production code changed.

## Verified result

[Acceptance run 47010152735](https://github.com/beingrazuahmed/beingrazuahmed.github.io/actions/runs/47010152735) passed the static gate and all 21 browser configurations for candidate `fd427ea6013305641218a035fcb352d618f0047d`. The native 8K WebKit case passed alongside the remaining viewport/DPR combinations. This is browser emulation only. No production runtime files changed. Phase 16.12 starts from this verified candidate.
