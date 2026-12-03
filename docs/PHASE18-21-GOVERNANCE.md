# Phase 18.21: offline Ask Razu governance checks

This fixture tests the decisions an eventual release gate needs to make. It
does not attach an LLM, introduce a live endpoint, change site behavior, or
add billing. It separates already approved, read-only local records from an
invented model fixture. The live portfolio keeps its existing local answers.

| Risk | Offline control tested |
| --- | --- |
| Paid or unapproved provider | Strict integer-zero cost; no provider, billing, write or scheduling operation |
| Private or broader data use | Exact allowlisted metadata or invented case IDs; raw queries rejected; no transcript retention |
| Misapplied consent | One-use approval bound to the specific request and principal; expiry, revocation and replay checks |
| Unsafe or excessive work | Two calls per fixture actor, three per fixture run, with no automatic retries |
| Slow or invalid model | A simulated 80 ms deadline and discard of failed or unsupported fixture output |
| Release incident | Reviewer kill switch stops the mock while verified local records remain available |

The thresholds are fixture settings, not measured production latency or
configured live rate limits. Approval is modeled with trusted in-process
handles, not user authentication. Counters track fixed decision codes, not
visitor text. There is no automated authorization to send real records or
visitor questions to a provider. Run
`python3 scripts/phase18-21-governance.py --check`.
