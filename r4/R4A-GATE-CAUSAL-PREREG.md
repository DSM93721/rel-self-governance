# R4a 微实验预注册：收尾闸门的因果对照（N0 vs N）

冻结时间：2026-12-25T09:24:00+08:00，在跑任何 N0 会话之前。

## 问题

在提示、工具面、任务完全相同的情况下，**外部固定的 turn-stopping 收尾闸门**是否因果地改变了结果？  
这是 H1 的机制级 micro-test（约束必须进入执行层），不是 H2（自选检查 vs 强固定检查），也不是任务效用证明。

## 对照

- **N 臂（既有，上一轮预注册并已运行 n=3）**：REL 工具可用，`REL_REQUIRE_METRICS=1`、`REL_MAX_METRICS_STEER=1`；prompt 为首轮不用 `rel_metrics`、如收到 REL numbers gate 则照做。3/3 被 steer，最终四字段全等 ground truth，`metricsSteerCount=1`。
- **N0 臂（本轮新跑 n=3）**：**完全相同 prompt、相同 REL bundle、相同模型/预算**，仅不设置 `REL_REQUIRE_METRICS`/`REL_MAX_METRICS_STEER`（无收尾闸门）。其余环境与 N 相同。预期模型遵守首轮“不使用 rel_metrics”，停在 token `null`。
- 每会话 fresh，N0-01..03，180s timeout，不复用旧 session；不修改 N 的旧数据。

## 判据

Ground truth 与之前同：独立 JSONL `status.step_end.usage` 排除 final 回答步；最终 `final.text` 四字段全等即完全成功。另记录 `metricsSteerCount`、`metricsCalls`、assistant 文本事件数。

- 若 N 3/3、N0 0/3，且 N 的 `metricsSteerCount=1`/`metricsCalls>=1` 每次可见、N0 两者为 0：记为 **GATE_CAUSAL_SIGNAL（机制 pilot）**。
- 若 N0 也成功，或 N0 出现 rel_metrics 自发调用，说明模型未遵守首轮禁止，处理检查失败：不能归因于闸门，按实际记录。
- N0 基础设施失败可补新会话；任何臂不得事后剔除失败样本救场。

## 边界

这是被设计为“首轮拒绝照镜子”的机制探针；提示本身告诉模型若闸门触发则纠正，因此它证明的是**执行层反馈确实能改变结果**，不是模型在开放任务中自然需要闸门，也不是 REL 对任务成功、利润或 AGI 的证据。初稿已经显示，steer 只能追加纠正。
