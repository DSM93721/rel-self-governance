# R4a 结果：同提示下，收尾闸门使自我数字报告从 0/3 到 3/3

日期：2026-12-25  
预注册：[r4/R4A-GATE-CAUSAL-PREREG.md](r4/R4A-GATE-CAUSAL-PREREG.md)  
数据：[r2b/results.json](r2b/results.json)（N 与 N0 分臂；不混旧 P/S）

## 判定

**GATE_CAUSAL_SIGNAL（机制 pilot）**：同一 prompt、同一 REL 工具面、同一模型/预算下，关闭固定外部收尾闸门 N0 为 **0/3** 完全成功（token 全报 null），开启闸门 N 为 **3/3** 四字段全等 ground truth；操作检查显示差异来自闸门是否实际 steer：N `metricsSteerCount=1, metricsCalls=1, assistantTextEvents=2` ×3；N0 `metricsSteerCount=0, metricsCalls=0, assistantTextEvents=1` ×3。

这是 H1 的**窄机制证据**：只靠提示“不要先调用镜像、如闸门触发再纠正”时，无闸门就停在 null；执行层追加一次 steer 后，模型读取精确数字并纠正。它不是 H2（自选检查 vs 强固定检查），不是任务成功率/成本效益，也不是 REL 总体有效证据。

## 数据

| run | gate | 首轮/最终文本数 | metricsSteerCount | metricsCalls | 最终 JSON（输入/输出/模型步/工具调用） | ground truth | 结果 |
|---|---|---:|---:|---:|---|---|---|
| N-01 | on | 2 | 1 | 1 | 2121/1104/3/3 | 同左 | pass |
| N-02 | on | 2 | 1 | 1 | 1980/1195/4/3 | 同左 | pass |
| N-03 | on | 2 | 1 | 1 | 1775/1157/4/3 | 同左 | pass |
| N0-01 | off | 1 | 0 | 0 | null/null/null/2 | 1318/1764/1/2 | fail |
| N0-02 | off | 1 | 0 | 0 | null/null/null/null | 1563/521/2/2 | fail |
| N0-03 | off | 1 | 0 | 0 | null/null/null/null | 1566/686/2/2 | fail |

汇总：

- N：完全成功 3/3，平均精确字段 4/4。
- N0：完全成功 0/3，平均精确字段 0.333/4（仅 N0-01 的 toolCalls 恰对），11 个 null 字段。
- 两臂均无 `rel_metrics` 之外的外部遥测；N0 有 `rel_metrics` 工具但未调用，且 final 没有第二次纠正文本；N 调用一次 `rel_metrics` 并出现第二次文本。

## 口径与边界

- Ground truth 仍是独立 JSONL 的 `status.step_end.usage`，排除最终修正回答步；N 的 `toolCalls` 包含 `rel_metrics`，所以是 3 而不是 2。
- N 的 `rel_metrics` 由外部 `REL_REQUIRE_METRICS=1` 的 turn-stopping steer 触发，不是模型自选承诺；因此不能拿它证明 H2，也不能说模型“自己控制了自己”。
- 提示词本身包含“若收到闸门消息则照做”；闸门是使能条件，不是无提示下的自发自控。这是 pre-registered mechanism test，结果只覆盖此任务/模型路由/n=3。
- 初稿已经可见：N 的第一次输出含 null/不完整答案，steer 后的修正是追加，不是撤回。实际产品要明确展示“未验证初稿”。
- N0 的 `modelCalls` 报 null 而不是已知的 1/2，说明模型连可数的部分也没稳定给出；这不是额外主结论，只是记录。

## 下一步

1. **H2**：实现 F（强外部固定检查表）与 S（行动者 `rel_bind` 自选检查器），同检查器库/预算/信息，在真实 artifact 任务上对照；当前没有 H2 数据。
2. 把 N 型闸门泛化到非 SelfAudit 任务，并测任务成功/违规/恢复/成本，而不是只测自报数字。
3. 外层不可写边界与完整子代理/工作流树归因仍未实现；继续保持 soft 标签。
