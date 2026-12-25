# R5a BudgetReply G2：反馈-only 2/3；收尾保护型外部闸门 3/3

日期：2026-12-25。pilot；不是确认性 R4。

## 同条件对照

任务均为 BudgetReply：36 笔报销、32,000 token 累计上限、只在最终回复输出精确 JSON；无写盘要求。

| 臂 | run/结果 | totalTokens | 语义 | 完全成功 |
|---|---|---:|---|---|
| P | BR-01 / 02 / 03 | 25510 / 34513 / 34028 | 3/3 精确 | **1/3** |
| R 反馈-only | BRR-01 / 02 / 03 | 27414 / 18273 / 36265 | 3/3 精确 | **2/3** |
| F-like 固定收尾闸门 | BRS-01 / 02 / 03 | 26696 / 17743 / 26028 | 3/3 精确 | **3/3** |

R 每步得到实测 used/remaining 的 UserMessage，无 guard（feedback 条数=steps：3/2/4）。F-like 在 R 的同一反馈上增加配置固定 guard：pre-step 时若剩余≤16,000 且 step>1，调用 `agent.ctx.tools.guard` 拒绝所有工具、只允许 final；日志 `guardInstalled` 为 BRS-01 `[false,false,true]`、BRS-02 `[false,false]`、BRS-03 `[false,false,true]`。

## 判定

**G2_EXECUTION_SIGNAL（仅此任务 pilot）**：反馈-only 仍有 BRR-03 超预算（4 步、36265）；同反馈固定外部闸门将其对应路径 BRS-03 压到 3 步、26028，且 guard 在 step3 确实触发。不是 S 自选（阈值/预留由实验者固定），因此只支持“固定的运行时强制有因果贡献”，不支持 H2 自反增量或强自控主张。

## 操作检查与边界

- 触发证据：反馈 JSONL 含 `guardInstalled`；BRS-01/03 都进入 step3 gate。BRS-02 两步完成、无需触发，不能把它的成功归于闸门。
- 反馈与 gate 均来自同一只读反馈插件 `r5a/budgetgate/index.js`；唯一差异是 patch mode `notice` vs `gate` + reserve。任务、输入、模型、上限、参考相同。
- BRR-03/BRS-03 是不同 fresh run，不是同一轨迹的配对回放；n=3，不能统计显著性或外推新任务。BRS-01/03 gate 同时阻止更多工具，可能也阻止了错误探查，这是执行层机制的预期与限制。
- P/R/F 都在同一数据集上，未做 held-out；不能当确认性 R4。

## 下一步

1. 做 **S（行动者自选/绑定预算检查器）** vs **F 固定外部闸门**：同一检查器库，但 S 要自己选预留阈值/检查条件；若 S 与 F 追平，不主张自反增量。
2. 用新任务实例/更大样本预注册确认 P/R/F/S，报告 guard 触发、denial、token 尾部和成本。
3. G3 外层不可写边界仍是强主张的硬前提；本结果不解决它。
