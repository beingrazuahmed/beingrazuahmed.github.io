# Portfolio 4.0 — Future-ready engineering roadmap

Approved direction: comprehensive, evidence-driven improvements, not indiscriminate feature addition. Extend Phase 16 to 19 subphases; retain Phase 17–22 numbering and expand Phase 18 from 24 to 36 subphases. Total 101 subphases; verified 16.1–16.5 (5/101) as of the initial plan. Phase 16.6 candidate 5d258d91cd3dd008490f88745e78e8248b1bcacd, run 46781281248, completed with failure; investigate and correct before promoting the resource candidate. Verified 16.1–16.5 remain unaffected. This document changes no runtime. Reconcile it into the next verified release without overwriting independent changes.

## System-wide product vision (applies to every phase)

Portfolio 4.0 is an integrated, professional digital academic ecosystem. Productivity, professionalism, digital transformation, intelligence and useful technological innovation are cross-cutting requirements, not features exclusive to Ask Razu AI or Phase 18. See the [system-wide product and intelligence strategy](PORTFOLIO-4-SYSTEM-STRATEGY.md), including module responsibilities, architecture, workflow integration, acceptance criteria and innovation governance. Preserve the portfolio's academic identity and people-first design; no global rebranding is authorized. Super Intelligence describes an ambition for coordinated intelligent capabilities and measurable productivity, not a claim of artificial superintelligence. The 101 numbered subphases are retained; apply the strategy within them rather than inflate phase counts. [Full automation architecture and execution plan](PORTFOLIO-4-AUTOMATION.md) defines cross-phase lifecycle automation, triggers, trust boundaries, evidence, controlled release and recovery. The private/public trust boundary and separate approval requirements remain mandatory.

## Phase 16 — Performance, visual stability and display engineering

| Step | Scope and acceptance intent |
|---|---|
| 16.1 | Verified baseline: reproducible route/device measurements |
| 16.2 | Verified shift-source investigation and diagnostic ablation |
| 16.3 | Verified Network rendering stability correction |
| 16.4 | Verified laptop/notebook and Chromium/Firefox/WebKit acceptance |
| 16.5 | Verified narrow reflow on eight routes at 100/120% site text scale; this is not complete WCAG conformance |
| 16.6 | Resource scheduling, image/font delivery; paired compressed benchmarks and content parity; reject ineffective candidate |
| 16.7 | JavaScript/DOM efficiency, parse/execute cost, lazy data and rendering without losing canonical facts |
| 16.8 | Navigation/interaction latency, history/deep links, keyboard and touch, lifecycle cleanup |
| 16.9 | Core cross-device and theme regression; preserve previous acceptance gates |
| 16.10 | HD 1280x720, HD+ 1600x900, FHD 1920x1080, QHD 2560x1440, 16:10 laptop 1920x1200; CSS layout and scaled desktop modes |
| 16.11 | UHD 3840x2160, 5K 5120x2880, 8K 7680x4320; cap content measure, test representative effective CSS viewport and DPR pairs plus raw wide viewport stress |
| 16.12 | 21:9 / 32:9 ultrawide, vertical monitors, windowed/split view, foldable and dynamic viewport, TV-sized layout stress |
| 16.13 | DPR 1, 1.25, 1.5, 2, 2.5, 3, representative 4; OS scaling and browser zoom; SVG, responsive raster, native source quality, correct intrinsic aspect ratio and bounded decode memory |
| 16.14 | Capability-based color/contrast: sRGB default, optional wider gamut, HDR/SDR fallback, forced colors, light/dark, reduced transparency where supported; actual panel testing separately |
| 16.15 | Motion/frame scheduling and energy: reduced motion, background tab suspension, visibility handling, frame-rate independence, low-power fallback |
| 16.16 | 2D graphics: SVG, Canvas where justified, charts, research figures, readable labels, accessible alternative tables/descriptions, print/export and zoom; preserve scientific data |
| 16.17 | Optional scientifically useful 3D: audit existing transforms, WebGL feature detection, bounded render buffer and texture budgets, on-demand loading, context-loss recovery, no-GPU/2D fallback, keyboard and reduced motion; WebGPU/XR only when justified and progressively enhanced |
| 16.18 | Expanded display, browser, accessibility and degraded-network regression; evidence register, manual hardware gaps and explicit exceptions |
| 16.19 | Production acceptance on exact release, live parity, rollback readiness, record unresolved limitations |

## Future-proof capability matrix

Physical display resolution is not CSS viewport width. Example: a 3840x2160 screen at 200% effective scaling may present approximately 1920x1080 CSS pixels before browser chrome and window sizing. Test viewport, DPR, zoom, input, engine and preferences independently. Do not identify LCD, LED-backlit LCD, IPS, OLED/AMOLED, QLED, Mini-LED, MicroLED, E-Ink or refresh rate from user-agent strings or speculative fingerprinting. Panel-specific color, motion, HDR, legibility and burn-in behavior require actual hardware evidence; emulation is not certification. No claim of every device or future technology support.

- Geometry: 320/360/390/430px phones, landscape phones and short viewports; foldable-like widths and split-window resizing; 768/1024 tablet, notebook and wide desktop; tall, 16:10, 21:9 and 32:9. Include representative boundary +/-1px, dynamic browser bars, safe-area insets, orientation/resize without reload and mixed-density monitor changes. Use CSS viewport/container queries and intrinsic grids rather than device brand rules.
- Accessibility: aim at WCAG 2.2 AA; browser text resize to 200%, reflow equivalent to 320 CSS px at 400% zoom on 1280px starting width, text spacing, keyboard navigation, focus visibility/not obscured, skip links, landmarks, screen reader smoke tests and reduced motion. Preserve intentional scroll areas for genuinely two-dimensional scientific content. Existing 120% site control checks alone do not satisfy these criteria. Distinguish automated axe results from manual review and conformance.
- Pixels/graphics: maintain responsive image sources with srcset/sizes where useful, SVG for scalable charts/icons, dimensions and lazy decoding/loading as appropriate; original evidence and data unchanged, no artificial upscaling. Canvas buffer dimensions based on actual display size with explicit pixel/memory budgets. 8K DPR 1 viewport already has about 33 million pixels; avoid multiplying huge full-page buffers by DPR. Use bounded screenshots, tiles/regions, CI sharding and representative pairwise coverage rather than Cartesian explosion. Test high-resolution exports separately.
- Color: meaningful contrast and text labels, not color alone. Default SDR/sRGB; use feature queries and media preferences for optional improvements. Preserve readable print/PDF output, grayscale/forced-colors behavior and high contrast. Test supported preferences without inventing panel simulation accuracy.
- Input and performance: keyboard, mouse, touch, stylus-like pointer where relevant, coarse/fine pointers, no-hover operation, focus restoration, zoom and reduced motion; no animation/3D dependency for scholarly content. Test CPU/network constraints, cold/warm cache, external resource failure, JS-disabled basic content, blocked storage, missing WebGL, context loss, offline-friendly fallback where useful. Never claim offline operation unless tested.
- Compatibility: current Chromium, Firefox, WebKit via pinned Playwright; manually check actual Safari/iOS, Android, Windows/macOS/Linux and display hardware when accessible. Browser-engine emulation does not establish every browser/OS version. Periodically update pinned tools under review; prefer stable web standards, @supports and capability detection over UA sniffing. Keep no unsupported browser-specific dependencies in the required content path.
- Privacy and security by design: no collection of panel details, persistent fingerprinting, GPU identifiers or unnecessary telemetry. Use ephemeral local feature detection. No secret in browser files. Keep dependencies minimal and reviewed, record licensing and permission provenance for images, fonts, figures and 3D data; security controls must begin now, not be postponed to Phase 17. Avoid tracking merely to collect performance stats.

## Acceptance and evidence rules

Distinguish local controlled lab, throttled Lighthouse, live production checks, field CWV (only if sufficient actual field data), and manual physical hardware results. Targets: LCP <=2.5s, CLS <=0.1, INP <=200ms at field 75th percentile where measurable; Lighthouse performance >=95, accessibility >=98, SEO 100 are aspirational lab goals, not guarantees. Measure baseline/candidate under identical conditions; use paired repetitions and report tradeoffs, no threshold manipulation. No unexpected document overflow >2px at tested geometry, no lost controls/records/links, no unhandled page errors or broken local assets. WCAG 2.2 review includes manual criteria; no certification claim. Store exact revision, tool versions, environment, cases, measured output and status (passed/failed/not tested/unsupported). Distinguish unavailable metrics from zero. Record documented limitations. Gate release on meaningful benefit, feature/academic-data parity, scoped changes, regression and live deployment; guarded non-force updates and rollback. Prioritize common high-impact configurations before rare stress cases. No mandatory WebGL, WebGPU, AR/VR, service worker, HDR or 3D feature merely to tick a checkbox.

## Subsequent phases (82 subphases)

17 Security/privacy/copyright/IP (14): audit, headers/CSP within hosting constraints, dependency/third-party security, API credentials, privacy audit/policy/analytics transparency, copyright/rights/licensing, AI source permissions, terms/disclaimers, monitoring and validation.

18 Razu SI / Scholarly Intelligence (36): retain Ask Razu AI as the public assistant; develop an integrated academic intelligence and productivity platform under the expanded [Phase 18 roadmap](RAZU-SI-ROADMAP.md). Super Intelligence is an aspiration, not a claim of demonstrated artificial superintelligence. Original Phase 18.1–18.23 remain, additional 18.24–18.35 productivity and agentic workflow capabilities, original final acceptance moves to 18.36. Public/private separation, model-provider portability, cost limits, permission and human approval, scientific evaluation and verified source provenance are required. No paid service, private data ingestion or external actions without separate approval.

19 Research lifecycle/evidence (8); 20 discoverability (8); 21 career/research positioning (8); 22 governance and sustainability (8). Retain existing detailed maintenance roadmap and subphase definitions. Future work includes source provenance, interoperable metadata, accessibility/SEO, open science, dependency and security monitoring, backups, rollback and periodic regression. No promise of search ranking, external certification or indefinite compatibility.

Total: 19+14+36+8+8+8+8 = 101. This is a living plan, not a list of implemented features.

## Standards references

- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- Reflow: https://www.w3.org/WAI/WCAG22/Understanding/reflow.html
- Resize text: https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html
- Media queries: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using
- Responsive images: https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Responsive_images
- Device pixel ratio: https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio
- WebGL best practices: https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices

## Advanced technology and transparent intelligence

The [Advanced Capability Architecture](PORTFOLIO-4-ADVANCED-CAPABILITIES.md) is a mandatory planning and evaluation annex spanning all seven phases. It expands voice, multimodal interaction, computer vision, deep learning, data mining, synchronization, visitor feedback, public transparency and future technology readiness without changing the 101 existing subphase identifiers. Map each capability to an accountable phase and acceptance gate. Do not imply universal compatibility, unrestricted autonomy, industry-leading status or actual artificial superintelligence without evidence.

## Consolidated implementation reference

See the [final consolidated Portfolio 4.0 execution plan](PORTFOLIO-4-FINAL-PLAN.md) for all 101 subphases, cross-cutting capabilities, the optional private Digital Command Center, operational intelligence, independent comparative benchmarking, priority gates and release protocol. This annex retains detailed requirements; do not interpret planning as implementation or authorization to activate external services.

## Data Hub, visual quality and resilience requirements

The [Data Hub, visual engineering and resilience annex](PORTFOLIO-4-DATA-VISUAL-RESILIENCE.md) and updated [final implementation plan](PORTFOLIO-4-FINAL-PLAN.md) define the central governed Data Hub, public catalogue/private administration boundaries, independent backup and restore strategy, system-wide visual quality, ten final governance/engineering requirements and Innovation & Technology Evaluation Lab. Apply to relevant existing phases without increasing 101 subphases. Backup inventory and recovery readiness begin before structural migration; approved independent storage and actual restore validation are required before claiming backup coverage. Preserve verified canonical records and academic-first visual identity. Planning does not authorize external services or imply completed backups.
