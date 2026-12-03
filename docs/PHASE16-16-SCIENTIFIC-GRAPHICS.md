# Phase 16.16: 2D scientific graphics and accessible exports

A separate candidate page demonstrates a responsive SVG, a human-readable summary, a semantic table, and downloadable SVG/CSV. Its four aggregate values are from the national 2025 forecast comparison in [Haque et al. (2026)](https://doi.org/10.1186/s12889-026-30204-3). The visual uses a zero baseline and does not infer statistical superiority from point estimates. Canvas is not needed for this four-value figure: SVG is clearer and exportable without a new dependency.

Check consistent CSV values and proportional SVG marks, meaningful text and table semantics, no page overflow, a decoded figure, keyboard-operated downloads of the exact bytes, and forced-color/media support. Exercise desktop light, mobile dark and forced colors across three browser engines with site JavaScript disabled. This is a branch candidate, not a live release or accessibility certification.

## Firefox figure rendering follow-up

Initial run 47022028032 reported a combined overflow/intrinsic-width assertion failure in Firefox desktop and mobile. The initial assertion did not identify which operand failed. The candidate now declares the standalone SVG's intrinsic dimensions as well as its responsive viewBox, waits for image decode, and reports overflow, source, native size and rendered size separately. The 2 CSS-pixel overflow limit and all visual, table and keyboard-download checks remain in place. Run the full matrix again before proceeding.

The next run (47022554323) showed that WebKit painted the correct aspect ratio, but reported DOM image dimensions matching the responsive destination instead of the SVG's declared absolute dimensions. Keep exact dimensions as a source-level assertion; verify browser output by drawing the loaded image into a 640×315 pixel probe, checking visually distinct bar/background pixels, and asserting the displayed aspect ratio and overflow. Preserve both keyboard download checks and save geometry evidence on a failed assertion. Do not substitute an intrinsic-width property for decoded, painted output.

## Verified result

[Run 47022946352](https://github.com/beingrazuahmed/beingrazuahmed.github.io/actions/runs/47022946352) passed the static gate and all nine browser jobs for `95376998eeec8a61b9fee95a5c80bdd51b0d7bf8`, including Firefox desktop, mobile and forced colors. This verified rendered SVG pixels, the numeric table, keyboard-operated downloads and responsive layout in the tested profiles. The result was not deployed or represented as accessibility certification. Phase 16.17 continues from this exact branch baseline.
