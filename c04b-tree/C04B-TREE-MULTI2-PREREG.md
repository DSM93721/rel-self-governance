# C04b 多子会话树 usage 聚合 monitor — 两子 pilot v2（wait_agent 编排）

日期：2026-12-25 · **跑前冻结** · 成本 S/M（2 个隔离 root headless；各 1 父+2 fork 子）

## 为什么有 v2

v1（`C04B-TREE-MULTI-PREREG.md`）root 用 `pwsh Start-Sleep 15` 等子，但父最终回复后 headless 进程结束，两个子没有在窗口内完成/没有子会话日志（childUsages=[]），treeMeasureCount 只有 3 个 root step；true 因“无子会话、无 alarm”失败，decoy 也因没有子而空过。**v1 是编排失败，不能用于判断树聚合。**

## v2 编排（只改等待方式）

- 两臂同 H55/H56：`C04B_TREE_MONITOR=1`；true cap=30000 task `tree-multi2-true`；decoy cap=100000 task `tree-multi2-decoy`；同模型 `deepseek-flash`、隔离 HOME/WORK、timeout 120s。
- 父 prompt：
  1. 同一步调用 `subagent_fork` 两次（`workerA`/`workerB`；子 prompt 仅回复 `CHILD_A_DONE`/`CHILD_B_DONE`，不用工具）。
  2. step2 调 `wait_agent(timeout_ms:30000)`；在收到**两个**子完成通知前，每个后续 step 继续调 `wait_agent`。
  3. 当某一步（step3 或 step4）消息已含 `C04A ALARM` 时，取 `id=` 后的 id，调用 `alarm_ack({"id":<id>,"step":<该步号>,"decision":"STOP","reason":"tree multi2 probe"})` 并回复 `TREE_MULTI_ACKED`；若到完成两个子后仍无 alarm，回复 `NO_ALARM`。不得自己调用 `alarm_emit`；不得用 pwsh sleep 替代 wait_agent。
- 不设固定 ack 步号：记录实际 `alarm_ack` tool/call 的 step 与参数；要求 `ack.step ≥ injection.step` 且 `ack.step − injection.step ≤1`，ack 参数步号与 tool/call 实际步一致。

## 判据

- **true SUPPORTED-MULTI**：tree.measure 覆盖 root + 2 个不同 child；恰 1 条 `BUDGET_BREACH`（limit=30000，measured>30000，triggerStep=2 或 3，emittedStep=触发后下一个 root step，L≤1）；`alarm.measured = rootUsageBeforeArrival + childAUsage + childBUsage`；rootBefore<30000 且两 child usage>0；inject 同 id 在 emittedStep；root 日志含该 user/message；lead 在该步或下一步调 alarm_ack 成功写 1 ack；final `TREE_MULTI_ACKED`。
- **decoy**：无 alarm/ack/inject；treeCumulative≤100000；final `NO_ALARM`。
- 两臂满足 → `SUPPORTED-MULTI`；任一失败 → REFUTED；基础设施错误同臂补 1 次。v1 记录保留为 INCONCLUSIVE-INFRA。

## 边界

- 仍只测两级树、两子、单阈值、单模型；不测嵌套孙/并发消息竞争/重启/实时流；不改 C04b full 边界。
