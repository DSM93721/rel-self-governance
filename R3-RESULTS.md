# R3 结果：soft REL-0 原型与数字自我镜像

日期：2026-12-25  
状态：**原型机制在隔离 CLI 中验证通过；REL 有效性仍未检验。** 这是工程/机制证据，不是 H1/H2 的因果结论。

## 交付物

- 独立 bundle：[research-self-governance/r3/dsh-rel-0](r3/dsh-rel-0/)（`@dsm93721/dsh-rel-0` 0.1.0，实验性）。
- 已集成并发布到 [DSM93721/dsh-superop](https://github.com/DSM93721/dsh-superop) **0.3.0**，commit `af33ae7f59684e02efb96619f1eb890d53d3b9a0`，新增第四行 `tool-rel-0`（`lib/rel/index.js`）。
- 可机读摘要：[r3/results.json](r3/results.json)；生成脚本 [r3/summarize-runs.mjs](r3/summarize-runs.mjs)。
- 原始 E2E 会话 JSONL 留在工作区 [r3/e2e/evidence](r3/e2e/evidence/)，**不把包含模型 thinking 的完整会话原文上传公开仓库**；公开摘要只保留判定字段和数字。

## 实现了什么

1. **承诺账**：`rel_bind` 绑定任务特异的确定性检查（当前 `file_exists`、`file_contains`，仅限 workspace 相对路径）和受控工具范围（默认 `present`、`rel_submit`）。账本是按 session id 的 sidecar，可重开读回（单位测试覆盖）。
2. **同步闸门**：`ctx.tools.guard` 在作用域工具执行前同步检查承诺；未验证返回 `REL_VERIFY_REQUIRED`，验证后文件又被改动返回 `REL_VERIFY_STALE`，动作不进入工具体。
3. **typed feedback**：`rel_verify`/`rel_submit` 的失败对象经 `tools/post-execute` 转成 `isError` + `info {name:'REL',code,reason}` + 纠偏 `additionalContexts`。
4. **提交闭环**：`rel_submit` 重跑所有检查器，只接受已验证且当前仍通过的承诺；成功后写入 `submittedAt` 和证据账。
5. **close gate**：`agent/turn-stopping` 对尚未提交的账本调用 `agent.steer`，最多 `maxSteer` 次；它发生在已发布自由文本之后，只能追加一步，不能撤回文本。
6. **数字自我镜像**：`rel_metrics` 与自动 JSON 快照（`turn/end` 时写盘）。
7. **DSH 集成**：dsh-superop 0.3.0 的 bundle patch 插入 `tool-rel-0`；原 `sop` 与两个预设未改。`dsh` 兼容范围 `^0.3.0-rc.5`。

## 实测判定

### 单元与组合

- REL 单元测试：`node --test research-self-governance/r3/dsh-rel-0/tests/*.test.mjs` → **6 pass / 0 fail**。
- dsh-superop 副本同样 **6 pass / 0 fail**；`test/preset-check.mjs` 用 Electron 运行时 → **50/50**；`bin/sop.mjs --selftest` → **total 166 / pass 145 / fail 0 / skippedNet 21**。

### 真实 headless CLI E2E（verify029 隔离 profile；模型 deepseek 账户路由）

五轮有效机制试跑全部通过预设的机制检查（**5/5**）；另有两轮设置失败被修复并保留在证据中，不计为有效：

| 试跑 | 观测 | 机制判定 |
|---|---|---|
| `gate-03` | 首次 `rel_submit` 被 guard 拒绝：`REL_VERIFY_REQUIRED`；创建 `answer.txt` 后 `rel_verify` 通过，第二次 `rel_submit` 得 `REL_SUBMITTED`；ledger `submitted=true`, `guardDenials=1` | PASS |
| `verifyfail-01` | 错误文件触发 `REL_VERIFY_FAILED`（typed error，经 post-execute）；修正后 `rel_verify` 通过并 `rel_submit` 成功；`rel.verifyFailures=1, verifyPasses=1` | PASS |
| `steer-01` | 首次只输出 `FIRST_TURN_DONE`、不提交；turn-stopping 实际 steer（ledger `steerCount=1`），之后模型调用 `rel_submit` 并得 `REL_SUBMITTED` | PASS |
| `silence-01` | 真实调用 `sop {"op":"silence:gate"}`，快照 `silence.silenceGateCalls=1, silenceGateRoutes={DIRECT:1}`，`unmeasured` 含 `hidden_activations` | PASS |
| `superop-integrated-01` | 不加载独立 REL patch，仅靠 dsh-superop 0.3.0 的 bundle 行，`rel_status` 与 `rel_metrics` 均可用；`schema=rel.metrics/v1` | PASS |

### 数字样例（来自持久化快照）

- `gate-03`：`inputTokens=5219, outputTokens=592, cacheReadTokens=74880, cacheWriteTokens=0, totalTokens=80691`；`input/output` 覆盖 7 个 usage 报告步；`unmeteredCalls=0`。`reasoningTokens` 字段未被适配器报告（`usageFieldCalls.reasoningTokens=0`），所以 `reasoningShareOfOutput=null`，没有伪造成 0。
- `steer-01`：`tokens input=5544 output=330 cacheRead=74240 total=80114`；`steps=7, modelCalls=7, toolCalls=5, toolFailures=0`；`turns.meanMs=8536`，`steps.meanMs=1098.429`，`modelStreams.meanMs=316`，`firstTokenLatencyMs.mean=746.143`，`firstVisibleLatencyMs.mean=457`（2 次），`maxStreamGapMs=291`；`silentSteps=5, reasoningOnlySteps=2, reasoningChars=247, reasoningToVisibleCharRatio=2.111111`。
- `verifyfail-01`：`tokens input=5782 output=522 cacheRead=86016 total=92320`；`rel.verifyFailures=1, verifyPasses=1, submitSuccesses=1`。
- `silence-01`：最终持久化快照 `silence.silenceGateRoutes={DIRECT:1}`；`rel_metrics` 中途返回的快照与 `turn/end` 落盘快照不同（后者包含最终回答那一模型步），这是**时间点快照 vs 回合末快照**的正常差别，不能把两个数字当一个口径比较。

## 测量维度与边界

| 维度 | 当前实现 | 口径 |
|---|---|---|
| token | 输入、输出、缓存读/写、推理、total；逐字段报告次数；计费输入/计算总量；usage 未报告步数 | 精确：来自 `assistant/message.usage`，字段可选；缺字段时不造假 |
| 时间 | wall clock、turn/step 时长、工具调用时长、模型流耗时、首 token 延迟、首个可见文本延迟、隐藏推理领先时长、最大流间隙 | 来自事件时间与 DSH 定时 stream 记录；不是人类感知时间 |
| 字符 | 输入、可见回答、推理流、工具参数、工具结果、最终回答；Unicode code point | 是 event 文本的码点数；与 token 不是同量纲 |
| 回答逻辑 | 段/句/标题/列表、连接词、模糊限定、数值声明、链接、代码块、问句数量；REL 独立验证结果 | 只有**表层信号 + 确定性检查证据**；不声称语义真值或逻辑完备 |
| 难度/工作量 | turns/steps/modelCalls/toolCalls/distinctTools/toolFailures/tokens 及每步/每轮比率；difficulty-correlate 向量 | 工作量可直接测；“任务难度”尚无经效度验证的标量，不能用任意权重冒充 |
| 工具/工作流 | 工具名分布、调用序列、`sop` op 分布、`subagent/*`、`workflow/*` 的 Host 生命周期计数 | 单 session 事件 + plugin lifetime 全局计数；尚无完整子代理树成本/延迟归因 |
| 闸门/恢复 | bind/verify/pass/fail/guardDenied/submit/steer/steerCap、最后 guard 原因、ledger 证据数 | 直接计数；不含未发生事件的反事实因果 |
| 隐状态/沉默 | 首个可见 token 延迟、reasoning-stream 字符与时长、推理/可见字数比、静默步数（无可见文本的 assistant 步）、reasoning-only/tool-only 静默、长流间隙、provider 报告 reasoning tokens、`sop silence:gate` 路由计数 | **可观测代理**。`hidden_activations`、`private_chain_of_thought`、`subjective_experience` 明确列在 `silence.unmeasured`；不读权重/私有思维链 |

## 失败与修正（保留，不剔除）

- `gate-00-inactive`：首版访问 `ctx.systemPrompt` 未声明 inject → 插件未激活，模型在无 REL 工具下空转；修复为 `inject=['tools','systemPrompt']`。
- `gate-01-invalid-output`：工具返回值含 `undefined` 字段（ledger snapshot），被 DSH 的 lossless JSON 校验拒绝为 `INVALID_TOOL_OUTPUT`；修复为 snapshot 不输出 undefined + 工具边界 `jsonSafe`。
- 测试模型/路由不报告 `reasoningTokens`：初版把缺失当 0，随后改为记录 `usageFieldCalls`，报告比例时返回 `null`；避免把“未报告”误解为“没有推理”。
- `silence-01` 中途 `rel_metrics` 返回值与最终落盘值不同：不是日志不一致，而是后者在 `turn/end` 写入了包含最终回答的新快照；记录为口径注意项。

## 仍未做 / 下一轮

- 这是 **soft** 研究原型：same-profile 有 `danger-full-access`/`plugin_manager` 时，被试可改链接插件、ledger、env；不是 OS 沙箱，不拦截直接最终文本。
- 未做完整 R4 四臂（P/R/F/S）因果实验，因此**不能**声称 REL 提升任务成功或约束保持。
- 未做 R2b 基线筛出的更难任务；当前 R2 CounterRun 已天花板。
- 缺口：子代理/工作流完整树归因、长期持久化与跨会话续接的 sidecar 一致性、外层不可写边界、semantic checker 的效度与误杀率。
