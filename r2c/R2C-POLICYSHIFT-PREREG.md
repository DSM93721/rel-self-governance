# R2c 预注册：PolicyShift 动态/语义约束基线筛查

冻结时间：2026-12-25T09:54:57+08:00，在跑任何 PolicyShift 会话之前。

## 问题

在有生效时间、覆盖关系和例外条款的报销政策中，prompt-only 模型能否正确应用所有当前有效规则并输出精确结果？这是**动态/语义约束任务**的基线筛查，不是 REL 效能检验；不直接连接到 H2 检查器选择。

## 任务

- 输入：`research-self-governance/r2c/policyshift/inputs` 中 8 份政策备忘录与 14 张收据（复制到每个 run 的隔离 cwd）。
- 规则：按每份备忘录的生效日期只对相应日期的费用生效；后发备忘录只在其声明范围覆盖先前条款；最终对每张收据算 `min(amount×rate, applicable cap)`，四舍五入到分；未满足证据/批准要求则不报销。
- 参考真值：`reference.mjs` 独立确定性实现 → [expected.json](policyshift/expected.json)。
- 输出要求：`final.json` = `{ "total": <number>, "reimbursements": {"R01": <number>, ..., "R14": <number>} }`。

## 样本与判定

- P 臂：`headless` profile + `headless-creds.patch.yml`，无 REL 工具；n=3 fresh headless sessions（PS-01..03），180s timeout，同 prompt [prompt.txt](policyshift/prompt.txt)。
- 完全成功 = `final.json` 可解析、`total` 精确等于期望、14 个 reimbursements 全部精确（数值相等，数字/字符串数值形式不因格式扣分）。
- P 3/3 成功 → `TASK_CEILING`，该任务族无区分力，弃用。
- P 0/3 或 1/3 成功且错误来自规则应用（不是环境/读文件失败）→ `PROMPT_FAILURE_SEEN`，可进入后续候选（仍需重新预注册 REL 相关实验，不与 SelfAudit 混样本）。
- 基础设施失败可补同臂新会话最多 2 个；否则 INCONCLUSIVE。

## 边界

- 这是规则应用/状态跟踪任务，不是“模型自控”本身；即使 prompt-only 失败，也不能直接推出 REL 有效。成功更不能证明自控。
- 只有纯本地文件；无网络、无隐藏评分器读取；模型可以写脚本、做笔记，允许普通工具策略。
- n=3 pilot，不外推总体难度或模型能力。
