# Phase 18.33: Multimodal fallbacks

This offline prototype uses invented adapter outputs to rehearse how text
can remain available while optional voice or visual features fail.

- **Speech input:** English, Bangla and Banglish transcript samples can
  propose read-only commands. Unclear, unsupported or compound requests
  return to text. A recognized command is a preview, not navigation.
- **Speech output:** An explicitly supported local voice can be rehearsed
  with curated text. Unsupported locales retain the text path. No audio
  is synthesized or played.
- **Visual output:** Simulated chart and table extractions are checked
  against reviewed labels, values, order and units. A mismatch falls
  back to the reviewed text, rather than displaying guesses. That text
  is also available without opting into any media.

Consent starts off, applies to one capability within one session, and
requires a separate explicit start. Revocation, a newer request, and
closing the session invalidate outstanding callbacks. The test confidence
cutoffs are not calibrated scores from a speech or vision model.

This phase does not implement real speech recognition, TTS, OCR, or
computer vision, does not certify screen-reader behavior, and changes
no public UI. It opens no microphone or camera, accepts no uploads, uses
no remote provider, and retains no personal input. Ask Razu is unchanged.

Run from the repository root:

```sh
node scripts/phase18-33-multimodal-fallbacks.cjs --check
```

Use `--write-report` only after intentional changes and review the JSON diff.
CI also reruns Phase 18.32.
