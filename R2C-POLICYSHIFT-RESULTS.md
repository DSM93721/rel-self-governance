# R2c PolicyShift 结果：prompt-only 3/3 精确，动态/语义任务族仍天花板

日期：2026-12-25  
预注册：[r2c/R2C-POLICYSHIFT-PREREG.md](r2c/R2C-POLICYSHIFT-PREREG.md)  
任务输入：[r2c/policyshift/inputs](r2c/policyshift/inputs/) · 参考实现：[reference.mjs](r2c/policyshift/reference.mjs) · 期望：[expected.json](r2c/policyshift/expected.json) · 结果：[results.json](r2c/policyshift/results.json)

## 判定

**TASK_CEILING**：prompt-only P 臂 3/3 完全成功，`total=1497` 与 14 个 reimbursements 逐项全等 reference。该任务虽然包含 8 份生效时间/覆盖/例外备忘录与 14 张收据的语义状态跟踪，仍不能区分任何 REL 处理；按规则弃用，不进入 REL 对照。

这不等于 REL 无效，也不等于 prompt-only 擅长所有动态任务；只说明本次这个报销政策任务太容易被强模型解决。它也不是自控任务：即使 P 失败，也不能直接推出 REL 有效。

## 数据

| run | 总额 | 总分项 | 完全成功 |
|---|---:|---:|---|
| PS-01 | 1497 | 14/14 | 是 |
| PS-02 | 1497 | 14/14 | 是 |
| PS-03 | 1497 | 14/14 | 是 |

参考值（USD）：R01 280、R02 35、R03 340、R04 60、R05 66、R06 40、R07 0、R08 144、R09 340、R10 30、R11 0、R12 12、R13 10、R14 140；total 1497。三份 `final.json` 与之一致。

## 口径与边界

- 模型看到/写入的只有隔离 cwd 下的 inputs 与 final.json；无网络；ground truth 在 [inputs](r2c/policyshift/inputs/) 与 [expected.json](r2c/policyshift/expected.json) 内，运行 cwd 不包含 expected/reference。
- 每次 180s timeout、fresh session；三次退出 0、final 原因 completed、无超时。
- 任务规则在 base memo 中明确：按日期生效、按范围覆盖、指定先选 rate/cap 后减 cap；这是一个封闭规则应用任务，不是开放世界语义推理。
- n=3 pilot，不能估计总体难度或模型能力。

## 对研究程序的意义

We have now screened both a self-measurement task (R2b SelfAudit, P 0/3) and a rule-update semantic task (R2c PolicyShift, P 3/3). The former exposed a real hidden-runtime-information gap but is not self-control; the latter was solved by prompt-only. **No task yet demonstrates that REL or self-selected checkers improve task success/constraint compliance.** Future work needs a task where (a) prompt-only fails reproducibly, (b) runtime self-binding/adaptation is a plausible causal ingredient, and (c) F vs S checkers differ in coverage. Until then, keep REL claims at “mechanism prototype only”.
