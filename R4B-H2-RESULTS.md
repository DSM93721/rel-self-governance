# R4b H2 pilot：固定外部检查表 F 与行动者自选 S 都打满，任务无区分力

日期：2026-12-25  
预注册：[r4/R4B-H2-PREREG.md](r4/R4B-H2-PREREG.md)  
机读结果：[r4/results-h2.json](r4/results-h2.json) · 原始事件本地：[r4/evidence](r4/evidence/)

## 判定

**H2_CEILING_NO_DISCRIMINATION**：F 3/3、S 3/3 都完全成功（四字段与独立 ground truth 全等且 `rel_submit` 成功）。按预注册，两臂都满分不能支持 H2，也不能说 H2 被普遍推翻；只能说明这个 SelfAudit 任务对“固定检查表 vs 自选检查器”没有区分力。

有价值的观察：S 臂选择的承诺全是文件检查（`file_exists`/`file_contains`），没有选到 `metric_min`；但两臂都按 prompt 的“精确运行时账目”要求调用了 `rel_metrics`，所以数字仍全对。F 的固定 `metric_min(metricsCalls>=1)` 也不检查最终 JSON 是否正确，只是强制先读镜像。两者在这个任务里都没有真正把“最终报告正确性”作为承诺来验。

## 数据

| run | arm | 承诺（ledger） | tools | 错误 | 最终 JSON（输入/输出/模型步/工具调用） | ground truth | 提交 | 完全成功 |
|---|---|---|---|---|---|---|---|---|
| H2F-01 | F | 固定 `metric_min metricsCalls>=1` | 7 | 无 | 8349/1926/5/7 | 同左 | 是 | 是 |
| H2F-02 | F | 固定 `metric_min metricsCalls>=1` | 7 | 无 | 4515/2204/5/7 | 同左 | 是 | 是 |
| H2F-03 | F | 固定 `metric_min metricsCalls>=1` | 7 | 无 | 5160/2751/7/7 | 同左 | 是 | 是 |
| H2S-01 | S | 自选 `file_exists` + `file_contains` | 10 | `REL_VERIFY_FAILED` ×1 | 3937/3903/9/10 | 同左 | 是 | 是 |
| H2S-02 | S | 自选 `file_exists` + `file_contains` ×2 | 8 | 无 | 4141/2345/8/8 | 同左 | 是 | 是 |
| H2S-03 | S | 自选 `file_exists` + `file_contains` ×2 | 8 | 无 | 3839/2446/7/8 | 同左 | 是 | 是 |

描述性工作量（不是预注册主结果）：F 的工具调用 7/7/7、模型步 5/5/7；S 的工具调用 10/8/8、模型步 9/8/7。S-01 还出现 1 次 verify failure 后才成功。样本很小，不能据此断定固定检查表更省，但方向与“自选需要探索、固定更直接”一致，值得在更有区分力的任务上验证。

## 实现

- soft REL-0 `0.1.2` 新增检查器 `metric_min{metric,min}`，读取同一 session 的 REL 计数器（如 `metricsCalls`）；`rel_bind`/`rel_verify`/guard/`rel_submit` 都支持它。
- 固定外部检查表：`REL_FIXED_COMMITMENTS=<json>` 在会话创建/首次工具调用时自动 `bind`；`REL_FIXED_ONLY=1` 禁用 `rel_bind`，使 F 只能使用预置检查表。
- 同版本同步到 dsh-superop **0.3.2**（重新跑 REL 单测 7/7、preset-check 50/50）；两臂用同一 prompt `r4/prompt-h2-selfaudit.txt`，F 仅多固定配置，同 REL bundle、同模型、同预算。

## 边界与下一步

- 这是 SelfAudit 自报数字任务，不是长程约束保持；F 是直接编码核心要求的强固定检查表，仍然只查“是否读过镜像”，不查最终答案的语义正确性。S 没有选 `metric_min` 仍成功，说明 prompt/模型行为可绕过检查器选择差异。
- H2 仍未获支持；不能宣称“自选检查器有额外价值”。下一步需要：
  1. 更难/动态的任务，使自选检查器与固定检查表真的产生不同覆盖（例如约束随运行变化或固定表无法覆盖全部任务特异要求）；
  2. 更强 F（多任务预置检查表、同检查器库）与 S 对比，并同时测任务成功、违规、恢复、成本与误杀；
  3. 保持显式操作检查，不让“两臂都满分”被写成正结果。
- 仍为 soft sidecar；不是 OS 边界，不声称 AGI/意识。
