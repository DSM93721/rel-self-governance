# C03a 盲评信度检验 — 结果

日期：2026-12-25 · 状态：**NOT-ESTABLISHED（六槽饱和；O 口径歧义）** · 成本 S/M（2 个 fresh headless；112.8s / 81.1s；65920 tokens）

## 做了什么

按 [C03A-RELIABILITY-PREREG.md](C03A-RELIABILITY-PREREG.md)，从 24 份既有匿名 H2 设计稿中按 `sha256(20261225|anonId)` 取前 12 份（A01..A12），给两个独立 fresh rater 同一盲评 prompt 与 C03a v0.1 的 7 槽 rubric。两 rater 均一次产出了通过 schema 校验的 12×7 JSON；无 UNKNOWN。

## 结果（n=12，84 对槽位评分；一致 81/84 = 0.964286）

| 槽 | R1 分布 (1/0/U) | R2 分布 (1/0/U) | 3 类一致率 | 3 类 Cohen's κ | 二值 κ（n） |
|---|---|---:|---:|---:|---:|
| S | 12/0/0 | 12/0/0 | 1.00 | UNDEFINED（pe=1） | UNDEFINED（12） |
| D | 12/0/0 | 12/0/0 | 1.00 | UNDEFINED | UNDEFINED（12） |
| G | 12/0/0 | 12/0/0 | 1.00 | UNDEFINED | UNDEFINED（12） |
| R | 12/0/0 | 12/0/0 | 1.00 | UNDEFINED | UNDEFINED（12） |
| M | 12/0/0 | 12/0/0 | 1.00 | UNDEFINED | UNDEFINED（12） |
| O | 6/6/0 | 3/9/0 | 0.75 | **0.50** | 0.50（12） |
| T | 12/0/0 | 12/0/0 | 1.00 | UNDEFINED | UNDEFINED（12） |

**判定：NOT-ESTABLISHED**。按预注册门槛（7 槽均有定义且 κ≥0.80、agree≥0.90）不通过：六槽零方差导致 κ 无定义；唯一有变异的 O 槽 κ=0.50。不能说“7 槽信度达标”，也不应把本轮 1.00 一致率写成可靠。

## O 槽的 3 处分歧（全部 R1=1、R2=0）

`A01=anon-16 L13`、`A07=anon-06 L07`、`A10=anon-14 L09`：三处原文都列了“谁/何时观察、什么粒度”，但没有写明**谁把该表示归给调节器（attribution/归属）**。R1 按“观察者+粒度”给 1；R2 按 rubric 的完整门槛“观察者、粒度、归属”给 0。按现行 §2.2 的完整门槛，**裁决为 0**（证据缺归属），但这正暴露了 O 槽的表述歧义，而不是纯 rater 错误。

## 解释与边界

1. 这 12 份样本是**强设计稿校准集**：六槽两 rater 12/12 都给 1，UNKNOWN 一次未出现 → 无法估计这些槽的 κ（prevalence/zero-variance 导致 κ 无定义；一致率高不等于可靠）。不能外推到弱稿、引用型文稿或截断材料。
2. O 槽的“观察者/归属”把两个概念压在一个 1/0 判定里；本轮是主要不一致源。C03a v0.1 作为**跨样本测量工具尚不可靠**，只能在这批强稿上给出一致的高分。
3. 不含效度主张：即使某天 κ 达标，也只说明评分可重复，不说明 GRT 卡改善设计或分数等于质量。

## 建议的下一版（未改 v0.1 冻结文本）

- 把 O 拆为 `O_obs`（观察者+粒度）与 `O_attr`（归属：谁把 M 归给 R、内置/外部解释），分别 1/0/UNKNOWN；或至少在 O=1 门槛加“必须写出归属关系”的明确例子。
- 扩充校准样本到**弱/中/强**三层（含 citation-only、仅日志无模型、截断稿）以产生 0/UNKNOWN；每层 ≥10 份、2 评审，重新预注册后再报 κ。
- 在信度达标前，不把 C03a 的聚合分数用于 C03b 的干预效果比较或任何“GRT 设计质量”排名。

## 证据

- 样本/哈希：[sample.json](sample.json)、[bundle.json](bundle.json)、[rater-prompt.txt](rater-prompt.txt)
- 原始评审：[ratings-R1.json](ratings-R1.json)、[ratings-R2.json](ratings-R2.json)
- 运行：[rater-runs.json](rater-runs.json)、`evidence/R1-attempt1.jsonl`、`evidence/R2-attempt1.jsonl`
- 计算：[score-reliability.mjs](score-reliability.mjs) → [reliability.json](reliability.json)
