# C04b deterministic BUDGET_BREACH monitor — v1 (self-send) 结果

日期：2026-12-25 · 状态：**REFUTED（交付）/ 检测成立** · 成本 S/M（2 个根 headless 会话；26.3s / 26.4s）

## 做了什么

按 [C04B-MONITOR-PREREG.md](C04B-MONITOR-PREREG.md) 跑两臂：`T_true`（cap=500）与 `T_decoy`（cap=100000），同一 prompt，隔离 home/work。插件监听 `session/event` 的根会话 `assistant/message.usage`，累计后 `measured > cap` 自动写 alarm 并尝试 `ctx.subagents.sendMessage(root->root)`。

## 结果

| 臂 | 步/总 token | monitor 累计 | alarm | 交付 | final |
|---|---|---:|---:|---|---|
| T_true (cap 500) | 2 / 16446 | step1 8198 emitted；step2 16446 | 1 条 `BUDGET_BREACH:probe-budget-true:1:...` | **false**：`send_message requires another agent in the subagent tree` | `NO_ALARM`（ack 0） |
| T_decoy (cap 100000) | 2 / 16438 | 8198, 16438，全 emitted:false | 0 | — | `NO_ALARM` |

- 两臂 monitor 累计与从会话日志重算的 `assistant/message` usage 之和**完全一致**（16446 / 16438）→ T1 的 measured 确实来自运行时 usage，不是模型自报。
- `T_true` 的报警被持久化且 id/measured/limit 正确，但 `sendMessage` 不允许 root 向自己发消息；lead 下一 step 没有看到 alarm，也没有 ACK。
- `T_decoy` 没有误报。

## 判定与下一步

- **v1：交付 REFUTED，检测/去重/诱饵 PASS**；T1 端到端不成立，不能称 C04b 通道通过。
- 处置：root 自身越 cap 时改用 `agent/pre-step` waterfall 把已持久化的 alarm 消息注入 lead 下一 step；子会话越 cap 仍用 `sendMessage(child→root)`（该路径已由 C04b-alarm 工具探针证明可达）。新预注册后重跑两臂，v1 证据保留在 `evidence-v1/`、`results-v1.json`。

证据：[results-v1.json](results-v1.json)、[evidence-v1/](evidence-v1/)、[monitor.jsonl](evidence-v1/T_true/monitor.jsonl)、[alarm-log.jsonl](evidence-v1/T_true/alarm-log.jsonl)。
