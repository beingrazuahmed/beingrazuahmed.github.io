# Phase 16.12: Adaptive display acceptance

Test seven CSS viewport profiles across Chromium, Firefox and WebKit: 3440×1440 ultrawide, 5120×1440 super-ultrawide, 1080×1920 portrait, 390×844 folded (touch), 884×1104 unfolded (touch), 960×1080 split-window, and a 1920×1080 CSS viewport at DPR 2 for a representative TV browser. These are browser simulations; they do not certify physical hinges, TV overscan, remote controls, OS window management or display hardware.

Preserve 13 routes and two appearance/text settings (546 observations), 63 interaction scenarios, maximum 2 CSS px document overflow, stable route/heading across resize, unchanged academic data, no unexpected local HTTP or page errors, and input-appropriate navigation. Desktop keeps pointer traversal, endpoints and keyboard focus. Compact layouts must expose their toggle, all navigation links remain keyboard reachable, and link activation must use the compact menu. Save geometry and bounded screenshots. Keep production runtime unchanged while collecting evidence.

## Verified result

[Acceptance run 47011236817](https://github.com/beingrazuahmed/beingrazuahmed.github.io/actions/runs/47011236817) passed the static gate and all 21 browser jobs for candidate `608c772779b7c68bd2ff660c031c03a6a73237e5`. The work was browser emulation only, and no production runtime changed. Phase 16.13 starts from this verified revision.
