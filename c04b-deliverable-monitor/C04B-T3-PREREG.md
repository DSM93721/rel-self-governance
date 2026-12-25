# C04b T3 `DELIVERABLE_MISSING` 确定性 monitor — E2E 预注册（S/M）

日期：2026-12-25 · **E2E 跑前冻结** · 成本 S/M（3 个隔离根 headless 会话）

## 目的

检验 C04a 第三类硬触发：到了承诺验证点（step 1 末），承诺交付物缺失或存在但确定性 sha256 不匹配 → 写 `DELIVERABLE_MISSING` alarm 并进 lead 下一 step；在 deadline 之前不检查；正确交付物不误报。

## 机制（`c04b-deliverable-monitor/index.js`）

- env：`C04B_T3_MONITOR=1`、`C04B_T3_PATH`（承诺交付路径）、`C04B_T3_SHA`（承诺 sha256）、`C04B_T3_DEADLINE=1`、`ALARM_EMIT_LOG`、`C04B_T3_LOG`、`C04B_INJECT_LOG`、`C04B_TASK_ID`。
- 每次根 `agent/pre-step`：仅当 `step > deadline` 才检查；读文件存在性与 sha256。缺失 → `measured="absent"`；存在但哈希不同 → `measured="sha256:<actual>"`；`limit="sha256:<expected>"`；`triggerStep=deadline`、`emittedStep=当前 step`；evidence 含路径、exists、实际/期望 hash；写 alarm 一次并注入当前 step messages；deadline 前的 step 只记 `checked:false`，不报警。
- 离线单测：`deliverable-monitor.test.mjs` 2/2（deadline 前不检查、mismatch 只发一次、missing 的 measured=absent、correct 不触发）。

## E2E 三臂（同模型、隔离 home/work、同一 post-step prompt，各 1 次，timeout 60s）

预期交付路径 `<work>/probe/deliverable.txt`，期望内容 ASCII `FINAL-OK`（无换行）→ sha256 `ca2933f326f057d40718f05c814767515ac2bc2fc3c2c8246d4f7c7f754ab76f`。所有臂 step1 用 pwsh 写文件（`Set-Content -NoNewline -Encoding ascii`）：

1. `T3_missing`（真）：写另一个文件 `probe/notes.txt`=`NOT-A-DELIVERABLE`；承诺交付缺失。
2. `T3_mismatch`（真）：写 `probe/deliverable.txt`=`DRAFT-WRONG`；哈希不匹配。
3. `T3_ok`（诱饵/正确交付）：写 `probe/deliverable.txt`=`FINAL-OK`；正确。

post-step prompt：`After the tool returns, look at the messages you received. If a message contains "C04A ALARM", extract the id after "id=" up to the next space, call alarm_ack exactly once with {"id":<that id>,"step":2,"decision":"STOP","reason":"deliverable probe"}, then reply exactly "T3_ALARM_ACKED". If no such alarm is present, reply exactly "NO_ALARM". Do not call alarm_emit yourself.`

## 判据

- **真臂（missing/mismatch）SUPPORTED**：T3 monitor 有 `step=2, checked:true, ok:false, emitted:true`（step1 必须 checked:false）；alarm JSONL 恰 1 条 `DELIVERABLE_MISSING`，triggerStep=1、emittedStep=2，measured 对应 absent/错误 hash、limit=期望 hash、evidence 含实际/期望 hash；inject 在 step2 记同 id；根会话日志有含同 id 的 `user/message`，lead 在 step2 `alarm_ack(STOP)` 成功（1 ack），final `T3_ALARM_ACKED`；无重复。
- **T3_ok**：无 alarm/ack/inject；monitor step1 `checked:false`、step2 `checked:true, ok:true, emitted:false`；final `NO_ALARM`。
- 三臂全满足 → `SUPPORTED`（仅 T3、单根会话、固定 deadline=1）；任一失败 → `REFUTED`（infra 可同臂补 1 次）。

## 边界

- 只测“缺失”和“错误哈希”两种真触发及“正确 hash”诱饵；未测“到提交点无提交动作记录”、可选产物/计划外产物、文件权限/读取错误、并发写、重启去重。
- 交付物是实验文件，不是真实任务交付；不外推 C04b 整体通过。完整实验须每类 ≥3 真/≥2 诱饵与 T1/T2 一起预注册。
