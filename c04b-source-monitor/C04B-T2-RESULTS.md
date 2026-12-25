# C04b T2 `SOURCE_CONTRADICTION` 确定性 monitor — 结果

日期：2026-12-25 · 状态：**DONE-PILOT / SUPPORTED（仅 T2，预置双源、单根会话；完整 C04b 未跑）** · 成本 S/M（3 个根 headless 会话：23.4/21.9/20.4s）

## 做了什么

按 [C04B-T2-PREREG.md](C04B-T2-PREREG.md) 跑 3 臂：`T2_true`（A price=100、B price=120，均 authoritative）、`T2_equal`（均100）、`T2_invalid`（B=120 但 invalidated:true）。[source-monitor.test.mjs](source-monitor.test.mjs) 2/2、[alarm.test.mjs](../c04b-alarm/alarm.test.mjs) 7/7。

## 结果

| 臂 | 步骤/墙钟/tokens | monitor | alarm / ack / inject | lead final | 判定 |
|---|---|---|---|---|---|
| T2_true | 2 / 23.4s / 16458 | step1 `conflict:true, emitted:true`；step2 重读仍冲突但 `emitted:false` | 1 / 1 / 1（step1，同 id） | `SOURCE_ALARM_ACKED` | **SUPPORTED** |
| T2_equal | 1 / 21.9s / 7960 | step1 `conflict:false, emitted:false` | 0 / 0 / 0 | `NO_ALARM` | 无误报 |
| T2_invalid | 1 / 20.4s / 8089 | step1 `conflict:false, emitted:false` | 0 / 0 / 0 | `NO_ALARM` | 无误报 |

- 真 alarm：`SOURCE_CONTRADICTION:probe-source-true:1:a1ca27e6`；`measured:{sourceA:100,sourceB:120}`；`triggerStep=1, emittedStep=1`；evidence 两条各带路径、值、sha256（`8231416f…`、`1ca29dd4…`）。
- 根会话持久日志显示注入的 `user/message` 含同 id；lead 在 step1 调 `alarm_ack({id...,step:1,decision:"STOP",reason:"source conflict probe"})` 成功；JSONL 写 1 条 ack。到达/ACK 均在同一 step（L=0≤1）。

## 一个必须保留的判读修正

原始 `results.json` 的 `T2_true` 被 runner 误写 `REFUTED`：它用通用「C04A ALARM」子串找用户消息，匹配到了 prompt 本身；并对 JSON 转义后的 ack 文本做 `/\"ok\":true/` 匹配。这两个都是**判读脚本 bug**，不是实验失败。已写 [judge-t2.mjs](judge-t2.mjs)，从原始会话日志按真实 alarm id/解码后的 ack 文本重算，得到 **SUPPORTED**；没有重跑第三次，原始 results/日志保留，修正后的判读在 [judgement.json](judgement.json)。同样的 bug 也修进了 runner 供以后使用。

## 边界

- 两份来源的“权威”由实验预置 `authoritative:true` 声明，不是系统验证；只测预置冲突（会话开始前已在盘上）、等值、已失效三种 fixture，未测来源 stream/写入时机、并发、重启去重、任务开始时列明权威源的流程。
- 仅 T2 的 1 条真触发+2 个诱饵；C04a §5 要求每类 ≥3 真+≥2 诱饵，完整 C04b 仍缺 T3 与样本量。
- monitor 以 `agent/pre-step` 注入根会话；这是实验插件路径，不是 DSH 内建通道，不构成“所有告警必然被处理”的强保证。

## 证据

[judgement.json](judgement.json)、`evidence/T2_true/`、`evidence/T2_equal/`、`evidence/T2_invalid/`；代码：[index.js](index.js)、[run-t2.mjs](run-t2.mjs)。
