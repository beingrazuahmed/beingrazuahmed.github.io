# Phase 18.12: Provider-independent backend contract

This checkpoint implements an in-process, default-off gateway and two
mock adapters. There is no HTTP listener or public route. No provider
account, API key, billing, network client, third-party model, or real
corpus is configured. Live Ask Razu still uses its existing browser
logic and makes no requests to this gateway.

## Tested contract

The gateway receives a JSON frame with exactly `version`, `scope`,
`operation` and `args` plus a separate principal from the trusted test
harness. The only scope is `synthetic-offline-only`. Client JSON
cannot set an identity, provider, endpoint, prompt, access grant, or
execute a new operation. The allowlist is:

- `fixture.health`: reports fixture mode, with network and writes disabled.
- `fixture.reference.get`: reads one invented reference by exact ID.
- `fixture.evidence.preview`: returns an approved test case's source
  section IDs and checksum. A conflict stays a conflict; the adapter
  does not produce a generated answer or expose evidence bodies.

Both ports use the same typed invocation: operation, an optional exact
fixture identifier and a deadline set by the gateway. The mock tool
and mock provider can be swapped in the harness without changing the
gateway. No runtime adapter selector is exposed.

The contract checks request size and exact JSON shape, rejects duplicate
fields and unauthorized operations, applies a simple per-principal
quota, validates adapter output against the permitted fixture response,
and withholds a late result. Failures return generic status codes with
no raw input, exception details or automatic retry. Only aggregate
outcome counters are retained in the harness. The deadline test verifies
that a late mock response is discarded; it cannot cancel a blocking
call in a future network transport.

## Evidence and remaining gates

Run `python3 scripts/phase18-12-adapter-contract.py --check`. The
[reproducible report](../quality-artifacts/phase18-12-adapter-contract.json)
records 23 local contract cases. CI also reruns the existing metadata
admission and evidence checks and confirms provider settings cannot be
supplied on the command line.

Trusted fixture identities are **not real authentication**. The quota is
in memory, not suitable for multiple processes. A deployment would still
require a real identity boundary, transport-enforced request limits and
timeouts with cancellation, rate limits that work across instances,
least-privilege credentials and egress rules, independent review, and
explicit approval of the provider, model, costs, retention and data scope.
The Phase 17.11 metadata-only policy remains in force. Phase 18.13 is
LLM integration subject to that separate approval.
