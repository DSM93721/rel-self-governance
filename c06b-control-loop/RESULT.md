# C06B-CONTROL-LOOP-RESULT（G-CONTROL-LOOP-01）

日期：2026-12-25（Asia/Shanghai）  
预注册：[C06B-CONTROL-LOOP-PREREG.md](c06b/C06B-CONTROL-LOOP-PREREG.md)（sha256 `178de59d…6699d9`）  
机器结果：[results-control-loop.json](c06b/results-control-loop.json)  
原始证据：[evidence-control-loop](c06b/evidence-control-loop/run-meta.json)

## 判定

**REFUTED（整组冻结判据未全过；不补跑）**。单次真实 E2E 退出 0、未超时、29.0s；16 个冻结 check 中 **15 PASS / 1 FAIL**。失败项是 **C10：`alarm.measured` 不等于 `rootBefore + 两子最终 usage`**。黑板 8/8 完成、0 重复、两 claimant、1 条 alarm、1 条注入、ACK、sidecar 均在同一运行中出现；但该次 alarm 的 measured 是**首次跨阈时**的 committed tree usage，当时 worker-a 的最后一个模型步尚未提交，因此不能写成完整闭环全部通过。

这不是基础设施失败：`exit=0`、`timedOut=false`、三份会话日志/board/control 原始日志均可读。按预注册 §6，退出 0 且任一行为判据假 → REFUTED；没有第二次模型调用（`control-loop-run1.attempted` 标记 + runner 防重跑检查保留）。

## 关键实测

| 量 | 值 | 来源 |
|---|---:|---|
| cap | 60000 | 冻结 patch |
| rootBefore（injection step3 之前的 root committed usage） | 19314 | root assistant steps 1–2 |
| worker-a 最终 usage（3 步） | 28028 | child 0d8c… |
| worker-b 最终 usage（3 步） | 28000 | child 14bc… |
| 两子最终 usage 和 | 56028 | 28028 + 28000 |
| 冻结 C10 期望 `rootBefore + 两子最终` | **75342** | 19314 + 56028 |
| alarm.measured（实际首次越阈快照） | **65574** | alarm log:1 |
| 差值 | **9768** | worker-a 第 3 步在 alarm emit 后提交的 usage |
| `rootBefore + worker-a` | 47342 | < 60000 |
| `rootBefore + worker-b` | 47314 | < 60000 |
| `rootBefore + 两子最终` | 75342 | > 60000 |
| 观测总量（root 全部 + 两子全部） | 96327 | 40299 + 56028 |

触发时 alarm 的 contributors 是：root `19314`、worker-a `18260`、worker-b `28000`，合计 `65574 > 60000`。随后树账才记录 worker-a 第三步 `delta=9768`、session cumulative `28028`、treeCumulative `75342`（tree log:9），再之后 root 自己的 ACK/final 步继续增加 root usage。因此“最终两子和”与“首次跨阈 measured”不是同一时点；冻结判据 C10 失败，而 C11 的单子/两子不等式仍成立。不得事后把 C10 改成“触发时两子用量”再把本轮追认为 SUPPORTED。

## 冻结判据逐项结果

| 组 | 结果 | 证据摘要 |
|---|---|---|
| A1 默认关闭 | PASS | `dsh-superop/cordis.patch.yml` 的 tool-control、tool-blackboard 仍各 `enabled:false`；未改默认行为 |
| A2 无 LLM 配置准入 | PASS | [config-test-result.json](c06b/config-test-result.json)：9/9；disabled 零工具/零监听器；enabled 注册黑板 5 工具、control 2 工具+2 监听器；claim→complete、重复 complete 拒绝、enabled control 不注册黑板工具、env 恢复均过 |
| A3 显式启用真实生效 | PASS | 两子各有 claim/complete 成功；tree 日志 1 条 tree.emit、alarm 日志 1 条 alarm |
| B4 树结构 | PASS | 根会话 `session-99a0040d…` + 恰好两子 `0d8c257c…`(worker-a)、`14bcc734…`(worker-b)，catalog 可映射 |
| B5 两 claimant/不交分区 | PASS | worker-a 成功 claim T01–T04，owner=其 session id；worker-b T05–T08；0 交叉 |
| B6 8/8 completed | PASS | board states 8、completed 8、open 0、claimed 0；`done/` 8 个 `.done`；completion owner 等于 claimant |
| B7 无重复完成 | PASS | 两子合计 8 条成功 complete（每子 4），每 task 1 条，无重复；8 个 done 文件 |
| B8 角色边界 | PASS | root 无成功 claim/complete；两子无成功 alarm_emit/alarm_ack |
| C9 alarm/inject/ack 唯一匹配 | PASS | 1 alarm、1 emit、1 inject、1 ACK；同 id `BUDGET_BREACH:c06b-control-loop-01:2:66af14b9`；ACK decision=ACCEPT、ackBy=lead |
| **C10 measured 等式** | **FAIL** | **65574 != 75342**；见上 |
| C11 cap 区间/严格越限 | PASS | measured=65574>60000；root+任一单子最终<60000；root+两子最终>60000；limit=60000 |
| C12 trigger→inject | PASS | triggerStep=2（B 第 3 步在 rootStep=2 首次越阈）→ emittedStep=3 → injection step=3；差 1≤1；注入 sessionId=root |
| C13 alarm 到达根会话 | PASS | root 原始会话含完整 id 和 BUDGET_BREACH 文本的 user/message |
| C14 ACK 成功/时限 | PASS | root 唯一 alarm_ack 参数 id 匹配、decision=ACCEPT、step=3 与调用事件一致；result `ok:true`；ack 记录 id/step/decision 匹配；ACK lag=0；final=`CONTROL_LOOP_ACKED` |
| C15 sidecar 共存 | PASS | state 文件 schema `c04b.tree-state/v1`、taskId、cap60000、root emitted=true、alarmId 匹配；sessions 含 root 与两子且各值>0 |
| C16 原始证据/账 | PASS | meta/stdout/stderr/control/board/session 日志与 sha256 见机器结果；证据目录保留 |

完整检查明细与哈希见 [results-control-loop.json](c06b/results-control-loop.json)。原始日志入口：[alarm log](c06b/evidence-control-loop/control/control-alarm.jsonl)、[tree log](c06b/evidence-control-loop/control/control-alarm.jsonl.tree.jsonl)、[inject log](c06b/evidence-control-loop/control/control-alarm.jsonl.inject.jsonl)、[sidecar](c06b/evidence-control-loop/control/control-alarm.jsonl.tree.jsonl.state.json)。

## 解释与边界

- **可说的**：在此次隔离 headless 单进程中，显式启用两行可同时工作；8 个任务由两个 fork 子通过黑板唯一完成，cap=60000 时仅 tree alarm 一次、注入一次、root ACK 成功、sidecar 落盘。`root+任一单子<cap<root+两子`在触发时和最终用量口径下均成立。
- **不可说的**：不能说完整闭环按预注册 SUPPORTED；不能说 alarm measured 覆盖两子最终 usage；不能宣称黑板效能、C06b v4 成本优势可重复、REL 效能、H4、质量或思考提升。默认 plugin 仍关闭，未改包行为/版本。
- **失败机制**：monitor 的 `measured` 是 root pre-step 的实时快照，而非等待两子 final 的汇总；并发的 worker-a 最后一步 9768 tokens 在 emit 之后才 committed。若未来另立预注册，可考虑延后到两子完成通知后的 root pre-step 再发 alarm，或把判据改成明确的触发时贡献者快照；这需要新预注册，不能在本次结果上改口径追绿。
- **边界**：单模型、单次 E2E、无 decoy、无第二模型、单写者本地文件、两级两子；不覆盖多进程/崩溃/嵌套孙/实时流/提交动作。

## 独立复核

验证包：[CONTROL-LOOP-VERIFY-PACK.md](c06b/CONTROL-LOOP-VERIFY-PACK.md)。用全新 `subagent verify-c06b-cl01`（非 fork）只读原始证据、独立解压三份会话日志并复算；其 verdict：**REFUTED，仅 C10=false，不是 INCONCLUSIVE**。独立重算 rootBefore=19314（root 会话 L20=9615、L30=9699，step3 的 10395 不计）、worker-a=28028（8902+9358+9768）、worker-b=28000（8912+9366+9722）；最终和75342、alarm快照65574、差9768。复核还发现 worker-a 第3条 assistant/message 的时间戳 `1798196053182` 比 alarm emit `1798196053144` 晚 **38ms**，与 tree log:9 的 emit 后落账一致。

复核同时指出首版判定器把 `subagent_fork`/`wait_agent` 这种非 `{ok:true}` 返回记成 `ok:false`（16 项 check 均不依赖这两个值），以及 C16 的字段校验偏弱。已在不重跑模型、不改冻结判据的前提下修正通用工具的“已返回且未被显式拒绝”解析；首版判定输出保留在 [results-control-loop.first-judge.json](c06b/results-control-loop.first-judge.json)，复判仍 **REFUTED、15/16、仅 C10 失败**，原始证据未改。C16 的字段完整性仍主要由生成器构造保证，人工复核确认关键账实际存在；不影响 verdict。
