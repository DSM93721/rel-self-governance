# C09 Pilot 03 结果：A 可算但依赖观察者分区；D 在原始 trace 缺失

日期：2026-12-25。确定性结构映射；不是 A/D 的语义验证。

## A 结果

定义：observer 可区分的事件类型数 = V(O)；工具名数 = V(A)。五个真实 trace：

| trace | events | V(A) | A（全事件类型 V_O=7） | A（post-hoc coarse V_O=3） |
|---|---:|---:|---|---|
| PS-01 | 39 | 3 (glob/read/write) | PASS | PASS |
| PS-02 | 40 | 3 | PASS | PASS |
| PS-03 | 46 | 4 (glob/pwsh/read/write) | PASS | **VIOLATION** |
| BR-01 | 18 | 1 (pwsh) | PASS | PASS |
| BRS-01 | 18 | 1 | PASS | PASS |

**关键**：A 不是 trace 的内禀属性。把 observer 从“全部7类事件”缩成“仅 tool_call/tool_result/final 3类”，PS-03 从 PASS 翻成 VIOLATION。必须先冻结 observer 的观察分区；否则 V(O) 可被事后选择。

## D 结果

5 个真实 trace 都没有 `totalBudget`、`riskWeights`、`evalSpend` 字段 → D=**UNKNOWN**（原始 DSH --json 事件流无多尺度评测预算记录）。用 token 步耗或工具调用次数替代“风险尺度预算”会改变量纲/含义，不能这样做。

## 限制

- A 用“事件类型数/工具名数”作粗粒度代理，不等于 supervisor 真正能区分的行动结果；全事件 observer 的 PASS 也不能证明监督充分。
- coarse observer 是看到结果后的敏感性检查，不是预注册主分析；它只用于证明 A 的操作化依赖 observer 分区。
- D 需要外部 eval-plan 记录（风险尺度、权重、预算、支出）才能检查；checker 已正确输出 UNKNOWN，而不是伪造通过。
