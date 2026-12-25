# LAB — C09 A–G trace 自检

## 目标
- 判据：确定性 checker 对 clean / violations / insufficient 三组合成 trace 的 A–G 状态逐项符合预期；缺数据一律 UNKNOWN，不误报 PASS。

## 循环
| n | H | 判据 | 预算 | 结果 | 证据 | 下一步 |
|---|---|---|---|---|---|---|
| 1 | C09 Pilot 01：A–G 概念不等式能否落成可运行、可区分 PASS/VIOLATION/UNKNOWN 的 trace 检查器？ | 三组 fixture 逐项状态匹配预期；重复运行同输出；缺字段不抛错、不误 PASS | 纯本地 Node；无 LLM/网络；1 个 CLI + 3 fixtures + 单测 | 完成（工程 pilot）：21/21 断言通过；clean = 7 PASS；violations = 6 VIOLATION + E UNKNOWN；insufficient = 7 UNKNOWN。重复运行 SHA256 同为 179BEE...C60A7。缺字段不误标 PASS | [check.mjs](check.mjs)、[fixtures/](fixtures/)、[test.mjs](test.mjs)、[PILOT01-RESULTS.md](PILOT01-RESULTS.md) | checker 仅验证给定字段的一致性，不是定理证明；下一步考虑接入真实 DSH trace 的哪些字段及观察者粒度定义 |
| 2 | C09 Pilot 02：C 规则能否从真实 DSH `--json` trace 结构上计算，并检出 callId 断裂？ | 3 个真实 BudgetReply trace 的 C=PASS（全事件有 type、callId 完整配对）；其余未填规则 UNKNOWN；人为篡改一个 callId → C=VIOLATION；只作结构验证 | 纯本地 Node；3 个真实 trace + 1 个篡改负例；无 LLM/网络 | SUPPORTED（结构）：BR-01/BRR-01/BRS-01 均 V_log=7、V_decision=1（工具名 pwsh），hasTyping=true、hasRelation=true、0 unmatched/0 missing → C PASS；篡改后 unmatched=1/missing=1 → C VIOLATION；其余 A/B/D/E/F/G 全 UNKNOWN | [PREREG-DSH-C.md](PREREG-DSH-C.md)、[adapt-dsh-c.mjs](adapt-dsh-c.mjs)、[evidence-c-BR01.json](evidence-c-BR01.json)、[evidence-c-tampered.json](evidence-c-tampered.json) | 结构层可行，但只说明日志有类型和关联，不能证明防篡改/语义 typing；下一步先定义 A/B 的观察者与类别粒度或 D 的真实尺度预算，再映射真实 trace |
| 3 | C09 Pilot 03：A/D 能否映射到真实 DSH trace？ | 5 个真实 trace；A 用显式 observer 分区；D 无字段则 UNKNOWN；记录粒度敏感性（post-hoc coarse observer） | 纯本地 Node；5 个真实 trace；无 LLM/网络 | A：全事件类型 observer 下 5/5 PASS（V_O=7，V_A=1/3/4）；post-hoc coarse observer（只看 tool_call/tool_result/final=3类）时 PS-03 变为 VIOLATION（4动作类>3观察类），其余 PASS → A 结论依赖观察者分区。D：5/5 UNKNOWN（原始 trace 无 totalBudget/riskWeights/evalSpend） | [PREREG-DSH-AD.md](PREREG-DSH-AD.md)、[adapt-dsh-ad.mjs](adapt-dsh-ad.mjs)、[evidence-ad-PS03.json](evidence-ad-PS03.json)、[evidence-ad-BR01.json](evidence-ad-BR01.json)、[PILOT03-DSH-AD-RESULTS.md](PILOT03-DSH-AD-RESULTS.md) | A 必须冻结 observer 分区后才可算；D 需要外部 eval-plan 记录，不能从原始 trace 造字段；B 的量纲问题仍未解 |

| 4 | C09d：D 的"外部 eval-plan"能否落成不读 trace 的确定性 checker？ | 只用外部 plan 记录；正权重零支出→VIOLATION；缺字段→UNKNOWN；fixture 逐项符合 | 纯本地 Node；5 fixtures + 真实计划（未支出）；无 LLM | DONE-PARTIAL：15/15 断言；pass=PASS、zero-spend=VIOLATION、missing/nonnumeric=UNKNOWN、over=VIOLATION；C04B 真实计划 evalSpend 空→UNKNOWN（未跑） | [C09D-RESULTS.md](c09d/C09D-RESULTS.md)、[evalplan-d.mjs](c09d/evalplan-d.mjs)、[test.mjs](c09d/test.mjs)、[plans/](c09d/plans/) | C04b 跑后从 alarm/ack JSONL 回填 evalSpend 再判；未在真实支出上验过 PASS/VIOLATION |

| 5 | C09e：B 的 P(fail) vs H(E)−log2 V(G) 量纲是否成立？ | 若量纲不成立→给数值证据；把 B 降为 UNKNOWN；其余规则与 21 项断言仍过 | S/M 本地 | DONE-判定：B 原文 P∈[0,1] vs bits；clean rhs=−1 自动 PASS、violations rhs=2 强制 VIOLATION；B 改 UNKNOWN（保留 detail）；test 21/21（clean 6P+1U、violations 5V+2U）；其余规则未动 | [c09e/C09E-NOTE.md](c09e/C09E-NOTE.md)、[check.mjs](check.mjs)、[test.mjs](test.mjs)、[PILOT01-RESULTS.md](PILOT01-RESULTS.md) | 之后不使用 B 判决；若要 B 需新预注册（通道模型/Fano）或转 C02a |

| 6 | C09f：E/F/G 能否在真实 DSH trace 上映射并判定？ | 5 条真实 trace；只查显式字段，缺字段→UNKNOWN；不得用 token 数猜 | M，本地脚本/无 LLM | DONE-INFO：5/5 E/F/G=UNKNOWN；trace 字段并集 14 个，E/F/G 所需 9 个全缺；adapter found=0 | [C09F-RESULTS.md](C09F-RESULTS.md)、[adapt-dsh-efg.mjs](adapt-dsh-efg.mjs)、[evidence-efg-PS03.json](evidence-efg-PS03.json) | 若做外部元数据 schema 另立 prereg；C09 线只剩 A/C 有部分证据 |

| 7 | C09g：E/F/G 能否由外部元数据卡做确定性判定（缺项仍 UNKNOWN）？ | 卡含 E/F/G 子对象；pass/violations/partial/empty 四组 fixture 状态符合；null 拒绝 | S/M，本地 Node | DONE：test 13/13；pass=E/F/G PASS；violations=E UNKNOWN、F/G VIOLATION；partial=E PASS、F/G UNKNOWN；empty=全 UNKNOWN | [c09g/C09G-NOTE.md](c09g/C09G-NOTE.md)、[card-eval.mjs](c09g/card-eval.mjs)、[test.mjs](c09g/test.mjs) | 真实外部卡仍未提供 → 真实 E/F/G 仍 UNKNOWN |

## 经验
- 外部元数据卡只能证明“记录内部一致”，不能证明 observer/粒度/模型选得对，也不能把缺项变 PASS。
- 真实 DSH trace 只有 14 个顶层字段；E/F/G 的 9 个所需量全缺 → 只能 UNKNOWN，不能从 token/工具名推。
- 量纲检查：「概率 vs 比特」直接比较会让规则在两端自动失效（rhs<0 必过，rhs>1 必违）；fixture 全过也不等于规则成立。
- D 的输入必须是外部 eval-plan；计划中的"分配"不等于"支出"，evalSpend 为空只能 UNKNOWN，不能判 PASS。
- A–G 可以作为“带显式未知”的数据一致性检查器落地，不应当成系统安全性的自动证明：V(O)/V(D) 的类别粒度、G 的 MI 真值、C 的 typing/relation 语义都需要观察者先定义；缺字段必须返回 UNKNOWN。
- 设计检查器时先写三组 fixture（干净/违例/数据不足）再写代码，能防止“缺数据当作通过”和把阈值强行写死的假阳性。
- DSH `--json` trace 结构上可直接提供 C 的 typing/callId 关系：3 个真实 BudgetReply trace 均 PASS；把一条 tool_result 的 callId 改成孤儿后，checker 能判 relation=false → VIOLATION。但 V(decision) 仅按工具名统计，1 种工具时这个多样性指标信息量很低。
- “日志有 typing 和 relation”不等于“足以回答法律/语义判断”，也不等于防篡改；不要把 C 结构 PASS 写成真实审计充分性验证。
- A 的数值取决于 observer 怎样分组观察事件：同一个 PS-03 trace，全事件类型 observer 给 V(O)=7≥V(A)=4（PASS），只看 tool_call/tool_result/final 给 V(O)=3<V(A)=4（VIOLATION）。没有事先冻结 observer 分区，A 的 PASS/VIOLATION 不是可复制事实。
- 真实 DSH --json trace 没有 D 所需的 totalBudget/riskWeights/evalSpend；只能 UNKNOWN。不能用 token 步耗/任务难度擅自替代多尺度风险预算。
