# 控制论与 AI 研究项目综合判定：机制成立、效能未证；后续多任务天花板/阻塞

日期：2026-12-25  
范围：R0–R4c（REL soft 原型）+ H37–H63 与 C04b 树监控加固（C02/C03/C04/C06/C09/C11 后续线）；所有实验均为隔离 CLI 或本地确定性 pilot，不外推普遍能力律。

## 一句话

**在 DSH 0.3.0-rc.5 上，可以把“自我约束/自我数字镜像”做成确定性的运行时回路；但这不等于 REL 提升了任务成功、约束保持或智能水平。**

后续线（C02b/C04b/C06b/C11b 等）进一步显示：中等成本的机制/工程 pilot 能做出可审计的局部结果，但一旦进入“是否有任务效能/是否有区分力”的层面，多个任务出现天花板或零变异；当前主目标仍标为 blocked，等待新任务族、全文引用语料/ codebook 或受限环境。C04b 树预算监控的工程加固已在 2026-12-25 单独收口（见文末），不改变该判定。

- 机制：工具前 guard、工具后 typed feedback、工具化提交 `rel_submit`、收尾 steer、数字镜像都可运行，并经真实 headless 会话验证。
- 效能：无 REL 有效证据。H1 仅获窄机制信号；H2 两次无区分力天花板；H3 只测了自报数字 pilot；H4 未测。
- 最重要的负面/边界发现：**工具可用不等于被采用；自选检查器没有优于强固定检查表；被模型自报的数字经常不可得。**

## 假设状态总表

| 假设 | 状态 | 目前证据 | 不能说什么 |
|---|---|---|---|
| H1 约束必须下沉 | testing（仅窄机制） | R4a：同 prompt/工具面，关闭收尾闸门 N0 0/3，开启 N 3/3；`metricsSteerCount` 1 vs 0 | 不能推出广泛任务成功率/自控能力提升 |
| H2 自反增量 | testing（两轮 ceiling，不支持） | R4b/R4c：F 3/3、S 3/3；S 从未选到 `metric_min` 却仍精确；无区分力 | 不宣称自选检查器有额外价值，也不说 H2 被普遍推翻 |
| H3 自我模型有用 | testing（仅自报数字 pilot） | R2b P 0/3（token 全 null），S 2/3；R2b-fix N 强制触发 3/3 纠正；N0 0/3 | 未测预算余量、风险预测、长程校准 |
| H4 递归治理 | untested | 仅统计了 `subagent/*`、`workflow/*` 生命周期计数（真实 E2E 中为 0） | 无递归治理证据 |

## 证据链

1. **R1 审计**（[R1-SYNTHESIS.md](R1-SYNTHESIS.md)）：DSH 没有最终自由文本提交前钩子；可用 guard/pre-execute/post-execute/turn-stopping；交付须工具化改道；同进程/profile 插件不能自称不可写外层。前作已覆盖“自写规则→确定性强制→反馈”的前段，候选贡献缩窄为“行动者自选任务/质量检查器 vs 强固定检查表”的因果增量。
2. **R2 CounterRun-24**（[r2/RESULTS.md](r2/RESULTS.md)）：prompt-only 3/3 成功、30/32 调用、checkpoint 全齐 → TASK_CEILING，弃题。不能先验假定提示词难以自控。
3. **R3 soft REL-0**（[R3-RESULTS.md](R3-RESULTS.md)）：隔离 CLI 中 5 个有效机制试跑全过；首次 `rel_submit` 被 `REL_VERIFY_REQUIRED` 拦，补文件→verify→submit 放行；失败 verify 返回 `REL_VERIFY_FAILED` 后恢复；真实 turn-stopping steer 1 次后提交；数字镜像记录 token/时延/字符/工作量/工具流/沉默代理。初始两次设置失败保留并修正。
4. **R2b SelfAudit**（[R2B-SELFAUDIT-RESULTS.md](R2B-SELFAUDIT-RESULTS.md)）：P 0/3 完全成功（token 全诚实 null）；S 2/3 精确；失败 S-02 未调用 `rel_metrics`。说明缺的是观测通道，不是算术能力；可用 ≠ 被采用。
5. **R2b-fix**（[R2B-FIX-RESULTS.md](R2B-FIX-RESULTS.md)）：SF 开启收尾闸门但三次都没触发（`metricsSteerCount=0`）→ 不能归因；N 臂强制首轮不用镜像，3/3 被闸门 steer 后精确。初始 null 已可见，纠正只是追加。
6. **R4a 因果**（[R4A-GATE-CAUSAL-RESULTS.md](R4A-GATE-CAUSAL-RESULTS.md)）：同 prompt/工具面，N 3/3 vs N0 0/3；steer 计数 1 vs 0。这是 H1 的机制信号，不是任务效用。
7. **R4b/R4c H2**（[R4B-H2-RESULTS.md](R4B-H2-RESULTS.md)、[R4C-H2-HARD-RESULTS.md](R4C-H2-HARD-RESULTS.md)）：固定 `metric_min` F 与自选 S 各 3/3，两轮都天花板；S 都只选文件检查、从未选 `metric_min`，但都自发调用 `rel_metrics` 并全对。停止在该任务族重复。

## 数字镜像：可测与不可测

已实现（[r3/dsh-rel-0/lib/metrics.js](r3/dsh-rel-0/lib/metrics.js)）：

- token：input/output/cacheRead/cacheWrite/reasoning/total、逐字段报告次数、未计量调用；
- 时延：wall、turn/step/tool/modelStream、首 token、首可见文本、hidden reasoning lead、最大流间隙；
- 字符：输入、可见输出、reasoning stream、工具参数、工具结果，Unicode 码点；
- 回答表层信号：段落/句/列表/标题/连接词/模糊词/数值声明/链接/代码块；
- 工作量与难度相关量：turns/steps/modelCalls/toolCalls/工具失败/比率；
- 工具/工作流：工具名分布、调用序列、`sop` op、subagent/workflow 生命周期计数；
- 闸门/恢复：bind/verify/pass/fail/guardDenied/submit/steer/metricsSteer 等；
- 沉默代理：首可见延迟、推理流字符/时长、静默步、reasoning-only/tool-only、长间隙、`sop silence:gate` 路由。

明确不测：隐藏激活、私有思维链、主观体验。provider 未报 `reasoningTokens` 时比例为 null，不伪造 0。答案逻辑信号不是语义真值；难度是相关向量，有待效度验证的标量尚不存在；shipped REL-0 的 `rel_metrics` 对子代理/工作流仍只有计数，没有完整树成本归因。研究侧 opt-in `c04b-alarm` tree monitor 另做 committed usage 的 root 树聚合与预算告警，见文末；两者不要混称。

## 产品/工程结论

- soft REL-0 当前 0.1.2，已集成进 `dsh-superop`：`rel_bind`/`rel_verify`/`rel_status`/`rel_submit`/`rel_metrics`，支持文件检查、`metric_min`、固定检查表模式、数字收尾闸门。0.3.3 依据 C06a/C06b 观察到的 Windows 瞬态 EPERM/EBUSY 与临时文件名共享风险，把 `SessionLedger.save()` 改为唯一临时文件名 + 仅对瞬态 fs 错误重试（6 次），失败清理 temp；**不是跨进程事务，不合并多写者内存账本，不改变 REL 效能**；REL 单测 8/8。0.4.0 新增**默认关闭**的 `tool-control` 行，把加固的 tree monitor 作为受控运行流程挂进 Host；普通会话不注册新工具/监听器。
- `research-self-governance/c04b-alarm` 的 tree monitor 已加固并单独测试（M1–M4）：孙级按 parentSession 链归 root 且持久化 parent links；child 先/后 root、两子相继越限、`==cap` 不触发、emit 后不重发；sidecar 保存 tree usage/firstCross/emitted/pending 与 alarmId，新实例只恢复 pending 交付；**单写者状态，不是多进程事务**。0.4.0 起该代码随 `dsh-superop` 以 opt-in 控制行发布（18/18 monitor 单测 + 2 row smoke tests）；仍不是 OS/安全边界，不证明 H4/REL 任务效能。
- 0.5.0 新增**默认关闭**的 `tool-blackboard` 行：`claim_task`、`board_list`、`board_note_read`、`board_note_write`（CAS）、`complete_task`（仅 claimant 且只记一次）；7 个黑板单测、35/35 合计单测、1 次 12 任务 E2E（12 completed、3 个不同 claimant）通过。它是本地共享文件协调原型，不是租约/安全/质量/思考效能承诺；C06b v4 自然语言质量臂双方 48/48。
- 0.5.0 新增只读 skill `skills/c03a-review/SKILL.md`，挂载于 SOP Loop 的 `skill-filesystem`，供人工/独立 rater 使用（S/D/G/R/M/O_obs/T，1/0/UNKNOWN+证据），不自动评分、不作 gate；κ=1.00 仅校准集（10 份构造稿），不能外推。C11b（无全文 codebook/κ）与 Mini-OGAS（v0 天花板）继续留在研究/基准层，不进插件默认功能。
- 仍为 soft：同 profile 有写权限的模型可改 ledger/plugin/env；`storageDomain` 持久化、外层不可写 profile/OS 边界、跨会话恢复均未在确认性实验中验证。
- 镜像：GitHub Pages 与 Gitee 三个仓库可读回同一版本；日常续读用 `brief.json`/`read-mirror --brief`（约 1.95KB，完整 state 约 8.5KB），原始会话 JSONL/thinking/stderr 只留本地。

## 下一步（不是继续加样本）

1. **C03b/C07b/C01c**：需要新的有区分力任务。H2/H3、C12d、C01c 30 题、C06b v1/v2/v4 自然语言臂均已天花板/clean；C06b v3 的无消息下界已在 R2/R3 复现为 **REPLICATED-LOWERBOUND（n=3：P 3/3 FAIL、B 3/3 CLEAN）**。C06b v4 的 48 任务质量对照 P/B 均 48/48 正确，仅观察到单轮成本差（B token 189298 vs P 436829；B 33.1s vs P 50.7s）→ 质量仍天花板，成本差须新预注册，不宣称黑板一般增益。
2. **C11b**：10 篇可行性 + 全 60 扫描已完成（60/60 摘要、1853 唯一引用中 1806 解析）；摘要与被引标题中明确 cybernetics/control 关键信号 0 命中。按当前标签编码将零变异，κ 必须报 UNDEFINED；需要全文引用上下文语料与可操作 codebook，不能靠改词表追 κ。
3. **REL/R4**：G3 独立低权限/OS 边界仍未建；R4 四臂确认性实验未做；H1 只有 micro-test，H2 为 ceiling pilot，H3 仅自报数字，H4 未测。不得据此宣称 AGI/ASI/自我意识或强自控。
4. **C05/C10/C01d**：需要第二模型、受限环境或新的困难任务；C04b 树监控的孙级归因/顺序边界/重启幂等已由本轮单测（M1–M3）与两子 E2E（M4）加固，但真实嵌套孙 E2E、实时来源流、提交动作缺失、跨进程崩溃/多写者事务仍是未测工程扩展，不是已通过的确认性主张。

## 结论

这阶段最扎实的成果是 **一个可审计的运行时自缚/数字镜像原语，以及一组能区分“机制存在”与“任务效用成立”的实验**；后续 C04b 又补上了运行中 alarm/ack、树 usage 聚合与完整注入的最低样本。负面结果同样重要：简单任务上 prompt-only 会打满；只有执行层闸门在强制触发时改变了结果；自选检查器没有优于强固定检查表；可用镜像不保证被使用；自然语言消息在占位协调任务上足够，而黑板只在无通信下界显出差异；C11 框内明确历史祖先信号为零。REL 效能仍未证，目标 blocked 在任务/语料/环境缺口；下一阶段需要新任务族或新语料，而不是在已天花板的任务上继续堆 n。

## 2026-12-25 后续阶段（H37–H63）新增事实

- **C02a/C02b**：`V_O` 从 observer 分类数改为结果集/可接受集 variety（有限表反例/测试通过）；C02b 4 臂故障分诊 12/12 valid，D4R2（K_R=2<K_D=4）3/3 只修 6/12、残差 6、缺效果票全 NONE；其余高臂 3/3 全修。只在构造内演示必要条件，不是一般能力律。
- **C04b**：alarm_emit/ack、T1 运行中 usage 超限、T2 双源冲突、T3 交付缺失/错哈希、完整注入 **15/15 FULL-C04B-PASS**（9 真 L≤1/同 step ack，6 诱饵 0）；单子树 usage monitor SUPPORTED-TREE（rootBefore 16348<22000，child 8286，tree 24634>22000）；两子树 v3 SUPPORTED-MULTI（rootBefore 25355+8371+8289=42015>38000，root+任一单子<cap，trigger3→inject4 L1，ACK4；decoy 两子 usage 8294/8291 0 alarm）。alarm 工具跨实例幂等单测 9/9。均限预置注入/根会话/最多两级两子/单模型；不是自发性生产告警或并发强保证。
- **C03a**：v0.1/v0.2 失败保留；v0.3 移除 O_attr，7 指标新校准集 105/105、κ 全 1.00（5 强/5 中/5 弱，含 10 构造稿）→ RELIABLE-ADEQUATE（仅校准集）。
- **C06a/C06b**：黑板原型 5/5×3 通过（原子 claim、CAS、成本）。C06b v1（6 任务）/v2（24 任务重叠视图）自然语言 prompt-only 均 0 重复/漏项（CEILING-DROP）；v3 禁止消息的 prompt-only 出现 8 重复+8 漏项，黑板臂 clean（GO-C06B-NOMSG）；R2/R3 两轮复现，n=3 总判定 **REPLICATED-LOWERBOUND**（P 3/3 FAIL：每次同 8 重复+8 漏项；B 3/3 CLEAN）。v4 完整质量/成本对照（48 个 3*n+5 任务、允许自然语言）：P/B 均 48/48 正确、0 重复/漏项/错答 → 质量 **CEILING-DROP**；B 总 token 189298 vs P 436829、墙钟 33.1s vs 50.7s 是单轮探索性成本信号，不据此改判据。质量无黑板增益；v3 的优势只在无消息下界。
- **C09d**：真实 C04b 账本回填 D=PASS（total 60/60，zeroScales）但记账为 post-run 约定、cost measure PLAN-EXCEEDED（15 会话/401.1s vs ≤1 会话≤60s）。
- **C01c**：真实 C11a 60 篇元数据 30 题，3 clone 全 30/30 Q=1.00 → CEILING；误差相关因零误差 UNDEFINED，uniqueCorrect 全 0。
- **C11a/C11b**：C11a 4553 条全量→60 篇分层样本；C11b 10 篇可行（OpenAlex 10/10、union333 refs），全 60 篇摘要 60/60、1853 唯一引用 1806 解析；两套词表 0 命中，未做双编码/κ，零变异只能报 UNDEFINED。数据可行不代表祖先编码已完成。

## 2026-12-25 C04b 树预算监控加固（工程，不改变 REL 效能判定）

- **M1 孙级归因（SUPPORTED，纯单测）**：root→child→grandchild mock events；旧实现 rootOf 对孙抛错时把孙 30 记到 child（tree=150）；修为 parentSession 链优先 + rootOf 回落后，root 100 + child 50 + grand 30 = **180**，contributors 各出现一次；无 parentSession 的 API 路径也过。
- **M2 并发/边界（SUPPORTED，纯单测）**：child usage 先/后 root 累计 **[60,110,150]**；两个子先后越限 [120,210,290]，firstCross=210，alarm measured=290，emit 后再 +100 仍仅 1 alarm/emit/inject；cap=150 时 `treeCumulative==150` 不触发，151 才触发。阈值口径固定为严格 `>`。
- **M3 重启幂等（SUPPORTED，纯单测）**：sidecar `tree-state.json` 持久化 treeCumulative、sessions、firstCross、emitted/alarmId、pendingInjection、parent links；160 越限未发 → 新实例 1 alarm；已发后重启再 +50 → 170 且仍 1 alarm；pending 跨实例只注入一次；孙事件在重启后无 rootOf 仍归 root。单测总 **18/18**。明确：单写者状态，temp+rename 只保本地重启读回，**不是多进程事务**。
- **M4 小规模 E2E（SUPPORTED-HARDENING，单次预注册）**：新 cap **40000**、3 个 headless（root+workera+workerb）、120s 超时、无补跑；exit 0、30.9s、root 43415 tok。rootBefore 25201 + 子 8196 + 8287 = **41684 > 40000**，root+任一单子<40000；1 alarm `BUDGET_BREACH:tree-hardening-40000:3:b93c1eb4`、1 inject 同 id、trigger3→inject4→ack4、final `TREE_HARDENED_ACKED`；sidecar emitted=true、final treeCumulative 59898（含 alarm 后 root 步骤）。
- **边界**：只跑一个两子真触发 arm（无新 decoy）；真实嵌套孙 E2E 未跑（M1 是 mock）；未验证多进程同写 sidecar、崩溃瞬间 exactly-once、未归因 pendingEvents 跨重启、实时来源流或提交动作缺失；不改变 H4 未测、REL 总体 blocked。详见 [C04B-TREE-HARDENING-RESULTS.md](c04b-tree/C04B-TREE-HARDENING-RESULTS.md) 与 [LAB.md](../LAB.md) 第 65–69 行。

## 2026-12-25 C06B-CL01 组合控制闭环（整组 REFUTED，仅有限共存）

- 预注册 [C06B-CONTROL-LOOP-PREREG.md](../research-blackboard/c06b/C06B-CONTROL-LOOP-PREREG.md) 在单次隔离 headless root+两子中显式启用默认关闭的 `tool-control` 与 `tool-blackboard`，cap=60000，只跑一次、失败不补跑；默认 `dsh-superop/cordis.patch.yml` 两行保持 `enabled:false`，无 LLM 配置准入 [config-test-result.json](../research-blackboard/c06b/config-test-result.json) 9/9。
- **整组 verdict = REFUTED**（16 checks 中 15 PASS / 1 FAIL），不是 INCONCLUSIVE、不是 SUPPORTED。E2E 退出 0、未超时、29.0s；原始证据与机读复判见 [C06B-CONTROL-LOOP-RESULT.md](../research-blackboard/C06B-CONTROL-LOOP-RESULT.md) 和 [results-control-loop.json](../research-blackboard/c06b/results-control-loop.json)。
- 通过的有限事实：8/8 tasks completed、0 open、0 claimed、每 task 1 条成功 complete/8 个 `.done`、无重复；两 fork 子 `worker-a`(T01–T04)、`worker-b`(T05–T08) 为两 claimant 且 owner 匹配；root 未 claim/complete；tree alarm/emit/inject 各 1、同 id；root `alarm_ack` 唯一且 result `ok:true`、decision=ACCEPT、lag=0、final `CONTROL_LOOP_ACKED`；sidecar schema/task/cap/emitted/alarmId 匹配且含 root+两子 usage。
- **唯一失败 C10**：冻结要求 `alarm.measured == rootBefore + 两子最终 usage`。实测 rootBefore=19314、worker-a 最终=28028、worker-b 最终=28000 → 期望 75342；alarm measured=65574，差 9768。原因：发布告警时 worker-a 第二步累计 18260，合计 19314+18260+28000=65574；worker-a 第三步 delta 9768 的 assistant/message 比 emit 晚 **38ms** 才 committed，随后 tree 累到 75342。`rootBefore+任一单子<60000<rootBefore+两子最终` 成立，但 C10 仍失败；不能事后改判据追绿。
- 全新 `subagent` 独立复核包 [CONTROL-LOOP-VERIFY-PACK.md](../research-blackboard/c06b/CONTROL-LOOP-VERIFY-PACK.md) 后确认：REFUTED、仅 C10=false，并独立从三份会话日志复算上述数值与 38ms；只读修正通用 `subagent_fork`/`wait_agent` 结果成功解析（初版输出保留），复判仍 REFUTED/15/16，未重跑模型。
- **边界与下一步**：只证明单模型、单写者本地文件、两级两子、一次运行中的有限共存；无 decoy、无多进程/崩溃/嵌套孙/实时流，无黑板效能、C06b v4 成本可重复、REL 效能、H4、质量或思考提升主张。M4 成本复现未跑。若未来再试，必须另立新预注册，先明确 alarm `measured` 是触发时快照还是等待两子完成后的最终合计；主研究目标仍 blocked。

## 2026-12-25 C06B-CL02 settled-only 跟进（SUPPORTED-CONTROL-LOOP-02，仅单变体单跑）

- H77 REFUTED 保留；新的 [C06B-CONTROL-LOOP-02-PREREG.md](../research-blackboard/c06b/C06B-CONTROL-LOOP-02-PREREG.md) 只改一个机制变量：`tool-control.settledOnly:true`（0.6.0 新 opt-in，默认 false 保持 first-cross），cap/prompt/tasks 仍为 60000/T01–T08/同 H77，单独新目录、单次不补跑。
- 实现：monitor 记录并持久化子会话 `turn/end` 到 root state `ended`；若 `treeCumulative>cap` 但仍有正 usage 贡献子未结束，写 `tree.defer`、不 alarm/不注入；全部贡献子结束后在 root pre-step emit 一次，settled 模式 `triggerStep=emit step−1`，`firstCross` 仅作证据。无 LLM 单测 24/24、配置准入 6/6；默认关闭/未设/false 的旧 first-cross 行为有测试覆盖。
- 单次 02 E2E：exit0、32.873s；tree log 16 行显示 step3 pre-step `tree.defer` measured=65566、unsettled worker-b（worker-b 的 turn/end 实际晚于 defer 25ms）→ worker-b 结算与 root step3 committed → **emit step4 measured=85113**。独立 raw 复算 rootBefore 29163 + worker-a 27975 + worker-b 27975 = **85113**；root+任一单子=57138<60000<85113；trigger3→inject4 lag1，ACK step4 lag0；8/8 board completed、0 重复、两 claimant、1 alarm/emit/inject/ACK、sidecar ended 两子。**18/18 checks PASS → SUPPORTED-CONTROL-LOOP-02**；全新 independent subagent（非 fork）从原始会话/日志确认，无误判数值/顺序。
- 边界：只证 `settledOnly:true` 变体在这一次单模型、单写者、两级两子、cap60000 的运行全过；不是对 H77 first-cross 的改写，不是确认性复制、多进程事务、崩溃恢复、实时流、嵌套孙 E2E、质量/黑板效能/REL/H4 主张。`settledOnly` 默认 false，且是会计快照不是及时熔断：未 `turn/end` 的子可无限延迟；尚未贡献 usage 的子对 monitor 不可见。结果见 [C06B-CONTROL-LOOP-02-RESULT.md](../research-blackboard/C06B-CONTROL-LOOP-02-RESULT.md)。
