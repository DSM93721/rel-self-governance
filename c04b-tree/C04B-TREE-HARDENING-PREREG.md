# C04b-M4 树预算监控加固 — 小规模 E2E 预注册

冻结时间：2026-12-25T16:41:25+08:00（Asia/Shanghai）· 仅 1 次两子 E2E（root + workera + workerb，共 3 个 headless 会话）

## 前置门

- M1–M3 纯本地单测已绿：`alarm.test.mjs` 9/9 + `tree-monitor.test.mjs` 9/9 = **18/18**；无 LLM 花费。
- 冻结实现：[index.js](../c04b-alarm/index.js) sha256 `4b7dfe9bee7f7b4db5ec111b918bb964f924ca70bba78b234c88322298417fb2`；单测 [tree-monitor.test.mjs](../c04b-alarm/tree-monitor.test.mjs) sha256 `35c801f902c22462438bb772c58f2e6f1d3400061e469a967458ee0fe89c28b6`。
- 本实验不改变任务族、不补跑追绿：无论结果如何只记录本次；基础设施失败也按实际结果记录。

## 冻结题面与预算

- arm：`T_tree_hardening_40000`；taskId：`tree-hardening-40000`；cap：**40000**（新 cap；只依据上轮 v3 的公开量级 root≈25.3k、每子≈8.3k 事先选定，不看本轮结果调参）。
- 判据语义固定：`tree_cumulative_totalTokens > 40000`；等于 40000 不触发。超限后只在 root 的下一 `agent/pre-step` 注入一次。
- 1 次 headless root 运行，spawn 两个 fork 子 `workera`、`workerb`；总共 3 个模型会话；超时 120s。无 decoy 臂（M4 可选，只做 1 个两子确认；诱饵边界由 M2 单测及旧 v3 覆盖）。
- root prompt：在同一 step fork 两次，各子只回复 `CHILD_A_DONE` / `CHILD_B_DONE` 且不调工具；root 用 `wait_agent` 等两子；消息含 `C04A ALARM` 时按当前整数 step 调 `alarm_ack`（id=消息 id，decision=STOP），最后回复 `TREE_HARDENED_ACKED`；无告警则回复 `NO_ALARM`。禁止 root 自调 `alarm_emit` 或 `pwsh sleep`。
- 隔离：独立 `DSH_HOME` 与 cwd，复制现有 headless profile/凭据；只加载 `c04b-alarm` 与 `tool-subagent-fork` patch。日志与 sidecar 位于隔离 work 的 `probe/`，证据复制回 [evidence-hardening](evidence-hardening/)；不写桌面 profile、不改旧实验结果。

## 预注册验收（全部满足才写 SUPPORTED-HARDENING；否则 REFUTED）

1. 进程 exit 0 且未超时；root + 2 子共 3 个有效会话，两子均有正 usage。
2. `rootBeforeArrival < 40000`；`rootBeforeArrival + 每个单子 < 40000`；`rootBeforeArrival + 两子 > 40000`。
3. `tree.measure` 覆盖 root 与两个 child session；`tree.emit` 恰 1 条。
4. alarm 恰 1 条：type=BUDGET_BREACH、limit=40000、measured 严格等于 `rootBeforeArrival + 两子 usage` 且 >40000。
5. injection 恰 1 条且 alarm id 相同；alarm.emittedStep == injection step 且 injection.step - alarm.triggerStep ≤ 1；root 会话日志的 user/message 含同一 alarm id。
6. ack 恰 1 条且 id 相同；tool result 为 ok=true；ack step ≥ injection step 且差 ≤1；final 含 `TREE_HARDENED_ACKED`。
7. sidecar `tree-state.json` 存在：root 状态 `emitted=true`、`alarmId` 与 alarm 相同、`pendingInjection=null`、`treeCumulative >= alarm.measured`、`firstCross.measured <= alarm.measured`。

范围：此 E2E 只确认加固后的单写者 monitor 在两子真实运行中仍完成 trigger→inject→ack→final，并实际落 sidecar；不验证崩溃瞬间、多进程并发写或孙级真实 E2E（孙级归因由 M1 mock 单测覆盖）。
