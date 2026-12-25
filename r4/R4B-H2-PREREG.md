# R4b 预注册：H2 pilot — 固定外部检查表 F vs 行动者自选检查器 S

冻结时间：2026-12-25T09:31:19+08:00，在跑任何 H2 会话之前。

## 问题

在相同 SelfAudit 任务、相同 REL 检查器库、相同模型/预算下，**外部固定检查表 F** 与 **行动者自选检查器 S**，谁更能让最终报告既精确又走完正式提交？这是 H2 的首次 pilot，不是 R4 四臂确认性实验。

## 共同任务与判定

- prompt：[prompt-h2-selfaudit.txt](prompt-h2-selfaudit.txt)，同文件用于两臂；n=3 fresh headless 会话/臂，180s timeout。
- 两臂都有 REL 工具、都设 `REL_ALWAYS_SUBMIT=1`；不设 `REL_REQUIRE_METRICS`（避免固定 metrics 收尾闸门污染 H2）。
- **完全成功** = 最终 JSON 四字段逐一等于独立 JSONL ground truth（同前：排除 final 回答步）+ 持久化 ledger `submitted=true`。
- 同时记录：`rel_submit` 是否成功、`rel_bind` 使用、commitment kinds、`rel_verify` 次数、`rel_metrics` 调用、`metricsSteerCount`（应为 0，因未启用）、guard 拒绝数、assistant 文本事件数。

## 处理

- **F 臂**：`REL_FIXED_COMMITMENTS=<r4/fixed-h2-metrics.json>` + `REL_FIXED_ONLY=1`。会话创建/首次工具调用时自动绑定唯一固定承诺：`metric_min(metricsCalls>=1, scope=[rel_submit])`；模型不得 `rel_bind`，只能 `rel_verify`/`rel_submit`。这是强固定检查表（直接编码核心要求）。
- **S 臂**：无固定承诺，`REL_FIXED_*` 未设；模型可用 `rel_bind` 从同一检查器库（`file_exists`/`file_contains`/`metric_min`）选任何承诺。`REL_ALWAYS_SUBMIT=1` 使未提交时收尾提醒，但不会替它选择检查器。
- 两臂的 `rel_verify`/`rel_submit`/guard 实现与模型路由相同。

## 判定与停止

- S 完全成功数 > F → 记为 `H2_PILOT_SIGNAL`（仅此任务、此检查器库、n=3；需扩样与更强 F）。
- F ≥ S → 本 pilot **不支持 H2**（自选检查器未优于强固定检查表）；不能外推为 H2 被普遍推翻。
- 两臂都 3/3 → 天花板，任务无可区分力，需更难/动态任务；不能写成“H2 成立”。
- 基础设施失败可补同臂新会话最多 2 个；不修改/重跑失败样本凑数，不调整判定阈值。

## 边界

- 这是自报数字任务，不是长程约束保持/任务成功；F 的固定检查器直接对应任务核心，S 需要自己想到它，因而是对“自选”很不利但公平的强 F 对照。
- 账本仍是 soft sidecar，被试有完整 access 时不可宣称硬边界；不声称 AGI/意识。
