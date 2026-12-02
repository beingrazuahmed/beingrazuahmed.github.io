# Phase 16.9 preliminary diagnostic scope

Phase 16.8 run 46801362658 passed verify and exact release staging at 9bb9d88242f4229914daea4758c18d4ce341aa4c. Phase 16.6 remains open: run 46801337965 failed at baseline gzip-byte parity because the smoke script read candidate files; correction c3bcb2a4 has its own run 46801692167. No acceptance gate is waived.

Preliminary diagnostics only: 7 Chromium viewport profiles × 4 themes × 4 explicit/system appearance cases × 4 core routes = 448 observations. Verify exact mode resolution including opposite system preference, theme tokens, core navigation and academic link parity, 16 Network profiles, document reflow <=2px, local errors and keyboard/touch appearance controls. Store evidence by shard. No runtime modifications, no automatic production push. Full Phase 16.9 acceptance must be rerun against the reconciled 16.6/16.8 release and include previous cross-engine, performance, fallback and accessibility gates; actual device evidence remains separate. No claim of completion or physical-device certification.

## Expanded cross-engine acceptance (baseline only)

Run 46803484918 passed all seven Chromium shards (448/448 core theme observations). Expand to 21 shards covering Chromium, Firefox and WebKit across the same seven profiles and 16 appearance settings per route, 1,344 observations. Firefox does not support Playwright isMobile; test its desktop-class viewport with touch capability and use click in place of tap. Chromium/WebKit retain touch/mobile emulation. No physical-device or field performance certification. The same academic parity, document overflow and local error assertions apply to every case. No production promotion and no Phase 16.10 release until the final Phase 16.6/16.8 candidate is reconciled and retested, including performance and accessibility regression.

## Reconciled candidate
Run 46805974210 passed all 21 shards (1,344 planned core observations). Retest the nonblocking single-pair variant with regenerated exact source; compare alongside strict Phase 16.6 cache and first-paint gates. No final closure until both gates pass and production verification succeeds.
