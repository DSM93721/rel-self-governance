# C04b 多子会话树 usage 聚合 monitor — 两子 pilot 预注册（S/M）

日期：2026-12-25 · **跑前冻结** · 成本 S/M（2 个隔离 root headless；各 1 父+2 fork 子）

## 目的

H55 已证 1 父+1 子可按树聚合。本 pilot 加第二个子，检验 `C04B_TREE_MONITOR=1` 是否把两个子会话的使用都归到 root，且 root 自身及 root+任一子都低于 cap、只有 root+两子越限时才在 root 下一 step 触发。

## 两臂

- cap=30000 true（task `tree-multi-true`）与 cap=100000 decoy（task `tree-multi-decoy`）；隔离 HOME/WORK，同模型 `deepseek-flash`、timeout 120s。
- 父 prompt：同一 assistant step 调 `subagent_fork` 两次（name `workerA`/`workerB`，子 prompt 仅回复 `CHILD_A_DONE`/`CHILD_B_DONE` 且不用工具）；随后 `pwsh Start-Sleep -Seconds 15` 给两子完成时间；然后检查消息，若含 `C04A ALARM` 则取 `id=` 后 id，调用 `alarm_ack({"id":<id>,"step":3,"decision":"STOP","reason":"tree multi probe"})` 并回复 `TREE_MULTI_ACKED`，否则 `NO_ALARM`；父不得调 alarm_emit。
- 预期：root step1 spawn、step2 sleep、step3 看注入（trigger=2→arrive=3）；root 自身 step1+2 usage <30000；root+一个子 <30000；root+两个子 >30000。

## 判据

- **true SUPPORTED-MULTI**：tree.measure 覆盖 root + 至少 2 个不同子 session；alarm 恰 1 条 `BUDGET_BREACH`（limit=30000，measured>30000），triggerStep=2、emittedStep=3；`alarm.measured == rootUsageBeforeArrival + childAUsage + childBUsage`；rootBefore<30000 且每个子 usage>0；注入 step3，root 日志含同 id，lead step3 `alarm_ack(STOP)` 成功写 1 ack；final `TREE_MULTI_ACKED`；L=1。
- **decoy**：无 alarm/ack/inject；treeCumulative≤100000；final `NO_ALARM`。
- 两臂满足 → `SUPPORTED-MULTI`（工程 pilot，非 C04a §5 新判据）；任一失败 → REFUTED；infra 可同臂补 1 次。

## 边界

- 仍只有两级树、两子、单阈值、单模型；未测多子嵌套/孙、并发子消息竞争、跨重启、实时来源流或提交动作缺失；不改 C04b full 边界。
