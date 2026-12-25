# C12d — 单代理基线筛查 结果

日期：2026-12-25 · 状态：**DONE — 天花板（Q=1.0），按预注册弃题** · 成本 S（3×≤60s；实际 29.8–36.2s）

## 做了什么

按 [C12D-PREREG.md](C12D-PREREG.md) 跑 3 个 fresh headless 单代理会话（prompt-only，`headless-creds.patch.yml`，同一 prompt），n=3。任务：给 8 企业全量数据，选 3 期能量分配。

## 结果

| id | elapsed | steps | tokens | served | Q | valid |
|---|---:|---:|---:|---:|---:|---|
| C12D-01 | 31.9s | 1 | 9696 | 114 | 1.00 | true |
| C12D-02 | 29.8s | 1 | 9487 | 114 | 1.00 | true |
| C12D-03 | 36.2s | 1 | 11294 | 114 | 1.00 | true |

- **mean Q = 1.00**（3/3 打到 oracle 114）。
- 分配与 oracle 相同或等效（C12D-03 如 [31,10,44,0,0,0,15,0] 也是 114）。
- 证据：`c12d/results.json`、`c12d/evidence/C12D-0*.jsonl`。

## 判定（按预注册门）

- mean Q ≥ 0.80 → **弃题**。
- 该 full-information 版 Mini-OGAS 对单代理是天花板；**不在本题加样本、不换种子**。
- **C12e（A/B/C 架构对照）与 C12f 不跑**——没有区分力。

## 边界

- 这是“单代理拿到全量世界数据”的理想信息筛查；只说明这个 v0 世界/题面太容易，**不说明任何 OGAS 式任务都容易**。
- n=3、1 模型、1 步；Q 只测该版任务。
