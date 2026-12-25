# CALG-02 预注册 — algedonic 快速通道的延迟/带宽/阈值敏感性网格

日期：2026-12-25（Asia/Shanghai）  
状态：**跑前冻结**。CALG-02 是 CALG-01 的冻结参数网格/失效区扩展，不改 CALG-01 的原始种子与阈值追绿。不是历史复原、不是确认性组织/LLM 实验。

## 1. 目的与假设

CALG-01 在单一参数点（L=2,K=2,θ=4）种子 1..30 得 GO-CALG-01。CALG-02 检验该机制信号的边界：

- **H-GRID-1**：L=0 时延迟全报 D 等于即时全量 F，基线无损失，故所有 L=0 单元应 **CAPPED**，不算 A 的胜利。
- **H-GRID-2**：θ=8 时本轮所有冲击（drop -4、spike +6）的 |Δ| 都小于阈值，A 不发送任何 alert、与 D 完全同策略；L≥1 时所有 θ=8 单元应 **NO-ADVANTAGE**（若出现正优势则是实现/判据错误）。
- **H-GRID-3**：θ=4/6 与 L≥1 的其余单元中，优势大小随 K（1/2/4）与 L（0..3）变化；至少存在多个 GO 单元，且存在 NO-ADVANTAGE 单元，说明“收益不是全网格无边界”。具体哪些格 GO/无优势由一次性全网格运行报告，不预选最好格。

## 2. 全因子冻结

- 世界与 CALG-01 完全相同：N=8,T=24,B=64，base sum80，B<base；mulberry32；seeds={1..30}；每单元一个 3 期冲击，4 个 -4、4 个 +6 洗牌赋给随机 start_i∈[3,20]。
- 参数网格（36 格，全部跑，不挑格）：
  - L ∈ {0,1,2,3}
  - K ∈ {1,2,4}
  - θ ∈ {4,6,8}
- D（延迟全报）由 L 决定，与 K/θ 无关但每格重算；A 用相应 L,K,θ；F 始终即时全量。分配比例、served、loss、恢复延迟定义同 CALG-01。
- 每格都跑同样 30 种子；总计 36×30=1080 个 world（每 world D/A/F 三臂）。无 LLM 调用；不中途停。

## 3. 每格指标与冻结判定

每格汇总：`meanLossD`、`meanLossA`、`meanLossDelta=mean(lossD-lossA)`、`relativeReduction=(meanD-meanA)/meanD`（meanD>0）、`wins=#{lossA<lossD}`、`meanRecoveryLagD/A`、A 的 sent/dropped alerts 均值。

- **CAPPED**：`meanLossD/(64*24) < 0.01`（D 已近理想，任务无区分）。该格不计为机制胜利。
- **GO-CELL**：非 CAPPED 且四条件全真：`meanLossDelta>0`；`meanLossA < 0.9*meanLossD`；`wins>=20/30`；`meanRecoveryLagA < meanRecoveryLagD`（同 CALG-01）。
- 其他格：**NO-ADVANTAGE**（本参数下机制信号不足）。不把 CAPPED 格混入 GO 数量；不事后改阈值。

## 4. 期望校验与停止规则

- 实现必须通过：默认参数回放与 CALG-01 `results.json` 一致；θ=8 时 A 的 sentAlerts=0 且 A 与 D 的 totalServed 完全相同（L≥1；L=0 两者也相同且 CAPPED）；L=0 时 D.lossVsF≈0。
- 一次性脚本 `run-grid.mjs`：无结果才写 `results-grid.json`，已有即拒绝重跑。若任何 CAPPED/NO-ADVANTAGE 格出现，如实保留；不删格、不改 θ/K/L、不选最好种子。
- 若 H-GRID-1/2 失败，说明实现/世界假设有错，结果标 **INVALID-GRID**，修实现只能在不改预注册的前提下并保留首版输出。
- 结果写 `results-grid.json` 与 `CALG02-GRID-RESULT.md`。只声称本确定性网格的敏感性；不外推历史、经济或 LLM 能力。

## 5. 复现性交付

- 独立复算器 `replica-calg01.mjs`（不复用 sim.mjs 的逻辑函数）按预注册公式重算 CALG-01 主点结果，与 `results.json` 的 per-seed 关键指标和 aggregate 比较；输出 `replica-calg01-check.json`。
- 一键复现：`node research-heritage-exec/calg01/replica-calg01.mjs` 与 `node research-heritage-exec/calg01/run-grid.mjs`（后者仅一次；复算可多次但只读不写结果或用 `--check`）。所有脚本无第三方依赖。
