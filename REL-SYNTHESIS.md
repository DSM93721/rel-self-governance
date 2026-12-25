# REL 阶段综合判定：机制成立，效能未证；H2 两次天花板

日期：2026-12-25  
范围：R0–R4c，所有实验均为隔离 CLI 的 soft 原型 pilot；证据与原始数据链接在各节。

## 一句话

**在 DSH 0.3.0-rc.5 上，可以把“自我约束/自我数字镜像”做成确定性的运行时回路；但这不等于 REL 提升了任务成功、约束保持或智能水平。**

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

明确不测：隐藏激活、私有思维链、主观体验。provider 未报 `reasoningTokens` 时比例为 null，不伪造 0。答案逻辑信号不是语义真值；难度是相关向量，有待效度验证的标量尚不存在；子代理/工作流目前只有计数，没有完整树成本归因。

## 产品/工程结论

- soft REL-0 当前 0.1.2，已集成进 [dsh-superop 0.3.2](https://github.com/DSM93721/dsh-superop)：`rel_bind`/`rel_verify`/`rel_status`/`rel_submit`/`rel_metrics`，支持文件检查、`metric_min`、固定检查表模式、数字收尾闸门。
- 仍为 soft：同 profile 有写权限的模型可改 ledger/plugin/env；`storageDomain` 持久化、外层不可写 profile/OS 边界、跨会话恢复均未在确认性实验中验证。
- 镜像：GitHub Pages 与 Gitee 三个仓库可读回同一版本；日常续读用 `brief.json`/`read-mirror --brief`（约 1.95KB，完整 state 约 8.5KB），原始会话 JSONL/thinking/stderr 只留本地。

## 下一步（不是继续加样本）

1. **换任务族做 H2**：需要动态约束或多任务家族，其中自选检查器与固定检查表的覆盖确实不同；或使用低信息预算，让“选哪些检查”影响结果。不要再重复 SelfAudit。
2. **把收尾闸门泛化到真实任务**，测任务成功/违规/恢复/成本，而不只是自报数字；硬边界先补上。
3. **R4 四臂确认性实验**（P/R/F/S）仍未做。H1 仅有 micro-test，H2 为 ceiling pilot，不能标为确认。
4. 如果要继续 AGI/ASI 方向的宏大主张：目前最多只能说“可执行的自反回路是通用智能体能力的候选构成部件”，不能说已经证明 agent 是 AGI 的一部分或已实现自我意识。

## 结论

这阶段最扎实的成果是 **一个可审计的运行时自缚/数字镜像原语，以及一组能区分“机制存在”与“任务效用成立”的实验**。负面结果同样重要：简单任务上 prompt-only 会打满；只有执行层闸门在强制触发时改变了结果；自选检查器没有优于强固定检查表；可用镜像不保证被使用。REL 效能仍未证，下一阶段必须换任务族并做确认性四臂，而不是在已天花板的任务上继续堆 n。
