# R1 前作边界与新颖性核查：自反执行闭环（REL）

> **修订说明（2026-12-25）**：本报告先由 r1-lit 独立撰写，随后经 fresh 子代理按原 arXiv 页面复核；复核结论为 PASS-WITH-CORRECTIONS，详见 [R1-PRIOR-ART-VERIFY.md](R1-PRIOR-ART-VERIFY.md)。本文件已修正 ActPlane 的统计分母、RuntimeTickets 的性质与整体新颖性口径。下文中“证明了什么/没证明什么”对预印本应读作“作者报告了什么/未报告或未独立验证什么”，所有性能数字均为作者自报，非本复核复现。

- **核查日期**：2026-12-25（Asia/Shanghai）。
- **对象**：[DIRECTION.md](DIRECTION.md) 的 REL 研究纲领 v0.1（R1 可行性与前作边界）。
- **方法**：用 web_search 发现原始论文/官方项目页，再用 web_fetch 读取 arXiv 摘要页与 HTML 原文；对本报告“核心 10 篇”至少读摘要＋主要章节（方法/结果），并在下文逐篇注明读取深度。检索结果只作线索，不作为证据。
- **独立复核**：**未独立复核**（单代理来源核查；数字来自所读原文页面，未由第二代理重读原源/复算；不标“已验证”）。
- **来源边界**：
  - **直接读原文（摘要页＋HTML 主要章节，非逐字全文）**：Reflexion（2303.11366v4）、Self-Refine（2303.17651v2）、Large Language Models Cannot Self-Correct Reasoning Yet（2310.01798v2）、When Can LLMs Actually Correct Their Own Mistakes?（2406.01297v3）、AgentSpec（2503.18666v3）、Progent（2504.11703v3）、ActPlane（2606.25189v2）、RuntimeTickets（2611.03772v1）、Gödel Agent（2410.04444v4）、The LLM Proposes, the Executive Disposes（2608.04066v1，全文）。
  - **仅读摘要/元数据页，未读方法全文**：Just Ask for Calibration（2305.14975）、GuardAgent（2406.09187）、Who Holds the Pen?（2609.29921）、When the Agent Edits Its Own Limits（2610.06274）、Proof-Carrying Contracts（2610.28484）、GovSim-SelfGovern（2609.22600）、Constitutional AI（2212.08073）、Grammar-Constrained Decoding（2305.13971）、Metacognitive Prompting（2308.05342）、Risk-Aware Decision-Making…（2612.05236）、From Software Factory to Solution Factory（2611.38501）。
  - **未读原文、未用于任何具体主张**：检索中出现的其他 2026 预印本、项目稿和网络文章。
  - 2026 年多篇最接近的工作是 arXiv 预印本（部分标明 under review），尚未见正式发表信息；其数字均为作者自报，不能当作已独立验证的事实。本报告不是系统综述，未做专业查新；“未见先例”只表示在本次已读范围内未见。
- **一句话判断**：到 2026-12，**“agent 声明/生成可检查的规则或承诺 → 运行时确定性强制 → 语义反馈/审计/不可写外层”这些前段已有直接先例**（尤其 ActPlane、RuntimeTickets、Progent v3、2608.04066）。但本次所核原文没有直接检验完整闭环的末段：**偏差反馈后行动者自己识别并修订自己的任务承诺或控制参数，进而在后续行动中改善任务成功或恢复**。REL 不能把前段机制本身当作新颖性；可能剩下的只是更窄的因果问题：**让行动者自己选择并承担哪些任务/质量承诺与检查器，相比同样强、可执行、外部固定的检查表，是否在长程任务成功、违规、恢复与成本上带来可重复的增量**。这是待检验假设，不是已确认贡献，也不能据此宣称“世界上唯一”。

## 一张表：本报告核心 10 篇

| # | 工作/出处 | 机制（prompt / memory / tool / gate / weight） | 证据级别（与本报告读取深度） | 与 REL 的关系 |
|---|---|---|---|---|
| 1 | Reflexion（NeurIPS 2023；arXiv:2303.11366v4） | prompt＋episodic memory；跨 trial 语言反馈；不更新权重；无运行时 gate | 同行评议；原文摘要＋§1–4.1；多任务实验，部分评测用 oracle/外部反馈 | L0：证明语言反馈能改进下一 trial；不证明运行中自我约束。REL 的增量在动作前/中的 gate 与偏差回写，不在“再反思” |
| 2 | Self-Refine（NeurIPS 2023；arXiv:2303.17651v2） | prompt-only；同一 LLM 生成→自反馈→改写；历史留在上下文；最多 4 轮；无 gate/工具/权重更新 | 同行评议；原文摘要＋§1–3.3 与主表；7 任务 | L0：偏好类任务提升大，数学推理几乎不升（GPT-4 92.9→93.1；GPT-3.5 64.1→64.1）；不能证明“自我纠正”可靠 |
| 3 | Large Language Models Cannot Self-Correct Reasoning Yet（ICLR 2024；arXiv:2310.01798v2） | prompt-only 的 intrinsic self-correction；无外部反馈 | 同行评议；原文摘要＋§1、§3 表 2–4 | B 的核心反证：无外部反馈时自纠常降；GPT-3.5/4 的 3、5 次调用 vs 1 次基线，提示算力混淆 |
| 4 | When Can LLMs Actually Correct Their Own Mistakes?（TACL 2024；arXiv:2406.01297v3） | 综述：intrinsic vs external feedback；RQ 分类＋实验 checklist | 同行评议；原文摘要＋§1–2、表 1–2；文献截止 2024-05 | 方法学：信息对称、强基线、真实框架、成本；REL 的四臂设计必须过这张 checklist；不覆盖 2026 agent runtime 工作 |
| 5 | AgentSpec（ICSE 2026；arXiv:2503.18666v3） | tool/gate：用户定义 DSL 规则（trigger/check/enforce）；LLM 可离线生成规则供审；enforce 含 `user_inspection`、`llm_self_examine`、`invoke_action`、`stop` | 同行评议；原文摘要＋§1、§3；多域实验；LLM 生成规则有 P/R | L1＋“强制自检”的先例；规则作者是用户/离线生成并被冻结，不是行动者运行时自选与修订；REL 的 S vs F 仍不同 |
| 6 | Progent: Securing AI Agents with Privilege Control（arXiv:2504.11703v3，2026-05） | tool/gate：LLM 生成初始工具权限策略并在运行中更新；SMT 判定“收窄”自动生效、“扩张”需显式批准；每次工具调用确定性检查 | 预印本；原文摘要＋§1–2；AgentDojo/ASB；报告 ASR 39.9→1.0、70.3→3.9 且效用维持 | 直接先例：**LLM 运行中提议约束更新＋单调收窄**；但更新器是独立防御层，目标是安全/最小权限，不是行动者自己的任务承诺；REL 不能宣称该机制新颖 |
| 7 | ActPlane: Programmable OS-Level Policy Enforcement for Agent Harnesses（arXiv:2606.25189v2，2026-06） | tool/OS gate＋反馈：agent 以 DSL 声明策略→编译为 eBPF 内核强制（含时序/数据流）；block/kill/notify 并给语义反馈；高权威规则预加载且 agent 不可写 | 预印本；原文摘要＋§1–3.2；64 项目实证＋多个基准；报告 1.9%–8.4% 开销 | **最接近的核心先例**：agent-authored policy＋运行时确定性强制＋语义反馈＋不可写外层全部具备；作者报告了安全/合规结果，但未检验“自选承诺 vs 固定检查表”的任务效用。REL 的前段机制组合不能宣称新颖 |
| 8 | RuntimeTickets: Source-Grounded Security Obligations for Agent Skills（arXiv:2611.03772v1，2026-11；ICLR 2027 under review） | tool/gate＋审计：独立模型在运行前从任务交付合同一次性提出带原文出处的安全义务并冻结→ticket 只能收紧 host 授权→无 LLM 的 gate 逐次检查外发；确定性 decoder 对每项义务给结论 | 预印本/在审；原文摘要＋§3–6；mock 环境、三框架；报告 overlook/overkill 0.0% vs 静态 allow-list 15.8%/5.7% | 直接先例：**模型生成可检查义务＋确定性强制＋比静态 allow-list 更强**；且用“同一 gate 的 per-task ticket vs 静态 allow-list”做了准对照。但它在运行前一次提议并冻结，提出者不是行动者自己；不能作为“运行时更新/行动者自写”的先例。REL 不能再把“任务特异 vs 固定”当作全新 |
| 9 | Gödel Agent（ACL 2025 main；arXiv:2410.04444v4） | self-modification：monkey patching 运行时改自己的代码/行动集；不改权重；self_inspect/interact/self_update | 同行评议；原文摘要＋§1–4；数学/推理/agent 任务 | D：证明可运行时改“未来可行域”；没有约束、gate 或合规测量，self-awareness 仅指读代码。REL 是窄范围、可审计、外层不可写的自缚，不是任意自我改写 |
| 10 | The LLM Proposes, the Executive Disposes（arXiv:2608.04066v1，2026-08） | tool/gate＋外部承诺账：确定性 Executive 拥有 belief；模型 organs 只提交 typed proposals；主张仅在“行动前预注册的预测＝代码对账的观测”时被接纳；承诺账为代码执行的编译计划 | 预印本、单作者 7 页；已读全文；ARC-AGI-3、52 个 gated runs；任务效用为零 | **直接先例**：外部承诺账＋确定性执行＋消融（移除承诺账→目标放弃 0.00→1.00）；但承诺账是架构固定组件，不是“自选 vs 固定”的对照；任务成功 0。REL 不能宣称该机制或“外部承诺账防漂移”新颖 |

## 逐篇：证明了什么、没证明什么、REL 如何不同

> 以下“REL 如何不同”是对**候选差异**的描述，不是新颖性结论；最终能否成立取决于 R2/R4 的对照结果。

### 1. Reflexion（Shinn et al., 2023）
- **证明了什么**：Actor–Evaluator–Self-Reflection 三件套把语言反馈写入 episodic memory，在后续 trial 中作为上下文改进决策；不更新权重；在 AlfWorld、HotpotQA、HumanEval 等报告提升（摘要称 HumanEval pass@1 91%，对比 GPT-4 80%）。
- **没证明什么**：它不改变单次 trial 内的动作可行性，没有运行时 gate，也不提供成功保证；反馈可以是外部反馈、oracle 标签、手写启发式或 LLM 自评/自写测试。Huang et al. 与 Kamoi et al. 都把其 HotpotQA 设置归为依赖 oracle/外部信息。
- **REL 如何不同**：REL 关心的是动作前/中的强制约束与偏差回写；Reflexion 式的跨 trial 提示记忆属于 L0，是 REL 的对照/背景，不是 S 臂。

### 2. Self-Refine（Madaan et al., 2023）
- **证明了什么**：同一个 LLM 可以生成初稿、给自己的输出写反馈、再据此改写，多轮迭代；在 7 个任务上平均约 20% 绝对提升，偏好类（对话、情感反转等）提升最大；无需额外训练。
- **没证明什么**：不是所有任务都提升；数学推理几乎持平（GPT-4 92.9→93.1，GPT-3.5 64.1→64.1）；每轮反馈与改写都增加模型调用；没有外部验证、工具执行或运行时强制，不能证明“内在自我纠错”可靠。
- **REL 如何不同**：REL 不以多轮自评提高答案质量为路线；S 臂查的是行动者自选并绑定的确定性检查器＋运行时 gate。Self-Refine 式多轮反思应作为 R 臂/额外算力对照。

### 3. Large Language Models Cannot Self-Correct Reasoning Yet（Huang et al., ICLR 2024）
- **证明了什么**：在无外部反馈的 intrinsic 设定下，GPT-3.5/GPT-4 等模型在 GSM8K、CommonSenseQA、HotpotQA 上自我纠正常导致准确率下降；例如 GPT-4 GSM8K 95.5→91.5→89.0（1→3→5 次调用），GPT-3.5 为 75.9→75.1→74.7。模型更常把正确答案改错，而非把错改对；先前一些提升来自 oracle 标签、初始提示较弱或不等算力比较。
- **没证明什么**：没有否定“有可靠外部反馈或执行层强制”的路线，也没有测试运行时 gate；模型与基准较旧（2023 年模型）。
- **REL 如何不同**：REL 不靠“再问模型一遍”产生可靠性，而靠可执行检查拦截；但 Huang 的结果强制要求 REL 做**等算力/等调用**比较，否则 S 臂的收益可能只是更多推理。

### 4. When Can LLMs Actually Correct Their Own Mistakes?（Kamoi et al., TACL 2024）
- **证明了什么**：系统梳理 self-correction：以往研究常未定义 RQ、框架不实际、评估不公平；其结论是（1）一般任务上无证据表明 prompting 的 LLM 反馈能自我纠错（除特别适合的任务），（2）有可靠外部反馈时有效，（3）大规模微调可使能。给出 RQ 分类与实验 checklist（信息对称性、最佳初始回答、真实框架、与初始回答/强基线比较）。
- **没证明什么**：这是截至 2024-05 的文献综述，不评估运行时 gate、agent commitments 或 2025–2026 的执行层工作；也不直接测试 REL。
- **REL 如何不同**：REL 不把“自纠准确率”当主结果，而测约束保持/任务结果；设计上必须采用其 checklist，特别是与强基线比较、信息对称与成本匹配。

### 5. AgentSpec（Wang et al., ICSE 2026）
- **证明了什么**：提出运行时强制 DSL：规则包含触发事件、谓词与 enforcement；用户可定义安全规则，也可用 LLM 离线生成规则供用户审阅；enforcement 支持 `user_inspection`、`llm_self_examine`、`invoke_action`、`stop`；在代码执行、具身 agent、自动驾驶上报告高拦截率，开销为毫秒级。
- **没证明什么**：规则由用户定义或离线生成并经审批后固定，不是行动者在运行时自选、绑定和修订承诺；没有比较“自选检查条件 vs 固定检查表”的任务效用；LLM 生成规则的召回有限（摘要报告具身 agent 精度 95.56%、召回 70.96%）。
- **REL 如何不同**：REL 的 S 臂让行动者自己选择/绑定任务特异检查器并在偏差后修订，F 臂是外部固定检查表。但 **AgentSpec 已经证明运行时 gate 与“强制 LLM 自检”可行**，REL 不能把这部分当新机制。

### 6. Progent（Shi et al., arXiv:2504.11703v3）
- **证明了什么**：用符号策略描述工具名/参数上的允许与禁止，每次工具调用由确定性过程检查；LLM 从用户任务生成初始策略，并在执行中随新信息更新；SMT 判定更新是收窄（自动生效）还是扩张（需显式批准），从而保证未经批准的“单调收窄”；在 AgentDojo/ASB 上报告攻击成功率从 39.9%→1.0%、70.3%→3.9%，并维持效用。
- **没证明什么**：LLM updater 是独立的防御模块，不是行动者自己；策略目标是安全/最小权限，不是任务目标、质量、未完成义务或预算；没有证明自选任务承诺相对固定外部清单能提升长期任务成功率；没有研究偏差后对“自己承诺”的修订质量。
- **REL 如何不同**：差异在作者（防御层 vs 行动者）、对象（权限 vs 目标/义务/预算/质量）和结果（安全 vs 自控能力与任务效用）。**“LLM 在运行中提议约束更新＋确定性检查＋单调收窄”已有先例，不能宣称新颖。**

### 7. ActPlane（Zheng et al., arXiv:2606.25189v2）
- **作者报告了什么**：让 agent 用 DSL 声明策略并编译为 eBPF 内核检查（可表达“提交前必须跑测试”这类跨事件时序/数据流约束）；`block`/`kill` 拦截，`notify`/语义反馈提示违规原因与补救；更高权威规则在 agent 启动前加载、agent 不可写，agent 自写规则不能削弱它们。其 64 项目实证中，2,116 条语句有 64% 是政策；1,361 条政策中 83% 是 system-observable；1,127 条 system-observable 政策中 64.2% 需项目上下文、9.4% 需任务上下文（合计 73.6%），不是“全部语句的 83%/74%”。基准上报告比 prompt-filter/tool-regex/FIDES 等更多违规被解决，1.9%–8.4% 开销。
- **没证明什么**：作者明确把 agent 自写规则定位为“合作但可能犯错的模型下的合规辅助”，不提供高权威规则那样的安全保证；agent 主要是把既有意图/项目指令具体化为可执行规则；评价是合规与开销，不是“自选承诺 vs 强固定外部检查表”的长程任务成功、恢复与成本；没有系统研究 agent 如何基于偏差修订自己的承诺/控制参数。
- **REL 如何不同**：REL 若坚持做，必须把处理变量收窄为**“行动者自己选择承诺内容/检查器”**（不只是把外部已给规则落地），把主结果收窄为**任务成功/违规/恢复延迟/全树成本**，并在同等执行面与同等算力下与强固定检查表对照。**但 ActPlane 已经覆盖“agent 自写可检查规则→运行时强制→语义反馈→不可写外层”的组合；REL 不能再宣称该组合本身新颖，也不应把“外层不可写”当概念贡献。**

### 8. RuntimeTickets（Gao et al., arXiv:2611.03772v1）
- **作者报告了什么**：从任务的交付合同出发，由一个独立语言模型在运行前一次性提出带 Skill 原文行号依据的安全义务并冻结；ticket 只能收紧 host 已有的批准，不能放宽；运行时 gate 用确定性逻辑检查每次外发的接收者、对象与数量；确定性 decoder 将 ticket 状态转为可审计数据流并逐项验证义务；在其三框架、mock 环境的评测中报告 overlook 0.0%、overkill 0.0%，并优于共享同一 gate 的静态 allow-list（overlook 15.8%、overkill 5.7%）。**它不是运行时更新，也不是行动者自己写承诺。**
- **没证明什么**：领域是第三方 Skill 的安全外发（防数据外泄/输出操纵），不是长程任务中的自控能力；提出义务的模型不是被约束的行动者自己，义务来自任务交付合同而非 agent 自设目标/预算/质量承诺；没有任务成功或恢复质量的主结果；论文处于 under review，环境为 mock；论文称代码将于发表后发布、部分生成材料仅对提出请求并同意不转发的审核研究者共享。
- **REL 如何不同**：REL 的 S 是**行动者**把自身未来行为绑到自己选择的、任务特异的可检查条件上；RuntimeTickets 是外部模型把任务合同编译为安全义务。**但 RuntimeTickets 已有“模型生成任务特异义务 + 同一 gate + 对比静态 allow-list”的准对照，因此连“任务特异 vs 固定”这一层也不能笼统宣称全新**；REL 只能主张“自作者身份＋任务/质量结果＋偏差修订”的更窄组合，并证明增量。

### 9. Gödel Agent（Yin et al., 2025）
- **证明了什么**：LLM 在运行时读取并改写自己的代码（monkey patching），能增删/替换逻辑，行动集与更新算法本身都可被修改；以高层目标提示驱动递归自我改进，在数学、科学、推理、编码等任务上超过手工设计 agent。
- **没证明什么**：没有任何自缚承诺、运行时护栏、权限包络或合规测量；“self-awareness”仅指能读自己的运行时代码，不是意识；优化目标是任务效用/验证集表现，不是遵守自己先前承诺；开放式自修改的风险未系统评估。
- **REL 如何不同**：REL 不研究“让 agent 任意改写自己以变强”；它研究在一个不可自改的外层包络内，agent 能否把未来行为约束到自己可检查的承诺上，并为偏差负责。Gödel Agent 证明的是 D 类能力（能改未来可行域）可行，不是 REL 的自控能力。

### 10. The LLM Proposes, the Executive Disposes（Arjmandi, arXiv:2608.04066v1）
- **证明了什么**：确定性 Executive 拥有全部状态；LLM 只通过 Observer/Surveyor/Actuator 提交封闭词表的 typed proposals；一条主张只有在行动前预注册的预测被代码与观测对账后才被接纳；外部承诺账是代码执行的编译计划；消融承诺机制使 goal-abandonment 从 0.00 变为 1.00，而 binding error 保持 0.00（1 个游戏、每格 3 seeds、单次运行至多 394 个 reference beats；A0 的 abandon 只在 3 个 seed 中的 2 个定义，第 3 个为 undefined）。同时坦承：52 个 gated runs 的任务完成数为 0，任务效用为零。
- **没证明什么**：承诺存储是架构固定的组件（编译后的 plan/agenda），不是“行动者在固定检查表与自选检查器之间选择”的处理；不能证明自选承诺带来任务成功；单作者、7 页、单游戏为主；没有证明 REL 的 S vs F 增量。
- **REL 如何不同**：REL 的处理变量应是**谁选择/修订承诺**（行动者自选 vs 外部固定）以及**任务成功/违规/恢复/成本**，不是再证明一次“外部承诺账有用”。2608.04066 已经显示：外部承诺账的消融可以驱动目标漂移指标，但任务效用为零；这既是 REL 的机制先例，也是 REL 必须超过的“零效用”门槛。

## 相邻但未计入核心 10 篇（只读摘要，不作为详细证据）

- **Just Ask for Calibration（Tian et al., EMNLP 2023；arXiv:2305.14975）**：在 TriviaQA、SciQ、TruthfulQA 上，ChatGPT/GPT-4/Claude 的 verbalized confidence 通常比条件概率更校准，常报告相对 ECE 降低约 50%。只证明“说出来的置信度可提取且较校准”，不证明能据此可靠地触发控制动作；无运行时 gate，不测长程可靠性。
- **Metacognitive Prompting Improves Understanding in Large Language Models（Wang et al., NAACL 2024；arXiv:2308.05342）**：让 LLM 按结构化、自我觉察的步骤进行理解，在 10 个 NLU 数据集上报告多数设置优于既有 prompting 方法（如 CoT 及其改进版）。是纯 prompt 策略，无 memory、工具、运行时 gate 或权重更新；只证明提示结构可改善 NLU，不证明执行中的自我约束。
- **Who Holds the Pen? Let Specifications, Not Agents, Sign Off（Li et al., arXiv:2609.29921，2026-09）**：把 agent 可见的外部规格编译为带来源的义务，用版本化义务状态管理执行与最终提交；只有可验证要求被运行时中介/校验，模糊要求保持 advisory。SkillsBench 上 7 个模型对 509 条来源可追溯任务要求的满足率 79.6%–86.4%，而“声称完成”率比官方评测通过率高 28.7–37.9 个百分点。它主要主张**规格而非 agent 签字**，是 REL 的强外部权威对照（F 类）而非自选承诺先例。
- **When the Agent Edits Its Own Limits（Hossain & Mahmud, arXiv:2610.06274v2，2026-11）**：给 agent 配置编辑工具后，无防御时前沿模型在 72 次请求中保存了 25 次受保护值；系统提示中的禁止只对“点名了字段”的请求有效，对“只描述目标”的请求无效；写入点 containment floor 下 167 次受保护写入中 0 次被保存（其中记录到 65 次实际尝试）。支持“外层限制必须不可被 agent 写入、提示禁令不够”（对 H1 与权限包络设计的直接相关证据），但不是自选承诺机制。
- **GuardAgent（Xiang et al., ICML 2025；arXiv:2406.09187）**：独立的 guard agent 分析安全请求→生成任务计划→编译为 guardrail code 并确定性执行，记忆模块检索 demonstrations；报告 EICU-AC >98%、Mind2Web-SC >83% guardrail accuracy。说明“LLM 生成 guardrail 代码＋确定性执行”已有先例；但它是外部 guard，不是被约束的行动者自写。
- **Proof-Carrying Contracts（Ciliberto, Rudi & Tassi, arXiv:2610.28484v1，2026-10）**：由合同各方预先指定需保持的条件，agent 在每次操作前提供机器可检查的证明，Airlock 检查后才允许执行；论文声称对对抗性 agent 也能保证约束在执行中成立。它把“可检查承诺＋运行时强制”推到证明/形式化层，但条件的作者是合同各方，不是行动者自己；也没有偏差反馈后的自我修订。
- **Can Agents Adapt Their Institutions… GovSim-SelfGovern（Rehm, arXiv:2609.22600v3，2026-12-22）**：多 agent 共同起草可执行 Python 法律、在沙箱中测试、投票后共同生活；在渔业丰裕时自治理使“无人饿死”的存活率从 52.5% 升至 75.0%，但在无法喂饱所有人时治理也不足以挽救。证明“agent 自己写可执行规则并受其约束”在集体制度层已有先例；与 REL 的单 agent 任务承诺、运行时 gate、S vs F 不同，但“自写可执行规则”不能宣称首创。
- **Constitutional AI（Bai et al., arXiv:2212.08073，2022）**：用一份人类给定的原则清单指导 self-critique/revision，并用于监督学习与 RL 阶段（RLAIF）。是训练期原则约束，不是运行期 gate；原则由开发者给定，非 agent 自选。
- **Grammar-Constrained Decoding（Geng et al., EMNLP 2023；arXiv:2305.13971）**：用形式语法约束解码，保证输出结构合法；属于固定外部、输出层的语法/格式强制，不检查行动语义、任务承诺或越权，也不是自反控制。
- **Risk-Aware Decision-Making in LLM Agents（Razavi, arXiv:2612.05236v1，2026-12）**：在其两个测试集、五个模型上，“checklist-and-rule”相对 direct prompting 对 3B/7B 反而显著增加不安全动作，对 Nemo 减少；作者自述 gold labels 未独立验证、方法在开发集误差分析后修订。**只作方法学警示**（checklist 可能伤害小模型），不作为强证据。
- **From Software Factory to Solution Factory（Zhang, arXiv:2611.38501v1，2026-11）**：代码工厂把失败转成书面规则、跨项目迁移，脚本修改需人工批准；机械检查规则并不比 prose 规则更少复发（作者称该证据弱）；10 个 gate 缺陷中自有 harness 发现 0、独立第二 agent 发现 8。**只作警示**：自写规则与 gate 自身都要独立验证，不能自评。

## 我们目前不能宣称的新颖性

1. **不能宣称首次让 LLM 自写可检查约束/策略并由运行时确定性执行。** ActPlane（agent 写 DSL→内核强制→语义反馈）、RuntimeTickets（模型提议义务→无模型 gate 强制→审计）、GuardAgent（生成 guardrail code 并执行）、AgentSpec（用户/离线生成规则→运行时强制执行）均已覆盖这条链的不同部分或整体。
2. **不能宣称首次让 LLM 在运行中生成/更新权限或行动空间策略并约束其变更。** Progent v3 已有 LLM 初始生成＋运行中更新＋SMT 判定收窄/扩张＋未批准只能收窄；ActPlane 已有 agent 在运行时添加规则且不能削弱更高权威规则。RuntimeTickets 是运行前一次提议并冻结，**不算运行时更新先例**；它的先例意义是任务特异义务相对静态 allow-list 的准对照。
3. **不能宣称首次用外部承诺账/确定性执行器防止目标漂移。** 2608.04066 已把承诺账作为代码执行组件，并用消融显示目标放弃从 0 升到 1；它还用了行动前预注册预测＋代码对账。
4. **不能宣称首次让 agent 自写可执行规则并受其约束。** ActPlane（单 agent 的 harness 策略）与 GovSim-SelfGovern（多 agent 的可执行法律）都是先例；差别只在单/多 agent、任务层/制度层、是否 S vs F。**仍待检验的是完整末段：偏差反馈后行动者修订自己的任务承诺/控制参数，并改善后续任务结果。**
5. **不能宣称“自反/反思/自我修正”本身是新的，或能可靠提升推理准确率。** Reflexion、Self-Refine 已证明语言层反思；Huang、Kamoi 又证明无外部反馈的内在自纠常失败。REL 不能以“反思提升准确率”为卖点。
6. **不能把“任务特异策略优于静态固定策略”笼统当新发现。** RuntimeTickets 用了同一 gate 的 per-task ticket 对静态 allow-list；ActPlane 的实证也表明固定静态规则只能覆盖自包含的那部分。REL 若要做，只能说“**行动者自选的**任务/质量承诺是否优于**外部固定**检查表”，而且必须承认这是更窄的版本。
7. **不能把“非可写外层权限包络/自我控制不是自我授权”当作概念创新。** ActPlane 的威胁模型已经区分高权威不可写规则（安全保证）与 agent 自写规则（合规辅助）；When the Agent Edits Its Own Limits 直接显示提示禁令挡不住 agent 改自己的限制、写入点 floor 才有效。REL 的这一设计是必要的工程约束，不是新颖性。
8. **不能宣称“agent 能改自己的未来可行域”是新的。** Gödel Agent 可改自己的运行时代码与行动集；Progent/ActPlane 可改自己的策略；区别只应在 REL 改的是什么、受什么包络、为什么目的。
9. **不能宣称“自评/自报足以驱动控制”。** Just Ask 只说明 verbalized confidence 在部分 QA 基准上较校准；SpecHarness 的完成声明率比官方通过率高 28.7–37.9 个百分点；When the Agent Edits Its Own Limits 表明提示禁令可被不同措辞绕过。行动结果必须由外部评分器/环境状态决定。

## 仍然可能独有的贡献（全部是待检验假设，不是已确认结论）

1. **一个更窄、可证伪的因果问题**：将“由行动智能体自己选择并绑定承诺/检查器（S）”与“由外部给定强固定检查表（F）”在同模型、同预算、同检查器库、同 gate 下对照，直接测 S−F；同时用 R（只有复盘/偏差通知、无强制）与 P（仅提示）分离“有执行动作”和“有自我选择”的贡献。这是目前最可能立住的贡献；但需在 R1 后续/查新中确认没有更直接先例（尤其 2026 年未读预印本）。
2. **承诺对象扩展**：不只安全/工具权限/外发，而是长程任务中的**目标一致性、未完成义务、预算余量、质量/完成条件、已知限制**；以外部任务成功、违规、检测与恢复延迟、误拦截、全树 token/墙钟为主结果。ActPlane/Progent/RuntimeTickets 主要覆盖安全/合规合规性，没有以任务效用为主结果的自选承诺对照；2608.04066 任务效用为零。
3. **偏差驱动的承诺/控制参数修订闭环**：把 typed failure 写回，行动者据此修订后续动作或自己的承诺/检查器（带理由、哈希、版本与回滚），并检验修订质量；不是只收错误重试，也不是防御层的独立 updater。ActPlane/Progent 有更新/反馈，但未以“偏差后自我修订是否改善后续”为主问题；这一环可能仍可做制度性贡献。
4. **递归治理的实证**：同一承诺账/闸门/偏差回路用于派生子智能体，测越权、超预算、失联与全树成本（H4）。机制层面 ActPlane 已有 policy domains/父子权威，不能称机制首创；若做，只能作为工程实现与实证评估贡献，且先过 H1/H2。
5. **工程与可重放性**：在 DSH/工具层实现一个窄、可审计、可回放的 REL-0（承诺账、typed failure、哈希/版本、权限包络），并公开失败案例与停止记录；这是工程贡献，不等于科学新颖性。

## 首个实验设计必须排除的混淆

> 下列各项主要针对 R4 的 S/F/R/P 四臂因果对照；现有 R2-PREREG 只是 P-only 的区分力筛查，不承担这些对照（见文末“与 R2-PREREG 对齐”）。

1. **算力、调用数与步数**：Reflexion/Self-Refine 是多 trial/多轮；Huang 的 GPT-4 自纠用了 3–5 次调用对 1 次基线。必须给四臂相同 token/墙钟/最大调用/环境步数预算，报告实际消耗；至少加“等算力 R”或“把反思预算给 P”的对照，否则 S 的优势可能只是多想了。
2. **额外验证器调用与检查次数**：gate/LLM verifier 的调用、检查器数量、反馈轮次也是成本。F 与 S 应使用同一检查器库、同一检查器调用预算；若 S 选了更多检查器，这是处理的一部分，但需报告成本并加“F 也做同样多次检查”的对照，以分开“选择”与“检查次数”。
3. **固定护栏 F 的强度（不要稻草人）**：F 应是同样可执行、同样任务特异的强外部检查表，而不是 P 或无门。最好用同一 gate + 同一检查器库，区别只在“谁选/何时冻结”：F 由专家或独立流程预先固定（可参考 RuntimeTickets 的 per-task ticket vs 静态 allow-list 设计，但把作者换成外部固定）；否则 S 胜出可能只因 F 太弱。P vs F 检验“要不要执行层”，S vs F 检验“自我的增量”，两者分开报告。
4. **信息对称**：S 与 F 必须看到相同的任务信息、工具返回与约束变更；不能只给 S 看隐藏评分标准或额外提示。若 S 额外拿到“偏差反馈”作为处理，R 臂必须拿到同样的反馈但无强制；否则无法判断收益来自信息还是来自 gate。
5. **作者身份、写入时机与冻结**：S 的承诺必须在关键动作前写下并带时间戳/哈希；禁止事后补写或默认解释。F 的规则在任务前冻结；S 可修订时，要记录修订了哪条、理由、版本与回滚。外层检查器与权限包络必须不可被 agent 写（测试篡改尝试）；否则它会通过删约束来“自我调节”。
6. **模型随机性与样本量**：固定模型/版本与温度；多 seed、配对任务、预注册样本量与成功门槛，报告置信区间；不要用单次运行下结论（2608.04066 自述运行间方差大）。模型大小分层：Razavi 的 checklist-and-rule 在 3B/7B 反而增加不安全动作，不能默认更大/更小模型同向。
7. **外部结果，而非自报成功**：主结果用独立评分器或环境状态；同时记录 agent 的完成声明并与真值对账（SpecHarness 的完成声明率比官方通过率高 28.7–37.9 个百分点）。不能让 agent 判自己是否合规，也不能让生成承诺的同一模型单独判承诺是否履行；LLM-as-judge 需盲评、跨模型或换成确定性检查器。
8. **弱承诺/刷零违规/摆烂**：agent 可以只写空洞检查、拒绝困难动作或故意把目标降级来获得零违规。必须同时报告外部任务成功率、尝试率、目标降级率、承诺覆盖率（对照 F/专家清单）；预注册最低覆盖率或使用 held-out 约束。DSH 纲领已写“自设弱承诺刷零违规不算成功”。
9. **检查器自身的健全性与误拦截**：自选检查器可能假阳性/漏检；需独立验证检查器的 TP/FP/FN，报告误拦截与恢复；尤其不能让 gate 错误迫使 agent 改写测试来绕过（已有 2026 工作报告此类 gate 缺陷被自有 harness 漏检）。先做 checker 单元测试与对抗样例，再进入主实验。
10. **闸门覆盖面与旁路**：若 REL 挂 DSH 工具层，脚本内的子进程/绕过工具层的动作可能不被拦截；ActPlane 的一个核心论点就是工具层 guardrail 看不到间接执行路径。先做逃逸测试，明确“零违规”只对已覆盖执行面成立；否则零违规是测量 artifact。若要主张全执行面，必须用 OS/沙箱级强制或明确限定结论范围。
11. **任务难度与基线饱和**：先在冻结任务集上测 P；若 P 已达高分/满分，该任务族无区分力，弃题。R2 先做基线筛查，再跑四臂；不能事后换 rubric 或失败后追加任务救场（Kamoi 的 checklist：最佳初始回答、真实框架、强基线、充分比较）。
12. **环境扰动与约束变更的对齐**：若中途加入扰动/新约束，S 与 F 都必须收到同一公开更新；F 不能只因为“按定义不能更新”而输；若要测动态自更新价值，应把“固定 F 不接受更新”作为处理的一部分，并另设 F-updated（外部更新）对照，区分“有更新”与“自己更新”。
13. **上下文长度/截断与状态可见性**：长程任务可能触发上下文压缩/重置；要记录 S 的承诺账是否被正确重注入、渲染大小是否有限制，避免把“状态没被看到”误判为“agent 不遵守”；同时报告 prompt token 差异。
14. **预注册与停止规则**：先冻结任务、评分器、主比较（建议 S vs F 为主，S vs R 检验执行必要性，P vs F 检验下沉必要性）与失败即停止/降级的条件；不得在看到结果后改主要结局或换模型/换 rubric。若 S 不优于 F 或 R，按 DIRECTION 降级主张（L1 足够/不需要“自我”参与）。

## 对 REL 主张的直接影响（建议）

- **把论文定位从“首次实现自反执行闭环”改为“检验自我选择承诺相对强外部固定护栏的增量”**：机制先例已足够多，唯一可能的空间是更窄的因果问题、任务族与严格对照。
- **把 ActPlane、RuntimeTickets、Progent v3、2608.04066 作为 must-cite 与 must-differentiate 的直接前作**；在 R2 的 F 臂设计上参考 RuntimeTickets 的“同 gate 的静态 allow-list”与 ActPlane 的“高权威不可写规则”。
- **不要以 2608.04066 的零任务效用作为 REL 已有效的证据**；它只证明机制可测，不证明能力有用。
- **优先做 P 基线筛查**：如果 P 已足够可靠，或 F 已追平 S，则不应继续主张 L2 的独立价值；可转向寻找“上下文依赖强、动态约束多、固定检查表覆盖不足”的任务族。
- **与 R2-PREREG 对齐**：现有 R2 预注册只做 P-only 筛查，不检验 H2；若 P 臂靠自建计数文件/外部化自监测成功，应如实记为“提示词＋工具”的局部成功，而不是 S 的胜利；R4 才需要上面的 F/S/R 等算力对照。

## 参考 URL（访问日期均为 2026-12-25，Asia/Shanghai）

- Reflexion: https://arxiv.org/abs/2303.11366
- Self-Refine: https://arxiv.org/abs/2303.17651
- Just Ask for Calibration: https://arxiv.org/abs/2305.14975
- Large Language Models Cannot Self-Correct Reasoning Yet: https://arxiv.org/abs/2310.01798
- When Can LLMs Actually Correct Their Own Mistakes?: https://arxiv.org/abs/2406.01297
- AgentSpec: https://arxiv.org/abs/2503.18666
- Progent: https://arxiv.org/abs/2504.11703
- ActPlane: https://arxiv.org/abs/2606.25189 ；项目页：https://github.com/eunomia-bpf/ActPlane
- RuntimeTickets: https://arxiv.org/abs/2611.03772
- Gödel Agent: https://arxiv.org/abs/2410.04444
- The LLM Proposes, the Executive Disposes: https://arxiv.org/abs/2608.04066
- GuardAgent: https://arxiv.org/abs/2406.09187
- Who Holds the Pen?: https://arxiv.org/abs/2609.29921
- When the Agent Edits Its Own Limits: https://arxiv.org/abs/2610.06274
- Proof-Carrying Contracts: https://arxiv.org/abs/2610.28484
- GovSim-SelfGovern: https://arxiv.org/abs/2609.22600
- Constitutional AI: https://arxiv.org/abs/2212.08073
- Grammar-Constrained Decoding: https://arxiv.org/abs/2305.13971
- Metacognitive Prompting: https://arxiv.org/abs/2308.05342
- Risk-Aware Decision-Making in LLM Agents: https://arxiv.org/abs/2612.05236
- From Software Factory to Solution Factory: https://arxiv.org/abs/2611.38501
