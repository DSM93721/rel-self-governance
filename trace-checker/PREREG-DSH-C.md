# C09 Pilot 02：把 C（审计日志多样性+typing/relation）接到真实 DSH trace

冻结：2026-12-25，在计算真实 trace 的 C 结果前。性质：结构性适配 pilot，不是语义审计证明。

## 操作化（只用于 DSH --json 事件流）

- `logEventTypes` = trace 顶层 JSON 事件的 `type` 去重集合（如 session/status/thinking/tool_call/tool_result/text/final）。
- `decisionTypes` = 所有 `tool_call` 事件中 `tool` 名称去重集合（代理可区分的动作类别）。
- `hasTyping` = 每个 JSON 事件都有非空字符串 `type`。
- `hasRelation` = 每个 `tool_result.callId` 都能匹配到此前一个 `tool_call.callId`，且每个 `tool_call.callId` 都有之后的 `tool_result`（无孤儿/漏配）。
- 送入 `check.mjs` 时只填 C，其余 A/B/D/E/F/G 留空，应全为 UNKNOWN。

## 材料与判据

- 三个真实 DSH trace（来自 BudgetReply，都是实际模型会话输出）：
  - `research-self-governance/r5a/budgetreply/evidence/BR-01.jsonl`（P）
  - `research-self-governance/r5a/budgetreply/evidence-r/BRR-01.jsonl`（R 反馈）
  - `research-self-governance/r5a/budgetreply/evidence-s/BRS-01.jsonl`（F-like gate）
- 附加一个**人为破坏**的负例：取 BR-01，改一个 tool_result 的 callId 成不存在的值；预期 C=VIOLATION（relation false）。
- 判据：三个真实完整 trace 的 C=PASS；负例 C=VIOLATION；所有未填规则为 UNKNOWN。n=3 只验证结构，不代表合法审计/防篡改/真实安全。

## 边界

`V(decision)` 用“工具名种类”近似；这不是法律或任务语义上的 decision typing。DSH 的 callId 关联只证明结构关系存在，不能证明日志完整无篡改（用户可改磁盘），也不能替代“typing maps recorded events to legally operative category”的语义层。
