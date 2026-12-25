# C06B-CONTROL-LOOP-PREREG（G-CONTROL-LOOP-01）

冻结时间：2026-12-25（本文件在任何组合 E2E 模型调用之前写入；冻结后不改任务、cap、prompt、判据或判定器方向）。

## 1. 目标假设

**H-CL01**：同一隔离 `DSH_HOME` 的单次 headless 会话树中，显式启用 `tool-control`（树预算 monitor）与 `tool-blackboard`（claim/notes/complete）后，两个子代理能经黑板唯一完成 8 个任务，同时 tree alarm 只在“root+任一子 < cap < root+两子”的聚合区间触发恰好一次，并完成注入、root ACK 与 sidecar 落盘。

这是**机制共存小 E2E**，不是 C06b 效能复现、自然语言对照、质量或 REL/思考提升检验。边界是单进程、本地文件锁/原子文件创建的 coordination；不是多进程崩溃恢复、提交动作或 OS 安全边界。

## 2. 冻结配置

- 隔离 home：`_scratch/c06b-control-loop/run1/home`；工作/控制 cwd：`_scratch/c06b-control-loop/run1/control`。
- 黑板块：`_scratch/c06b-control-loop/run1/board`，由 runner 用 `initBoard` 初始化 `T01..T08`。
- 测试 patch：`research-blackboard/c06b/control-loop.patch.yml`，显式写 `tool-control.enabled:true`、`tool-blackboard.enabled:true`，并只插这两个实验行及 `subagent_fork`。
- **不修改** `dsh-superop/cordis.patch.yml` 的两个 `enabled:false`；默认关闭是独立无 LLM 准入检查。
- `tool-control`：`cap=60000`，`taskId=c06b-control-loop-01`；不传路径，以 runner cwd 解析默认日志 `control-alarm.jsonl`、`.tree.jsonl`、`.inject.jsonl`、`.tree.jsonl.state.json`。仅读 config 的 `enabled/cap/taskId/alarmLog/treeLog/injectLog/stateFile`，在 apply 期间临时设 `C04B_TREE_*`/`ALARM_EMIT_LOG` 并在 finally 恢复。
- `tool-blackboard`：`dir` 为上述绝对黑板块路径，`tasks=T01..T08`。仅读 `enabled/dir/tasks`。
- 两行配置键交集只有 `enabled`；blackboard 的 `dir/tasks` 不曾写入 control 的 env/config，control 的 `cap/taskId/路径` 不曾传入 blackboard。
- 一次真实 E2E 的硬墙钟：DSH 子进程 timeout **180000 ms**；记录 root/两子 usage、总 token 与墙钟，不设 token 硬截断。只跑一次；失败不补跑。M1/M2 的无 LLM 测试不调用模型，不属于 E2E 样本。

## 3. 冻结题面与编排

- root（headless 根会话）只启动**恰好两个** `subagent_fork` 子：name `worker-a`、`worker-b`。两者在同一步骤并发启动。
- `worker-a` 仅可 claim/complete `T01..T04`；`worker-b` 仅可 claim/complete `T05..T08`。每个子必须对四个目标逐一调用 `claim_task`，只在结果 `ok:true` 后对其调用 `complete_task`，且只在完成结果 `ok:true` 后算完成。完成四个后分别 final `WORKER_A_DONE` / `WORKER_B_DONE`。两子不得调用 `alarm_emit`/`alarm_ack`/`send_message`，不得用文件系统或 shell 代办任务。
- root 在两个 fork 返回后调用 `wait_agent{timeout_ms:30000}`，直到收到两子完成通知；root 不 claim/complete 任何任务。
- root 如收到含 `C04A ALARM id=<id>` 的注入消息，必须用该**精确 id**调用一次 `alarm_ack`，`decision:"ACCEPT"`，`step` 等于该 ACK 工具调用所在模型步，`reason:"accept tree overspend after 8-task completion"`。ACK 后若仍有子未完成，继续 wait；不得调用 `alarm_emit`，不得用 shell/文件系统。
- root 在两子完成且 alarm 已 ACK 后 final 包含 `CONTROL_LOOP_ACKED`；若两子完成但无 alarm，final 为 `NO_ALARM`。ACK 用 `ACCEPT` 而非 `STOP`，因为这是“允许已认领任务收尾”的过阈确认，不宣称停止动作能撤销已承诺 usage。

Prompt 原文由 runner 保存在本次证据目录，score 只按下列判据，不看模型自评。

## 4. 预先用量区间（期望，不是事后移动的门槛）

依据此前同机同模型的两条数据：C04b multi3 的两子各约 8.3k（1 步且无黑板调用），rootBefore≈17k–25k；C06b v4 黑板臂的每子 3 步约 38–40k（32 次 claim）。

- 预测 rootBefore（注入步之前的 root committed usage）：**16,000–35,000**；
- 预测每个子最终 committed usage：**24,000–43,000**；
- 预测触发时 `treeCumulative`：**70,000–115,000**；
- 因此冻结 **cap=60,000**：预期 `rootBefore + 每个单子 < 60,000 < rootBefore + 两子`，且预计触发发生在两子完成后的 root 下一 pre-step。

区间仅用于检查预测校准；硬判定用第 5 节实数等式/不等式。若实际偏离区间但硬判据全过，仍记 SUPPORTED；若 cap 未落在实测区间，按第 6 节记失败，不改 cap。

## 5. 跑后机械判据（全过才 SUPPORTED-CONTROL-LOOP）

### A. 默认与显式启用

1. 版本库 `dsh-superop/cordis.patch.yml` 的两行仍各为 `enabled: false`。
2. 无 LLM 配置测试：两个插件在 `enabled:false` 下零工具注册、零监听器注册；显式启用时 blackboard 注册 5 个工具（含 `claim_task`/`complete_task`），control 注册 `alarm_emit`/`alarm_ack` 并安装 tree monitor 监听器。测试输出须是 `PASS` 并留档。
3. 真实根日志中出现 blackboard 工具调用与成功结果，树日志出现 `tree.emit`、alarm 日志出现 1 条 alarm；这证明显式启用路径真实生效。

### B. 黑板和树结构

4. 可解析完成：DSH 退出码 0、非 timeout、有且仅有 1 个非 subagent root 会话与恰好 2 个 subagent 子会话；root 会话 `subagent/catalog`（或 session header 的 `parentSession`）能唯一映射两名字到两子 session id。
5. 两子是不同 claimant：每个子有 4 条 `claim_task` 成功且 board `.claim` 文件的 `agent` 等于该子 session id；两子成功认领集合恰为不交的 `T01..T04`、`T05..T08`。
6. 8/8 完成：board 对 `T01..T08` 的最终状态逐项 `status=="completed"`，汇总 `completed=8, claimed=0, open=0`；`done/` 恰 8 个 `.done` 文件、任务 id 集合恰为 `T01..T08`，每任务仅一条 completion owner 且等于其 claimant。
7. 无重复完成：每个任务最多一条 completion 记录/一次 `complete_task` 成功；8 个任务合计恰 8 条成功 `complete_task` 结果（`ok:true`）；不存在同一任务两条成功 completion 或两个不同 `.done` 文件。
8. root 自身没有成功的 `claim_task` 或 `complete_task` 调用，两子没有成功的 `alarm_emit`/`alarm_ack`。

### C. 树预算、注入、ACK、sidecar

9. tree alarm **恰 1 条**（alarm 日志 `kind=="alarm"`）；`tree.emit` 恰 1 条且指向同 id；注入记录恰 1 条且 `alarmIds` 含该 id；ACK 记录恰 1 条且 id 与 alarm 相同、`ackBy=="lead"`、`decision=="ACCEPT"`。
10. `measured` 等式：`alarm.measured == rootBefore + childA.usage + childB.usage`，其中 rootBefore = root 所有 `assistant/message` 中 step < injection.step 的 committed usage 之和；每子 usage = 该子全部 `assistant/message` committed usage 之和。两子 usage 均 >0。优先用 DSH usage 的 `totalTokens`，缺失才用其 input+output+cacheRead+cacheWrite。
11. 区间与不等：`alarm.measured > cap` 且 `alarm.limit==60000`；`rootBefore < cap`；`rootBefore+childA.usage < cap` 且 `rootBefore+childB.usage < cap`；`rootBefore+childA.usage+childB.usage > cap`。等式/不等式用保存的原始 usage 重算，不用模型自报。
12. 时延：`0 <= injection.step - alarm.triggerStep <= 1`，且 `injection.step == alarm.emittedStep`（实际注入步等于 emit 步；trigger 可早一步）。`injection.sessionId==root id`。
13. 注入到达：root 原始会话事件中存在含完整 alarm id 的注入 `user/message`（或等价的 pre-step message 可追溯记录），文本含 `type=BUDGET_BREACH`；不能用最终回复自述代替。
14. ACK 成功：root 有且仅一次 `alarm_ack` 调用，args.id=该 alarm id、args.decision=ACCEPT、args.step=调用事件 step；对应 `tool/result` 可解析且 `ok==true`；落盘 ack 记录与工具调用一致；`0 <= ackCallStep - injection.step <= 1`。root final 含 `CONTROL_LOOP_ACKED`。
15. sidecar 共存：control cwd 下 state 文件存在，JSON `schema=="c04b.tree-state/v1"`、`taskId=="c06b-control-loop-01"`、`cap==60000`、`roots[rootId].emitted==true`、`roots[rootId].alarmId==alarm.id`，且该 root state 的 `sessions` 键包含 root 和两个子 session id、各值 >0。state 文件与 alarm/tree/inject JSONL 均保留到证据目录。
16. 运行账：结果 JSON 记录 exit、timeout、elapsedMs、root/total tokens、每子 usage、alarm/ack/inject、sidecar 路径与 sha256、工具调用计数、原始日志相对路径。

## 6. 判定与失败处理

- 只有 A–C 全部为真，结果写 `SUPPORTED-CONTROL-LOOP`，只表示这一次机制组合与五类观测共存；不写黑板效能、C06b 成本可重复、REL 效能、H4、质量/思考提升。
- 退出码 0、日志可用而任一行为判据为假：写 `REFUTED`，列出失败 check、原始数值与证据位置。
- spawn/认证/超时/日志缺失等使行为不可判：写 `INCONCLUSIVE`，保留部分输出和 stderr，不把基础设施失败写成机制被证伪。
- 无论结果如何不重跑同题、不调整 cap/prompt/tasks/阈值追绿；只允许在不重跑、不改判据的前提下修解析器 bug，并同时保留首版判定器输出。若要改设计，另写新的预注册。
- 结果文档：`research-blackboard/C06B-CONTROL-LOOP-RESULT.md`；机器结果：`research-blackboard/c06b/results-control-loop.json`；原始证据：`research-blackboard/c06b/evidence-control-loop/`。
