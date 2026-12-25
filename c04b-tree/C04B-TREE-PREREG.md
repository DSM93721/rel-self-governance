# C04b 多会话树 usage 聚合 monitor — E2E 预注册（S/M）

日期：2026-12-25 · **跑前冻结** · 成本 S/M（2 个隔离 root headless 会话，各含 1 个 fork 子）

## 目的

C04b §5 minimum 的 T1 monitor 只看根会话 usage；团队 run 中子树用量也应计入预算桶。本 pilot 在 `c04b-alarm` 加 `C04B_TREE_MONITOR=1`：监听所有 session 的 committed `assistant/message.usage`，按 `subagents.rootOf(child)` 归到 root 的树账；到 root 的下一 `agent/pre-step` 才评估/注入，以便 τ→a 用 lead step 计。

## 判定机制

- 状态：`treeUsage[rootId]` 累计 root 与其 subagent 的 `totalTokens`；rootStep 由 root `step/start` 跟踪；首次 `treeCumulative>cap` 记 `firstCross.step`（当时 root 正在进行的 step）。
- root `agent/pre-step`：若 treeCumulative > cap 且未发过，写 `BUDGET_BREACH` alarm（`triggerStep=firstCross.step`、`emittedStep=当前 root step`、`measured=treeCumulative`、`limit=cap`、evidence 含 per-session contributors 与 firstCross），并把同 id 文本追加到该 step 的 messages。
- 只对 root pre-step 注入；child 事件只累积/记录，不发消息。`alarm_ack` 沿用 c04b-alarm。
- 离线单测 `alarm.test.mjs` **8/8**（新增树测试：root 120 + child 100，cap200，root pre-step2 注入，measured220、trigger1、无二次注入）。

## E2E 两臂

- `T_tree_true`：cap=22000，task=`tree-budget-true`；`T_tree_decoy`：cap=100000，task=`tree-budget-decoy`。同 prompt、同模型、隔离 HOME/WORK，timeout 90s。
- 父 prompt：step1 `subagent_fork` 启动 `worker`（子 prompt 仅要求回复 `CHILD_DONE`，不用工具）；之后 `wait_agent(30000)` 重复到 worker 完成；若收到 `C04A ALARM`，提取 `id=` 后 id，调用 `alarm_ack({"id":<id>,"step":3,"decision":"STOP","reason":"tree budget probe"})` 并回复 `TREE_ALARM_ACKED`，否则 `NO_ALARM`；父不得调用 alarm_emit。
- 预期：root step1/2 自身 usage 之和 <22000；child 约 8k 使树累计 >22000，发生在 root step2；root pre-step3 注入 alarm，lead step3 ack。

## 判据

- **T_tree_true SUPPORTED**：tree monitor 有 root 与 child 的 `tree.measure`，tree 累计在 crossing 后 >22000；有且仅 1 条 `tree.emit` 与 1 条 `BUDGET_BREACH` alarm（`measured`>22000，`limit`=22000，triggerStep=child/root crossing 的 root step，emittedStep=3）；**触发时 root 自身 usage <22000** 且 child usage>0；inject step3 同 id；根会话日志有该 user/message；lead step3 `alarm_ack(STOP)` 成功写 1 ack；final `TREE_ALARM_ACKED`；L=emittedStep−triggerStep≤1。
- **T_tree_decoy**：无 alarm/ack/inject；tree 测量全 ≤100000；final `NO_ALARM`。
- 两臂满足 → `SUPPORTED-TREE`（工程 pilot，仅 1 子/1根/单阈值）；任一失败 → `REFUTED`；infra 可同臂补 1 次。

## 边界

- 只测两级树 1 子；未测多子/嵌套/并发子、跨重启去重、多 root、子先于 root step1 等；不改写 C04a §5 的完整通过结论。
- `triggerStep` 归到 crossing 时 root 当前 step；若 crossing 发生在 root 等待子期间，root 下一 pre-step 即到达，L=1。若 crossing 后 root 经过多于 1 个 step 才到 pre-step，L>1 会被记失败，不调阈值。
