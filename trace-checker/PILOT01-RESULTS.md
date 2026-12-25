# C09 Pilot 01 结果：A–G trace 检查器可运行

日期：2026-12-25。确定性工程 pilot；无 LLM/网络。

> **更正（C09e，2026-12-25）**：B 规则原判（clean PASS / violations VIOLATION）是把“概率”与“比特”直接比较，量纲不成立。`check.mjs` 已把 B 改为 UNKNOWN（有数值时在 detail 保留 pFail/H_bits/V_G/rhs_bits）。下方 21/21 是原版记录；当前 `test.mjs` 已改期望，见 [C09E-NOTE.md](c09e/C09E-NOTE.md)。

## 结果

- 实现：[check.mjs](check.mjs)；三组 fixture：[clean.json](fixtures/clean.json)、[violations.json](fixtures/violations.json)、[insufficient.json](fixtures/insufficient.json)；单测：[test.mjs](test.mjs)。
- `node test.mjs`：**21/21 断言通过**。
  - clean：A–G 全部 PASS（7/7）。
  - violations：A/B/C/D/F/G 全部 VIOLATION；E 因缺 observer 返回 UNKNOWN（6 VIOLATION + 1 UNKNOWN）。
  - insufficient：A–G 全部 UNKNOWN（7/7），没有误标 PASS。
- 重复运行 outputs：两次 SHA-256 均 `179BEE6617DB07C6FCC54F9AB980F9D742B5FD42AC0CC0B2C2982D53994C60A7`。

## 具体判定参数（violations fixture）

- A：V(O)=2 < V(A)=5 → VIOLATION。
- B：pFail=0，H(disturbance)=2 bits，V(G)=1（log2=0）→ rhs=2 > 0 → VIOLATION。
- C：V(log)=1 < V(decision)=3 且 hasRelation=false → VIOLATION。
- D：正风险尺度 `slow` 的 evalSpend=0 → VIOLATION。
- E：observer 为空 → UNKNOWN（观察者未指定不能算通过）。
- F：covertCost=2 > channelCapacity−taskRequirement=1 → VIOLATION。
- G：hackableCapacity=3−0.5=2.5 > maxHackable=0.5 → VIOLATION。

## 边界

- 这是检查器的一致性/缺数据行为测试，不是对 Ashby/Conant-Ashby/etc. 定理的验证，也没有证明真实系统安全。
- 每条规则的类别粒度、熵/互信息估计与阈值仍由观察者选定；检查器不会自动产生真值。C 的 typing/relation 目前是显式 metadata 布尔，不是自动语义证明。
- clean/violations 是我们构造的 fixture；不能当真实 DSH trace 的分布或误报率。
- 下一步若接真实 trace：先明确 A/O 类别粒度、B/E 的观察者与扰动标签、C 的 typing/relation 语义、G 的真目标与真实 MI 如何测量；无法测量就保留 UNKNOWN。
