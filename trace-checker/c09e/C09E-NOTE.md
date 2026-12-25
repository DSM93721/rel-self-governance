# C09e — B 规则的量纲问题：P(fail) 不能与 bits 直接比较

日期：2026-12-25 · 状态：**DONE-判定**：按原文不可判 → B 改为 UNKNOWN · 成本 S/M（本地分析，无 LLM）

## 原文

`P(fail) ≥ H(E) − log2 V(G)`（来自 `research-cybernetics/evidence/L7-regulator.md` 的 B 行；`research-trace-checker/PREREG.md` 按此实现）。

- 左边：经验失败率 `failures/trials` ∈ [0,1]，无量纲概率。
- 右边：扰动分布的 base-2 香农熵 `H(E)`（bits）减去 `log2 V(G)`（bits）→ **bits**。

## 为什么是量纲错误

- 概率（0..1）与比特（可 >1、可 <0）不能直接比较大小；`check.mjs` 原来的 `pFail >= rhs` 只是数值巧合。
- 该式在两端区间自动失效（vacuous / impossible）：
  - **clean fixture**：H=1 bit（[50,50]），V(G)=4 → log2 4=2 → rhs=1−2=−1 → 任何 pFail∈[0,1] 都 ≥−1 → **自动 PASS**（无信息）。
  - **violations fixture**：H=2 bits（[25,25,25,25]），V(G)=1 → log2 1=0 → rhs=2 → 任何 pFail≤1 都不满足 → **自动 VIOLATION**。
- 所以原 21/21 中 B 的两例只是两个平凡区间，不能当“规则被验证”。
- 即使把右边看作“多样性赤字 D bits”，从 D 到 P(fail) 的下界也需要观察通道/动作/扰动分布的假设；仅由 H(E) 与 V(G) 推不出 P(fail) 的界（Fano 类界需要 H(E|O) 或字母表大小，形式也不同）。

## 可行修正（都需重新预注册；不是等价改写）

1. 比特对比特：`−log2 P(fail) ≥ H(E) − log2 V(G)` —— P=0 时为 ∞，且无定理支撑。
2. Fano：`P(error) ≥ (H(E|O) − 1)/log2|E|` —— 需定义观察通道 O 与 |E|。
3. 最可能集合/union bound：`P(fail) ≥ 1 − Σ_{top V(G)} p(E)`（或 `1 − V(G)·2^{−H}`，需证明/明确用 min-entropy 等）。
4. 只做描述指标：`D_bits = H(E) − log2 V(G)`，不判 P(fail)。

在未选定修正前：**B 保留输入输出数值，但不产生 PASS/VIOLATION → UNKNOWN**。

## 本轮行动

- `check.mjs` B：输入完整时返回 UNKNOWN（detail 保留 pFail、H_bits、V_G、rhs_bits、reason `C09e: dimension mismatch (probability vs bits); needs reformulation`）；缺输入仍 UNKNOWN。
- `test.mjs` 期望：clean.B → UNKNOWN，violations.B → UNKNOWN；其余不变。
- `PILOT01-RESULTS.md` 顶部加更正注；C09a 的“21/21”保留为历史，不再引用 B 的 PASS/VIOLATION 作证据。

## 数值复核（sop math:eval 原文）

- `H([50,50]) = 1`；`log2(4)=2`；`1-2 = -1`
- `H([25,25,25,25]) = 2`；`log2(1)=0`；`2-0 = 2`

## 边界

- 这不证明 Ashby / Conant–Ashby 定理或 requisite variety 本身不成立；只证明本检查器的 B 实现把不同量纲直接比较，不能当判据。
- 其他规则（A、C、D、E、F、G）未动。
