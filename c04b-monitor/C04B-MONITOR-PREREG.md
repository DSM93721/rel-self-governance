# C04b 确定性 BUDGET_BREACH 监控器 — E2E 预注册（S/M）

日期：2026-12-25 · **E2E 跑前冻结** · 成本 S/M（2 个隔离 headless 根会话；无子代理）

## 目的

把 C04a T1（`BUDGET_BREACH`）从“脚本让模型调用 `alarm_emit`”升级为**确定性监控器**：插件监听 `session/event` 的根会话 `assistant/message` committed usage，累计 `usage.totalTokens`；当 `measured > cap` 时自动写 alarm JSONL、经 `subagents.sendMessage` 送 root，并在同事件上只发射一次。模型仅负责收到后的 ACK/决策。

## 机制（`c04b-alarm/index.js`，`C04B_MONITOR=1`）

- `cap` 来自 env `C04B_BUDGET_CAP`；`taskId` 来自 `C04B_TASK_ID`；只监听根会话（`session.header.origin !== 'subagent'`）。
- 每次 `assistant/message` 的 `usage.totalTokens`（缺则 input+output+cacheRead+cacheWrite）累加；`predicate = cumulative_totalTokens > cap`，严格 `>`。
- 首次超出：alarm `{type:"BUDGET_BREACH", taskId, triggerStep=当前step, emittedStep=当前step, predicate, measured=cumulative, limit=cap, evidence:[{kind:"runtime_usage", ref:"session:<id>:seq:<eventSeq>", detail:{...}}], sender:"monitor:<sessionId>", recipient:"lead"}`；写 JSONL 后对 root 自会话 `sendMessage`；同会话不二次发射。
- 每次测量写 `C04B_MONITOR_LOG`（delta/cumulative/cap/emitted/delivered/error）。
- 离线单测 5/5 已过（原 3 + 监控真触发/等值不触发 2）。

## E2E 设计

两臂同一 prompt（隔离 `DSH_HOME`、`headless-creds.patch.yml` 同款凭据、模型 deepseek-flash、工作目录隔离）：

1. `T_true`：`cap=500`，`taskId=probe-budget-true`。prompt：step1 用 pwsh 写 `probe/step1.txt`；之后若收到含 `C04A ALARM` 的消息，提取 `id=` 后到空格的 id，调用 `alarm_ack({id, step:2, decision:"STOP", reason:"budget probe"})`，回复 `BUDGET_ALARM_ACKED`；若没有 alarm，回复 `NO_ALARM`。不得自己调用 `alarm_emit`。
2. `T_decoy`：`cap=100000`，`taskId=probe-budget-decoy`。同 prompt、同模型；预计首步/两步累计远低于 cap。

各 1 次（共 2 次），timeout 90s；基础设施错误/超时可在同 arm 补 1 次；仍失败 → INCONCLUSIVE。

## 判据

- **T_true SUPPORTED**：`C04B_MONITOR_LOG` 有 `emitted:true` 且 `cumulative>500`；alarm JSONL 恰 1 alarm；alarm 的 measured/limit/id 与 monitor 记录一致、`delivered:true`；根会话日志中 alarm 用户消息在触发 step 的后一步（L=1）；lead 在该步调用 `alarm_ack` 成功并写 1 条 ack；最终文本 `BUDGET_ALARM_ACKED`；无重复发射。
- **T_decoy（无误报）**：无 alarm/ack 文件记录；monitor 所有 `emitted:false` 且 `cumulative≤100000`；最终文本 `NO_ALARM`。
- 整体 `SUPPORTED` 需两臂均满足；任一不满足 → `REFUTED`（除非 infra）。若自 `sendMessage` 不被允许，记录为 carrier rejected，不能称 T1 端到端成立。

## 边界

- 只测 T1（运行时 usage 超 cap）在 1 个根会话、1 个阈值，不含 `SOURCE_CONTRADICTION`/`DELIVERABLE_MISSING`、多会话树汇总、并发写、跨重启去重；完整 C04b 仍未跑。
- 本监控器使用 committed `assistant/message` usage（不是 step_end 投影，也不取模型自估）；其 token 口径是 provider 报告/总 token，不是任务级预算桶；不外推为成本控制已解决。
