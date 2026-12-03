# Phase 16.11: 4K, 5K and 8K display acceptance

Measure before changing production styles or scripts. Run seven profiles across Chromium, Firefox and WebKit on the verified Phase 16.10 baseline. Use native CSS viewport dimensions for 4K, 5K and 8K and four representative effective viewport/DPR pairs (4K at 125% and 150%, 5K and 8K at 200%). These are browser emulations, not physical display or operating system scaling certification.

Preserve the Phase 16.10 acceptance contracts: 13 routes in two appearance/text-size settings, 26 observations and three interactions per shard, no unexpected local HTTP or script errors, no horizontal document overflow above 2px, complete navigation reachability, academic content parity and working resize without reload. Across all 21 shards this is 546 observations and 63 interaction checks. Record full layout geometry in JSON, while saving centered top screenshots capped at 1920×1080 CSS pixels. No claims of field performance or WCAG certification.

Start with a read-only diagnostic branch. Fix only measured issues; keep the verified public revision and acceptance criteria unchanged during diagnosis.
