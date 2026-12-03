# Phase 18.22: cross-device and low-bandwidth Ask Razu

Visitors no longer see an empty main area while a slow connection loads the
interactive assistant. The initial HTML shows direct, JavaScript-free links
to already-rendered publication records and citation formats. Ask Razu uses
system fonts rather than fetching a remote font stylesheet. Its existing
scripts are deferred in dependency order. If a visitor had focused a
fallback link when the interface replaces it, focus moves to the question
field instead of being lost.

The regression exercises a 320 px phone, short landscape phone, tablet and
wide desktop. It verifies keyboard focus, reduced-motion compatibility, no
horizontal overflow at the tested sizes, and that local answers still work
after a loaded page loses its connection. It also verifies the initial state
with JavaScript disabled and when the main script is delayed. Chromium runs a
simulated 250 ms, 90 kB/s connection during delayed boot; this is not a claim
about real-world page load times.

The direct HTML/CSS/JS gzip budget is 350 KiB. This budget excludes media and
subsequent navigation. The static fallback does not imply that the interactive
assistant works on a first visit with no connection. No hosted models, billing
changes or provider integrations are involved.
