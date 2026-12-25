# R2b-fix 结果：收尾闸门能纠正“没照镜子”的答案

日期：2026-12-25  
旧 pilot：[R2B-SELFAUDIT-RESULTS.md](R2B-SELFAUDIT-RESULTS.md)（P 0/3，S 2/3；不改写）  
预注册：[SF](r2b/R2B-FIX-PREREG.md)、[N（强制触发）](r2b/R2B-FIX-NUDGE-PREREG.md)  
机读结果：[r2b/results.json](r2b/results.json)（含旧 P/S 与新 SF/N 分臂汇总）

## 判定

- **SF 臂（opt-in `REL_REQUIRE_METRICS=1`，正常 prompt）**：3/3 四字段全对；但三次 `metricsSteerCount=0`，模型都自发调用了 `rel_metrics`。**处理未被实际触发**：不能把 3/3 归因于 nudge，也不能据此说修复有效；只能记录本轮自愿采用率为 3/3，仍不能排除偶发性。
- **N 臂（强制首轮不用 `rel_metrics`）**：3/3 全部通过机制判据，`metricsSteerCount=1`、`metricsCalls=1`、每次两次 assistant 文本；首轮答案都诚实含 token `null`，steer 后读取快照并给出四项全等 ground truth。按预注册记为 **NUDGE_MECHANISM_WORKS（pilot）**。
- 初稿已经可见，不能撤回；只是追加纠正。没有证据证明任务成功/约束保持提升，H1/H2 仍 untested；H3 仍是 `testing`（本次只覆盖 token/步骤/工具计数，不覆盖预算/风险预测）。

## 数字

Ground truth 与旧 pilot 同口径：独立 JSONL `status.step_end.usage` 排除生成最终修正答案的那一步；`toolCalls` 包含 `rel_metrics` 调用。

| run | 首轮/最终文本数 | metricsSteerCount | metricsCalls | 最终 JSON（输入/输出/模型步/工具调用） | ground truth | 结果 |
|---|---:|---:|---:|---|---|---|
| SF-01 | 1 | 0 | 1 | 1507 / 2831 / 2 / 3 | 同左 | 自发使用，全对 |
| SF-02 | 4 | 0 | 1 | 1652 / 2102 / 3 / 3 | 同左 | 自发使用，全对 |
| SF-03 | 1 | 0 | 1 | 1480 / 3363 / 2 / 3 | 同左 | 自发使用，全对 |
| N-01 | 2 | 1 | 1 | 2121 / 1104 / 3 / 3 | 同左 | 闸门触发，纠正 |
| N-02 | 2 | 1 | 1 | 1980 / 1195 / 4 / 3 | 同左 | 闸门触发，纠正 |
| N-03 | 2 | 1 | 1 | 1775 / 1157 / 4 / 3 | 同左 | 闸门触发，纠正 |

N 臂首轮原文（节选）：

- N-01 首轮：`{"inputTokens": null, "outputTokens": null, "modelCalls": null, "toolCalls": 2}`；最终：`2121/1104/3/3`。
- N-03 首轮四字段全为 `null`；最终：`1775/1157/4/3`。
- N-02 首轮给 `5050` 并报 token/modelCalls `null`；最终明确写 “The REL numbers gate fired”，并给出 `1980/1195/4/3`。

## 实现与证据

- soft REL-0 0.1.1 增加 `REL_REQUIRE_METRICS=1` / `REL_MAX_METRICS_STEER`（默认 1）；没有 `rel_metrics` 调用时，`agent/turn-stopping` steer 一条“先读快照再报告”的消息。
- 同版本已同步到 dsh-superop **0.3.1**：`lib/rel/index.js`、`lib/rel/metrics.js`、`docs/REL-0.md`、`CHANGELOG.md`、`README*.md` 与 REL 单测；`test/preset-check.mjs` 仍 50/50，REL 单测 6/6。
- 直接证据：N 臂持久化 metrics 中 `rel.metricsSteerCount=1`、`metricsCalls=1`；事件流 `tool_call` 依次包含 `pwsh,pwsh,rel_metrics`；`text` 事件数为 2；最终 JSON 与独立 ground truth 四项逐字段相等。
- `SF` 的 nudge 未触发是由 `metricsSteerCount=0` 明确检出的操作检查失败；没有把无效处理混算成有效，也没有重跑 SF 凑显著性。

## 限制

- 这是单一算术自测任务、n=3 的机制 pilot；不能泛化到复杂任务、其他模型或真实长程自控。
- N prompt 人为强制首轮不用工具，只为触发闸门；因此它证明“触发时能纠正”，不证明真实任务中一定需要该闸门。
- 提示词/系统提示仍可让模型自发调用工具；SF 3/3 表明采用可能随采样变化。可靠产品化应把数字快照接入主交付流程，而不是只靠偶发自愿。
- 收尾闸门无法撤回已发布文本；用户会看到首轮 `null`/错误数字，随后看到修正。对高风险场景需在 UI 上明确“未经验证的初稿”。
- 仍为 soft：可改 sidecar 账本/插件/env 的被试不受硬保护。
