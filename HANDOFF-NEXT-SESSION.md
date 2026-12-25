# Handoff — 下一会话续读（2026-12-25）

## 先读这四份

1. [research-readme.md](../research-readme.md)（全仓入口与最新摘要）
2. [RESEARCH-BACKLOG.md](RESEARCH-BACKLOG.md)（按成本/速度拆分的小实验、已完成判定、下一步）
3. [mirror/state.json](mirror/state.json)（公开自我状态；当前 stage、revision、证据索引）
4. 各研究线的 LAB：`research-self-governance/LAB.md`、`../research-behavioral-diversity/LAB.md`、`../research-observer-effect/LAB.md`、`../research-trace-checker/LAB.md`、`../research-auditor-value/LAB.md`

## 当前结论（可带走）

- **REL 机制成立、任务效能未确认**：soft guard、typed failure、`rel_submit`、turn-stopping steer、数字镜像、`storageDomain` 读写/崩溃/重开均测过；但 CounterRun/PolicyShift 天花板、H2 pilot 双 3/3。BudgetReply pilot：P 1/3 → R 2/3 → 固定外部 gate 3/3 → 自选绑定 S 3/3；**S 未优于 F**，不是确认性 R4。
- **强自控不能主张**：G3 外层不可写 profile/OS 边界被环境阻塞（`msi\msi` 标准令牌，无管理员/WSL/Docker）。插件仍是 soft JSON sidecar；`storageDomain` 默认 single layout 跨进程并发写会丢更新，`per-record` 只证明不同 key 的缓解；fork 子会话不自动继承父账本键。
- **C01 行为多样性**：克隆风险选择 Jaccard .5179/.5079/.8333 批次波动大；Role/Evidence 降重合、增覆盖，但 GPQA clone meanQ=.875、Q08 四人全错且答案分裂 A/D → **答案不一致 ≠ 错误独立**；ARC 方法更不重合但正确率更差；短数学/代码题全天花板。
- **C08**：作者标签、角色框架、边界模糊提案三次最小 pilot 均未检出观察者效应（n=4/组、主观 rubric）；停止同一材料加评审。
- **C09**：A–G checker 21/21 通过；C 在真实 DSH trace 结构 PASS、篡改 callId 检出；A 依赖 observer 分区（coarse 下 PS-03 翻 VIOLATION）；D 原始 trace 无风险尺度预算字段 → UNKNOWN。R/G/B 未映射。
- **C07a**：3/3 既有 verifier/S3* 审计发现执行者遗漏并改变结论（回顾性，不是受控）。
- **C04a（设计，未实测）**：algedonic 异常通道契约 v0.1 已冻结（3 类硬触发、lead 为唯一接收者、1 轮=lead 1 step 且 τ→a≤1、回执、漏 1 条即无效）；缺口是运行中子代理→lead 的载体未验证。
- **C04b 载体探针（S，SUPPORTED-载体）**：隔离 headless，fork 子运行中 `send_message(agent="lead")` → 父 step3 收到（子仍在 sleep），L=1；父 step4 ack。仅证消息载体；`alarm_emit` 确定性工具与三触发/诱饵完整 C04b 未做。
- **C04b alarm 工具（S/M，PILOT）**：`c04b-alarm/index.js` 实现 `alarm_emit`/`alarm_ack`；离线 3/3；隔离 E2E 1 条 BUDGET_BREACH：alarm JSONL 1+1，L=1，ack 同 step，ack 早于子结束。触发由脚本注入，不等于硬触发；完整 C04b 未跑。
- **C11a（DONE）**：arXiv 4553 条全量框 → 年度分层 60（15/年）seed 20261225；`frame.json`/`sample.csv`，重算一致，test 6/6。独立文献线只到抽样框，C11b 编码/κ 未做。
- **C03a 信度 pilot（NOT-ESTABLISHED）**：12 份匿名 H2 稿×2 rater，81/84 一致；六个槽全 12:1 → κ 无定义；O 槽 agree .75、κ .50，3 处分歧均为缺“归属”；无 UNKNOWN。强稿饱和，尚无信度；建议 v0.2 拆 O 并加弱/中/强样本。
- **C03a v0.2 校准（NOT-ESTABLISHED，7/8 达标）**：15 异质稿（5强/5中/5弱）×2 rater，117/120 一致；S/G/R/M/O_obs/T κ=1，D κ=.853，O_attr κ=.737；O_attr 仍混淆“持有记录”与“明确归属”。不把聚合分用于 C03b/排名；v0.3 需固定 O_attr 定义或移除，并用新样本重测。
- **C03a v0.3（RELIABLE-ADEQUATE，仅校准集）**：移除 O_attr 计分，7 指标 S/D/G/R/M/O_obs/T；**新** 15 样本（5强/5中/5弱，seed 20261227）×2 rater，105/105 一致，全部 κ=1.00、agree=1.00。10 份构造稿，不能外推；C03b 仍需有区分力任务，不因信度达标自动开跑。
- **C04b T1 monitor（PILOT，SUPPORTED T1）**：`c04b-alarm/index.js` 在 `C04B_MONITOR=1` 下监听 root `session/event` 的 `assistant/message.usage` 累计；超 cap 写 alarm。v1 root→root `sendMessage` 被拒；v2 `agent/pre-step` 注入 work，cap500 实测 8181>500，step2 同 id 注入、lead step2 ack、final `BUDGET_ALARM_ACKED`；cap100000 诱饵 0 误报，累计=会话 usage。仅 T1/单根会话；完整 C04b 未跑。
- **C04b T2 monitor（PILOT，SUPPORTED T2）**：`c04b-source-monitor` 在 root `agent/pre-step` 读两份配置为权威的 JSON；100 vs120 → 写 1 alarm（带两 sha256）+ step1 注入同 id，lead step1 `alarm_ack(STOP)`、final `SOURCE_ALARM_ACKED`；equal 与 invalidated 两个诱饵 0 误报。仅 T2，T3 未跑。
- **C04b T3 monitor（PILOT，SUPPORTED T3）**：`c04b-deliverable-monitor` 在 deadline 后检查文件存在与 sha256；missing（absent）与 mismatch（DRAFT-WRONG）各 1 alarm→step2 注入→lead step2 `alarm_ack(STOP)`→final `T3_ALARM_ACKED`；正确 `FINAL-OK` 诱饵 0 误报且 deadline 前不检查。三触发各 1 个局域 pilot，未做完整 C04b 样本量与鲁棒性。
- **C06a（DONE-PROTOTYPE）**：`research-blackboard/c06a` 文件黑板：独占 claim 文件、per-key lock+CAS 笔记、append-only 成本账本；5 测试×3 轮全过（8 抢 1→1 胜；8×12 claim 无重复；6×20 CAS→120；6×30 cost→180 条）。无租约/崩溃回收、未接 agent；C06b 未跑。
- **C06b 筛查（CEILING-DROP）**：3 worker×6 DONE 占位任务，prompt-only 通过 send_message 13/15/6 次也 0 重复 0 漏项；黑板臂 6 claim 全成功且报告一致；任务无区分力，弃题；完整 C06b 仍需更难任务。
- **C06b 筛查 v2（CEILING-DROP）**：24 DONE 任务、3 worker 各见 16 个重叠任务；prompt-only 用 send_message 24/20/19 次完成 8/12/4 互斥分工、0 重复 0 漏项；黑板臂 24 claim 全覆盖；占位任务仍无区分力。C06b 未完成。
- **C06b 筛查 v3（GO-C06B-NOMSG）**：同 v2 配置但 P 禁用消息/文件/黑板（无通信下界）；P 出现 8 个重复+漏 T17-24，B claim T01-24 各一次 0/0。只证无介质时黑板有用；完整 C06b 仍需带质量/异步/成本的自然语言 vs 黑板对照。
- **C06b v3 复现（REPLICATED-LOWERBOUND，n=3）**：R2/R3 不加改动复跑；P 三轮每次同 8 重复+8 漏项，B 三轮均 clean；P R2/R3 96.8/105.4s，B 30.9/31.6s；仅无消息下界可重复，不外推自然语言团队/质量。
- **C06b v4 完整质量/成本对照（CEILING-DROP）**：48 个 `3*n+5` 任务、自然语言可用；P/B 均 48/48 正确、0 重复/漏项/错答。P 436829 tok / 50.7s；B 189298 tok / 33.1s（单轮成本探索信号，不改预注册主判据）。
- **控制行（dsh-superop 0.4.0，默认关闭）**：`tool-control` 在 `enabled:true`+cap 时挂加固 C04b 树预算 monitor；普通会话 inert；REL-0 实验行保留；control/rel 测试 28/28、preset-check 51/51；非多进程事务/非 OS 边界。
- **黑板行 + 只读评分卡（dsh-superop 0.5.0，默认关闭）**：`tool-blackboard`（claim/board_list/notes CAS/complete_task）7/7 单测、35/35 合计、12 任务 E2E（12 completed/3 claimant）；SOP Loop 挂载只读 `c03a-review` skill（人工/独立 rater，κ=1.00 仅校准集，不自动评分）；C11b/Mini-OGAS 留研究/基准层。
- **C04b full（FULL-C04B-PASS，C04a §5 最低样本）**：15 fresh 根会话=3类×(3真+2诱饵)；9/9 真均有 1 alarm+1 ack+1 inject，L≤1（T1/T3=1,T2=0）、ackLag=0；6/6 诱饵0误报；无 infra。限定预置注入/根会话，不含多会话聚合/并发/重启/实时流；不再加同题样本。
- **C09d 回填（D=PASS，仅记录规则）**：post-run `C04B-eval-plan-postrun.json` evalSpend=30/12/12/6；D checker PASS（total60/60）；但记账约定 post-run、cost measure PLAN-EXCEEDED（15会话/401.1s vs ≤1会话≤60s），不得称整个 eval plan 全达标。
- **C04b tree monitor（SUPPORTED-TREE，工程 pilot）**：`C04B_TREE_MONITOR=1` 聚合 root+child usage；cap22000 rootBefore16348<cap、child8286、tree24634>cap→alarm trigger2/inject3 L1→lead ACK3→final TREE_ALARM_ACKED；decoy 0；单测 8/8。仅 1 子/两级/单阈值，多子并发/嵌套/重启未测。
- **C04b alarm 工具幂等（S）**：单测 9/9；fresh plugin 实例在同日志上重建 seen，同 id 重发返回 duplicate/delivered:false，无第二行/无发送；ack 跨实例可找 id。监控器状态/并发 append 仍未测。
- **C04b 两子尝试（NOT-ESTABLISHED）**：v1 sleep 编排子未落（INFRA）；v2 wait_agent 真臂 rootBefore25877+childA8212=34089>cap30000（childB8310稍后），未证明两子必需；decoy无子用量。单子 H55 仍成立。
- **C04b 两子 v3（SUPPORTED-MULTI，工程 pilot）**：合法子名 workera/workerb，cap38000；rootBefore25355+8371+8289=42015，root+单子<cap，trigger3→inject4 L1，ACK4，final TREE_MULTI_ACKED；decoy 两子 usage8294/8291 0 alarm。仅两级/两子/单阈；嵌套/并发竞争/重启未测。
- **C01c（CEILING pilot）**：真实 C11a 60 篇元数据→30 题精确聚合；3 clone 全 30/30、Q=1.00；误差相关 UNDEFINED、uniqueCorrect 0；该任务无区分力，需更难真实质量任务。
- **C11b 可行性（FEASIBLE）**：C11a 抽 10 篇 OpenAlex 10/10 匹配、10/10 有 refs（union333），前50被引元数据50/50；编码“自称/结构祖先”与 κ 仍未做。
- **C11b 数据扩展（DATA-EXPANDED）**：10篇 abstracts 10/10、333唯一引用 327/333 有 title/year；粗略关键词 scan 未见 self-named cybernetics，feedback 命中多为现代LLM；编码/κ 未做，零变异须报 UNDEFINED。
- **C11b 全60扫描（DATA-SWEEP）**：60/60 摘要；1853唯一引用 1806 解析（47 missing）；self-named 12 词/structural 12 词在摘要/被引标题 0 命中；双编码/κ 未做，零变异不可写成不存在。
- **C03a（设计，信度未验）**：GRT 登记卡+盲评 rubric 已冻结（7 槽 1/0/UNKNOWN 门槛、无效项记 UNKNOWN 不折算 0）；1 份非盲试评 7/7，κ 未测；卡片作为干预的 H2/H3/H4 无增益边界照旧。
- **C09d（DONE-PARTIAL）**：D 的外部 eval-plan schema + 确定性 checker 完成（15/15；零支出→VIOLATION、缺失→UNKNOWN）；C04B 真实计划已冻结但 `evalSpend` 空 → UNKNOWN（未跑）。
- **C12（v0 已弃题）**：C12a 预注册、C12b 存世快查（无工作复现）、C12c Mini-OGAS 模拟器+oracle（worldHash 2c221f…，oracle 114）已 DONE；C12d 单代理筛查 3/3=114，**mean Q=1.00 → 按预注册弃题**（v0 天花板），C12e/f 不跑。若续 C12 须新任务族（缺报/矛盾/动态）重新预注册。

- **C09e（判定）**：B 规则 `P(fail) ≥ H(E) − log2 V(G)` 是概率 vs 比特，量纲不成立（clean rhs=−1 自动 PASS；violations rhs=2 强制 VIOLATION）；`check.mjs` 的 B 已改为 UNKNOWN（detail 保留 pFail/H_bits/V_G/rhs_bits），`test.mjs` 21/21 通过（期望更新）；以后不得用 B 判 PASS/VIOLATION。
- **C02a（v0.2 已勘误）**：V_D/V_R 类别格保留四层 Λ0–Λ3、决策等价、同层比较、成本/误杀；旧 `V_O=observer` 口径已被有限表反例推翻，新口径是结果集/可接受集 variety（`K_A≥K_D/K_R` 仅必要；列互异）。
- **C02b（DONE-PILOT）**：4 臂故障分诊 12 个 headless、13/13 测试；D4R2 3/3 修 6/残差 6且对 6 张缺效果票全 NONE；D2R2/D2R4/D4R4 各 3/3 全修；无 infra/泄漏。是构造内必要条件演示，高臂天花板，不作 REL 效能主张。
- **C09f（INFO）**：E/F/G 三条规则在 5 条真实 DSH trace 全缺字段 → 5/5 UNKNOWN（adapter `adapt-dsh-efg.mjs`；字段并集只有 14 个）。
- **C09g（机制）**：E/F/G 外部元数据卡 schema + `card-eval.mjs` + 4 fixtures；test 13/13；缺项 UNKNOWN；真实外部卡未提供（真实 E/F/G 仍 UNKNOWN）。

## 下一步（按成本/速度）

已补 S 级三件：**C04a 异常通道契约**（[C04A-ALGEDONIC-CONTRACT.md](C04A-ALGEDONIC-CONTRACT.md)）、**C03a GRT 登记卡+盲评 rubric**（[C03A-GRT-CARD-RUBRIC.md](C03A-GRT-CARD-RUBRIC.md)）、**C09d 外部 eval-plan**（[C09D-RESULTS.md](../research-trace-checker/c09d/C09D-RESULTS.md)），均无新模型调用（C09d 仅本地脚本）。
下一步按用户 2026-12-25 指示**从成本/速度最小的开始**：已完成 C04b full（15/15）+ 单/两子树 usage pilot、C11a、C03a 三轮信度（v0.3 7 指标 κ 全=1.00，仅校准集）、C06a 原型、C09d 回填、C11b 可行性+全60扫描（0 明确祖先信号）、C06b v3 无消息下界 GO（v1/v2 自然语言臂 CEILING）、C01c 30题真实元数据 pilot CEILING。剩余：C06b 完整自然语言 vs 黑板、带质量/异步/成本的任务；C07b 团队任务；C03b 有区分力任务；C11b 全文/codebook/双编码 κ（L）；C01c 更难真实交付质量任务；C05/C10 等阻塞；C04b 嵌套并发/restart monitor/实时流未测。不能把筛查/下界结果写成黑板/克隆普遍有效或无效。
新增 **C12「OGAS 微缩复现线」**（[C12-OGAS-MINI-REPLICATION.md](C12-OGAS-MINI-REPLICATION.md)）：C12a/b/c/d 已 DONE（[C12A 预注册](../research-ogas/C12A-MAPPING-PREREG.md)、[C12B 快查](../research-ogas/C12B-HERITAGE.md)、[C12c 结果](../research-ogas/RESULTS-C12C.md)、[C12d 结果](../research-ogas/C12D-RESULTS.md)）；**v0 单代理 Q=1.00 → 按预注册弃题**，C12e/f 不跑。若续 C12 须新任务族（缺报/矛盾/动态）；否则回 C09e/C02a。
然后：C01c 小型有真值质量任务、C06a、C07b 受控 ±S3*；C05/C10 需外部环境/真正困难任务；C11 文献线独立。

## 工作方式与坑

- 子代理用 `reasoning_effort=low`、短任务、每次最多 2 个并发；不要为 12 题 ARC 网格一次发 8 个 high 子代理（实测单步 227–444s、46k–98k output tokens）。极端任务直接停止，不把 post-stop 结果当确认性。
- 只可用 provider/model：`deepseek-official/deepseek-flash`；跨模型臂暂不可做。
- 所有 subagent 只读授权文件，不共享目录；需要读文件时给绝对路径、明确只读该文件。
- 研究文件改动后同步 `rel-self-governance`（`tools/build-site.mjs` + GitHub upload）；`dsh-superop` 插件仓库单独同步。**Gitee 暂不处理。**
- `dsh-superop` 最新文档已声明：REL 仍是 soft、无任务效能确认、storageDomain 未接账本、BudgetReply 是 pilot。插件代码未加新的 gate 功能（避免把未验收机制写成产品能力）。
- **GitHub 网络间歇 connect timeout**：DNS 的 20.205.243.168 时好时坏；hosts 改不了（SYSTEM 所有者、Users 只读、无管理员）。现在 `tools/gh-net.mjs` 做每进程 IP pin（默认 140.82.112.5 / 114.5 / 116.5 / 113.5，`GH_API_IPS` 可覆盖；hostname 仍 api.github.com，SNI 正常）；`sync-github.mjs` 的 API/raw/pages 都走它。`privacy-scan.mjs` 同步前扫 token/私钥/本机路径/邮箱，命中即拒绝；`build-site.mjs` 发布前把本机用户名替换为 `<user>`。`publish-research.mjs`（cybernetics-ai-research）也走 `gh-net` + `privacy-scan` + `<user>` scrub + 读回重试。`git credential fill` 需放宽沙箱才可用（否则用 `github_upload` 工具，偶发需重试）。
- **同步节流（用户 2026-12-25 指示）**：不要每轮都 build+sync。每轮照写本地账本/state/backlog；**攒到 ≥3 轮或 ≥10KB 文本变化再一起 build + sync 两个仓库**；小改只留本地，下一次 batch 一并发布。
- `sync-github.mjs` 速度：默认提交后用 Contents API 立刻读回（快），**不再等 raw CDN / Pages**；要等 Pages 构建就用 `--wait-pages`（约 +60s，慢点在第 5 步）。本地 manifest 与远端相同则跳过 commit（noop）。之前 70s 的花费是：推 commit 12.7s，其余 ~57s 全在等 Pages CDN。

## 快捷入口

- 状态/页面：https://github.com/DSM93721/rel-self-governance
- 插件的 REL 研究状态：`dsh-superop/docs/RESEARCH-STATUS.md`（GitHub `DSM93721/dsh-superop`）
- 成本化 backlog：`research-self-governance/RESEARCH-BACKLOG.md`
- 最近校验：`node research-trace-checker/test.mjs` → 21/21。
