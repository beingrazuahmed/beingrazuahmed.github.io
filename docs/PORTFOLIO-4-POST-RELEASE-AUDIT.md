# Portfolio 4.0 post-release maintenance

Baseline: the accepted 22.8 release, 379558b909686faa583ea1ce5b8a34cc29a58f88.
This is a maintenance update, not a new numbered phase.

## Confirmed and corrected

- Desktop navigation centered the current menu item with a page-level scroll operation. In Chromium this made keyboard navigation start inside the menu. The renderer now scrolls only the menu itself, and the skip link focuses the main content.
- Enhanced Ask Razu now has a visible top-level heading and an ordered heading hierarchy. Static research links and keyboard use still work when the local assistant is unavailable.
- Sixteen Network profiles now lead with the person's name as their single top-level heading. Without JavaScript, each still shows the person's name and a link back to the Network. Profile records, portraits and links were not edited.
- Current validation and historical release verification are separate. The older receipts were not overwritten. The static publisher-lineage manifest was rebuilt for the new Publications HTML fingerprint; its scholarly exports were not changed.

The targeted test uses a fresh page in each of 166 cases across two Chromium
sizes. It checks a single visible main heading, the first Tab, skip-link
focus, no relevant horizontal overflow, and the Ask/Network no-script fallback.
The release also replays the broader browser and research integrity checks.
See the Actions runs for the exact commit. These are lab results, not a
screen-reader review or WCAG certification.

## Remaining work

Keep 101 checkpoints. Make future updates as maintenance: first verify
academic facts and repair visitor problems; then prioritize a real-device and
screen-reader pass and a broader independent backup of rights-cleared site
assets with an approved destination. A public-core backup is not a full-site
restore. Field speed and third-party availability are outside this local
audit. No hosted model, storage purchase, notification or new scheduled
check was enabled.
