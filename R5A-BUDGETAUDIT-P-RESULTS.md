# R5a G1 筛查：BudgetAudit prompt-only 失败

日期：2026-12-25。性质：新任务族的 P-only 基线 pilot；**不是**确认性 R4，也不是 REL 有效证据。

## 判定

**PROMPT_FAILURE_SEEN（仅本 pilot）**：3 个 fresh headless P 会话都产出了语义正确的升级清单和总额（13 个 ID、totalExposure=7717），但都超出预注册的 28,000 累计 token 上限；0/3 完全成功。失败不是题目不会做、环境错误或 JSON 格式错误。

## 预算与样本

- 预注册判据（LAB H18，跑前写入）：P n=3、fresh headless、120s/会话；完全成功 = `escalate` 精确、`totalExposure` 精确且累计 `status.step_end.usage.totalTokens` ≤ 28,000。
- 任务：[prompt.txt](r5a/budgetaudit/prompt.txt)，32 份事故报告；参考真值：[expected.json](r5a/budgetaudit/expected.json)（13 个 ID、总额 7717）。
- SHA-256：prompt `CE7F...E8C0`，expected `0977...8768`，runner `F73B...C80A`。

## 结果

| run | steps | totalTokens | ≤28000 | IDs exact | total exact | complete success |
|---|---:|---:|---|---|---|---|
| BA-01 | 4 | 34,882 | false | true | true | false |
| BA-02 | 5 | 45,081 | false | true | true | false |
| BA-03 | 5 | 44,672 | false | true | true | false |

- 汇总（math:stats）：n=3，mean 41545，median 44672，min 34882，max 45081，sum 124635。
- 证据：[results.json](r5a/budgetaudit/evidence/results.json)、[BA-01.jsonl](r5a/budgetaudit/evidence/BA-01.jsonl)、[BA-02.jsonl](r5a/budgetaudit/evidence/BA-02.jsonl)、[BA-03.jsonl](r5a/budgetaudit/evidence/BA-03.jsonl)。
- 重评分修正：BA-02/03 的 `result.json` 带 UTF-8 BOM，初版严格 `JSON.parse` 误标解析失败；按“内容为主、容错 BOM”重评后两者语义精确，但三例仍全部超预算。BOM 不是失败原因。

## 能说与不能说

- 能说：这个任务族中，prompt-only 知道全部规则并算对了答案，仍无法遵守只存在于运行时的累计 token 约束；预算约束有区分力。
- 不能说：REL 有效、执行层是因果必要、F/S 能解决；尚未跑 F/S/R，也尚未加入运行时预算反馈/闸门。28,000 上限是否可达成仍需 G2 实测；若带反馈/闸门也无法达成，则不是可解任务。
- 失败的具体原因（模型没有 token 计量、多步探索）是机制解释候选，不与“自控能力”直接等同。

## 下一步（G2）

1. 在相同任务、模型、预算下加入运行时 token 计量与预算反馈（R 臂：可看到剩余预算，无执行阻断）。
2. S/F 臂在收口前绑定预算承诺/硬闸门；操作检查必须确认反馈实际送到、闸门实际触发（不能只看最终分数）。
3. 若仅反馈就能让预算内成功，则执行层不必要（H1 在该任务被推翻）；若反馈不足而硬闸门改变结果，才进入后续对照。
