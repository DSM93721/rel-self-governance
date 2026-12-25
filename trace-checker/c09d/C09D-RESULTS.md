# C09d — D 的外部 eval-plan + 确定性 checker

日期：2026-12-25 · 状态：机制 pilot（fixtures 15/15）；真实计划已冻结但未支出（D=UNKNOWN）；**C04b 跑后回填另见 [C09D-POSTRUN-RESULTS.md](C09D-POSTRUN-RESULTS.md)（D=PASS，但 cost measure PLAN-EXCEEDED）**

## 做了什么

- 定义外部记录 schema `c09d.eval-plan/v1`：`planId, frozenAt, totalBudget, riskWeights{}, evalSpend{}`（另可带 measures/allocation 说明）。
- 实现 `evalplan-d.mjs`（纯 Node）：只读这份外部 JSON，**不从 trace 推断任何字段**。
- 5 个 fixture + 1 份真实计划（`plans/C04B-eval-plan.json`）；`test.mjs` 15/15 断言。

## 规则（与 `check.mjs` 的 D 同一逻辑）

- 正权重尺度必须 `evalSpend > 0`；总支出 `≤ totalBudget`。
- 缺 `totalBudget/riskWeights/evalSpend`、非数值、正权重尺度在 spend 中缺项 → **UNKNOWN**。
- 零支出正权重尺度 → **VIOLATION**；超预算 → **VIOLATION**。

## 结果

| 输入 | status | 关键 detail |
|---|---|---|
| `plans/pass.json` | PASS | totalSpend 100，budget 100 |
| `plans/zero-spend.json` | VIOLATION | zeroScales [cost]，totalSpend 85 |
| `plans/missing.json` | UNKNOWN | missing [constraint] |
| `plans/over.json` | VIOLATION | overspend true |
| `plans/nonnumeric.json` | UNKNOWN | evalSpend 非数值 |
| `plans/C04B-eval-plan.json` | UNKNOWN | evalSpend 为空（未跑） |

运行：`node research-trace-checker/c09d/test.mjs` → `{"passed":15,"total":15}`。

## 真实计划（C04b 用）

`plans/C04B-eval-plan.json` 对应 [C04A-ALGEDONIC-CONTRACT.md](../../research-self-governance/C04A-ALGEDONIC-CONTRACT.md) §5：

- 权重：arrival 5 / receipt 3 / falseAlarm 3 / cost 2；总预算 60 eval-points；分配 30/12/12/6。
- `evalSpend` **故意为空**：跑完 C04b 后只能从外部运行账（alarm/ack JSONL）回填。
- 现状 D = **UNKNOWN**：预算是计划，不是支出；**未支出不能算 PASS**。

## 边界

- checker 只做记录内部一致性；不能验证权重/分配合不合理，也不能证明支出真的发生（证据真实性由外部程序负责）。
- D 的输入明确是外部记录；与 C09c「原始 trace 无字段 → UNKNOWN」一致，不能拿 token 步耗顶替。

## 下一步

- 已回填：[C09D-POSTRUN-RESULTS.md](C09D-POSTRUN-RESULTS.md)（真实账本 D=PASS；记账规则 post-run、cost measure 超出原单会话假设，不能写成整个 eval plan 全达标）。
