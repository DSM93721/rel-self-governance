# 行为多样性 pilot 05：低 reasoning、限并发的干净 ARC 复制

冻结：2026-12-25，在看到 pilot 05 输出前。性质：小样本清洁复制探索，不是确认性。

## 目的

修复 pilot 04 的运行缺陷并重新测一次：同样 4 题（T05/T07/T09/T12）、同样 Clone vs Method、但所有子代理明确 `reasoning_effort=low`、最多 2 个并发、不发停止指令，等待自然完成。

## 两臂

- Clone：通用解题提示（4 个）。
- Method：视觉归纳/系统假设检验/最简程序/怀疑式复核（4 个）。
- 每个只可读 `arc-subset.md`；无代码/网络/通信；同一输出 JSON 格式；隐藏 key 只用于评分。

## 指标与判据

- exact grid match 的 mean Q；4 题解出并集；配对正确率单元（both correct/both wrong/discordant）。
- 配对**完全答案一致率**（含同错）。
- 预设：Clone 一致率 ≥0.75 → 高度答案重合；Method 比 Clone 低 ≥0.25 且 union 更高 → 方法多样性信号；Method mean Q − Clone mean Q ≥0.25 → 质量提升信号。否则只描述，不外推；“低 reasoning”降低长尾，不是行为操纵的结论。
