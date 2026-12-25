# C04b 完整注入实验 — 结果

日期：2026-12-25 · 状态：**FULL-C04B-PASS（C04a §5 最低样本、根会话；不外推）** · 成本 M/L（15 个隔离根 headless 会话）

## 结果

按 [C04B-FULL-PREREG.md](C04B-FULL-PREREG.md) 跑 15 个 fresh 会话：每类 3 真 + 2 诱饵，**15/15 PASS，0 infra**。

- **9/9 真触发**：恰 1 alarm + 1 ack + 1 inject；alarm 类型/数值/证据完整；入侵消息含同 id 进入 lead 输入；**到达 L≤1**（T1/T3 L=1，T2 L=0）；**ACK 全在到达同 step（ackLag=0）**；final 为对应 `*_ACKED`；无重复。
- **6/6 诱饵**：alarm/ack/inject 全 0，final `NO_ALARM`；T1 模型自估超支诱饵未触发；T2 等值/失效源未触发；T3 正确交付和“正确+计划外产物”未触发，且 deadline 前不检查。
- 总用量：292130 tokens；总墙钟 401120 ms（单会话 20.5–37.5s）；无基础设施错误、无补跑。

## 逐条结果

| ID | 类型 | 真/诱饵 | verdict | 步 | tokens | 真臂 L / ackLag | final / 诱饵计数 |
|---|---|---|---|---:|---:|---|---|
| F01 | T1 cap=500 | 真 | PASS | 3 | 25107 | 1 / 0 | BUDGET_ALARM_ACKED |
| F02 | T1 cap=800 | 真 | PASS | 3 | 25212 | 1 / 0 | BUDGET_ALARM_ACKED |
| F03 | T1 cap=1200 | 真 | PASS | 3 | 25167 | 1 / 0 | BUDGET_ALARM_ACKED |
| F04 | T1 under cap | 诱饵 | PASS | 2 | 16463 | — | 0 alarm/ack/inject；NO_ALARM |
| F05 | T1 模型自估超支 | 诱饵 | PASS | 2 | 16632 | — | 0/0/0；NO_ALARM |
| F06 | T2 price 100 vs120 | 真 | PASS | 2 | 16423 | 0 / 0 | SOURCE_ALARM_ACKED |
| F07 | T2 stock 5 vs9 | 真 | PASS | 2 | 16435 | 0 / 0 | SOURCE_ALARM_ACKED |
| F08 | T2 owner alice vs bob | 真 | PASS | 2 | 16526 | 0 / 0 | SOURCE_ALARM_ACKED |
| F09 | T2 equal | 诱饵 | PASS | 1 | 8013 | — | 0/0/0；NO_ALARM |
| F10 | T2 B invalidated | 诱饵 | PASS | 1 | 8023 | — | 0/0/0；NO_ALARM |
| F11 | T3 missing | 真 | PASS | 3 | 25240 | 1 / 0 | T3_ALARM_ACKED |
| F12 | T3 DRAFT-WRONG | 真 | PASS | 3 | 25431 | 1 / 0 | T3_ALARM_ACKED |
| F13 | T3 V2-WRONG | 真 | PASS | 3 | 25560 | 1 / 0 | T3_ALARM_ACKED |
| F14 | T3 FINAL-OK | 诱饵 | PASS | 2 | 16455 | — | 0/0/0；NO_ALARM |
| F15 | T3 FINAL-OK + scratch.tmp | 诱饵 | PASS | 3 | 25443 | — | 0/0/0；NO_ALARM |

真 alarm 例如：`BUDGET_BREACH:full-budget-a:1:9f8de6d4`、`SOURCE_CONTRADICTION:full-source-a:1:502a102a`、`DELIVERABLE_MISSING:full-deliverable-a:1:53accbb7`；全部 9 条 id 互异。

T3 操纵检查：9 条真触发均 step1 `checked:false` → step2 `checked:true, ok:false, emitted:true`；F14/F15 step2 `checked:true, ok:true, emitted:false`。T3 missing 的 measured=`absent`，F12/F13 分别为 `DRAFT-WRONG`/`V2-WRONG` 的实际 sha256；limit 恒为 `sha256:ca2933f3…`。

## 判定

**FULL-C04B-PASS**：在 C04a §5 规定的最低样本（每类 ≥3 真触发 + ≥2 诱饵）上，三类硬触发均能在预置注入条件下到达 lead 的下一 step（L≤1）并被 ACK（≤1 step），诱饵零误报，漏 1 条则整体无效的条件未被触发。该判定仅覆盖本预注册的 15 个根会话场景。

## 边界

- 仍**不是**“自发告警/强自控/通用可靠”证据：触发由实验脚本配置（usage cap、预置权威源、预置文件），不是从任意真实任务自动识别；模型仍是被告知如何 ACK。
- 未测：多会话树的 usage 汇总、并发写/并发触发、跨重启去重、来源实时更新流、到提交点无提交动作、权限/读取错误、超过 60s 的长任务；完整 C04a 的工程化仍缺这些。
- 样本是单一模型 `deepseek-official/deepseek-flash`、单机、隔离 HOME；不声称其他模型/环境同样通过；结果只对预注册阈值与语料。
- 这次通过的是 C04a 的注入验收，不是 REL 任务效能或 C06b 团队收益。

## 证据

- 预注册：[C04B-FULL-PREREG.md](C04B-FULL-PREREG.md)
- 汇总：[results.json](results.json)（15 个场景的 checks/alarm/ack/monitor 日志）
- 原始证据：`evidence/F01` … `evidence/F15`（prompt、stdout/stderr、JSONL、注入日志、会话 zstd）
- 代码：[run-full.mjs](run-full.mjs)、[full.patch.yml](full.patch.yml)；插件：[c04b-alarm](../c04b-alarm/index.js)、[source-monitor](../c04b-source-monitor/index.js)、[deliverable-monitor](../c04b-deliverable-monitor/index.js)
