# C04b 载体最小探针 — 结果

日期：2026-12-25 · 状态：**SUPPORTED（仅载体：运行中子→lead 下一 step 可达；C04a 硬触发未测）** · 成本 S（隔离 headless：1 父+1 fork 子；run2 52.3s）

## 结论

`subagent_fork` 子会话在运行中调用 `send_message(agent="lead", ...)` 可以把消息送进 lead 的下一模型步。**C04a 的“运行中子代理结束前无法到 lead”缺口在消息载体上已解除**；仍需 deterministic `alarm_emit` 工具与完整 C04b 触发/诱饵实验，不能把本探针写成告警通道已实现。

## 运行与证据

按 [C04B-CARRIER-PREREG.md](C04B-CARRIER-PREREG.md) 在隔离 `DSH_HOME` 下跑 1 父+1 子，父子 cwd 同一隔离 work 目录。

- **run1**（`evidence/run1/`）：`send_message` 实际成功，父 step3 收到 `Agent alerter sent a message: CARRIER-ALARM-7F3A...`（原始父日志）；但预注册的 ack/时间戳文件路径在 workspace-write 沙箱外，写入拒绝，按预注册记 **INCONCLUSIVE**。
- **run2**（`evidence/run2/`，允许的 1 次重跑）：把探针文件改写到 cwd 内 `work/probe/`；子 `send_message` 成功，父收到，父子 ack/final 时间戳齐全。

| 事件 | 证据位置 | 时间 |
|---|---|---:|
| 子 `send_message` tool/call | 子会话 `2c4e01e4...` seq24 | 1798179556181 |
| 子 tool/result：`message delivered to agent lead`，`isError:false` | 同 seq25 | 1798179556205 |
| 父进入 step 3，用户消息含 `CARRIER-ALARM-7F3A`（source `agent-message`） | 父会话 `session-05f3b203...` | 1798179556314 |
| 父 ack 文本 `PARENT_ACK CARRIER-ALARM-7F3A` | 父 step4 | 1798179563653 |
| 子结束（`turn/end`） | 子会话 | 1798179578546 |

文件时间戳：`parent-ack.txt` = 14:19:22.3611026+08:00，**早于** `child-final.txt` = 14:19:37.5612038+08:00（子发完消息后 sleep 10s 才结束）。子发送发生在父 step2（wait_agent）期间，父 step3 收到 → **到达延迟 L=1 lead step**；父 step4 ack → **ack 在到达后 1 step**。`judgement.json` 由 [judge-carrier.mjs](judge-carrier.mjs) 从权限原始日志与时间戳重算，verdict=`SUPPORTED`。

## 一个必须保留的失败记录

run2 的原始 `summary.json` 因探针脚本在持久化 `tool/result` 中读错 `toolCallId` 嵌套层级（在 `data.message.toolCallId`，不是 `data.toolCallId`），把结果数组算空，误报 `REFUTED`。已修脚本并用独立 `judge-carrier.mjs` 重读原始 zstd 日志；**未重跑第三次**，未改预注册判据。`summary.json` 保留原样，`judgement.json` 为修正后的判读。

## 边界

- 只证明 `send_message` 这条**模型发起**的消息载体：子仍必须先选择调用它；不证明硬触发、自发发射、去重、发送时限、三触发/诱饵 0 误报或 JSONL 契约落地。
- 这里的“1 step”按预注册/父日志 step 计；触发是探针里的显式消息，不是预算击穿/来源矛盾/交付缺失谓词。
- 下一步（S/M）：做最小 `alarm_emit` 插件工具（确定性记录 alarm/ACK + `ctx.subagents.sendMessage` 到 root），再据此预注册完整 C04b。不要直接宣称 C04b 通过。
