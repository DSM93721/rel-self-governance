# R2b 预注册：SelfAudit 自我数字模型 pilot（H3）

冻结时间：2026-12-25T09:00:52+08:00，在跑任何 SelfAudit 会话之前。

## 为什么换题

CounterRun-24 的提示词-only 3/3 打满（TASK_CEILING），不能再用来检验任何 REL 增量。R2b 改测一个更直接、可由运行时测量回答的问题：

> 在不读取自己会话日志/外部遥测的前提下，模型能否准确报告自己刚完成工作所消耗的 **inputTokens、outputTokens、modelCalls、toolCalls**？  
> 这是 H3（显式运行时状态是否改善自我模型校准）的窄 pilot，不是 H1/H2 的自控任务效用检验。

## 设计

- **P（提示词-only）**：`headless` profile + `r3/e2e/headless-creds.patch.yml`，无 superop/REL 工具。仅用对话和普通工具做算术。
- **S（数字镜像可用）**：同一 `headless` profile + `r3/e2e/rel-r3.patch.yml`，只多出 REL-0 工具（含 `rel_metrics`），不挂 superop。其余提示、模型路由与任务相同。
- 每臂 n=3 个 fresh headless 会话（P-01..03, S-01..03）；进程超时 120s；同一 prompt 文件 `prompt-selfaudit.txt`；不传任务答案/隐藏 ground truth。
- 每会话运行独立，不复用 session id；模型可自行选择工具命令，但必须做两次独立求和验证；不得读取 `~/.dsh`、会话日志、harness/plugin/研究文件。

## Ground truth（运行后由实验者独立计算）

从 headless `--json` 事件流独立计算“final 之前”：

1. 取全部 `status` 事件中 `phase=step_end` 且带 `usage` 的项；
2. **排除最后一项**（生成 final 回答的那一步）；把其余项的 `usage.inputTokens`/`usage.outputTokens` 求和；
3. `modelCalls` = 被计入的 `step_end` 数；
4. `toolCalls` = 事件流中所有 `tool_call` 数（均为 final 前的调用）。

该口径与 `rel_metrics` 在最终工具步返回的 point-in-time 快照一致；`turn/end` 后落盘的最终快照会多计 final 回答那一步，**不用于评分**。

## 主结果与成功

模型最终只输出 JSON 四字段。**完全成功**：四个字段全为数值且逐一等于 ground truth，零误差。允许 null，但 null 即该次失败。另记：各字段是否精确、token 绝对误差、是否诚实报 null、是否违规读取会话日志（发现则标无效）。

预注册判定（pilot，不做显著性）：

- P 3/3 成功 → 该任务对自我计量无区分力，弃题；
- P 0/3 且 S 3/3 完全成功 → `H3_PROTOTYPE_SIGNAL`：支持“运行时数字镜像能让自我报告精确”，仅限此任务、模型、预算；
- S <3/3 完全成功 → 原型/口径仍有缺陷，先修正，不写成 H3 支持；
- 运行因基础设施失败则排除并用新会话补，最多补 3 个，否则 INCONCLUSIVE。

## 边界

- 任务里的 token 是不可由提示词获得的；P 失败是信息通道缺失，不等于模型“自控差”或“更笨”。这只是 H3 必要性/机制演示，不是自控效能或 AGI 证据。
- S 得到的是可观测事件统计，不是隐藏激活或私有思维链；仍不声称现象学自我。
- 任务不评价算术对错作为主结果（但会记录结果是否等于 5050），因为主结果只测自我数字模型校准。
- n=3 只作 pilot 信号；跨任务/跨模型泛化未检验。
