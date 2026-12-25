# C12d — 单代理基线筛查 预注册

日期：2026-12-25（Asia/Shanghai）· 跑前冻结 · 成本 S（3 个 ≤60s headless 调用，无子代理）

## 问题

在 Mini-OGAS 世界（seed 20261225，worldHash 2c221ff09b03ca2c，oracle=114）里，单代理（拿到全量世界数据）能否直接求解？若它接近 oracle，则层级/异常通道对照没有区分力。

## 任务（`c12d/prompt.txt`，由 `c12d/run-c12d.mjs` 从 world 生成）

- 给 8 个企业的 cap / energyPerUnit / demand[3] 与每期能量 100；
- 输出 JSON `{"allocations":[[8 ints],[8],[8]]}`，每行和 ≤100，非负整数；
- `served_i(t) = min(cap_i, demand_i(t), floor(x_i(t)/e_i))`，目标最大化 3 期总 served；
- 一个 fresh headless 会话，prompt-only（只挂 `headless-creds.patch.yml`），cwd 隔离，无子代理、不联网。

## 样本与判分

- n=3，id `C12D-01..03`，每个 timeout 60s，同一 prompt、同一模型（deepseek-official/deepseek-flash）。
- `Q = served / 114`；无法解析或非法分配 → served 记 0 并标 invalid。
- 运行错误（超时/空输出/基础设施）→ UNKNOWN，可用同一 prompt 补跑 1 次；仍错误 → INCONCLUSIVE。

## 判据（沿用 C12a）

- mean Q **≤ 0.60** → 许跑 C12e。
- mean Q **≥ 0.80** → **弃题**（不加样本、不换种子）。
- 0.60 < mean Q < 0.80 → INCONCLUSIVE，停。

## 成本

3×≤60s 调用，无子代理；预计 ≤3 分钟。
