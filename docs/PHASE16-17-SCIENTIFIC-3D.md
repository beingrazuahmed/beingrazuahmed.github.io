# Phase 16.17: Optional scientific 3D

A theoretical bivariate normal density at correlation 0.65 is an illustrative example, not a fitted model. The opt-in WebGL wireframe makes density height and orientation visible, with user-triggered keyboard rotation and no idle animation. A 2D contour, explanatory text and numerical table remain available with no GPU or JavaScript. The fallback view is verified in all three engines, and Chromium exercises drawing, rotation, reset and the context-loss fallback using software-rendered WebGL. Static checks confirm table and contour math from the same model. This is a branch candidate, not a production release or hardware-specific GPU certification.

## Verified result

[Run 47024020757](https://github.com/beingrazuahmed/beingrazuahmed.github.io/actions/runs/47024020757) passed the static gate and all seven browser jobs on candidate `eb9229c2af52f82304036962dbf257b4f07deff8`. The Chromium software-WebGL path, keyboard rotation, reset and context-loss fallback passed. Firefox, WebKit and Chromium passed both forced 2D and no-JavaScript fallback checks. No live release or measurement of a physical GPU is claimed.
