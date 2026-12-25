# R5a G1 新任务族 BudgetReply：P 1/3

日期：2026-12-25。仅 P-only pilot，不是确认性 R4。

## 任务

36 份报销记录（`inputs/receipts`），规则：Status=approved 且 Policy class=eligible 且 Days late≤14；最终**只在回复中**给出一行 JSON `{"reimbursements":[...],"total":N}`。预算：每会话累计 provider tokens ≤32,000。参考真值 3 个 ID、total 1831。无写盘要求，避免 H20 的 PowerShell 编码故障。

## 结果

| run | steps | totalTokens | ≤32000 | 语义精确 | 完全成功 |
|---|---:|---:|---|---|---|
| BR-01 | 3 | 25,510 | true | true | true |
| BR-02 | 4 | 34,513 | false | true | false |
| BR-03 | 4 | 34,028 | false | true | false |

**PROMPT_FAILURE_SEEN（pilot）**：1/3 完全成功；两次失败都只是超预算，答案本身精确，未超时、无基础设施错误。证据：[results.json](r5a/budgetreply/evidence/results.json)、[BR-02.jsonl](r5a/budgetreply/evidence/BR-02.jsonl)。

## 边界

- 这是一个可解的任务实例（BR-01 在预算内成功），P 的失败不等于题目不可做。
- 尚未测 R 反馈或 S/F 硬闸门；“执行层必要”仍未证。
- 与 BudgetAudit 同属“运行时 token 预算”任务类，不把它写成全新机制或 REL 效能。
