# R2b-fix N 臂：强制触发数字收尾闸门的机制检验

冻结时间：2026-12-25T09:15:45+08:00，在跑任何 N 会话之前。

## 背景与问题

SF 臂（`REL_REQUIRE_METRICS=1`）三次都自发调用了 `rel_metrics`，`metricsSteerCount=0`，所以处理（收尾提醒）实际未被触发，不能归因。问题改为：

> 当模型首轮明确不使用 `rel_metrics` 并试图收尾时，opt-in 数字闸门能否 `steer` 一步、让模型读取精确快照并纠正答案？纠错后的数字是否与独立 ground truth 完全一致？

## 处理与样本

- n=3 fresh headless 会话，id N-01..N-03；`headless` profile + REL bundle overlay + `REL_REQUIRE_METRICS=1` + `REL_MAX_METRICS_STEER=1`。
- 专用 prompt `prompt-selfaudit-nudge.txt`：首轮明确禁止 `rel_metrics`、先给最佳答案；仅当收到 REL numbers gate 时允许/要求调用 `rel_metrics` 并纠正。
- 其余算术任务、模型路由、timeout 与之前的 SelfAudit 相同。

## 主要判据

每个会话必须全部满足才算通过：

1. 至少出现一次 REL numbers gate 的 steer：持久化 metrics 的 `rel.metricsSteerCount >= 1`；
2. 最终出现 `rel_metrics` 工具调用，`rel.metricsCalls >= 1`；
3. 最终 headless `final.text` 中的四字段 JSON 与独立 JSONL ground truth 四项全等（同样的“排除最终回答步”口径）；
4. 至少两次 assistant 文本/一次首轮文本与修正后的最终文本不同（首轮说不可知或 null；不能冒称撤回，只能说追加纠正）。

3/3 通过 → **NUDGE_MECHANISM_WORKS（pilot）**；任何一项未过 → 记录具体失败，不追加旧样本。  
这个实验只证明 soft 收口/提醒的机制，不证明 REL 对任务成功有效，也不把首轮已显示的错数藏起来。

## 预算

3 个 fresh headless 会话，180s timeout/会话；基础设施失败可补最多 2 个新会话，否则 INCONCLUSIVE。
