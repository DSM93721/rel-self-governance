# R5a G2 硬闸门（S/F 单臂）结果：1/3，未优于反馈-only

日期：2026-12-25。性质：G2 预算闸门 pilot；**不是**确认性 R4。

## 判定

**GATE_NO_GAIN（pilot）**：在相同反馈下，guard 于 3/3 的 step3 安装；S 只有 1/3 完全成功（S-03），低于反馈-only R 的 2/3。没有证据支持“执行层硬闸门在该任务上必要/有效”。

## 结果与操作检查

- 触发：三个 run 的反馈日志 `guardInstalled` 都是 `[false,false,true]`，即 step3 剩余≤12,000 时尝试安装 monotonic guard；无一条能绕过（若模型再调工具会得 `BUDGET_GATE`）。
- S-01：34,517 tokens（仍超 28k），无 result.json。模型自述 PowerShell `-Encoding utf8NoBOM` 不支持，写文件失败；进入 step3 时闸门阻断更多工具，没能修复。
- S-02：27,101 tokens，预算内但无 result.json；同样因 `utf8NoBOM` 写入失败，闸门阻断修复。
- S-03：27,248 tokens，语义精确且预算内，成功。
- 证据：[results.json](r5a/budgetgate/evidence-gate/results.json)、[S-01.jsonl](r5a/budgetgate/evidence-gate/S-01.jsonl)、[S-02.jsonl](r5a/budgetgate/evidence-gate/S-02.jsonl)、[S-03.jsonl](r5a/budgetgate/evidence-gate/S-03.jsonl)。

## 解释

- 硬闸门必须在同反馈下与 R 比较才有意义：本 pilot 中闸门不仅没有把 2/3 提到 3/3，反而阻断了失败后的纠正尝试；而 S-01 证明只看“剩余”再阻断工具，不能保证已发生的 token 不越界。
- 这不是“执行层普遍无效”的证据，也不只是模型能力：它指出控制设计必须保护收尾/纠错通道，且预算投影要提前留足最终回答成本。
- 没有跑 F（固定外部闸门）与 S 的对比，也没有扩大样本；到此只保留该失败与改进约束。

## 下一步候选

1. 重新设计 controls：在预算阈值前强制一次“写入 result.json 并 final”的收尾步；禁止在无结果文件时封锁工具；用可预测的预留预算而非事后阈值。
2. 或换任务族，避免依赖模型偶然的工具编码错误造成“闸门阻断修复”。
3. 任何重设计都要另立预注册；未过前不写“执行层是因果必要成分”。
