# Ask Razu on-device voice

This optional panel adds a narrow, zero-cost launch of the Phase 18.33
voice path. It does not change Ask Razu's evidence policy or language model.

Voice input requires a browser implementing the unprefixed Web Speech
API's on-device availability check and a matching language already
installed. Checking availability does not start a microphone or install
anything. A second deliberate action starts one request with
`processLocally` set and checked. Stop, tab hiding, leaving the page or
a timeout cancels the request. Only fixed portfolio commands can
produce a link, and the visitor decides whether to follow it. There is
no transcript logging, external fallback or automatic navigation.

Read-aloud speaks fixed guide text only after a click, with a voice the
browser explicitly reports as local. English and Bangla are offered;
available features depend on the browser and installed languages.
Typing and public links remain available. No OCR, computer vision, file
input, paid service or browser account is added.

Browser tests use simulated device capabilities to exercise unavailable
and local-only paths without actual recordings. A separate real-device
compatibility check is needed to claim microphone or voice availability
on any particular device.

Specification: https://webaudio.github.io/web-speech-api/
