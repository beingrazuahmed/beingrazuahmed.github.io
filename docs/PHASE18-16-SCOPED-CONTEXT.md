# Phase 18.16: follow-up context and scoped memory

This is an offline maintainer fixture, not a change to the public Ask Razu
client. It checks a small English, Bangla and Banglish follow-up vocabulary for
approved public metadata, such as asking for the selected dataset's version.

- Only a unique verified record can become the selected context.
- Each in-process session is bound to its original trusted owner and grant.
  State does not cross owners, sessions or instances. Regranting access does
  not revive an old session.
- The only retained state is one public record ID, its evidence token,
  selection time, and remaining follow-ups. It expires after two minutes or
  three recognized follow-ups, whichever is first. Reset or close clears it.
- Ambiguous selections, unsupported details, changed records and withdrawn
  sources do not reuse outdated evidence. A new selection must pass the
  lookup again.

No transcripts, cookies, persistent browser storage, Cloudflare requests,
billing changes or live runtime updates. Reproduce with
`node scripts/phase18-16-scoped-context.cjs --check`.
