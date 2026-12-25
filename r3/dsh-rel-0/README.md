# @dsm93721/dsh-rel-0 (prototype)

Soft self-binding commitments plus numeric self-mirror telemetry for DSH. This is the R3 prototype used to test whether a model-authored commit→gate→feedback loop changes behavior; it is **not** evidence that REL works yet.

0.1.1 adds the opt-in `REL_REQUIRE_METRICS=1` close gate: if a session never called `rel_metrics`, `agent/turn-stopping` steers one extra step asking the model to read and report the exact snapshot. It cannot retract already-published text and is a soft, capped nudge, not an OS boundary.

Install only in an isolated test profile. See [docs/DETAIL.md](docs/DETAIL.md) for tools, measurable dimensions, and the soft-boundary caveat.
