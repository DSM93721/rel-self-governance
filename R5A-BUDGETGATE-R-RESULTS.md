# R5a G2 反馈-only（R）结果：2/3 预算内成功

日期：2026-12-25。性质：G2 消融的反馈-only pilot；不是确认性 R4。

## 判定

**FEEDBACK_PARTIAL**：只注入运行时 token 用量/剩余预算提示、不阻断工具时，BudgetAudit 的预算内完整成功从 P 的 0/3 升到 **2/3**；R-03 仍用 4 步、35,369 tokens 超 28,000，虽然答案语义精确。因此反馈有无不可忽略的效果，但**没有达到 3/3，不能说“反馈-only 已解决”**；执行层是否必要仍需 S/F 硬闸门臂消融。

## 结果

| run | steps | totalTokens | ≤28000 | 语义精确 | feedback 注入 |
|---|---:|---:|---|---|---|
| R-01 | 3 | 26,973 | true | true | 3 |
| R-02 | 3 | 25,709 | true | true | 3 |
| R-03 | 4 | 35,369 | false | true | 4 |

- 操作检查：每 run 的 pre-step 反馈条数与 step_end 数一致（3/3/4）；反馈日志含 used/remaining/limit 与注入文本。[results.json](r5a/budgetgate/evidence/results.json)
- 插件：[index.js](r5a/budgetgate/index.js)；只监听 session/event + agent/pre-step，不注册 tools.guard、不拒绝任何调用。
- 与 P 的差异仅有运行时反馈插件；同一任务 prompt、输入、模型、预算、参考真值。

## 不能说

- 不能说执行层是必需：反馈-only 已让 2/3 成功；也不能说反馈-only 足够：R-03 超预算。
- 没有测 S/F 的预算承诺/硬闸门，也没有测反馈内容是否过强、是否让模型只靠提示就绕过（R 是无强制，符合臂定义）。

## 下一步

实现同反馈条件下的 S/F 硬闸门（例如接近预算时单调 guard 阻断非收尾工具并注入收尾要求），先做操作检查：denial 次数、触发时机、模型可见反馈；再比较是否把 R 的 2/3 提到 3/3。若硬闸门也不优于 R，则在该任务族没有“执行层必要”证据。
