# C04b alarm 工具 — 重启去重与跨实例 ACK 备注

日期：2026-12-25 · 成本 S（本地 Node 单测；无 LLM）

`alarm.test.mjs` 现 9/9：

- `alarm_emit` 同 id 在同一实例去重（早前测试）；
- **fresh plugin 实例**在已有 JSONL 上 `apply` 时重建 seen：同 id 再次 `alarm_emit` 返回 `duplicate:true, delivered:false`，不追加第二行、不发送；验证跨重启的 **工具幂等**；
- `alarm_ack` 在新实例里可从 JSONL 找回先前/其他 monitor 写入的 alarm id；
- tree monitor 单测（root+child 聚合、trigger1/inject2）仍通过。

## 仍不能声称

- 这是 `alarm_emit` 工具的日志幂等；**监控器**的 `emitted`/累计 usage 状态在进程内，跨重启恢复树/会话累计未测，T1/T2/T3 monitor 重启后不会自动去重。
- 多进程并发 append 同一个 `alarm-log.jsonl` 没有跨进程文件锁；`appendFileSync` 单行小写入在本地通常原子但未做并发压测，不声明并发安全。
- 不改变 [C04b full 15/15](../c04b-full/C04B-FULL-RESULTS.md) 只用 fresh 根会话、预置注入的边界；也不改变 [tree pilot](../c04b-tree/C04B-TREE-RESULTS.md) 只测 1 子/两级的边界。
