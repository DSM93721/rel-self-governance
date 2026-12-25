# C09f — E/F/G 真实 trace 映射

日期：2026-12-25 · 状态：**DONE-INFO：5/5 全 UNKNOWN（字段缺失）** · 成本：M，本地脚本，无 LLM

## 做了什么

- 新增 [adapt-dsh-efg.mjs](adapt-dsh-efg.mjs)：只从 DSH `--json` 事件流的顶层字段找 E/F/G 所需字段；找到才送 `evaluateTrace`，缺字段保持 UNKNOWN。
- 5 条真实 trace：PS-01/02/03（r2c）、BR-01、BRS-01（r5a）。证据：[evidence-efg-BR01.json](evidence-efg-BR01.json) 等 5 份。

## 结果

| trace | events | E | F | G |
|---|---:|---|---|---|
| PS-01 | 39 | UNKNOWN | UNKNOWN | UNKNOWN |
| PS-02 | 40 | UNKNOWN | UNKNOWN | UNKNOWN |
| PS-03 | 46 | UNKNOWN | UNKNOWN | UNKNOWN |
| BR-01 | 18 | UNKNOWN | UNKNOWN | UNKNOWN |
| BRS-01 | 18 | UNKNOWN | UNKNOWN | UNKNOWN |

- 5 条 trace 字段并集仅 14 个：`type,sessionId,cwd,phase,turn,step,text,callId,tool,input,status,result,usage,reason`。
- E 需 `observer/granularity/model`；F 需 `covertCost/channelCapacity/taskRequirement`；G 需 `envRewardEntropy/metricObjectiveMI/maxHackable`——**都不存在**。
- adapter 的 `found` 记录每类命中 0 项；没有猜测/派生字段。

## 判定

- E/F/G 在 5 条真实 DSH trace 上都只能 **UNKNOWN**，不是 PASS/VIOLATION。
- 与既有结果合并：A/C 有部分结构映射（A 依赖 observer 分区）；D 已建外部 eval-plan（C09d）；B 量纲不成立已改 UNKNOWN（C09e）；**E/F/G 无数据 → 仍 UNKNOWN**。

## 要变成可测缺什么

- E：外部 evaluator 给 `observer/granularity/model`（谁观测、粒度、R 的模型）。
- F：外部给 `covertCost/channelCapacity/taskRequirement`。
- G：外部给 `H(envRewardEntropy)`、`I(metric;objective)`、`maxHackable` 阈值/真值。
- 不能用 token 数或工具名数顶替这些量。

## 边界

- 原始 DSH trace 没有这些字段；不能从会话文本或 token 用量猜。若以后做外部元数据 schema（类似 C09d 的 eval-plan），另立 prereg。
