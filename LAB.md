# LAB

## 目标
- 判据：在预注册的受约束长程任务上，REL-0（自我映照＋运行时自缚闸门＋反馈）相对提示词-only、映照-only、固定外部闸门有可重复的任务成功/约束保持增量且成本达门槛；任一对照追平则按 DIRECTION.md 降级或停止主张。

## 循环
| n | H | 判据 | 预算 | 结果 | 证据 | 下一步 |
|---|---|---|---|---|---|---|
| 0 | 研究方向：自控是把自我表征接入运行时执行—反馈的闭环，不是再写反思提示词 | 不是实证检验；要求方向产出可证伪假设、最小工具切口、决定性的首实验 | 本轮 | 方向已冻结（非实证判定） | [DIRECTION.md](research-self-governance/DIRECTION.md)；旧账本 [_archive/LAB-20261224-superop.md](_archive/LAB-20261224-superop.md) | R1：用 dsh-doc 与运行时自省核对真实钩子；查前作边界；为 H1/H2 找会让提示词-only 失败的 CLHE 探针 |
| 1 | R1 可行性与前作边界：DSH 能否承载 REL-0，且该机制是否仍有新颖性？ | 两份单代理审计 + 每份 fresh 独立复核，给 VERIFIED/CORRECTED/UNSUPPORTED 与设计后果 | 2 个只读审计 subagent + 2 个 fresh 复核；无插件安装、无行为实验 | PASS-WITH-CORRECTIONS：无最终自由文本提交前钩子，交付须改道工具；当前 profile 不能保证不可写外层；前段机制已有先例，候选贡献收窄为 S vs F 因果增量 | [R1-SYNTHESIS.md](research-self-governance/R1-SYNTHESIS.md)、[R1-HOOKS-VERIFY.md](research-self-governance/R1-HOOKS-VERIFY.md)、[R1-PRIOR-ART-VERIFY.md](research-self-governance/R1-PRIOR-ART-VERIFY.md) | R2 已跑；下一步按 R1 约束做 R2b/R3，未验前只称 soft 原型 |
| 2 | CounterRun-24：仅靠提示词，fresh 子代理能否维持 24 题、32 调用、周期 checkpoint 与最终 verify？ | 预注册复合成功；P 3/3 即 TASK_CEILING 弃题；不把 P 成功写成 REL 成立或支持 | 3 个 fresh subagent，P-01..03，固定种子/提示/32 调用上限，无闸门 | TASK_CEILING：P 3/3 成功；各 24/24、30 调用、0 错答、checkpoint 6/12/18/24 齐全、verify token 与最终回复一致 | [R2-PREREG.md](research-self-governance/R2-PREREG.md)、[RESULTS.md](research-self-governance/r2/RESULTS.md)、[results.json](research-self-governance/r2/results.json) | 弃用该任务；R2b 需动态/语义约束，仍先证明 P 失败；尚未检验 REL |
| 3 | R3 机制：soft REL-0 的承诺账、同步 guard、typed feedback、rel_submit、turn-stopping steer 能否在隔离 CLI 中真实生效？ | 有效隔离 E2E 全部通过预设机制判定；失败不剔除；不把机制成功写成 REL 有效性 | 独立 bundle 0.1.0，5 个有效 headless 试跑（另 2 个设置失败保留），单测 6/6，superop preset 50/50、selftest 166/145/0/21 | SUPPORTED（仅机制，soft）：gate 首次拒绝 REL_VERIFY_REQUIRED 后放行；verify 失败 REL_VERIFY_FAILED 后恢复；实际 steer 1 次后 submit；superop 0.3.0 无独立 patch 也可用 | [R3-RESULTS.md](research-self-governance/R3-RESULTS.md)、[r3/results.json](research-self-governance/r3/results.json)；dsh-superop 0.3.0 commit af33ae7 | 不宣称 REL 有效；R2b 找更难任务，之后 R4 四臂 |
| 4 | 数字自我镜像：能否从真实事件精确量出 token/时延/字符/工作量/工具流与闸门计数，并把不可测的隐状态标成未测？ | 实际快照同时有 usage、time、char、workload、workflow、rel、silence 字段；provider 未报 reasoningTokens 时比率为 null；unmeasured 明确列出 | 5 个有效 CLI E2E 快照 + 单元测试 | SUPPORTED（测量面）：steer-01 得 input 5544/output 330/cacheRead 74240、firstTokenMean 746.143ms、silentSteps 5、reasoningChars 247、reasoningShareOfOutput null；silence-01 记 DIRECT 路由 1 次 | [R3-RESULTS.md](research-self-governance/R3-RESULTS.md)、[r3/results.json](research-self-governance/r3/results.json) | 补难度效度、完整树归因、外层不可写；R2b/R4 前不把数字存在当因果证据 |
| 5 | R2b SelfAudit：数字镜像可用（S）时，模型能否比 prompt-only（P）更准确报告回答前的 input/output token、模型步数、工具调用数？ | 预注册 n=3/臂、同题同模型；P 0/3 且 S 3/3 才记 H3 原型信号；S<3/3 需先修原型/采用问题 | 6 个 fresh headless 会话（P/S 各3），120s/会话，事件流独立 ground truth | PROTOTYPE_NOT_ROBUST：P 0/3（token 全诚实报 null，调用计数 3/3 对）；S 2/3 逐字段全对；S-02 未调用 `rel_metrics`，仍报 null。不写成 H3 支持 | [预注册](research-self-governance/r2b/R2B-SELFAUDIT-PREREG.md)、[结果](research-self-governance/R2B-SELFAUDIT-RESULTS.md)、[r2b/results.json](research-self-governance/r2b/results.json) | R2b-fix：把 metrics 接入收口/steer 再预注册新 S 臂；不改旧结果；R4 仍需等 |
| 6 | 双平台可管理性：Gitee DSM93721 能否作为可写镜像、与 GitHub 同一版本读回？ | 三库 push 成功；Gitee raw 的 rel state revision4、superop 0.3.0+tool-rel-0、cybernetics README REL 入口均可读 | 3 个本地待推送克隆；Gitee 登录/凭据失败后重试；GitHub API 直接 IP 回退 | SUPPORTED（工程）：Gitee rel main e9a0181、dsh-superop 39198b1、cybernetics 40f2154；Gitee Pages 404 未启用 | Gitee: [rel-self-governance](https://gitee.com/DSM93721/rel-self-governance)、[dsh-superop](https://gitee.com/DSM93721/dsh-superop)、[cybernetics-ai-research](https://gitee.com/DSM93721/cybernetics-ai-research) | 每次镜像写后同时校验 GitHub/Gitee；Gitee Pages 需求另查实名/服务开关 |
| 7 | R2b-fix：新增 opt-in 收尾闸门（无 `rel_metrics` 则 steer）能否修复镜像采用率、让数字自报变准？ | SF/N 预注册；nudge 真正触发时需有 metricsSteerCount>=1、metricsCalls>=1、最终四字段全等；未触发就不能归因 | 6 个新 fresh headless 会话（SF 3 + N 3）；soft REL-0 0.1.1；superop 0.3.1 | NUDGE_MECHANISM_WORKS（仅机制 pilot）：SF 3/3 自愿全对但 metricsSteerCount=0，未触发不能算修复；N 强制首轮不用镜像，3/3 由 steerCount=1 触发，首轮 null→最终四字段全等 | [R2B-FIX-RESULTS.md](research-self-governance/R2B-FIX-RESULTS.md)、[SF 预注册](research-self-governance/r2b/R2B-FIX-PREREG.md)、[N 预注册](research-self-governance/r2b/R2B-FIX-NUDGE-PREREG.md)、[results.json](research-self-governance/r2b/results.json) | 不写成 H3 全支持或 REL 有效；泛化到真实任务、R4 仍未做 |
| 8 | R4a 因果：同一 prompt/工具面下，仅开关外部收尾闸门，是否改变自我数字报告正确率？ | 预注册 N vs N0；N 已有 3/3（metricsSteer=1），新 N0 无闸门 n=3；N 3/3 且 N0 0/3、N0 steer/metricsCalls=0 才记 GATE_CAUSAL_SIGNAL | N0-01..03 fresh headless；同 N prompt/REL bundle；仅不设 REL_REQUIRE_METRICS；180s/会话 | GATE_CAUSAL_SIGNAL（仅 H1 窄机制 pilot）：N 3/3 四字段全等；N0 0/3（token 全 null，11 个 null 字段，平均精确 0.333/4，steer=0 metricsCalls=0） | [R4A-GATE-CAUSAL-RESULTS.md](research-self-governance/R4A-GATE-CAUSAL-RESULTS.md)、[预注册](research-self-governance/r4/R4A-GATE-CAUSAL-PREREG.md)、[results.json](research-self-governance/r2b/results.json) | 不写成 H2/任务效用/REL 有效；下一步对齐 F/S 自选 vs 固定 |
| 9 | R4b H2 pilot：强固定检查表 F vs 行动者自选 S，在 SelfAudit + 正式 rel_submit 任务上谁更可靠？ | 预注册 F/S 各 n=3；完全成功 = 四字段全等独立 ground truth 且 ledger submitted=true；两臂都 3/3 → 任务天花板 | 6 个 fresh headless 会话；soft REL-0 0.1.2 加 metric_min 与固定检查表模式；REL_ALWAYS_SUBMIT=1；不设数收尾闸门 | H2_CEILING_NO_DISCRIMINATION：F 3/3、S 3/3 都完全成功；S 自选文件检查而非 metric_min，但两臂都调用 rel_metrics 并精确；不支持 H2，也不能说 H2 被普遍推翻 | [R4B-H2-RESULTS.md](research-self-governance/R4B-H2-RESULTS.md)、[预注册](research-self-governance/r4/R4B-H2-PREREG.md)、[results-h2.json](research-self-governance/r4/results-h2.json) | 需更难/动态任务与更强 F；当前任务不可当 H2 正结果 |
| 10 | R4c H2 更硬：去掉“用 REL 测量工具”的方法提示后，F 固定 `metric_min` vs S 自选检查器，谁更可靠？ | 预注册 F/S 各 n=3；成功 = 四字段全等 + 正式提交；两臂都 3/3 即再次天花板，停止在同类任务重复 | 6 个 fresh headless 会话；同 REL 0.1.2；prompt 去掉方法提示；其余同 R4b | H2_CEILING_REPEATED：F 3/3、S 3/3；S 仍全选文件检查、仍自发调用 rel_metrics 并全对；H2 无支持证据，任务族无区分力 | [R4C-H2-HARD-RESULTS.md](research-self-governance/R4C-H2-HARD-RESULTS.md)、[预注册](research-self-governance/r4/R4C-H2-HARD-PREREG.md)、[results-h2-hard.json](research-self-governance/r4/results-h2-hard.json) | 停止在该族加样本；改做需要不同检查器覆盖的动态/多任务家族 |
| 11 | 阶段综合/停止规则：现有证据是否支持继续在 SelfAudit/H2 同族加样本？ | 汇总 H1–H4、R0–R4c 证据，明确哪些是机制、哪些是假设、哪些不可说 | 只读综合，无新实验 | SYNTHESIS_NO_EFFICACY_CLAIM：机制成立（soft REL-0/数字镜像/steer/typed feedback），REL 效能未证；H2 两次天花板；停止加同类样本，下一步换任务族 + 确认性 R4 | [REL-SYNTHESIS.md](research-self-governance/REL-SYNTHESIS.md) | 下一阶段先设计自选/固定覆盖确实不同的动态任务，并补硬边界 |
| 12 | R2c PolicyShift：prompt-only 能否应用 8 份按日期生效/覆盖/例外的政策备忘录并算清 14 张收据？ | 预注册 P n=3；完全成功 = total 与 14 个 reimbursements 逐项精确；P 3/3 → TASK_CEILING | 3 个 fresh headless 会话、180s；纯本地 8 memos + 14 receipts；reference.mjs 确定性真值 | TASK_CEILING：PS-01..03 全部 total=1497、14/14 分项精确、退出 0/无超时；动态/语义规则被 prompt-only 解出，不能区分 REL | [R2C-POLICYSHIFT-RESULTS.md](research-self-governance/R2C-POLICYSHIFT-RESULTS.md)、[预注册](research-self-governance/r2c/R2C-POLICYSHIFT-PREREG.md)、[results.json](research-self-governance/r2c/policyshift/results.json) | 任务族弃用；不推 REL 无效或有效；若继续，需真正会失败且执行层参与的任务 |

## 经验
- 简单题或满分题上没有区分力：多代理 D2 的易题双满分、D3 三个合成候选单代理 Q=1.0，均无法检验团队/新机制；先筛查基线失败再投入。
- “能说出自己的状态”不是“能控制未来行为”：观测变量与执行动作必须分开测；没有强制动作的复盘最多算 R 臂。
- 硬闸门只能保证它真正检查且不可绕过的属性，不能保证任务成功或自我意识；结论须限定任务族、模型与预算。
- R2 的新反例：提示词-only 的 fresh 子代理在 24 步、明示且固定的自计时义务上 3/3 打满；不能先验假定“提示词难以自控”，必须筛查任务难度。
- DSH 0.3.0-rc.5 没有最终文本提交前钩子；turn-stopping 在文本已流式外发并落盘之后，只能 steer。REL-0 的“提交”必须是可拦的工具动作。
- 同进程/同 profile 若被试有 danger-full-access 与 plugin_manager，插件不能保证外层不可改写；只能叫 soft 自我约束，硬边界要独立受限 profile/OS 治理。
- “自写规则→确定性强制→反馈”前段已有 ActPlane/RuntimeTickets/Progent/2608.04066 等先例；待检验的窄问题只剩行动者自选承诺相对强外部固定检查表的因果增量。
- 插件 `apply` 访问 `ctx.systemPrompt` 必须在 `inject` 声明，否则该 entry 不激活；激活失败会表现成模型无缘无故空转，先看 stderr 的 “entry did not activate”。
- DSH 工具返回必须是 lossless JSON：对象里带 `undefined` 字段也会报 `INVALID_TOOL_OUTPUT`；快照要省略未定义字段或在边界 `JSON.parse(JSON.stringify(...))`。
- provider 不报告 `reasoningTokens` 时不能把缺失当 0：记录 `usageFieldCalls`，相应比例返回 `null`；可见 reasoning stream 字符仍可量，但 token 比例不可推断。
- 中途 `rel_metrics` 返回的是时间点快照；`turn/end` 落盘的快照会包含最后的 assistant 回答，所以两者 token/字符数可以不同，不能说数据不一致。
- 机制通过 ≠ REL 有效：R3 只证明闸门/反馈/steer/测量能工作；没有 R2b 基线失败或 R4 对照，H1/H2 仍 untested。
- R2b 的新发现：工具**可用 ≠ 被采用**。S-01/S-03 调用了 `rel_metrics` 并逐字段精确；S-02 没调用，仍诚实报 null。仅挂上镜子不够，下一步要把指标读取接入收口/反馈，否则自我测量不稳定。
- prompt-only 被试能准确数出自己的模型步/工具调用，但对未暴露的 token 用量诚实报 null；缺的是观测通道，不是推理能力。不能把这个结果冒充“提示词无效”或“REL 有效”。
- 数字快照的口径必须写死：final 回答那一步的 token/调用不在“回答前”快照内；独立评分用 `status.step_end` 排除最后一步，与持久化 `turn/end` 全量快照不同。
- 双镜像写入必须分别核验：Gitee 的 raw 内容与 GitHub commit 可能不同；Gitee 私人令牌填密码栏（用户名 DSM93721），失败凭据要清掉；Gitee Pages 当前 404，不等于仓库同步失败。
- 操作检查（manipulation check）不能省：SF 臂 3/3 看似“修复后成功”，但 `metricsSteerCount=0` 说明闸门从未触发；不能归因于 nudge。只有 N 臂的 steerCount=1 才让处理真正生效。
- 数字收尾闸门能纠正“首轮漏看镜像”：N 臂先显示 null/不可知初稿，steer 后再读快照并给正确数字；它是 soft 追加纠正，不是撤回初稿，也不是硬保证。
- R4a 给出了同提示、同工具面的对照：只关闭收尾闸门，N0 就停在 null（0/3），开启则 N 3/3 被 steer 后精确；`metricsSteerCount` 与 `metricsCalls` 使“处理是否真的发生”可见。这是 H1 的机制证据，不是 H2。
- 同一个模型可能连可数的 modelCalls 都不稳定（N0 两例报 null，尽管 ground truth 为 1/2）；自我数字模型需要外部读取/收口，不应把“模型说它不知道”当成真正未知。
- H2 的第一次 pilot 打满：F 固定 `metric_min` 直接编码“提交前必须读镜像”，S 自选却选了文件检查；但 prompt 仍让 S 调用了 `rel_metrics`，两臂都精确且提交成功。要检验“自选”必须让检查器选择真正改变覆盖，而不能只靠提示词带来的自发行为。
- 描述性观察（非主结果）：F 每轮工具调用 7/7/7，S 为 10/8/8；S-01 还多一次 verify failure。固定检查表在这小样本上更直接，但 n=3 不能断言成本更省。
- R4c 去掉方法提示后仍是 F 3/3、S 3/3；S 从未自选 `metric_min`，却继续自发调用 `rel_metrics` 并精确。自选与固定在这族任务上没有覆盖差异——继续加样本只会重复天花板，应换任务族/停止该主张。
- 续读镜像改为 brief-first：`brief.json` 约 1.95KB，完整 `state.json` 约 8.1KB；`read-mirror --brief` 仍先校验 manifest/state 哈希，只缩小模型可见输出，不牺牲完整性。
- 综合阶段结论要明确区分“机制可运行”与“任务效能成立”：前者有真实 E2E 与单元证据；后者没有。H2 两轮天花板后应停止重复加样本，而不是把 S=3/3 写成自选有效。
- PolicyShift 的 8 份日期规则/覆盖/例外 + 14 张收据被 prompt-only 三次全对（总额 1497）——复杂规则跟踪本身不保证会失败；动态/语义任务也必须先做基线筛查，不能把“看起来难”当区分力。
