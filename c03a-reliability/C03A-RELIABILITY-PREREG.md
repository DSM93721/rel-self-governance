# C03a 盲评信度检验 — 预注册（S/M）

日期：2026-12-25 · **取评分前冻结** · 成本 S/M（2 个 fresh headless 评审；无子代理）

## 目的

检验 [C03A-GRT-CARD-RUBRIC.md](../C03A-GRT-CARD-RUBRIC.md) v0.1 的 7 槽 1/0/UNKNOWN rubric 在异质设计稿上的**评审者间信度**。不检验 GRT 卡是否改善设计（C03b 另立），也不把低 κ 解释为 GRT 无效。

## 样本框与抽样

- 框：`research-cybernetics-next/h2/grading/anon-01.md` … `anon-24.md`，24 份既有匿名 H2 设计稿（已去作者/臂名；同批曾用旧 0–7 OPS rubric，本 rubric 未用过）。
- 抽 12 份：`key = sha256("20261225|" + anonId).hex`，升序取前 12；固定、不看评分、不换样本。抽样记录 `sample.json`。
- 这是**校准样本**（设计提案语域），不是 LLM-agent 论文随机样本，不能外推全领域；H2 样本本身可能有选择偏差。

## 盲评流程

- 两个 fresh headless 会话 `R1`/`R2`，同模型 `deepseek-official/deepseek-flash`、`headless-creds.patch.yml`、同 cwd、同一 prompt（含 rubric 全文、12 份文档及逐行号），无子代理/网络；rater 不知道 H2 假设、臂映射或对方评分。
- 每份文档只给原文与行号；不提供原 0–7 分、作者、实验臂或我们的预期。文档顺序按抽样 key 升序。
- 每槽输出 `1/0/UNKNOWN` + ≤1 句证据 + 原文行号；只判原文是否达到 §2 门槛。`M`/`T` 缺失记 0；材料截断/无法判断才记 UNKNOWN，不把缺失折算 0。O 未声明记 0，不强制 UNKNOWN。
- 评分由 rater 写 `ratings.json` 形态的严格 JSON；脚本解析保存。解析失败同 rater 同 prompt 重跑 1 次；仍失败 → 该 rater INCONCLUSIVE，不换 prompt/rubric。

## 指标与判据

- 对每槽计算 12 对评分的 3 类（1/0/UNKNOWN）一致率与未加权 Cohen's κ；另报两 rater 都用 0/1 时的二值 κ（n_bin）。
- κ 定义：`(p_o - p_e)/(1 - p_e)`，`p_e=Σ p_rater1(c)*p_rater2(c)`；若 `1-p_e=0` 报 `UNDEFINED`，不得写 1。
- **可靠门槛**：7 槽全部有定义且 3 类 κ≥0.80、simple agreement≥0.90 → `RELIABLE-ADEQUATE`；否则 `NOT-ESTABLISHED`（逐槽报值）。不做事后阈值修改。
- 只报一致性，不把 κ 当效度；不把「全槽 1」当成好设计质量。

## 预算与停止

2 次主评审，每次 timeout 180s；若 JSON 解析失败按上述最多各重试 1 次；达到结果即停，不加评审/不换样本、不做多轮平均。
