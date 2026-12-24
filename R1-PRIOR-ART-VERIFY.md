# R1-PRIOR-ART 独立来源复核

- **复核日期**：2026-12-25（Asia/Shanghai）。
- **复核者**：`verify-lit`（独立子代理；未采信原报告作者的“已读结论”作为证据）。
- **复核对象**：`research-self-governance/R1-PRIOR-ART.md` 及其来源复核包 `R1-PRIOR-ART-VERIFY-PACKET.md`；本文件只核原文与报告陈述是否相符，不改报告。
- **方法与限度**：用 web_search 发现、用 web_fetch 直接抓取下列 arXiv 摘要页及 HTML 原文，再对本文件引用的原文段落/表格做文本对账；没有重跑作者实验、审计其日志或代码，也未做系统查新。**所有性能数字仍是作者自报，不是本复核的独立复现。**
- **访问结果**：下列直接 arXiv URL 全部 HTTP 200 成功，无未核项；部分关键词搜索被搜索引擎返回无关结果，未将其作为证据，均改用摘要页/HTML 原文。引文均为 2026-12-25 抓取版本的节选。

## 逐条判定

| 条目 | 判定 | 一句话结论 |
|---|---|---|
| 1. ActPlane | **CORRECTED**（存在、时间、机制均 VERIFIED；仅统计分母和评价范围需收紧） | 真实论文；agent 声明 DSL→eBPF 内核强制→语义反馈→不可写高权威层属实；但 83%、74% 不是占“全部语句”的比例。 |
| 2. RuntimeTickets | **CORRECTED**（存在、时间、机制、数字均 VERIFIED；不可外推为运行时自更新或行动者自写） | 真实论文；但模型只在运行前提议一次并冻结，生成者是独立模型，不在执行中更新，也不是行动者自己。 |
| 3. Progent | **VERIFIED** | v3 为 2026-05-14 修订；LLM 生成/更新工具权限策略、SMT 判定收窄/扩张、独立防御模块，均与报告相符。 |
| 4. 2608.04066 | **VERIFIED** | 单作者 7 页预印本；确定性 Executive、外部承诺库、承诺消融使目标放弃 0→1、52 个 gated runs 零通关，均与报告相符。 |
| 5. AgentSpec | **VERIFIED** | ICSE 2026 已录用；用户/自动生成供审的 DSL 规则与运行时 enforcement 属实；不是行动者运行时自选规则。 |
| 6. Reflexion / Self-Refine / Huang / Kamoi | **VERIFIED（整体）**；Kamoi 的“真实框架/信息对称”属需校正的转述 | 旧作机制、抽查数字与 checklist 实质均核到；Kamoi 的 “realistic/fair” 指信息可获性与公平初始基线，不等于要求生产环境框架。 |
| 7. REL 新颖性结论 | **CORRECTED** | 核心机制组合已有直接先例，这半句成立；但“整个含偏差回写→自改承诺的自反闭环已有直接先例”过宽，应改为“未在这些近作中被直接检验的候选因果增量”。 |

## 1. ActPlane — arXiv:2606.25189v2

**判定：机制、标题、作者、时间 VERIFIED；报告一处统计口径 CORRECTED。**

- **存在与时间**：[摘要页](https://arxiv.org/abs/2606.25189v2) 显示 *ActPlane: Programmable OS-Level Policy Enforcement for Agent Harnesses*，Yusheng Zheng 等 9 人，2026-06-23 提交 v1、2026-06-30 修订 v2，cs.OS；无期刊/会议录用信息，属预印本。
- **机制核实**：[HTML 原文](https://arxiv.org/html/2606.25189v2) 摘要、§3.1–3.2 明确：agent 用 IFC DSL 声明策略，编译为 eBPF 内核检查；`block`/`kill` 拒绝违规并给语义反馈，`notify` 引导而不阻止；高权威策略由特权进程在 agent 启动前加载，“neither is writable by the agent”；agent 可在运行时加规则，但不能削弱继承约束，运行时自写规则只是“compliance assistance under a cooperative-but-fallible model”。这逐项支持报告第 24、64–66 行的机制描述，REL 不能把“agent 写规则→确定性强制→语义反馈→不可写外层”整体当首创。
- **统计口径须改**：§2.2 的精确结果是 2,116 条语句中 64% 是政策；1,361 条政策中 83% 是 system-observable；在 1,127 条 system-observable 政策中，26.4% 自包含、64.2% 需项目上下文、9.4% 需任务上下文。后两者相加为 **73.6%**（`math:eval` 输出 `73.6`），即“74%”的分母是 system-observable 政策，不是全部语句；83% 的分母是政策，也不是全部语句。报告第 64 行“83% 语句…74% 依赖…”沿用了引言压缩句，但与结果节分母不一致，应改正。
- **评价范围宜补全**：论文不只评合规和开销，还在 361 个个人助理安全任务上报告阻止 74% 的 baseline-unsafe 行为（把 agent 生成的安全策略在任务前作为高权威规则加载），并报告 1.9%–8.4% 开销（摘要、§5）。但这些仍是作者自报，且并未检验“行动者自选承诺/检查器 vs 强外部固定检查表”的任务效用因果增量。报告第 24 行“评价是合规/开销”过窄，建议补上安全基准；结论不因此改变。

## 2. RuntimeTickets — arXiv:2611.03772v1

**判定：标题、时间、机制与关键数字 VERIFIED；报告把其列入“运行时更新”先例需 CORRECTED。**

- **存在与时间**：[摘要页](https://arxiv.org/abs/2611.03772v1) 显示 *RuntimeTickets: Source-Grounded Security Obligations for Agent Skills*，Kuiyi Gao、Xue Liu、Bowei He，2026-11-02 提交 v1；Comments 明示 27 页、Submitted to ICLR 2027 (Under review)，cs.CR/cs.AI，属预印本/在审。
- **机制核实**：[HTML 原文](https://arxiv.org/html/2611.03772v1) 摘要、§3、§5.1 明确：语言模型在**任何运行之前**为每个任务和 Skill 提议一次 ticket，依据任务交付合同，逐条引用 `SKILL.md` 行号；host 仅在 ticket 收紧既有授权时批准，“tightens … but never loosens”；运行期 gate 是 model-free，逐次检查外发的 recipient/object/amount；确定性 decoder 给出 Supported/Violated/Unknown；“Only the proposal uses a model”。实验生成器是 Claude 模型、且“from a family other than the drivers’”，不是被约束的 driver/行动者；“Each frozen ticket is reused unchanged by every run and every panel”。
- **报告第 69–71 行基本准确**：领域为第三方 Skill 的安全外发；三框架、mock 环境；同 gate/account 的 per-task ticket 对照静态 allow-list；数据属作者自报。**但第 100 行把 RuntimeTickets 与“LLM 在运行中生成/更新…策略”并列不成立**：它没有运行中再生成、更新或修订，agent 也不参与撰写；任务合同已固定三项义务，模型主要做选择与来源落款。它不能作为“运行时自更新/行动者自写”的直接先例。
- **数字与限度**：§5.2–5.4 报告 overlook 0.0%、overkill 0.0%，静态 allow-list 为 15.8%/5.7%，均由作者自己的面板给出；§D.4 还报告 RuntimeTickets overkill 的 95% Wilson 区间为 0.0%–9.2%。这些是自报估计，不是独立复现的“绝对零错误”。不过，“同一冻结 gate 下 per-task ticket 对静态 allow-list”的准对照确实存在，足以否定 REL 对“任务特异 vs 固定”这一层的笼统新颖性主张。

## 3. Progent — arXiv:2504.11703v3

**判定：VERIFIED。**

- **存在与时间**：[摘要页](https://arxiv.org/abs/2504.11703v3) 显示 *Progent: Securing AI Agents with Privilege Control*，Tianneng Shi 等 7 人；v1 2025-04-16、v2 2025-08-30、**v3 2026-05-14**，cs.CR；无录用/期刊标注，属预印本。报告第 23 行“v3，2026-05”正确。
- **机制核实**：[HTML 原文](https://arxiv.org/html/2504.11703v3) 摘要、§1–2、§4.3、§5 明确：LLM 从用户任务生成符号化工具权限策略，并在执行中随新信息更新；每次工具调用由确定性过程检查；SMT 判定更新是 narrowing（自动生效）还是 expansion（需显式批准），给出“未经批准只能收窄”的单调约束；可配置审批器（包括 Auto-Approve 最坏情况）；Progent 作为 agent 与工具之间的独立模块插入，目标是防间接提示注入/最小权限，不是行动者的任务承诺或目标/预算/质量承诺。报告第 23、59–61 行准确。
- **数字**：§1/§8 报告 AgentDojo ASR 39.9%→1.0%、ASB 70.3%→3.9%，并称效用维持；均作者自报，非独立验证。其“扩张需批准”是机制默认设计，具体审批策略可配置；报告“未经批准只能收窄”的表述已抓住正确不变量。

## 4. The LLM Proposes, the Executive Disposes — arXiv:2608.04066v1

**判定：VERIFIED（机制/时间/数字均与原文相符；仍属作者自报）。**

- **存在与时间**：[摘要页](https://arxiv.org/abs/2608.04066v1) 显示完整标题 *The LLM Proposes, the Executive Disposes: A Self-Verifying Agent Instrument that Dissociates Commitment Drift from Binding Drift in Long-Horizon Agents*，唯一作者 Mohsen Arjmandi，2026-08-04 提交 v1，cs.AI，Comments 仅“7 pages”；预印本、单作者、7 页均属实。
- **机制核实**：[HTML 全文](https://arxiv.org/html/2608.04066v1) 摘要、§2–5 明确：确定性 Executive 拥有全部 belief/状态转换，LLM 只提交封闭词表 typed proposals；主张仅在行动前预注册预测由代码与观测对账后接纳；承诺机制是代码执行的外部承诺库（“a compiled plan the Actuator consults independent of model attention”），不是行动者自选的承诺检查表。
- **结果与限度**：摘要、§4.1、§5 报告消融承诺机制使 goal-abandonment 0.00→1.00、binding error 0.00 持平；共有“zero level completions across 52 gated runs on ARC-AGI-3”，任务效用为零且预注册为结构性 defeater。§4.1 明确 A0 的 abandonment 仅在 3 个 seed 的 2 个上有定义，第三个 undefined；消融主要在一个游戏、每格 3 seeds；§7 承认单游戏/运行间方差等限制。报告第 27、79–81 行对这些的表述准确，也正确说明其为架构固定组件而非 S/F 处理。
- **证据级别**：这是作者自行构建 instrument 后的自报机制结果；没有第三方复现或独立审计。报告没有把它写成已独立验证。

## 5. AgentSpec — arXiv:2503.18666v3

**判定：VERIFIED。**

- **存在与同行评议**：[摘要页](https://arxiv.org/abs/2503.18666) 显示 *AgentSpec: Customizable Runtime Enforcement for Safe and Reliable LLM Agents*，Haoyu Wang、Christopher M. Poskitt、Jun Sun；v1 2025-03-24、v3 2025-07-31；Comments “Accepted by … ICSE 2026”，Journal reference 为 Proc. ICSE'26, 2938–2950，DOI 10.1145/3744916.3764546。报告第 22 行“ICSE 2026、同行评议”正确。
- **机制核实**：[HTML 原文](https://arxiv.org/html/2503.18666v3) §1、§3、§5 明确：用户用 DSL 定义 trigger/check/enforce 规则；规则“可手工定义，或自动生成供用户审阅批准”；enforcement 含 `user_inspection`、`llm_self_examine`、`invoke_action`、`stop`；框架在动作执行前拦截并按规则干预。LLM 生成规则是单独 RQ，针对既定风险场景/少量示例产生规则再评估，不是在执行过程中由行动者自选、绑定和修订；“离线生成”是复核者的概括而非原文用词，但实质成立。报告第 22、54–56 行正确。
- **证据**：摘要/§5 报告具身 agent 规则 precision 95.56%、recall 70.96% 等，均作者自报；同行评议不改变该数字需独立复现的属性。

## 6. Reflexion / Self-Refine / Huang / Kamoi

- **Reflexion — VERIFIED。** [NeurIPS 2023 摘要页](https://proceedings.neurips.cc/paper_files/paper/2023/hash/1b44b878bb782e6954cd888628510e90-Abstract-Conference.html) 与 [arXiv:2303.11366v4](https://arxiv.org/abs/2303.11366) 摘要确认：通过语言反馈而非更新权重强化 agent；反思文本进入 episodic memory，改善“subsequent trials”；反馈可为外部或内部模拟；报告 HumanEval pass@1 91% 对 GPT-4 80%。适合“prompt＋记忆、跨 trial、无运行时 gate”的定位；报告抽查数字相符。
- **Self-Refine — VERIFIED（主结果）；轮数口径有注记。** [NeurIPS 2023 摘要页](https://proceedings.neurips.cc/paper_files/paper/2023/hash/91edff07232fb1b55a505a9e9f6c0ff3-Abstract-Conference.html) 与 [arXiv:2303.17651v2](https://arxiv.org/abs/2303.17651) 摘要及 §3.1、§3.3、Table 1 确认：同一 LLM 作为 generator/feedback/refiner，仅用 prompt，将先前反馈与输出追加到 prompt，无需训练；主实验最多 4 轮；7 任务平均约 20% 绝对提升；GSM8K GPT-4 92.9→93.1、GPT-3.5 64.1→64.1。注：附录代码可读性扩展实验用 N=5 轮，故“最多 4 轮”只适用于主设置，不应写成全论文绝对上限；不影响其“只改提示/上下文、无运行时 gate”的定位。
- **Huang et al. — VERIFIED。** [arXiv:2310.01798v2](https://arxiv.org/abs/2310.01798)（ICLR 2024）摘要与 Table 3 确认：intrinsic self-correction 在不使用外部反馈时，GSM8K 上 GPT-3.5 75.9（1 次）→75.1（3 次）→74.7（5 次）、GPT-4 95.5→91.5→89.0；正文报告常把正确答案改错且无外部反馈时性能下降。报告第 20、44 行关键数字均对。
- **Kamoi et al. — CORRECTED（仅转述措辞；实质 VERIFIED）。** [arXiv:2406.01297v3](https://arxiv.org/abs/2406.01297)（TACL 2024, 12:1417–1440）§1、§3.2、§8/Table 7 确认：综述主要覆盖至 2024-05；checklist 要求清楚定义 RQ、不用 oracle、为初始回答提供足够强 prompt、外部工具/知识也尽可能用于改进初始回答、与强基线在可比算力成本下比较等。但原文的 “realistic” 是指“所用信息在真实应用中可访问”，“fair” 指用最佳初始回答且不让纠正阶段独占额外信息/算力；它不是要求“在真实生产框架里验证”，也不以“信息对称”为原文术语。报告第 21、49、51 行按此校正后，对 REL 实验设计（强基线、信息对齐、成本匹配）的推论成立。

## 7. REL 新颖性结论应怎样收窄

**判定：CORRECTED。** 支持的部分与需收回的部分应分开写：

1. **已足以否定的宽主张**：不能宣称首次让 LLM/agent 写或生成可检查约束/策略并由确定性运行时强制；不能宣称首次做“任务特异模型生成策略 vs 静态固定 allow-list”（RuntimeTickets 已有同 gate 的准对照）；不能宣称首次做运行中提议策略更新＋只准收窄（Progent）；不能宣称首次用外部承诺库/确定性执行器测目标漂移（2608.04066）；也不能把“不可写外层/外层权限包络”当概念创新（ActPlane 已区分高权威不可写规则与自写合规规则）。
2. **应收回的过度概括**：报告第 12 行“agent 自己写出可检查规则/承诺→确定性强制→偏差反馈”的整条组合已有直接先例，须限定为**前面三段**已有直接先例。所核原文没有一篇证明 REL 所需的完整闭环：**偏差反馈后，行动者识别并修订自己的任务承诺/控制参数，进而在后续行动中改善任务成功或恢复**。ActPlane 提供语义反馈并允许运行时加规则，但未以“偏差→自改承诺质量”为主结果；RuntimeTickets 冻结于运行前且作者不是行动者；Progent 是独立权限防御 updater，不是行动者的任务/质量承诺；2608.04066 的承诺库是固定架构组件且无自适应修订；AgentSpec 规则由用户定义或运行前生成供审。
3. **可保留的最窄主张**：“在本次已读文献内，**行动者自己选择并绑定哪些任务/质量检查器**，相对**同样强、同样可执行、外部固定的检查表**，在等模型/算力/检查器库下是否带来可重复的任务成功、违规、恢复与成本增量，尚未被这些近作直接检验。”这是待检验的因果问题，不是已确认的新颖性；“尚未见”只限本次检索，不说“世界上无人做过”。
4. **必须随主张携带的限制**：核心 2026–2027 在审工作（ActPlane、RuntimeTickets、Progent v3、2608.04066）都不是已独立复现的既成事实；其优势是作者自报、任务面有限（例如 RuntimeTickets 为 mock 外发、2608.04066 单游戏机制且任务效用为零）。REL 若做 S vs F，须让 F 足够强、同检查器库同预算，并同时测任务成功/尝试率/目标降级/承诺覆盖率，否则“自选”可能只是弱承诺刷零违规。报告已提示这些，方向正确，只需在总判断和第 100 行去掉“RuntimeTickets 属运行时更新”的误挂靠。

## 关于“预印本自报是否被当成已独立验证”

- 报告第 6、11 行已明确标“未独立复核”、2026 年近作数字“均为作者自报，不能当作已独立验证的事实”，并在多数条目用“报告/称”。**未发现它把预印本实验数字宣称为第三方已复现；这一点通过。**
- 但第 29 行以后的小标题“证明了什么”用于预印本（尤其 2504.11703v3、2606.25189v2、2611.03772v1、2608.04066v1）容易被读成“已确证”。建议统一改成“**作者报告/声称了什么**”，并在正文每个自报数字后保留“作者自报、未独立复现”的限定。本文的“VERIFIED”也只表示原页面确有该机制/数字，不表示该机制在外部有效或数字可复现。

## 整体 verdict

**PASS-WITH-CORRECTIONS**

- 五篇重点新作（ActPlane、RuntimeTickets、Progent v3、2608.04066、AgentSpec）全部真实存在；标题、作者、版本时间、核心机制与报告所引关键数字基本相符，未发现编造论文或错配机制，也无 URL 未核。
- 须改三处定位性口径：ActPlane 的 83%/74% 分母；RuntimeTickets 的“运行前一次提议、独立生成器、冻结 ticket”性质（不是运行时更新、不是行动者自写）；REL 的“整个自反闭环已有直接先例”应限定为“声明/生成约束→确定性强制→语义反馈/审计与不可写外层”已有先例。
- RuntimeTickets 的同 gate per-task ticket 对静态 allow-list 确为任务特异性提供了准对照，因此 REL 的新颖性只剩“行动者自选任务/质量承诺/检查器相对强固定外部检查表”的因果增量候选；该问题未见直接检验，但不能据此宣称新颖或“唯一剩下”。
- 2026 年重点证据仍全为预印本/在审的作者自报（2608.04066 任务效用为零、RuntimeTickets 为 mock、ActPlane 的合规与安全结果为自报），报告已披露但应把小标题“证明了什么”降格为“作者报告了什么”；本次复核只核来源文本，不等于独立复现实验结果。
