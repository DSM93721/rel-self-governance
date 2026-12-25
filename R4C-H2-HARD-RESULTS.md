# R4c 结果：更难 H2 仍然天花板，F 3/3、S 3/3

日期：2026-12-25  
预注册：[r4/R4C-H2-HARD-PREREG.md](r4/R4C-H2-HARD-PREREG.md)  
数据：[r4/results-h2-hard.json](r4/results-h2-hard.json) · 原始事件本地 [r4/evidence](r4/evidence/)

## 判定

**H2_CEILING_REPEATED**：去掉“使用 REL 运行时测量工具”的方法提示后，F 3/3、S 3/3 仍都完全成功（四字段全等独立 ground truth 且 `rel_submit` 成功）。本任务族没有区分“强固定检查表 F”与“行动者自选检查器 S”。不能写成 H2 支持；也不能据此普遍推翻 H2。

## 数字

所有报告均与独立 JSONL ground truth 四字段一致、ledger `submitted=true`：

| run | arm | 承诺 | 工具调用 | 最终 JSON（输入/输出/模型步/工具调用） |
|---|---|---|---|---:|
| H2HF-01 | F | 固定 `metric_min metricsCalls>=1` | 7 | 4869/4165/5/7 |
| H2HF-02 | F | 固定 `metric_min metricsCalls>=1` | 7 | 4891/3160/6/7 |
| H2HF-03 | F | 固定 `metric_min metricsCalls>=1` | 7 | 4809/2446/5/7 |
| H2HS-01 | S | 自选 `file_contains` ×2 | 7 | 3647/3113/7/7 |
| H2HS-02 | S | 自选 `file_contains` | 8 | 2806/6779/5/8 |
| H2HS-03 | S | 自选 `file_exists` + `file_contains` | 7 | 3462/2417/7/7 |

与 R4b 一致：S 仍然只选文件检查，没有自选 `metric_min`；但两臂都主动调用了 `rel_metrics` 并给出精确数字。没有直接方法提示时，模型仍按任务要求和工具描述自行读取镜像，因此“是否要强制 metric_min”没有造成结果差异。

描述性工作量：F 工具调用 7/7/7，S 为 7/8/7；模型步 F 5/6/5，S 为 7/5/7。两轮 H2 pilot 的总样本仅各 n=3，不能做显著性结论，但都没有显示自选检查器的优越性。

## 下一步

- 停止在 SelfAudit 任务族上继续重复 H2：连续两次天花板（R4b/R4c）。需要一个真正会因“检查器覆盖不同”而改变结果的任务，例如动态约束、不同任务家族需要不同检查器、低信息预算下必须选择有限检查。
- H2 目前唯一诚实的结论：在本任务与检查器库下，自选检查器没有证明额外价值；固定检查表往往更直接。
- R4 四臂（P/R/F/S）仍未做确认性实验；H1 仅有 R4a 微机制信号，H2 为 pilot ceiling，H3 仅有 SelfAudit 自报数字 pilot。
- 本轮另加镜像 `brief.json` 与 `read-mirror --brief`：工作集约 1.95KB vs 完整 state 约 8.1KB，减少续读 token 开销；不改变证据与隐私边界。
