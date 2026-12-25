# C09 Pilot 02 结果：C 规则在真实 DSH trace 上结构 PASS

日期：2026-12-25。确定性结构适配；不是语义审计或防篡改证明。

## 操作化

对 `dsh --json` 顶层事件流：
- `V_log` = 不同 `type` 事件数；
- `V_decision` = `tool_call` 中不同工具名数量；
- `hasTyping` = 所有事件有非空 `type`；
- `hasRelation` = 每个 `tool_result.callId` 匹配此前 `tool_call.callId`，且所有 `tool_call` 都有后续 `tool_result`。

适配器：[adapt-dsh-c.mjs](adapt-dsh-c.mjs)。只填 C；A/B/D/E/F/G 应为 UNKNOWN。

## 结果

| trace | events | V_log | V_decision | typing | relation | C |
|---|---:|---:|---:|---|---|---|
| BR-01（P） | 18 | 7 | 1 (`pwsh`) | true | true | PASS |
| BRR-01（R） | 18 | 7 | 1 (`pwsh`) | true | true | PASS |
| BRS-01（F-like） | 18 | 7 | 1 (`pwsh`) | true | true | PASS |
| BR-01 篡改一个 tool_result callId | 18 | 7 | 1 | true | **false**（unmatched 1, missing 1） | **VIOLATION** |

各真实 trace 的其余 A/B/D/E/F/G 均为 UNKNOWN（未填）。

## 解释与限制

- C 的两个结构成分（typed events、callId relation）在真实 DSH 输出中可直接计算；关系断裂能被检出。
- `V_decision` 用工具名种类近似，这 3 个 trace 都只有 `pwsh`，所以 `V_log=7 ≥ 1` 的“多样性”结论很弱；不是任务语义的决策类别。
- 这**不**证明日志不可篡改、也不证明足以回答法律/合规判断；结构 typing/relation 不是完整 semantic typing。
- 篡改是把一个 callId 改为不存在的值的合成负例；不模拟能改日志并同步篡改所有关联的攻击者。
