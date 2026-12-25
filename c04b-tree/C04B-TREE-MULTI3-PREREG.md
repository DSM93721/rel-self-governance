# C04b 两子会话树 usage — v3（合法子名 + cap 38000）

日期：2026-12-25 · **跑前冻结** · 成本 S/M（2 个隔离 root headless；各 1 父+2 fork 子）

## 为什么 v3

v2 暴露出两个问题：

1. 子名 `workerA/workerB` 不符合 DSH 规则（必须 1–32 个小写字母/数字/连字符、字母开头）；v2 true 模型的首次 fork 被拒后自己重试为 `workera/workerb`，而 v2 decoy 没有重试（`timedOut:true`，无子）。v3 直接使用合法名 `workera`/`workerb`。
2. v2 true 的 cap=30000 太低：rootBefore 25877 + 第一个子 8212 =34089>30000，所以 alarm 在第二子 usage（8310）到来前触发。v3 取 v2 实测值：root+一子 34089 < **38000** < root+两子 42399。

## v3 编排

- `C04B_TREE_MONITOR=1`；true cap=38000 task `tree-multi3-true`；decoy cap=100000 task `tree-multi3-decoy`；同模型、隔离 HOME/WORK、timeout 120s。
- 父 prompt：同一步调两次 `subagent_fork`（name `workera`/`workerb`，子 prompt 仅回复 `CHILD_A_DONE`/`CHILD_B_DONE`，不用工具）；之后每个 step 调 `wait_agent(30000)` 直到两名子都完成；收到两个完成通知后，若消息含 `C04A ALARM`，取 `id=` 后 id，用当前 step 整数调 `alarm_ack({"id":<id>,"step":<this step#>,"decision":"STOP","reason":"tree multi3 probe"})` 并回复 `TREE_MULTI_ACKED`；否则 `NO_ALARM`。不得调 `alarm_emit`/pwsh sleep。
- 记录实际 fork 结果、被调 tool/call 的 step；ack 参数步号须等于实际 `alarm_ack` tool/call step，且在其到达 step 或下一步。

## 判据

- **true SUPPORTED-MULTI**：两个子均启动且各 usage>0；tree.measure 覆盖 root+2 子；alarm 恰 1 条 `BUDGET_BREACH`（limit38000，measured>38000，triggerStep=2 或 3，emittedStep=arrival，L≤1）；**alarm.measured == rootUsageBeforeArrival + 两子 usage**；**rootBefore + 任一单子 <38000** 且 **rootBefore + 两子 >38000**；inject step=emittedStep；root 日志含同 id；lead 在 arrival 或下一步 `alarm_ack` 成功（1 ack）；final `TREE_MULTI_ACKED`。
- **decoy**：两个子均启动且 usage>0；无 alarm/ack/inject；treeCumulative≤100000；final `NO_ALARM`。
- 两臂满足 → `SUPPORTED-MULTI`；任一失败 → `REFUTED`；无补跑（除非基础设施错误）。

## 边界

- 仍是两级/两子/单阈/单模型；不测嵌套、多子并发消息竞争、跨重启、实时流、提交动作缺失；不改 C04b full 或单子树 H55 边界。
