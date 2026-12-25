# C04b 多会话树 usage 聚合 monitor — 结果

日期：2026-12-25 · 状态：**SUPPORTED-TREE（1 根+1 子工程 pilot；完整多子/嵌套未测）** · 成本 S/M（2 个隔离 root headless 会话，各含 1 个 fork 子；24.8s / 23.3s）

## 做了什么

在 [c04b-alarm/index.js](../c04b-alarm/index.js) 增加 `C04B_TREE_MONITOR=1`：监听所有 session 的 committed `assistant/message.usage`，按 `subagents.rootOf(child)` 把子会话 usage 归到 root 的树账；第一次树累计 > cap 记录 crossing 时 root 当前 step；root 的下一 `agent/pre-step` 写 `BUDGET_BREACH` alarm 并把同 id 注入该 step。离线单测 `alarm.test.mjs` **8/8**（新增树测试）。

## 结果

| 臂 | cap | steps | totalTokens（树） | root before arrival | child usage | alarm measured | trigger→inject | final | 判定 |
|---|---:|---:|---:|---:|---:|---:|---|---|---|
| T_tree_true | 22000 | 4 | 33456 | **16348 (<cap)** | 8286 | **24634 (>cap)** | step2→step3（L=1） | `TREE_ALARM_ACKED` | **SUPPORTED-TREE** |
| T_tree_decoy | 100000 | 3 | 24737 | — | 8276 | — | 无 alarm/inject | `NO_ALARM` | 无误报 |

- 真 alarm：`BUDGET_BREACH:tree-budget-true:2:fdefe5c3`，`triggerStep=2, emittedStep=3, measured=24634, limit=22000`；evidence 含 root+child 的 per-session usage（contributors 2 个）与 firstCross。树 monitor 记录 5 条 tree.measure + 1 条 tree.emit，sessionIds 包含 root 与 child。
- **关键反事实**：触发时 root 自身累计仅 16348 < 22000；加 child 8286 后树累计 24634 > 22000 → 该报警只能由树聚合触发，不是 root 单独越限。
- 注入在 root step3，根会话日志含同 id `user/message`，lead step3 调 `alarm_ack(STOP)` 成功写 1 ack，final `TREE_ALARM_ACKED`；L=1，ACK 同 step（ackLag=0）。
- 诱饵 cap=100000：无 alarm/ack/inject，全部 tree.measure ≤cap，final `NO_ALARM`。

## 边界

- 仅 1 根 + 1 子、单阈值、单模型；未测多子并发、嵌套子/孙、多 root、子先于 root step1、跨重启去重、长时间等待下 L>1 的检测；不改写 [C04b 完整 15/15 结果](../c04b-full/C04B-FULL-RESULTS.md) 的预置注入/根会话边界。
- `triggerStep` 取 crossing 时 root 当前 step；这是工程 pilot 的 step 对齐假设，不能替代 C04a 对任意多会话树的计时证明。
- 不是新的 C04b §5 判据通过，只是补上“子树 usage 计入预算桶”的机制验证；没有宣称多会话鲁棒性/成本公平。

## 证据

[results.json](results.json)、`evidence/T_tree_true/`、`evidence/T_tree_decoy/`；预注册 [C04B-TREE-PREREG.md](C04B-TREE-PREREG.md)、代码 [run-tree.mjs](run-tree.mjs)。
