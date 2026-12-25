# C09 Pilot 01：A–G 工程不等式的可执行 trace 自检

冻结：2026-12-25，在实现/运行检查器前。性质：确定性工程 pilot，不是对控制论定理的验证。

## 问题

把 A–G 七条概念关系做成一个可运行的 JSON trace 检查器：能对已测量的违例返回 VIOLATION、满足返回 PASS、缺数据返回 UNKNOWN。重点是检查“缺数据不能被静默当成 PASS”，并区分哪些可直接算、哪些需额外真值/MI 数据。

## 操作性定义（本 pilot 自定，不是原定理的完整形式化）

- A：supervisor 观察到的不同类别数 `V(O)` ≥ agent 实际动作类别数 `V(A)`。
- B：经验失败率 `failures/trials` ≥ `H(disturbance)` − log2(`V(guardActions)`)。`H` 为按类别计数的 base-2 熵；`V` 为 guard 动作不同类别数。
- C：日志事件类型数 ≥ 决策类型数，且 `hasTyping` 与 `hasRelation` 都为 true。
- D：给定总预算与各尺度风险权重/评估支出；每个正风险权重尺度的支出必须 >0，且总支出 ≤ 预算。
- E：必须给出非空 `observer`、`granularity`、`model`；缺任一 → UNKNOWN（不把“未指定观察者”当通过）。
- F：`covertCost ≤ channelCapacity − taskRequirement`。
- G：报告 `hackableCapacity = H(envRewardEntropy) − I(metric; trueObjective)`；仅在给定非负 `maxHackable` 阈值且熵/MI都测到时判定，超过阈值 → VIOLATION；缺阈值/值 → UNKNOWN。

## 测试材料与判据

三个合成 JSON trace：
1. `clean.json`：七条全 PASS（E 的元数据齐全）。
2. `violations.json`：A/B/C/D/F/G 明确违例；E 缺 observer 应 UNKNOWN。
3. `insufficient.json`：关键字段缺失，全部应为 UNKNOWN。

验收：输出 `results[rule].status` 与预期逐项一致；确定性与幂等（重复运行输出同哈希）；缺字段/坏类型不得抛未处理错误或误标 PASS。

## 边界

- 这是操作化代理，不是 Ashby/Conant-Ashby 等定理的证明；H(E)、V(O) 等取值依赖观察者选定的类别粒度，换粒度可能改变结果。
- G 的 MI 需要真实目标与环境的观测；本 pilot 只测 checker 的数据不足行为，不测真实 hack 率。
