# Phase 18.25: bounded planning and human handoff

This offline prototype stages a reviewed, draft-only task from Phase 18.24.
The four fixed roles check evidence, build the draft, verify it, and return
it to a human reviewer. These roles are local functions, not spawned agents
or connectors. A plan only carries exact, approved public reference IDs and
one reviewed workflow goal.

The fixture verifies a canonical four-step plan and digest, step IDs, scope,
dependencies and whole-plan bounds. There are no retries or external calls.
A simulated deadline aborts the plan; late, changed, withdrawn or missing
evidence prevents handoff. A blocked plan does not expose partial results or
leave a task awaiting review. Reviewer approval is separate and no execution
path exists even after approval.

The deadline and planning limits are fixture controls rather than measured
production latency or a live system configuration. The release leaves the
public Ask Razu site unchanged and has no scheduled work or billing. Recheck
with `python3 scripts/phase18-25-bounded-planner.py --check`.
