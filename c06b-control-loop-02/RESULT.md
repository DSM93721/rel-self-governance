# C06B-CONTROL-LOOP-02-RESULT（G-CONTROL-LOOP-02）

日期：2026-12-25（Asia/Shanghai）  
预注册：[C06B-CONTROL-LOOP-02-PREREG.md](c06b/C06B-CONTROL-LOOP-02-PREREG.md)（sha256 `46d884b2…01139`）  
机器结果：[results-control-loop-02.json](c06b/results-control-loop-02.json)  
原始证据：[evidence-control-loop-02/run-meta.json](c06b/evidence-control-loop-02/run-meta.json)

## 判定

**SUPPORTED-CONTROL-LOOP-02（仅本变体、本次单跑，18/18 冻结 check 全过）**。H77 的 first-cross 版本 **REFUTED 保留**；本次是新的预注册干预：`tool-control` 增加默认关闭的 `settledOnly:true`，在贡献子未 `turn/end` 时只写 `tree.defer`，待所有贡献子结算后在 root pre-step 再 emit。单次真实 E2E 退出 0、未超时、32.873s；`tree.defer` 实际发生 1 次后才 emit，`alarm.measured = rootBefore + 两子最终 usage = 85113`。没有第二次模型调用。

## 关键实测

| 量 | 值 | 来源 |
|---|---:|---|
| cap | 60000 | 冻结 patch |
| rootBefore（injection step4 之前 root steps1–3） | 29163 | 9626+9711+9826 |
| worker-a 最终 usage（3 步） | 27975 | 8897+9368+9710，session 90a842… |
| worker-b 最终 usage（3 步） | 27975 | 8883+9371+9721，session c4c78b… |
| 冻结 C10 期望 `rootBefore + 两子最终` | **85113** | 29163+55950 |
| alarm.measured | **85113** | alarm log:1 |
| `rootBefore + 任一单子` | 57138 | 29163+27975，<60000（两子对称） |
| `rootBefore + 两子最终` | 85113 | >60000 |
| root 全部 usage | 50164 | root 5 步；含 alarm 后 ACK/final 步 |
| 观测总量（root 全部 + 两子全部） | 106114 | 50164 + 55950 |
| 周期 | 32873ms；exit0；无 timeout | run-meta |

`85113` 是 alarm 时的树快照；随后 root step4/5 仍增加 committed usage，所以最终观测总量为 106114。机读分项见 [results-control-loop-02.json](c06b/results-control-loop-02.json)。

## 时序（原始 tree log，1-based 行）

1. `:1-2` root step1/2 committed 9626、9711（累计 19337）；`:3-6` 两子各前两步计入，累计 55856。
2. `:7` worker-a step3 提交 9710 → 树累计 65566，首次越阈（`firstCross.step=2`，当时 root 仍在 step2）。
3. `:8` worker-a `turn/end`。`:9` root pre-step3：树累计 65566>60000，但 worker-b(c4c78b…) 未结算 → **`tree.defer`**，measured=65566，unsettledChildren=[worker-b]，不写 alarm、不注入。
4. `:10` worker-b step3 +9721 → 75287；`:11` worker-b `turn/end`；`:12` root step3 +9826 → **85113**。
5. `:13` root pre-step4：所有贡献子均结束 → **tree.emit**，step=4，triggerStep=3（settled 模式定义为 emit 所在 root pre-step 的前一步），measured=85113。`:16` root 最终 turn/end。

所以 defer 不是事后解释：它在 tree log:9 真实发生，且在两子 `tree.session_end`（:8、:11）中的后者之前；emit 在 :13。

## 冻结检查（18/18 PASS）

- **A（默认/准入/真实启用）**：详见 [control-loop-02-config.test.mjs](c06b/control-loop-02-config.test.mjs) 与 [config-test-result-02.json](c06b/config-test-result-02.json)：6/6；原 control suite [unit-test.log](c06b/evidence-control-loop-02/unit-test.log) 24/24。默认 bundle 两行仍 `enabled:false`；disabled 零工具/零监听器；默认/`settledOnly:false` 保持 first-cross；`true` 在子 active 时 defer；apply 后 env 恢复。
- **B（黑板/角色/唯一完成）**：1 root+2 mapped 子；T01–T04 属 worker-a、T05–T08 属 worker-b，两 claimant；board 8 completed、0 open、0 claimed、8 个 `.done`、0 重复；每子成功 claim/complete 4；root 不 claim/complete；两子无成功 alarm 工具。
- **C9–C14（alarm/注入/ACK）**：恰 1 alarm、1 emit、1 inject、1 ACK，同 id `BUDGET_BREACH:c06b-control-loop-02:3:7ed2587d`；ACK `lead`/`ACCEPT`/result ok、step4、lag0；root 原始会话含完整告警 id 与 BUDGET_BREACH；final `CONTROL_LOOP_ACKED`。
- **C10/C11**：`measured=85113 == rootBefore+两子最终=85113`；root+任一单子 57138<60000<85113；limit=60000。
- **C12**：triggerStep=3（emit 前一步，settled 模式冻结定义）→ emittedStep=4 → inject step4，差 1≤1；注入 session=root。
- **C15/C16**：sidecar schema/taskId/cap/emitted/alarmId 匹配；sessions 含 root+两子（50164/27975/27975）且各 >0；`ended` 两子 true；证据与 sha256 写入机读结果。
- **C17/C18（02 新增 operational check）**：`tree.defer>=1`（实测 1）且发生在 emit 前、measured>cap、unsettledChildren 非空；alarm detail `settledOnly=true`、`endedChildren` 含两子；两子 `tree.session_end` 在 emit 前；sidecar ended 两子 true。

## 独立复核

验证包：[CONTROL-LOOP-02-VERIFY-PACK.md](c06b/CONTROL-LOOP-02-VERIFY-PACK.md)。用全新 `subagent verify-c06b-cl0102`（非 fork）只读原始证据并独立复算，结论：**SUPPORTED-CONTROL-LOOP-02，仅本次单跑、仅 settled-only 变体**。

- 复核者独立解压三份 .zstd 会话并清点：1 root+2 子、worker-a=90a84276…（T01–T04）、worker-b=c4c78b61…（T05–T08），两子各 4 claim+4 complete 全 `ok:true`，board 8 claim/8 done 每任务各 1、owner 匹配；final `CONTROL_LOOP_ACKED`。
- 独立复算 root L20/L30/L40 = 9626+9711+9826=29163（step4/5 的 10432/10569 排除），worker-a=8897+9368+9710=27975，worker-b=8883+9371+9721=27975；`29163+27975+27975=85113` 恰等 alarm.measured/tree.emit measured；29163<60000；29163+任一子=57138<60000；85113>60000；最终 50164+27975+27975=106114 是 emit 后 root 继续提交的结果。
- 时序：tree.defer 在 root pre-step3、ts=1798197076024，worker-b 的 raw turn/end ts=1798197076049 **晚于 defer 25ms**（worker-a 已结束）；defer→emit 836ms；inject ts 比 emit 晚 7ms；ACK 比 inject 晚 1901ms；steps trigger3→inject4 lag1、ACK lag0。triggerStep=3 为 settled 冻结定义（emit step4−1），firstCross.step=2 仅保留证据，不充当 trigger。
- 复核者确认 unit-test.log 为 UTF-16LE，解码后 24 tests/24 pass/0 fail；config-test-result.json pass=true、6 checks 全 true；alarm 日志 2 行（1 alarm+1 ACK）、注入 1 行、tree 16 行（11 measure+3 session_end+1 defer+1 emit）。
- 非致命解析器局限（不影响 verdict）：A2 仅读 config-test-result-02.json 的 pass 布尔（与 evidence 副本同 sha），未逐个断言其 checks；C16 只验证证据文件存在/日志数，不读取 unit-test 内容或逐个复算落盘 sha；parseLines 静默跳过坏 JSON 行（本批全部行可解析）；judge 的 C12 未直接断言 triggerStep==emittedStep−1，但原始值 3/4 已由独立复核确认。上述作为验证强度边界保留，不重跑模型。

## 边界

- **只证明**：在这一次单模型、单写者、两级两子、cap=60000 的运行中，`settledOnly` 变体确实 defer 后满足冻结全部 18 项，包括 `measured=85113` 与两子最终汇总一致。
- **不能证明**：H77 first-cross 版本被修复到普遍成立；不能改写 H77 REFUTED。不是多进程/崩溃/嵌套孙/实时流/提交动作，不是黑板效能、C06b v4 成本可重复、REL 效能、H4、质量或思考提升。`settledOnly` 默认 false；若子永不 `turn/end`，告警会被无限延后，是会计快照选项而非及时熔断。
- **旧证据**：[C06B-CONTROL-LOOP-RESULT.md](C06B-CONTROL-LOOP-RESULT.md) 的 H77 REFUTED/15/16 保持原样；本结果与它并列，不替换。
