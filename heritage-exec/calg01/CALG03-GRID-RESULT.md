# CALG-03 外样本网格结果 — GRID03-COMPLETE

日期：2026-12-25  
预注册：[CALG03-GRID-PREREG.md](CALG03-GRID-PREREG.md)  
机器结果：[results-grid-03.json](results-grid-03.json)（one-shot，seeds 31..60，不覆盖 CALG-02）

## 判定

**GRID03-COMPLETE**：36 格×30 新种子=1080 worlds 全跑；预注册的 5 项形态/方向检查全真。CALG-02 的 **INVALID-GRID 保留**，CALG-01 的 GO 也保留；CALG-03 只是对外样本修正分类的确认。

## 汇总

| 分类 | 格数 | 位置 |
|---|---:|---|
| CAPPED | 18 | L=0 的 9 格（D=F，meanLossD=0）；L=1 的 9 格（D 平均损失占容量 <1%） |
| GO-CELL | 12 | L∈{2,3}×K∈{1,2,4}×θ∈{4,6} |
| NO-ADVANTAGE | 6 | L∈{2,3}×K∈{1,2,4}×θ=8（sentAlerts=0、A=D） |

检查：

- H1：9 个 L=0 格全 CAPPED 且 meanLossD≈0。
- H2：9 个 L≥1、θ=8 格全部 `meanSentAlertsA=0`、`meanLossA==meanLossD`、`meanLossDelta==0`，且没有 GO-CELL 标签。
- H3：L=2/3、θ=4/6 的 12 格中 **12/12 GO**（门槛≥8）。
- H4：L=2/3、θ=8 的 6 格全非 GO。
- 默认点 L=2,K=2,θ=4 在新种子上为 GO-CELL。

## 解释与边界

外样本重现了 CALG-02 冻结输出中的图景：在这套延迟全报/比例分配世界里，algedonic 快速通道的优势出现在较明显延迟（L=2、3）且阈值能触发告警（θ=4/6）的区域；θ=8 时本轮所有冲击 |Δ|<8，A 无告警、与 D 等分，因此无优势；L=0 无延迟，D 已等于 F（CAPPED）；L=1 时 D 损失不到容量 1% 被 CAPPED，即使 A 仍可减少损失。

这仍只是人为小世界和固定 30 新种子的机制图景，不是历史/经济/LLM 结论。CALG-02 的首版 INVALID 是分类断言/标签问题，不是数值造假；CALG-03 不修改旧结果，避免了只上传通过版本的选择偏差。当前研究包可上传时应同时包含 CALG-01、CALG-02 INVALID、CALG-03 外样本结果与独立 replica 检查。

## 独立复核（verify-calg-package，只读）

- 复核者独立从 `results-grid-03.json` 逐格重算标签：36 格、每格 30 seeds=31..60 无缺失重复、0 个标签/条件不一致，18/12/6；H1–H4/default 五项全真，**GRID03-COMPLETE 成立**。它同时独立确认 CALG-02 的 36 格标签/条件与 INVALID 理由，原判保留。
- 复核者实跑 `replica-calg01.mjs`：exit0、`pass=true`、`mismatches=0`、630 个比较字段；CALG-01 主点均值与 GO 判定获独立实现支持。它还用 `sim.mjs` 在内存只读重放两套各 1080 worlds，36 格聚合字段与 JSON 一致；270 个 L0 worlds 均 D=F、A=D；270 个 θ8 worlds 均 sent=0 且 A.totalServed==D.totalServed。
- 边界：网格 JSON 只存聚合值，不存 per-world 行；上述逐 world 核验来自同实现重放，**不是独立算法复现**。独立 replica 只覆盖 CALG-01 默认点；CALG-03 是同模型新种子的新预注册，不得称外部独立复现或追认 CALG-02。
- 已记录的非致命瑕疵：`run-grid-03.mjs` 的 H2 谓词漏显式 `meanLossDelta==0` 且用 near 比较，但原始数据 9 格均严格 Δ=0、A==D，不改变结论；`replica-calg01-check.json` 的 `comparedFieldsPerSeed=630` 命名不准，实为 30×3×7=630 个总比较（每 seed 21）。复核者未发现隐藏失败样本；未重跑任何一次性 runner。
