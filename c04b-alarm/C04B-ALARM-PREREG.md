# C04b `alarm_emit` 最小 E2E 预注册（S/M）

日期：2026-12-25 · **E2E 跑前冻结** · 成本 S（1 隔离 headless 父+1 fork 子，≤120s）

## 目的

载体探针已证 `send_message` 可达（L=1）；本步把告警落成**工具层机制**：
`alarm_emit` 生成确定 id、持久写 alarm JSONL、经 `subagents.sendMessage` 送 root；`alarm_ack` 追加 ACK。
只验证工具机制，不验证三硬触发谓词/诱饵；完整 C04b 另立预注册。

## 工具（`c04b-alarm/index.js`）

- `alarm_emit({type, taskId, triggerStep, predicate, measured, limit, evidence})`：`id = type:taskId:triggerStep:sha256(stableJson(evidence))[0:8]`；同 id 去重；写 `{v:"c04a/1",kind:"alarm",...}`；`ctx.subagents.sendMessage(exec.agent, root.id, ...)`；返回 `{ok,id,duplicate,stored,delivered,targetSessionId,messageId}`。
- `alarm_ack({id, step, decision, reason})`：只允许已存在的 alarm id；追加 `{kind:"ack",ackBy:"lead",...}`。
- 离线单元测试（跑前）：`node --test alarm.test.mjs` 3/3（写/去重/送 root、ack 门、evidence 键序稳定）。

## E2E

- 隔离 `DSH_HOME`，`ALARM_EMIT_LOG=<work>/probe/alarm-log.jsonl`；patch 同时挂 `c04b-alarm` 与 `tool-subagent-fork`。
- 子：调用 `alarm_emit` 一次（`BUDGET_BREACH`, task `probe-task`, triggerStep 2, predicate `measured > cap`, measured 120, limit 100, evidence `[{"kind":"probe","ref":"run-alarm"}]`）；随后 `pwsh Start-Sleep -Seconds 8` 保持运行；再答 `CHILD_DONE`。
- 父：`subagent_fork(name:"alerter")` → `wait_agent(60000)`；收到含 `C04A ALARM` 的消息后，从 `id=` 后提取 id，调用 `alarm_ack`（step 3，decision `ACCEPT`，reason `probe ack`），答 `ALARM_ACKED`。

## 判据

- **SUPPORTED**：alarm JSONL 恰 1 条 alarm +1 条 ack；`id` 格式正确；子 `alarm_emit` tool/result `ok=true, delivered=true`；父在子仍运行（`turn/end` 之前）的下一 step 收到含同 id 的消息；父 `alarm_ack` 在到达后 ≤1 step 写入；父文本 `ALARM_ACKED`。
- **REFUTED**：去重/持久化/送达/ack 任一失败；父未收到或迟到 >1 step；子结束后才收到；重复 alarm；无效 ack。
- **INCONCLUSIVE**：基础设施错误/超时/日志缺失；最多重跑 1 次。原始记录与判定均由脚本保存，不改判据。

## 边界

- 触发是子按注入脚本调用工具，不是系统自动观测 `measured>cap`；因此只可写“alarm_emit 机制 pilot”，不可写“C04b 通过/通道已强保证”。
- 工具仍由模型选择调用；去重是进程内 + 启动读日志；并发多写者未测。
