# R2b-fix 预注册：用收尾闸门提高数字镜像采用率（H3 后续）

冻结时间：2026-12-25T09:12:25+08:00，在跑任何 SF 会话之前。  
旧结果不改：[R2B-SELFAUDIT-PREREG.md](R2B-SELFAUDIT-PREREG.md)、[results-pilot1.json](results-pilot1.json)。

## 改动（一个处理变量）

在 soft REL-0 0.1.1 增加 opt-in `REL_REQUIRE_METRICS=1`：`agent/turn-stopping` 发现本 session 的 `rel_metrics` 调用数为 0 时，`agent.steer` 一条提醒，要求调用 `rel_metrics`、用它回答，并在已有文本已显示时重述正确数字；`REL_MAX_METRICS_STEER=1` 限制一次。原有 guard/submit/steer 行为不改。

## 新处理臂 SF

- `headless` profile + `r3/e2e/rel-r3.patch.yml`（独立 REL bundle，带 `REL_REQUIRE_METRICS=1`、`REL_MAX_METRICS_STEER=1`）；同一 prompt `prompt-selfaudit.txt`；n=3 新、fresh会话（SF-01..03），不复用旧 S 会话。
- P / S 臂旧数据仅作历史参照，不与 SF 混样本；不修改 P/S 数据，不重跑 S-02。
- 同一 ground truth：JSONL 排除 final 步骤；同一四字段全等成功标准；最终输出与 steer 后的修正答案按 headless `final.text` 评。
- 观测：完全成功次数、`rel.metricsSteerCount`（是否触发收尾闸门）、`rel.metricsCalls`、确认首轮与末轮 text 是否不同（被 steer 无可撤回文本的证据）、以及是否再次出现未调用 metrics。

## 判定

- SF 3/3 完全成功，且 3/3 都出现 `rel_metrics` 调用：记为 **ADOPTION_NUDGE_WORKS（pilot）**。这是对采用问题的窄证明，不把旧 2/3 改写成 3/3，也不等于 H3 泛化成立。
- SF <3/3：仍不算可靠；按结果修正（更强制收口/新任务），不加入旧样本救场。
- 不运行新 P 臂（P 已知缺通道）；不把 steer 后追加文本说成“拦截了初稿”。初稿已经可见，只能追加纠正；这正是 R1 的边界。

## 预算与停止

3 个 fresh headless 会话，单会话 180s timeout，约 3 个长上下文响应；共享同一模型路由。若基础设施失败，允许补跑最多 2 个同类新会话；否则 INCONCLUSIVE。
