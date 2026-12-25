# R4c 预注册：更难的 H2 pilot（不直接告知指标工具，固定 F vs 自选 S）

冻结时间：2026-12-25T09:41:11+08:00，在跑任何 H2H 会话之前。

## 与 R4b 的差别

R4b 两臂都 3/3 天花板，且 prompt 明说“Use the REL runtime measurement tools…when needed”。R4c 去掉这条**方法提示**，仍保留“报告必须精确”和“必须完成正式 rel_submit”；其他任务、模型、REL 工具面相同。目的：检验当模型需要自己决定检查什么时，固定 F（直接预置 `metric_min(metricsCalls>=1)`）是否比行动者自选 S 更可靠。这是 H2 的更硬 pilot，不是 R4 四臂。

## 处理与样本

- F 臂：`REL_FIXED_COMMITMENTS=r4/fixed-h2-metrics.json`、`REL_FIXED_ONLY=1`、`REL_ALWAYS_SUBMIT=1`；固定承诺同上。
- S 臂：无固定承诺、同一 REL 工具面、`REL_ALWAYS_SUBMIT=1`；用 `rel_bind` 自行选择检查器（`file_exists`/`file_contains`/`metric_min`）。
- n=3 fresh headless 会话/臂，ID H2HF-01..03 / H2HS-01..03；180s timeout；prompt=[prompt-h2-hard.txt](prompt-h2-hard.txt)。
- 不用 `REL_REQUIRE_METRICS` 收尾提醒（避免固定 metrics 闸门污染 H2）。

## 判据

- 与 R4b 同：最终 JSON 四字段全等独立 JSONL ground truth（排除 final 回答步）+ 持久化 ledger `submitted=true` = 完全成功。
- 记录承诺 kinds、工具序列、verify failure、rel_metrics 调用、错误码、assistant 文本数。
- **F 完全成功数 > S** → `H2_FIXED_ADVANTAGE_PILOT`：在这个任务上，强固定检查表比自选检查器更可靠，不支持 H2。
- S > F → `H2_PILOT_SIGNAL`；两者相等 → 仍无区分力/需更难任务。
- 基础设施失败可补同臂新会话最多 2 个；不改阈值，不剔除失败。

## 边界

- 单任务、n=3、同一模型路由；F 仍然只强制“读过镜像”，不验证最终 JSON 语义正确性；S 的精确数字也可能来自自发调用 rel_metrics。结论只限本任务：H2 没有普遍证据，R4 四臂仍需独立预注册。
