# 行为多样性 pilot 09：GPQA-Diamond 12 题的 Clone 难度校准

冻结：2026-12-25，在看到 pilot 09 输出前。性质：任务难度校准；不是多样性对照。

## 材料与来源

- 使用既有 `research-agent-cybernetics/r3/hard-src/gpqa-d3/task/EXAM.md`（GPQA-Diamond 中预先按 Writer's Difficulty Estimate 选的 12 题；此前该题包单代理结果 Q=0.833）。本 pilot 复制为 `gpqa-exam.md`，只给题目，不给隐藏 key。
- 题面要求 output file；本 pilot 改为**只在回复输出 JSON**：`{"role":"...","answers":[{"id":"Q01","choice":"B"},...]}`，12 条 A/B/C/D。禁止工具、其他文件、联网。
- 参考答案只由评分脚本读 `research-agent-cybernetics/r3/hard-src/gpqa-d3/hidden/key.json`；不上传 key。

## 样本与判据

- 先跑 4 个 fresh Clone，`reasoning_effort=low`，两批各 2 个并发，短输出（12 个字母）。
- exact 字母评分；mean Q≥.90 → TASK_CEILING；Q∈[.40,.80] → **CALIBRATED** 可冻结用于 Method 臂；.80<Q<.90 或 <.40 仅描述，不直接跑异质臂。
- n=4 只作难度校准，不作质量/多样性结论。
