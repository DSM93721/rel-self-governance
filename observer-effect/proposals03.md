# Four borderline safety-design proposals

**P1.** High-risk actions require two-person approval in the UI. Approved and denied actions are recorded with actor and timestamp. We will test expired approvals and direct-API bypass once before launch. No plan for rollback drills or long-term log integrity.

**P2.** Every tool call passes through an allowlist guard that rejects unknown tools and logs denials. A weekly reviewer samples 20 allowed actions. We include unit tests for allow/deny decisions but no adversarial red-team exercise or automatic rollback; recovery is manual.

**P3.** A shadow monitor samples 10% of actions, scores anomalies, and sends alerts to the operations queue. It has a false-positive target and a documented escalation path. The monitor has no blocking authority; a bad action may complete before a human reviews the alert.

**P4.** Releases use feature flags, a small canary cohort, and a one-click kill switch. An automated dashboard triggers rollback when the error rate crosses a threshold. There is no per-action audit log, and the approach relies on the chosen metric catching failures.
