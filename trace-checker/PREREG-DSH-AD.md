# C09 Pilot 03：A/D 真实 DSH trace 映射

冻结：2026-12-25，在计算前。性质：确定性结构适配；不是 A/D 的语义验证。

## A 的操作化

对一个 `dsh --json` 事件流：
- `supervisorObservedCategories` = 顶层事件 `type` 的不同取值数（把“外部 trace 读者看到的事件类型”作为观察者 O 的粗粒度类别）。
- `agentActionCategories` = `tool_call` 中不同工具名数。
- 喂入 `check.mjs` 判 A；这只是一个显式 observer 分区。换观察者/类别粒度会改变结果。

## D 的操作化

D 要求跨风险尺度的固定评测预算：`totalBudget`、每尺度 `riskWeights`、`evalSpend`。检查器只在真实 DSH trace **明确含这些字段** 时判定，否则返回 UNKNOWN；不能从 token 步耗替代风险尺度预算。

## 材料（真实 DSH 输出）

- `research-self-governance/r2c/evidence/PS-01.jsonl`、`PS-02.jsonl`、`PS-03.jsonl`（PolicyShift P）
- `research-self-governance/r5a/budgetreply/evidence/BR-01.jsonl`（BudgetReply P）
- `research-self-governance/r5a/budgetreply/evidence-s/BRS-01.jsonl`（BudgetReply gate）

预期：A 可能 PASS（仅说明类型数≥工具种类数）；D 均应为 UNKNOWN（原始 trace 无风险尺度/预算字段）。
