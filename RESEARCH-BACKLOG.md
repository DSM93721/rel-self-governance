# 控制论研究候选登记册（按小实验/成本重排）

更新：2026-12-25。性质：**候选与批次计划，不是当前 REL 的 H1–H4 结论**。所有新实验跑前另写 prereg；pilot 不得追认为确认性结果。

## 状态与成本约定

- `DONE-*` 是已做过的具体小实验的判定；`READY` = 无前置依赖、可直接跑；`TODO` = 待设计；`BLOCKED` = 缺外部环境/任务/模型。
- **S**：≤10 分钟、0–4 个 low-reasoning 短调用或仅本地脚本/文档，算力最低。
- **M**：10–30 分钟、5–12 个短调用或小原型+测试。
- **L**：>30 分钟，或多轮代理/新插件/OS 隔离/大样本/新基准。

## 已完成的小实验与结论

| ID | 小实验 | 状态/结论 | 成本 | 证据 |
|---|---|---|---|---|
| C01a | 独立子代理 top-5 风险选择：Clone vs Role vs Evidence | DONE-INFO：Clone J=.5179/.5079/.8333 批次波动大；Role=.2427/.2698、Evidence=.5179 vs 同批 Clone=.8333，异质会降重合/增覆盖；**没有质量真值**，不能称更准 | S | `research-behavioral-diversity/LAB.md`、`PILOT01/02/03-RESULTS.md` |
| C01b | 客观真值短任务：数学/代码/ARC/GPQA | DONE-INFO：数学与代码短题全天花板；ARC 单步 227–444s/46k–98k output tokens，不可作常规载体；GPQA Clone Q=.875，Q08 四人全错却分裂选 A/D；ARC 事后探索方法提示更低重合但更低 Q | M/L | `PILOT04/06/07/08/09-RESULTS.md`、`DIAGNOSIS-CONNECTION-STALL.md` |
| C08a | 作者资深/新手标签（明显提案） | DONE-NULL：Blind/Senior/Junior 每项均分 2.25/2.1875/2.125；verdict 全同；差<.5 | S | `research-observer-effect/PILOT01-RESULTS.md` |
| C08b | 安全审计/产品上线角色框架 | DONE-NULL：Safety/Ship 2.1875/2.25；verdict 全同；差<.5 | S | `research-observer-effect/PILOT02-RESULTS.md` |
| C08c | 边界模糊提案的作者标签 | DONE-NULL：2.8125/2.6875/2.75；差<.13；verdict 基本全 REVISE | S | `research-observer-effect/PILOT03-RESULTS.md` |
| C09a | A–G checker + 三组 fixture | DONE-PASS（B 已由 C09e 改判）：21/21 断言；原 clean 7 PASS；violations 6 VIOLATION+E UNKNOWN；insufficient 7 UNKNOWN；重复输出同哈希 | S | `research-trace-checker/PILOT01-RESULTS.md` |
| C09b | C 规则接真实 DSH trace | DONE-PASS（结构）：3 个 BudgetReply trace C=PASS；篡改 callId → C=VIOLATION；不代表语义审计/防篡改 | S | `research-trace-checker/PILOT02-DSH-C-RESULTS.md` |
| C09c | A/D 真实 trace 映射 | DONE-INFO：A 在全事件类型 observer 下 5/5 PASS，coarse observer 下 PS-03 翻 VIOLATION（4动作类>3观察类）→ A 依赖 observer 分区；D 在 5 个原始 trace 全 UNKNOWN（无 totalBudget/riskWeights/evalSpend） | S | `research-trace-checker/PILOT03-DSH-AD-RESULTS.md` |

## 余下小实验（按成本/速度拆分）

> 新增 **C12「OGAS 微缩复现线（Mini-OGAS）」**：见 [C12-OGAS-MINI-REPLICATION.md](C12-OGAS-MINI-REPLICATION.md)。起点 S，主线 M；只做功能性微缩对照，不改写 REL 结论。

| ID | 小实验 | 状态 | 成本/速度 | 判据/下一步 | 依赖 |
|---|---|---|---|---|---|
| C07a | 回顾现有 S3*/verifier 报告：提取“执行者遗漏且可复核、改变接受/结论”的案例 | **DONE-INFO**：3/3 案例发现实质问题并改写结论（vsm 预算不合规、S-lite 成本/盲评 caveat、ARC 超预算/提前截停）；只是回顾性信号 | **S**，无新 LLM | 受控 C07b 才测独有贡献；不要从 3 例外推发生率 | [RETROSPECTIVE-01.md](../research-auditor-value/RETROSPECTIVE-01.md) |
| C04a | algedonic 触发/通道契约：硬触发列表+接收者+时限+回执 | **DONE-DESIGN**（未实测） | S，设计文档 | 3 类硬触发（预算击穿/来源矛盾/交付缺失）、接收者、到达判据（1 轮 = lead 1 step；τ→a ≤1）、回执与 UNKNOWN 规则已冻结 | [C04A-ALGEDONIC-CONTRACT.md](C04A-ALGEDONIC-CONTRACT.md) |
| C03a | GRT 登记卡 S/D/G/R/M/O + 盲评 rubric | **DONE-DESIGN + v0.3 校准信度 RELIABLE-ADEQUATE（仅校准集）**：v0.1/v0.2 暴露强稿饱和与 O_attr 歧义（κ=.50/.737）；v0.3 移除 O_attr 计分会 7 指标（S,D,G,R,M,O_obs,T），新 15 样本×2 rater：105/105 一致，7 指标 κ=1.00、agree=1.00 | S/M（v0.3 48796 tok，75.3/70.7s） | 校准集信度达标（10 份构造稿，不能外推）；C03b 仍需有区分力任务，且不因信度达标自动开跑 | [v0.1](C03A-GRT-CARD-RUBRIC.md)、[v0.3 rubric](C03A-RUBRIC-V0.3.md)、[v0.3 结果](c03a-reliability/C03A-V0.3-RESULTS.md) |
| C09d | 给 D 建外部 eval-plan（风险尺度、权重、总预算、各尺度支出） | **DONE-PARTIAL → 真实账本回填 D=PASS（仅记录规则）**：C04b full 后 evalSpend=30/12/12/6，checker D=PASS（total60/60，zeroScales[]）；但记账规则为 post-run，cost measure PLAN-EXCEEDED（15会话/401.1s vs 原≤1会话≤60s） | S（本地 JSON/Node；fixtures 15/15） | D=PASS 只表示正权重尺度都有非零支出且不超预算；不得写成整个 eval plan 全达标/规则效度成立 | [C09D 结果](../research-trace-checker/c09d/C09D-RESULTS.md)、[postrun](../research-trace-checker/c09d/C09D-POSTRUN-RESULTS.md) |
| C09e | B 的“概率≥比特”量纲/尺度问题 | **DONE**：量纲不成立 → B 改 UNKNOWN | S/M，理论+数值 | P∈[0,1] vs bits：clean rhs=−1 自动 PASS、violations rhs=2 强制 VIOLATION；B 已改 UNKNOWN（保留 detail）；test 21/21 | [C09E-NOTE.md](../research-trace-checker/c09e/C09E-NOTE.md) |
| C01c | 真实质量/错误相关的小型有真值任务 | **CEILING（pilot）**：C11a 真实 60 篇 arXiv 元数据→30 道精确聚合题；3 clone 全 30/30、Q=1.00；误差相关 UNDEFINED，uniqueCorrect 0 | M（3 次 71.9/80.1/53.6s，82838 tok） | 任务对当前模型无区分力，停止加 clone；需更难、真实交付质量/多步工具任务重新预注册 | [C01C-RESULTS.md](../research-c01c/C01C-RESULTS.md)、[task.json](../research-c01c/task.json) |
| C01d | 跨模型/不同 evidence/tool 的异质臂 | BLOCKED（本机只有 deepseek-official/deepseek-flash） | M/L | 能接第二 provider 后做同题同预算对照 | 第二模型 |
| C02a | 定义 V_D（扰动）与 V_R（检查/动作）的可测类别格 | **DONE-DESIGN v0.2**（已勘误） | M，纯设计（不跑 agent） | 四层 Λ0–Λ3、决策等价、同层比较、成本/误杀表、variety card schema；旧 `V_O=observer` 口径已由 C02b-0 反例推翻；新口径 `V_O=结果集 variety`，`K_A≥K_D/K_R` 仅必要（列互异） | [C02A-VARIETY-LATTICE.md](C02A-VARIETY-LATTICE.md)、[C02B0-VO-CORRECTION.md](../research-variety/C02B0-VO-CORRECTION.md) |
| C02b | V_R<V_D 合成因子实验（4 臂故障分诊） | **DONE-PILOT**：13/13 测试；12/12 valid；D4R2 3/3 修6/残差6且全NONE，另三臂各3/3全修 | M，12×≤60s；实际 mean 27.9s/次、98365 tok | MATCHED-VARIETY MECHANISM（构造内必要条件；非一般能力律）；高臂天花板，只作夹具 | [C02B-RESULTS.md](../research-variety/C02B-RESULTS.md)、[C02B-PREREG.md](../research-variety/c02b/C02B-PREREG.md) |
| C03b | GRT 登记卡 vs 等长控制提示设计 A/B | BLOCKED（先筛有区分力任务） | M | 按 C03a rubric 盲评 + 控制字数；H2/H3 天花板已示无头寸 | C03a + 有区分力任务 |
| C04b | 注入硬触发/噪声，测到达延迟/漏报/误报 | **FULL-C04B-PASS（C04a §5 最低样本，根会话）** + **单子树 SUPPORTED-TREE** + **两子 v3 SUPPORTED-MULTI**：15 会话 15/15；1根+1子 cap22000 rootBefore16348/child8286/tree24634→L1 ACK；两子 v3 cap38000：rootBefore25355+8371+8289=42015，root+任一单子<cap，trigger3→inject4 L1，lead ACK；decoy 两子usage 8294/8291→0 alarm。v1/v2 失败记录保留 | M/L（full 15次 292130 tok/401.1s；tree 2次 24.8/23.3s；multi 2+2+2次） | full 不再加；两子 v3 仅两级/两子/单阈；嵌套孙、并发多子竞争、重启、实时流、提交动作缺失未测 | [C04a](C04A-ALGEDONIC-CONTRACT.md)、[full](c04b-full/C04B-FULL-RESULTS.md)、[tree](c04b-tree/C04B-TREE-RESULTS.md)、[multi v3](c04b-tree/C04B-TREE-MULTI3-RESULTS.md)、[multi失败](c04b-tree/C04B-TREE-MULTI-RESULTS.md)、[alarm工具](c04b-alarm/C04B-ALARM-RESULTS.md)、[T1](c04b-monitor/C04B-MONITOR-RESULTS.md)、[T2](c04b-source-monitor/C04B-T2-RESULTS.md)、[T3](c04b-deliverable-monitor/C04B-T3-RESULTS.md) |
| C06a | 最小黑板/认领介质原型（并发写保护） | **DONE-PROTOTYPE**：5 测试×3 轮全过；8 进程争 1→1 胜；8 争 12→12 唯一 claim；6×20 CAS→value/rev=120；6×30 cost→180 条/360 tok；Windows EPERM 锁/rename 重试修复 | M（纯本地 Node，无 LLM） | 原子认领、CAS 冲突检测、append-only 成本账本通过本地并发验收；无租约/崩溃回收、未接真实 agent | [C06A-RESULTS.md](../research-blackboard/c06a/C06A-RESULTS.md)、[blackboard.mjs](../research-blackboard/c06a/blackboard.mjs) |
| C06b | 提示词协调 vs 外置介质同任务对比 | **v1/v2 CEILING；v3 无消息下界 n=3 REPLICATED-LOWERBOUND；v4 质量/成本 CEILING-DROP；0.5.0 黑板行 SUPPORTED-ROW**：48 任务 P/B 均 48/48；插件新增默认关闭 `tool-blackboard`（claim/notes/complete），7 黑板单测、35/35 合计、12 任务 E2E 12 completed/3 claimant；仍是本地共享文件原型，无质量/思考增益主张 | M/L（v4 P50.7s/B33.1s；插件 E2E 37.9s） | 质量完整对照已做但天花板；若追成本差须新预注册；黑板行只提供执行层协调 affordance，不外推团队效能 | [v1](C06B-SCREEN-RESULTS.md)、[v2](C06B-SCREEN2-RESULTS.md)、[v3](C06B-SCREEN3-RESULTS.md)、[复现](C06B-SCREEN3-REPLICATION-RESULTS.md)、[v4](C06B-V4-RESULTS.md)、[黑板行](C06B-BLACKBOARD-ROW-RESULTS.md) |
| C07b | 同执行臂 ±S3* 受控对照 | TODO | M/L | 独有可复现缺陷、接受决定变化、误报、成本 | 团队任务 |
| C08d | 观察者效应：反事实标签/真值任务/LLM judge | STOPPED（同材料）；TODO 新设计 | M | 盲序、真值、kappa；不再加同一材料评审人数 | 新任务/rubric |
| C09f | E/F/G 真实 trace 映射 | **DONE-INFO**：5/5 E/F/G=UNKNOWN（字段缺失） | M，本地脚本 | 5 条真实 trace 14 个字段里 E/F/G 9 个所需字段全缺；只认显式字段、不猜 | [C09F-RESULTS.md](../research-trace-checker/C09F-RESULTS.md) |
| C09g | E/F/G 外部元数据卡（schema+校验+fixtures） | **DONE**：13/13；缺项 UNKNOWN；真实卡未提供 | S，本地代码 | 数值齐全→PASS/VIOLATION；缺→UNKNOWN；只验内部一致 | [C09G-NOTE.md](../research-trace-checker/c09g/C09G-NOTE.md) |
| C05a | 先筛“单代理确实失败、输出短、预算内”的硬任务 | BLOCKED（ARC 太慢；旧 D3 天花板） | M/L | 先 P-only 基线失败并稳定，不许事后换题 | 合适任务 |
| C05b | VSM/Syntegrity vs 单代理同窗同预算对照 | BLOCKED | L | 先过 C05a；否则不跑 | C05a |
| C10a | 父承诺显式传给 fork/spawn；全树账本/成本归因 | BLOCKED（G3 外层边界未解） | L | 父承诺继承、子拒绝记录、全树无孤儿；否则只报 soft | G3 外部隔离环境 |
| C11a | 历史层随机抽样框：2023–26 LLM-agent 论文 ≥50 篇 | **DONE**：arXiv full frame 4553→分层样本 60（15/年），seed 20261225，重算一致，test 6/6 | S/M（5 页 API，无 LLM） | 冻结查询/日期窗/去重/种子；样本框边界已写清；C11b 才做编码与 κ | [C11A-RESULTS.md](../research-literature/c11a/C11A-RESULTS.md)、[sample.csv](../research-literature/c11a/sample.csv) |
| C11b | 全量参考文献双编码与 κ | **全60扫描 DATA-SWEEP；双编码/κ 未做**：60/60 摘要；1853 唯一引用 1806 解析（47 missing）；12 词 self-named 与 12 词 structural 在摘要/被引标题均 0 命中 → 该框零变异 | M（OpenAlex API，无 LLM） | 没有双人编码/κ；零命中不能写成“不存在”；若在此框编码 κ 将 UNDEFINED；需全文上下文/更宽 codebook/定向样本另立 | [全60扫描](../research-literature/c11b/C11B-SWEEP-RESULTS.md)、[数据扩展](../research-literature/c11b/C11B-EXPANSION-NOTE.md) |
| C12a | OGAS→REL 映射 + Mini-OGAS 预注册（臂/指标/Q 门） | **DONE-DESIGN** | S，文档，无 LLM | v0.1 已冻结：N=8/T=3/E=100、贪心 oracle、A/B/C+oracle、Q≤0.60 / ≥0.80 门 | [C12A-MAPPING-PREREG.md](../research-ogas/C12A-MAPPING-PREREG.md) |
| C12b | OGAS 存世与复现记录核查（工作复现/公开档案/官方记录） | **DONE-INFO**（快查未穷尽） | S，检索+文档 | 有档案/书籍（GARF/RGAE、CIA 解密、1975/1981 书、1973 ТЭО）；无工作复现、无公开源码 | [C12B-HERITAGE.md](../research-ogas/C12B-HERITAGE.md) |
| C12c | 确定性微缩经济模拟器 + oracle | **DONE** | S/M，纯本地代码 | test 12/12；worldHash 2c221f…；oracle 114（38×3）；贪心=brute-force | [RESULTS-C12C.md](../research-ogas/RESULTS-C12C.md) |
| C12d | Mini-OGAS 单代理基线筛查 | **DONE-CEILING**：means Q=1.00（3/3=114）→ 弃题 | S，3 个 ≤60s 调用 | 按预注册 ≥0.80 弃题；不加样本、不换种子 | [C12D-RESULTS.md](../research-ogas/C12D-RESULTS.md) |
| C12e | 层级架构 A/B/C 对照（提示词-only vs 固定 schema vs 自缚+algedonic） | BLOCKED（C12d 天花板 → 弃题） | M，约 9 个短会话 | shortfall/检出延迟/误报/上行量/token；A 不得天花板 | 新任务族重新筛查 |
| C12f | 全量上报 vs 异常上浮 | BLOCKED（同上） | M | 异常-only ≤20% 上行量达 full-report ≥90% 质量？否则无增益 | 新任务族重新筛查 |

## 现在的最短路径

1. **S 级已做**（用户 2026-12-25 指示：成本/速度从小到大）：C04b 载体、alarm 工具、C11a 抽样框、C03a 三轮信度（v0.3 移除 O_attr 计分后新 15 样本 7 指标 κ 全=1.00 → RELIABLE-ADEQUATE，仅校准集）。
2. **M 级已做**：C04a §5 最低样本的完整 C04b **15/15 FULL-C04b-PASS**（每类 3 真+2 诱饵，L≤1、ackLag=0、6 诱饵 0 误报）；C06a 黑板原型 5/5×3 通过。剩余：①C06b 需先筛“提示词协调确实失败/重复/漏项”的任务，再接黑板 A/B；②C07b 需团队任务；③C03b 需有区分力任务（C03a 信度已在校准集达标，但仍不因信度自动开跑）；④C04b 工程化（多会话树 usage 汇总、并发、重启去重、实时来源流）未做，另立预注册；⑤C11b 编码/κ 是 L 级。
3. **L/阻塞**：C01c / C01d / C05 / C10 等缺第二模型、受限环境或困难任务，不先开；C12 v0 已弃题。
4. **C09** 线：C09e DONE（B→UNKNOWN）；C09f DONE-INFO（真实 trace 缺字段）；C09g DONE（外部卡 13/13，真实卡未提供）。C09d DONE-PARTIAL。
5. **C02** 线：C02a v0.2 DONE-DESIGN；C02b DONE-PILOT（构造内机制演示，非确认性）；不再加同题样本。

## 写作/解释边界

- “没有验证”不等于“有可能就真”；“历史上出现过相似结构”不等于“因果或独立重造”。
- pilot 只标 pilot；单次 Q 差异、单次团队更强/更贵、单次 null 都不能当普遍定律。
- 本表是候选/工程计划，不改写 REL 的 H1–H4 结论；REL 仍因 G3 外层不可写边界阻塞而暂挂确认性 R4。
