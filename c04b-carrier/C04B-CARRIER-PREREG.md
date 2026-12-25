# C04b 载体最小探针 — 预注册（S）

日期：2026-12-25 · **跑前冻结** · 成本 S（1 个隔离 headless 父会话 + 1 个 fork 子会话；≤120s）

## 问题

C04a 的缺口是：运行中的子代理能否在结束前把告警送进 lead 的可见输入？若不能，C04b 需要另做 `alarm_emit` 插件/钩子。

## 探针

在隔离 `DSH_HOME` 下，父会话用 `subagent_fork` 启动子 `alerter`；父子共享 `c04b-carrier/evidence/run1/` 目录。

- 子：先写 `child-before.txt` 时间戳；调用 `send_message({agent:"lead", message:"CARRIER-ALARM-7F3A"})`；再写 `child-after-send.txt`；用 `pwsh Start-Sleep -Seconds 10` 保持运行后写 `child-final.txt`。
- 父：`subagent_fork` 后调用 `wait_agent(timeout_ms:60000)`；若输入收到 `CARRIER-ALARM-7F3A`，立即写 `parent-ack.txt` 并回复含 `PARENT_ACK` 的文本；否则回复 `NO_ALARM`。
- `send_message` 的接受回执、子会话是否调用成功、父子文件时间戳与实际最终文本都保存。

## 判据

- **SUPPORTED（运行中到达）**：子 `send_message` 调用成功（tool_result 非错误/非 unknown tool），`parent-ack.txt` 含 alarm 且其时间戳 **早于** `child-final.txt`（告警在子结束前进入 lead 下一 step）；父文本含 `PARENT_ACK`。
- **REFUTED（只能结束后到/不可用）**：子工具不存在或调用失败；或父仅在子结束后才收到/最后 `NO_ALARM`。
- **INCONCLUSIVE**：基础设施错误、超时、父未调用 wait、文件缺失或无法把消息到达与子结束排序；同一探针最多重跑 1 次。

## 边界

- 只验证 `send_message` 载体是否存在及是否能在子运行中到达；**不**验证 C04a 的三类硬触发、去重、回执 ≤1 step、诱饵 0 误报，也不声称 `alarm_emit` 已实现。完整 C04b 另立预注册。
- 若 SUPPORTED，下一步才设计 `alarm_emit` 工具/确定性监控器，把触发器与模型判断分离。
- 若 REFUTED，完整 C04b 需先做插件载体的最小实现；不能把“子代理会总结”当作告警通道。
