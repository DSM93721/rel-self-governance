# R1-PRIOR-ART 独立复核包
待核报告：research-self-governance/R1-PRIOR-ART.md（r1-lit 单代理来源核查，标为未独立复核；SHA-256 6D41D1B5FCEFE49003F43767963AD4B0E15EA18476FDFF7C324130E92DBD5183）。
请独立访问 arXiv 原文/摘要页核对以下会改变研究定位的主张，至少确认论文存在、标题/作者与机制描述属实：
1. ActPlane，arXiv:2606.25189v2：agent 用 DSL 声明策略、编译为内核强制、block/kill/notify 语义反馈、高权威规则 agent 不可写；报告还称其覆盖自写规则→强制→反馈组合，因此 REL 不能把这个组合本身当首创。
2. RuntimeTickets，arXiv:2611.03772v1：模型从交付合同生成带原文依据的安全义务；ticket 只能收紧授权；无 LLM 的确定性 gate；报告称用了同 gate 的 per-task ticket 对静态 allow-list。
3. Progent，arXiv:2504.11703v3（报告称 2026-05 修订）：LLM 生成并在运行中更新工具权限策略；SMT 区分收窄（自动生效）/扩张（需批准）；防御层而非行动者任务承诺。
4. The LLM Proposes, the Executive Disposes，arXiv:2608.04066v1：确定性 Executive＋外部承诺账；承诺消融与目标放弃指标；报告称 52 个 gated runs 任务完成数 0、单作者预印本。
5. AgentSpec，arXiv:2503.18666：用户/离线生成 DSL 规则＋运行时 enforcement；非行动者自己运行时自选。
6. Reflexion 2303.11366 / Self-Refine 2303.17651 只改提示或记忆；Huang 2310.01798 报告无外部反馈的内在自纠常降（抽查数字即可）；Kamoi 2406.01297 的信息对称/强基线 checklist。
7. 报告结论：机制组合已有直接先例，REL 可主张的窄问题只剩“行动者自选承诺/检查器 vs 强固定外部检查表”的因果增量。
请逐条给 VERIFIED / CORRECTED / UNSUPPORTED，优先抓不存在的论文、错标题、把摘要没说的机制说成已证、以及会误导研究定位的过度陈述。只写 research-self-governance/R1-PRIOR-ART-VERIFY.md；不改报告。网络失败要如实写未核，不能猜。最后给整体 verdict 与 3–6 行摘要。
