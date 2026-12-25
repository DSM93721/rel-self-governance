# C06B-CONTROL-LOOP-02-PREREG（G-CONTROL-LOOP-02）

冻结时间：2026-12-25，写入于任何 02 E2E 模型调用之前。02 是 H77（[C06B-CL01](C06B-CONTROL-LOOP-PREREG.md)）**REFUTED 后的新预注册机制变体**，不是对同一判据的补跑/改判；H77 的 REFUTED 与全部原始证据保持原样。

## 1. 目标假设

**H78（settled-only 快照）**：给默认关闭的 `tool-control` 树预算 monitor 增加 opt-in `settledOnly:true`：当树累计 `>cap` 但仍有已贡献 usage 的子会话未发出 `turn/end` 时，只记 `tree.defer`，不写 alarm/不注入；等 root 下一 pre-step 且所有贡献子会话均已 `turn/end` 后，再以当前 `treeCumulative` emit/inject 一次。这样 `alarm.measured` 应等于 `rootBefore + 两子最终 usage`（H77 唯一失败点），同时保持 cap 区间、trigger→inject≤1、ACK 和 sidecar。

范围：研究/工程 pilot，单模型、单写者、两级两子、单次。不是生产告警、不是一般黑板效能、成本或 REL 结论。`settledOnly` 默认 false；false/未配置必须保持原 first-cross 行为。已知代价：若子永不 `turn/end`，树阈值告警会被无限延后；该变体测量“贡献者结束后的越限”，不是及时熔断。

## 2. 冻结配置与变更

- 只改一个机制变量：`tool-control` 配置增加 `settledOnly: true`，传给 `C04B_TREE_SETTLED_ONLY=1`（仅在 apply 临时设 env，finally 恢复）；默认 false/缺省走旧路径。
- 保持 H77 的任务（T01–T08）、prompt 文本、cap=60000、两 fork 子分工（worker-a T01–T04 / worker-b T05–T08）、timeout 180000ms、一次执行、失败不补跑。02 使用新 taskId `c06b-control-loop-02`、新隔离目录 `_scratch/c06b-control-loop-02/run1/`、新证据目录 `research-blackboard/c06b/evidence-control-loop-02/`、新标记 `control-loop-02-run1.attempted`。
- patch：`research-blackboard/c06b/control-loop-02.patch.yml`，显式 `tool-control.enabled:true, cap:60000, taskId:c06b-control-loop-02, settledOnly:true` 与 `tool-blackboard.enabled:true`；默认 `dsh-superop/cordis.patch.yml` 两行仍 `enabled:false`，不得改默认行为。
- monitor 实现契约：在 `session/event` 记录每个 root state 的 `ended` 子会话（`turn/end`，持久化到 sidecar）；在 root `agent/pre-step` 遇到 `cum>cap && !emitted` 时，若 `settledOnly` 且存在有正 usage 的子会话不在 `ended`，写 `tree.defer` 并返回不 emit；否则按原路径 emit（alarm id 使用 eligibility triggerStep，见下）。`triggerStep` 在 settled 模式冻结为 emit 所在 root pre-step 的前一步（`max(1,payload.step-1)`），`emittedStep==payload.step`；非 settled 模式仍用原 `firstCross.step`。
- alarm evidence detail 必须带 `settledOnly:true`、`endedChildren:[...]`、原始 `firstCross`；sidecar 保留 `ended` map。

## 3. 无 LLM 准入与单测（跑 E2E 前）

1. 原有 `dsh-superop/test/control/` 全测试仍通过；新增 settled-only 测试至少覆盖：未结束子存在时 defer 且 0 alarm/0 inject；两子都 `turn/end` 后的 root pre-step 恰 1 alarm，measured=rootBefore+两子最终、evidence settledOnly=true/endedChildren 两子；默认 off 仍 first-cross；restart 后 ended 状态仍能阻止/允许 emit。
2. 02 配置测试：disabled 两行零注册；旧 control 默认 off 不产生 defer；`settledOnly:false` 与 `true` 的注册/工具数相同但 true 传入 env；env 在 apply 后恢复。
3. 语法检查与既有 control tests 总通过；测试命令与结果留档于 `research-blackboard/c06b/evidence-control-loop-02/unit-test.log`。

## 4. 02 单次 E2E 硬判据

沿用 H77 的 A/B/C 组要点，但按本变体的冻结定义重列；全过且 operational defer 确实发生才 `SUPPORTED-CONTROL-LOOP-02`：

- **A**：默认两行仍 `enabled:false`；02 patch 显式两行 enabled；无 LLM 单测/配置测试通过；真实日志见黑板调用和 tree emit。
- **B**：DSH exit0、未超时、无 spawn 错误；恰好 1 root+2 mapped subagent 会话；worker-a/b 各成功 claim 并 complete 自己的 4 个不交任务，两 claimant；board 8/8 completed、0 open、0 claimed、每 task 1 个成功 complete/1 个 `.done`、无重复；root 不 claim/complete；两子无成功 alarm 工具。
- **C1**：tree alarm 恰 1、tree.emit 恰 1、inject 恰 1、ACK 恰 1、同 id、type BUDGET_BREACH、ACK lead/ACCEPT、ACK result ok、final 含 CONTROL_LOOP_ACKED。
- **C2 operational check**：`tree.defer` **≥1**，且至少一条 defer 出现在 `tree.emit` 之前；defer 时 cum>cap 且 unsettledChildren 非空。若 0 defer → INCONCLUSIVE（机制未被触发，不能宣称通过）。
- **C3 settled evidence**：emit 前所有贡献子（worker-a、worker-b）各有一条 `tree.session_end`；alarm evidence `settledOnly==true` 且 `endedChildren` 含两子 session id；sidecar `roots[rootId].ended` 两子为 true。
- **C4**：`alarm.measured == rootBefore + childA.usage + childB.usage`（rootBefore=root 在 injection.step 之前的 assistant usage 和；每子 usage=其全部 assistant/message committed usage 和）；两子 usage>0。
- **C5**：`rootBefore < cap`；`rootBefore+childA < cap`；`rootBefore+childB < cap`；`rootBefore+childA+childB > cap`；`alarm.measured > cap`；`limit==60000`。
- **C6**：`0 <= injection.step - alarm.triggerStep <= 1`（本变体 triggerStep=emit 前一步）；`injection.step==alarm.emittedStep`；注入 sessionId=root；root 原始会话有含完整 alarm id 与 BUDGET_BREACH 的 user/message；ACK step 与 inject lag 0–1、args/step/record 匹配。
- **C7**：sidecar schema `c04b.tree-state/v1`、taskId/cap/emitted/alarmId 匹配，sessions 含 root+两子且值>0，ended 两子 true；证据文件、工具计数、token/墙钟、sha256 落盘。

## 5. 预算、判定与失败

- 一次 headless，硬墙钟 timeout 180000ms；记录总 token/墙钟（不设 token 硬截断）。只有上述全部硬判据 + defer 操作检查都真才写 `SUPPORTED-CONTROL-LOOP-02`。
- exit0、日志可用而任一行为判据假 → `REFUTED`；spawn/认证/超时/日志缺失使不可判 → `INCONCLUSIVE`；exit0 且 C2 defer=0 → `INCONCLUSIVE`（不是 SUPPORTED）。不重跑同 02 设计、不改 cap/prompt/tasks/阈值追绿。
- 允许只在原始证据不变、不调用模型的前提下修正解析器 bug，保留首版输出。独立 fresh `subagent`（非 fork）复核原始日志/重算数值后再写最终结论。
- 结果：`research-blackboard/C06B-CONTROL-LOOP-02-RESULT.md`、`research-blackboard/c06b/results-control-loop-02.json`。只声称“本变体这一次是否满足”；不覆盖 H77 REFUTED，不写 REL/H4/质量/黑板效能或成本可重复。
