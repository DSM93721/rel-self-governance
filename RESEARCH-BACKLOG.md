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
| C03a | GRT 登记卡 S/D/G/R/M/O + 盲评 rubric | **DONE-DESIGN**（信度未验） | S，文档+评分表 | 7 槽逐项 1/0/UNKNOWN 门槛＋无效项 UNKNOWN 不折算 0；1 份非盲试评 7/7；κ 未验 | [C03A-GRT-CARD-RUBRIC.md](C03A-GRT-CARD-RUBRIC.md) |
| C09d | 给 D 建外部 eval-plan（风险尺度、权重、总预算、各尺度支出） | **DONE-PARTIAL**：schema+checker+fixtures（15/15）；C04B 计划已冻结、spend 空→UNKNOWN | S/M，确定性脚本 | 只用外部记录，不从 trace 猜字段；零支出→VIOLATION；缺失→UNKNOWN；真实支出上的 PASS 未验 | [C09D-RESULTS.md](../research-trace-checker/c09d/C09D-RESULTS.md) |
| C09e | B 的“概率≥比特”量纲/尺度问题 | **DONE**：量纲不成立 → B 改 UNKNOWN | S/M，理论+数值 | P∈[0,1] vs bits：clean rhs=−1 自动 PASS、violations rhs=2 强制 VIOLATION；B 已改 UNKNOWN（保留 detail）；test 21/21 | [C09E-NOTE.md](../research-trace-checker/c09e/C09E-NOTE.md) |
| C01c | 真实质量/错误相关的小型有真值任务 | TODO | M/L | 不用 ARC/自造天花板题；至少 20–30 题或真实交付物；测 Q、错误相关、唯有效贡献、成本 | 任务设计 |
| C01d | 跨模型/不同 evidence/tool 的异质臂 | BLOCKED（本机只有 deepseek-official/deepseek-flash） | M/L | 能接第二 provider 后做同题同预算对照 | 第二模型 |
| C02a | 定义 V_D（扰动）与 V_R（检查/动作）的可测类别格 | **DONE-DESIGN** | M，纯设计（不跑 agent） | 四层 Λ0–Λ3、决策等价、同层比较、成本/误杀表、variety card schema；C02b 未跑 | [C02A-VARIETY-LATTICE.md](C02A-VARIETY-LATTICE.md) |
| C02b | V_R<V_D 合成因子实验 | TODO（C02a 已过；需任务/checker 库+prereg） | M/L | 预测残差下降失败；对照 V_R≥V_D | 任务/checker 库 |
| C03b | GRT 登记卡 vs 等长控制提示设计 A/B | BLOCKED（先筛有区分力任务） | M | 按 C03a rubric 盲评 + 控制字数；H2/H3 天花板已示无头寸 | C03a + 有区分力任务 |
| C04b | 注入硬触发/噪声，测到达延迟/漏报/误报 | READY（先确认运行中载体） | M/L | 按 C04a §5：真触发 L≤1 且回执；诱饵 0 误报；漏 1 条即通道无效 | C04a + 事件注入 + `alarm_emit` 载体 |
| C06a | 最小黑板/认领介质原型（并发写保护） | TODO | M | 任务认领原子性、更新冲突检测、成本记录 | 原型 |
| C06b | 提示词协调 vs 外置介质同任务对比 | TODO | M/L | 重复工作、漏项、冲突、墙钟、全树 token | C06a + 任务 |
| C07b | 同执行臂 ±S3* 受控对照 | TODO | M/L | 独有可复现缺陷、接受决定变化、误报、成本 | 团队任务 |
| C08d | 观察者效应：反事实标签/真值任务/LLM judge | STOPPED（同材料）；TODO 新设计 | M | 盲序、真值、kappa；不再加同一材料评审人数 | 新任务/rubric |
| C09f | E/F/G 真实 trace 映射 | **DONE-INFO**：5/5 E/F/G=UNKNOWN（字段缺失） | M，本地脚本 | 5 条真实 trace 14 个字段里 E/F/G 9 个所需字段全缺；只认显式字段、不猜 | [C09F-RESULTS.md](../research-trace-checker/C09F-RESULTS.md) |
| C09g | E/F/G 外部元数据卡（schema+校验+fixtures） | **DONE**：13/13；缺项 UNKNOWN；真实卡未提供 | S，本地代码 | 数值齐全→PASS/VIOLATION；缺→UNKNOWN；只验内部一致 | [C09G-NOTE.md](../research-trace-checker/c09g/C09G-NOTE.md) |
| C05a | 先筛“单代理确实失败、输出短、预算内”的硬任务 | BLOCKED（ARC 太慢；旧 D3 天花板） | M/L | 先 P-only 基线失败并稳定，不许事后换题 | 合适任务 |
| C05b | VSM/Syntegrity vs 单代理同窗同预算对照 | BLOCKED | L | 先过 C05a；否则不跑 | C05a |
| C10a | 父承诺显式传给 fork/spawn；全树账本/成本归因 | BLOCKED（G3 外层边界未解） | L | 父承诺继承、子拒绝记录、全树无孤儿；否则只报 soft | G3 外部隔离环境 |
| C11a | 历史层随机抽样框：2023–26 LLM-agent 论文 ≥50 篇 | TODO（独立文献线） | S/M | 冻结抽样框与随机种子；固定编码规则 | 无 |
| C11b | 全量参考文献双编码与 κ | TODO | L | 编码“自称学科祖先 vs 结构祖先”，报告 κ | C11a |
| C12a | OGAS→REL 映射 + Mini-OGAS 预注册（臂/指标/Q 门） | **DONE-DESIGN** | S，文档，无 LLM | v0.1 已冻结：N=8/T=3/E=100、贪心 oracle、A/B/C+oracle、Q≤0.60 / ≥0.80 门 | [C12A-MAPPING-PREREG.md](../research-ogas/C12A-MAPPING-PREREG.md) |
| C12b | OGAS 存世与复现记录核查（工作复现/公开档案/官方记录） | **DONE-INFO**（快查未穷尽） | S，检索+文档 | 有档案/书籍（GARF/RGAE、CIA 解密、1975/1981 书、1973 ТЭО）；无工作复现、无公开源码 | [C12B-HERITAGE.md](../research-ogas/C12B-HERITAGE.md) |
| C12c | 确定性微缩经济模拟器 + oracle | **DONE** | S/M，纯本地代码 | test 12/12；worldHash 2c221f…；oracle 114（38×3）；贪心=brute-force | [RESULTS-C12C.md](../research-ogas/RESULTS-C12C.md) |
| C12d | Mini-OGAS 单代理基线筛查 | **DONE-CEILING**：means Q=1.00（3/3=114）→ 弃题 | S，3 个 ≤60s 调用 | 按预注册 ≥0.80 弃题；不加样本、不换种子 | [C12D-RESULTS.md](../research-ogas/C12D-RESULTS.md) |
| C12e | 层级架构 A/B/C 对照（提示词-only vs 固定 schema vs 自缚+algedonic） | BLOCKED（C12d 天花板 → 弃题） | M，约 9 个短会话 | shortfall/检出延迟/误报/上行量/token；A 不得天花板 | 新任务族重新筛查 |
| C12f | 全量上报 vs 异常上浮 | BLOCKED（同上） | M | 异常-only ≤20% 上行量达 full-report ≥90% 质量？否则无增益 | 新任务族重新筛查 |

## 现在的最短路径

1. **C04a**（S，无新模型调用）——DONE-DESIGN：algedonic 契约已冻结，见 [C04A-ALGEDONIC-CONTRACT.md](C04A-ALGEDONIC-CONTRACT.md)；C04b 待确认运行中载体。
2. **C03a / C09d**（S）——C03a DONE-DESIGN（rubric 信度未验）；C09d DONE-PARTIAL（checker 15/15，C04B 计划 spend 空→UNKNOWN）。**下一步：C04b（先确认运行中载体）或 C03b 筛有区分力任务**。
3. **C09e / C02a / C09f / C09g**（S/M）——C09e DONE（B→UNKNOWN）；C02a DONE-DESIGN（variety 类别格）；C09f DONE-INFO（E/F/G 无字段）；C09g DONE（外部元数据卡 13/13）。下一步：C02b 需任务/checker 库 + prereg。
4. **C01c / C03b / C06a / C07b**（M）——需要小型真值任务或原型；C05、C10、跨模型仍阻塞。
5. **C12**（新线）——C12a/b/c/d 已 DONE：v0 单代理 Q=1.00 → 按预注册**弃题**，C12e/f 不跑。若续 C12 须新任务族（缺报/矛盾/动态）重新预注册；否则回到 C09e/C02a 等 S/M。

## 写作/解释边界

- “没有验证”不等于“有可能就真”；“历史上出现过相似结构”不等于“因果或独立重造”。
- pilot 只标 pilot；单次 Q 差异、单次团队更强/更贵、单次 null 都不能当普遍定律。
- 本表是候选/工程计划，不改写 REL 的 H1–H4 结论；REL 仍因 G3 外层不可写边界阻塞而暂挂确认性 R4。
