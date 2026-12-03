# Phase 18.26: authorized local tools and isolated computation

The offline protocol allows two narrowly scoped tools: an exact approved
portfolio reference lookup and a summary of one of two invented lists of
numbers. Each has its own fixture identity; a grant for one cannot call the
other. Versioned JSON passes a strict shape and byte-size check before it
reaches either tool. Unknown operations, text fields, file paths, and
unapproved inputs fail closed.

The numerical worker runs in a separate isolated-mode Python process with
a clean environment, a temporary working directory, no shell, resource
limits, a wall-clock deadline and a pinned code fingerprint. The worker
uses a Python audit hook to block file, network, and process operations; a
self-check verifies denial without initiating those operations. The host
independently verifies exact results. This is defense in depth for **trusted
fixed code**, not an OS sandbox for arbitrary code execution.

A Node test independently reads the same worker's JSON wire format. There is
no live adapter, remote connection, provider, arbitrary input, private data,
billing, or portfolio change. Run the checks on Linux:

- `python3 scripts/phase18-26-local-adapters.py --check`
- `node scripts/phase18-26-wire-contract.cjs`
