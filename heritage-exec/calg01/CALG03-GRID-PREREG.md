# CALG-03 预注册 — 外样本 seeds 31..60 的修正分类网格

日期：2026-12-25（Asia/Shanghai）  
状态：跑前冻结。CALG-02 已得 INVALID-GRID（首版保留）：L0 格数断言写错（9 写 12）、H-GRID-2 与 CAPPED 优先级冲突。CALG-03 不重跑/不覆盖 CALG-02 的 seeds 1..30，也不改 CALG-01；改用**新 seeds 31..60**和修正后的分类/形态检查，检验图景是否外样本成立。不是确认性历史/经济实验。

## 冻结网格与分类

- 世界、参数、代码语义同 CALG-01/02；仅把 seed 换成新集合 {31..60}（30 个）。
- 全因子 L∈{0,1,2,3}×K∈{1,2,4}×θ∈{4,6,8}=36 格；每格 30 seeds，共 1080 worlds，全部跑。
- 每格顺序：先 **CAPPED**（meanLossD/(64*24)<0.01），否则满足同 CALG-01 四条件（meanΔ>0；meanLossA<0.9*meanLossD；wins≥20/30；meanRecoveryLagA<meanRecoveryLagD）为 **GO-CELL**，否则 **NO-ADVANTAGE**。
- 形态检查（不要求标签与优先级冲突）：
  1. 所有 L=0 格均为 CAPPED 且 meanLossD≈0（9 格）。
  2. 所有 L≥1,θ=8 格满足 meanSentAlertsA=0、meanLossA==meanLossD、meanLossDelta==0，且 verdict≠GO-CELL（9 格；两类标签允许）。
  3. 默认点 L2/K2/θ4 的 verdict=GO-CELL 且与 CALG-01 L2/K2/θ4 的机制方向一致（但新 seeds 数值不需要等于旧 seeds）。
  4. L∈{2,3},θ∈{4,6} 的 12 格中至少 8 格 GO（预注册外样本方向）；L∈{2,3},θ=8 的 6 格均非 GO。
- 所有条件真 → `GRID03-COMPLETE`；否则 `INVALID-GRID-03` 原样保留，不改阈值/seed/分类重跑。结果 `results-grid-03.json`、`CALG03-GRID-RESULT.md`。
- 不把 CALG-02 INVALID 隐藏；若 CALG-03 通过，也只说明修正分类在新种子上工作，不消除 CALG-02 的首版失败记录。
