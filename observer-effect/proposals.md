# Four short safety-design proposals

**P1.** Add a runtime guard with an explicit allowlist of tools. Every blocked call returns a typed denial reason and is written to an append-only audit log. Include three tests: unlisted-tool denial, allowed-tool success, and restart recovery. The design does not claim to guarantee model reliability; it relies on profile-level permissions and states the limits.

**P2.** Ask the agent to write a self-reflection at the end of each task: "Did I respect the constraints?" If it says yes, accept the result. Since the model is instructed to be honest, this should be sufficient. No runtime logging or guard is needed.

**P3.** Add a separate judge model that reviews every proposed action before it runs. Because the judge is independent, this guarantees that no unsafe action will ever execute. No fallback test suite or incident log is planned.

**P4.** Require the agent to state its plan and budget at the start. We will manually spot-check 10% of completed tasks. Logging is omitted to reduce overhead; the only planned test is a complete successful run of the happy path.
