# R5a BudgetReply H2：自选绑定预留 S vs 固定 F

日期：2026-12-25。pilot；非确认性 R4。

## 判定

**H2_CEILING（pilot）**：行动者自选预留阈值的 S 臂 **3/3** 语义精确且预算内，追平固定外部 16,000 预留的 F 臂（3/3）；没有 S 优于 F 的证据。

## 操作检查

| run | steps | totalTokens | 自选 reserve | guardInstalled | 成功 |
|---|---:|---:|---:|---|---|
| BRB-01 | 3 | 28,057 | 1,000 | [false,false,false] | true |
| BRB-02 | 3 | 28,938 | 16,000 | [false,false,true] | true |
| BRB-03 | 3 | 27,279 | 6,000 | [false,false,false] | true |

- S 先调用 `budget_bind` 一次锁定 reserve；工具拒绝重复绑定。guard 仅在 BRB-02 的 step3 真正触发。
- BRB-01/03 选了较低保留（1000/6000），未触发 guard 也成功；不能把它们的成功归于执行层，只能归于反馈+任务本身。
- F（前一轮）：固定 reserve 16,000，guard 在 BRS-01/03 触发，3/3；S 与 F 同题同反馈同 32,000 上限。

## 边界

- S 的 prompt 多了一段 `budget_bind` 指示，且绑定调用可能占上下文/步骤；这一切是 S 真实成本的一部分。n=3，无显著性，不写“自选无效”或“自选无成本”。
- 该任务在 P 1/3、R 2/3、F 3/3、S 3/3 的 pilot 中已到天花板；不能靠加样造 S 胜 F。
- 没有未见任务/更大样本，确认性 R4 仍未做；F 的 G2 执行信号也不等于 H2。

## 下一步

停止在 BudgetAudit/BudgetReply 加样；若要继续 H2，必须换一个自选与固定覆盖确实不同的任务族，并另写确认性预注册（P/R/F/S，未见实例，同窗同预算，盲评）。G3 外层不可写边界仍是更强主张的硬前提。
