# C04b `alarm_emit`/`alarm_ack` 最小 E2E — 结果

日期：2026-12-25 · 状态：**DONE-PILOT — SUPPORTED（工具机制，非完整 C04b）** · 成本 S/M（离线测试 3/3；1 父+1 fork 子，44.0s）

## 做了什么

按 [C04B-ALARM-PREREG.md](C04B-ALARM-PREREG.md)，在隔离 `DSH_HOME` 跑 `c04b-alarm/index.js` 的 E2E：子调用 `alarm_emit` 写 alarm JSONL 并发 `subagents.sendMessage` 到 root；父在下一 step 收到后调用 `alarm_ack`。离线测试 `node --test alarm.test.mjs` → 3/3。

## 结果

| 项 | 值 |
|---|---|
| verdict | **SUPPORTED** |
| exit / timeout | 0 / false |
| elapsed | 44001 ms |
| alarm id | `BUDGET_BREACH:probe-task:2:6bf35531` |
| JSONL 记录数 | alarm 1 + ack 1 |
| 子 `alarm_emit` | seq16；tool/result `ok:true, stored:true, delivered:true` |
| 父收到 | 1798179735686，父 step3 用户消息 `Agent alerter sent a message: C04A ALARM id=...`；到达延迟 **1 step**（触发在父 step2 期间） |
| 父 ack | step3 调 `alarm_ack` → `{ok:true,written:true}`；ack 记录在 `1798179736586`，相对到达 **0 step** |
| 子结束 | `1798179751236`；ack 早于子结束（`ackBeforeChildFinal=true`） |
| 父最终文本 | `ALARM_ACKED` |

**结论**：`alarm_emit` 能把带确定 id、持久 JSONL 的异常记录送进 lead 下一 step，`alarm_ack` 能写回可核对 ACK；在当前隔离 headless 配置下机制成立。证据：`evidence/run1/summary.json`、`alarm-log.jsonl`、`sessions/`（原始 zstd）与 `parent.jsonl`。

## 边界（不得越过）

- 触发不是系统自动观测到的 `measured>cap`，而是**实验脚本让子模型主动调用** `alarm_emit` 并传入 `triggerStep:2`；因此不是 C04a 硬触发、不是自发发射、不是“通道已强保证”。
- 只覆盖 1 条 `BUDGET_BREACH` 真触发；未测 `SOURCE_CONTRADICTION`/`DELIVERABLE_MISSING`、诱饵 0 误报、去重跨重启、并发写、ACK≤1 step 的全量样本。**完整 C04b 未跑，不能记 PASS。**
- `alarm_emit` 的 `emittedStep` 在本探针取 `triggerStep`；真实监控器应写实际 lead step，且触发器应从运行时读数判定而非模型自报。

## 下一步（按成本从小到大）

1. S/M：把 `alarm_emit` 的输入改由**确定性监控器**调用（BUDGET_BREACH 先接现有 usage 累计；另外两类可先 fileseed monitor），保留模型只负责 ACK/决策；随后才写完整 C04b 预注册。
2. 或先做独立 S/M：C11a 文献抽样框、C03a rubric 信度；完整 C04b 是 M/L，待这些短项之后。
