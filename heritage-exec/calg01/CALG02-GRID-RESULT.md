# CALG-02 网格结果 — INVALID-GRID（保留，不追绿）

日期：2026-12-25  
预注册：[CALG02-GRID-PREREG.md](CALG02-GRID-PREREG.md)  
机器结果：[results-grid.json](results-grid.json)（one-shot；不重跑）

## 判定

**INVALID-GRID**，按冻结预注册原样保留。网格本身已无 LLM 跑完 36 格×30 seeds=1080 worlds，但预注册的两个形态校验（H-GRID-1/H-GRID-2）在分类器/预期标签上失败。**不是** GO/REFUTED 的机制判定；不得把后见诊断当预注册通过，也不得改分类器重跑追绿。

## 失败的两个形态校验（诊断，仅解释）

1. **H-GRID-1（L=0 全部 CAPPED）**：数据实质满足——9 个 L=0 格（4 个 L 值下实际是 9 格，不是代码误写的 12 格）全部 `CAPPED`、meanLossD=0、meanLossA=0、sentAlerts=0。`run-grid.mjs` 的硬编码 `l0.length===12` 有实现错误，导致 h1=false；这是**分类/断言 bug**，不是世界失败。
2. **H-GRID-2（θ=8、L≥1 全部 NO-ADVANTAGE 且 A=D）**：数据实质满足“无告警且 A=D”——所有 θ=8、L≥1 的 9 个格 meanSentAlertsA=0、meanLossA 与 meanLossD 完全相等。但判定优先级先判 CAPPED：L=1 的 D 平均损失 15.188/(64*24)=0.9888%<1%，故 3 个 L=1 θ8 格按冻结规则为 CAPPED（不是 NO-ADVANTAGE）；L=2/3 的 6 个 θ8 格为 NO-ADVANTAGE。故 h2=false 是**预期标签与 CAPPED 优先级的矛盾**，不是实现/世界不一致。

## 冻结输出概览（不修改原结果）

| 分类 | 格数 | 说明 |
|---|---:|---|
| CAPPED | 18 | 9 个 L=0（D=F，0 损失）+ 9 个 L=1（D meanLoss 15.188，占容量 0.9888%<1%） |
| GO-CELL | 12 | 全部在 L=2/3 且 θ=4 或 θ=6：2 个 L（2,3）×3 个 K（1,2,4）×2 个 θ（4,6）=12 |
| NO-ADVANTAGE | 6 | 全部是 L=2/3、θ=8：2×3=6；sentAlerts=0 且 A=D |

后见机制图（仅描述已冻结数据，不是新确认）：在未 CAPPED 的 L=2/3 区域，θ=8 完全无信号（A=D，无优势）；θ=4 或6 时 12/12 个格达 GO 条件（θ6 虽不触发 -4 drop 阈值，但 +6 spike 可触发并间接改善分配/恢复）；K=1/2/4 的差异在这组世界里不如 θ 与 L 关键。L=1 虽然 D 的损失百分比较低被判 CAPPED，但 A 仍减少损失（如 K=4,θ4 为 meanA=0）。

## 为什么不能把它写成通过

预注册明确“若 H-GRID-2 失败则 INVALID-GRID，修实现只能在不改预注册的前提下并保留首版输出”。因此：

- 不删除 L=1 CAPPED、不把 CAPPED 改称 NO-ADVANTAGE、不把 `l0.length` 的断言修正后重跑覆盖 `results-grid.json`。
- 原 `results-grid.json` 与首版 `run-grid.mjs`/预注册保留。可在未来**新预注册**（如 seeds 31..60 外样本 + 将 CAPPED 作独立前置层、形态检查只检查前/后状态）确认同一个图景，但那不是本次。
- CALG-01 的主点结果与独立复算不受影响：[replica-calg01-check.json](replica-calg01-check.json) `pass=true`、mismatches=0，`GO-CALG-01` 仍只适用于 L2/K2/θ4 种子1..30。

## 下一步

1. 新预注册 CALG-03（或 CALG-02R）：先在**新 seeds=31..60** 上冻结三层分类（CAPPED→否则看 GO/NO-ADVANTAGE），形态检查改为“θ=8 时 A 与 D 逐种子相等且 sent=0”而不要求标签；避免在已看过的 1..30 上改分类追绿。
2. 如果研究包要达到可上传状态，文档必须同时呈现 CALG-01 GO 与 CALG-02 INVALID-GRID 的失败/修复过程，不可只上传好看曲线。
