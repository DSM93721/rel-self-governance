# R1-HOOKS 独立复核（verify-hooks）

- 复核对象：`research-self-governance/R1-HOOKS.md`（下称"报告"），复核包 `R1-HOOKS-VERIFY-PACKET.md`。
- 安装：`@deepseek-ai/dsh` **0.3.0-rc.5**（`cordis_inspect Runtime.getVersion` 本次实测返回），profile `desktop`，Electron 打包 `app.asar`。路径前缀：
  - `P = C:\Users\<user>\AppData\Local\Programs\DeepSeek Harness\resources\app.asar\dsh\node_modules\@deepseek-ai`
  - `D = P\dsh\docs`（安装内文档）
  - `K = P\dsh-agent-preset\skills\dsh-doc\references`
- 方法：只读。`read` 直接读 ASAR 内 `src/*.ts`、README、docs；`cordis_inspect` 重新拉取 Host `Runtime.getVersion`、`Event.listEvents`（全量目录）、`Service.listService(tools / sandboxPolicy)`、`Tool.listTools`。**未安装插件、未注册监听器、未运行任何钩子实验**；除版本号、事件/服务/工具目录外，行为结论全部是源码/文档证据，不是运行实测。
- 证据等级：`[RV]` 本次运行时目录或契约直接返回；`[S]` 仅安装内源码/文档。

## 整体 verdict：**PASS-WITH-CORRECTIONS**

5 行摘要：
1. 报告的核心设计结论全部成立：没有最终自由文本的提交前硬钩子；`agent/turn-stopping` 在最终 `assistant/message` 提交且 `step/end` 之后运行，只能 steer 重开；guard/pre-execute/post-execute 的返回形状与拒绝路径描述准确；workflow 确在 host 侧直接 `startActivation`，绕过父工具闸门。
2. 更正的是一处引文行号（[R1-HOOKS.md:95](R1-HOOKS.md) 的 `storage-domain\README.md:7` 是语言导航行，正确位置是 :12/:28/:32/:129）和两处表述边界，**没有一条会推翻或改变 REL-0 的 MVP 设计**。
3. 报告没有把源码契约冒充运行实测：它明确自标"未独立复核/没有运行钩子实验"，本复核同样未运行。
4. 需要在设计里保留的限定：guard 必须同步（返回 Promise 会被当成拒绝对象）；pre-execute/wrapper 抛错产生 `final-result`，**绕过** post-execute（只有 post-execute 自身抛错才被收成 isError）；"workflow 绕过"指父层无法拦截子派生，不代表子代理自己的工具调用不过 guard。
5. REL-0 应继续按报告的"工具化提交 `rel_submit` + turn-stopping steer 追加纠偏"做，并在 `danger-full-access` + `plugin_manager` 存在的前提下如实标注为"自我约束（soft）"。

## 逐项判定（对照验证包 1–6）

| # | 结论 | 判定 | 关键原源 |
|---|---|---|---|
| 1 | 无最终文本提交前硬拦截；文本先发布，turn-stopping 在后且只能 steer | **VERIFIED** | `P\dsh-agent-loop\src\agent.ts:468,476-479,556-569,373-381`；`D\architecture.md:96-106,126`；`D\subsystems\core.md:1090`；`[RV]` Event 目录 |
| 2 | pre-execute 异步四态不可改参；guard 同步单调拒绝；拒绝成 isError 且仍走 post-execute；post-execute 可 accept/block＋附加 context | **VERIFIED**（附边界条件） | `P\dsh-tools\src\events.ts:8-41`；`contracts.ts:304-311,332-340,472-495,509-525`；`pipeline.ts:209-214,305-348,471-499,622-658`；`index.ts:583-600`；`batch.ts:252-269` |
| 3 | 可行方案是自定义 `rel_submit`＋turn-stopping steer，是"改道"不是拦截 | **VERIFIED**（设计推论，未实测） | 同 1、2；`agent.ts:378-384`；`P\dsh-tool-present\README.md:12,32,56` |
| 4 | 持久账本用 `ctx.storageDomain`，sidecar、不进会话日志、分叉/回放不自动复制 | **VERIFIED（内容）；CORRECTED（一处引文）** | `P\dsh-storage-domain\README.md:12,28,32,36-58,73,88-90,129,146-148`；`K\practices.md:7` |
| 5 | `subagent/start` 等是 emit；workflow 在 `host.ts` 直接 `startActivation`，绕过父工具守卫 | **VERIFIED**（附限定） | `P\dsh-workflow-ptc\src\host.ts:215-233`；`index.ts:36,109,139`；`P\dsh-subagent\README.md:49,53,59,63,76`；`[RV]` Event 目录 |
| 6 | 同进程、同 profile 插件不能独自保证"模型不可改自身检查器/权限" | **VERIFIED** | `[RV]` `Tool.listTools`；`K\host-plugin.md:38`；`[RV]` `Service.listService(sandboxPolicy)` |

---

## 1. 是否真的没有"最终文本提交前钩子" —— VERIFIED（没有）

**运行时证据** `[RV]`：`Event.listEvents`（Host，全量）没有任何 `final-answer*`、`agent/response`、`agent/final*`、`turn/before-end` 或 `turn/end` 监听事件。与"结束"相关的只有：
- `agent/turn-stopping`：mode **serial**，签名 `(this: Scoped<Agent>, payload: {agent; turn; signal}): Promise<void>|void`，无返回值通道、无 `next()`。
- `agent/assistant-stream`：mode **emit**，`payload.frame`，只观察。
- 另有 `im/before-send`（waterfall，`outgoing: ImOutgoing`，可替换 `outgoing.content` 或置 `outgoing.drop`）——它只门控 `ctx.im.send` 的 IM 出站发布，且其提供方包不在本安装 `@deepseek-ai` 目录内；它**不是**本 Web 会话最终答案的提交钩子，不能作为 REL-0 的依赖。报告未提它，不影响结论。

**源码顺序** `[S]`：`P\dsh-agent-loop\src\agent.ts`
- `:468` 每个 chunk 触发 `dispatch.emit('agent/assistant-stream', { frame })`；`:476-479` 消费完整流。即**流式帧在生成过程中已经对外发布**（文档 `D\architecture.md:106` 明说 Web Session-follow 适配器是该 live 事件的远端消费者，`:126` 明说 live UI 增量来自它）。
- `:556-565` 流结束后一次性 `live.settle('assistant/message', () => this.session.append('assistant/message', {...}, {surfaceOp:'append'}))`。
- `:568-569` 无 tool-call → `step()` 返回 `{kind:'completed'}`；`:566` `max-tokens` 同样返回；有工具调用则 `:572-579` 执行并返回 `null`/completed。
- `:373-376` 的 `finally` 先追加 `step/end`。
- `:378-381` 只有 `turnEnds && inbox.nextStep.length === 0` 才 `await this.dispatch.serial('agent/turn-stopping', {turn, signal})`；`:382-384` 之后重读 `inbox.nextStep`：非空则继续下一步（`target='next-step'`），空则 `break` → `:410` `turn/end`。

**结论**：最终文本在 turn-stopping 被 await 之前已经（a）通过 `agent/assistant-stream` 增量可见、（b）作为 `assistant/message` 记入日志。turn-stopping 没有撤回/替换文本的返回通道，只能 `agent.steer(...)` 在下一步追加纠偏（`K\practices.md:17` 也说明 guard 是同步拒绝、需要 await 的走 pre-execute；`:18` 说明 `agent.inject()` 进入下一 admitted step，不撤回）。文档 `D\subsystems\core.md:1090` 原文："Awaited before the boundary commits — a listener that objects steers (`agent.steer(...)`) and the machine re-reads its inbox"。注意它 await 的是 **turn 关闭边界**，不是消息的发布边界。

**时点细节（比报告更精确，供设计参考）**：
- 只要某一步产出工具调用，`turnEnds` 为 `null`，`:378` 不会触发 turn-stopping；它只在"无工具调用 / max-tokens / 工具 `concludeTurn()`"使 `turnEnds` 为真后触发。
- pre-step 被 reject → `:336-339` 直接 `turnEnds={kind:'blocked'}` 并 `return false`（不经过 `:378`），异常/取消路径也不经过。所以 turn-stopping 是"正常收尾检查点"，不是"失败兜底"。
- 生成的中间文本/推理同样经 `agent/assistant-stream` 外发，没有提交前审查。

## 2. guard / pre-execute / post-execute 的返回形状与行为 —— VERIFIED（附边界条件）

### 2.1 `tools/pre-execute`（waterfall）
- 签名与模式 `[RV]` `events.ts:8-18`；契约与运行时目录一致：`(this: Scoped<ToolsService>, exec: ToolExecution, next) => Promise<PreToolDecision>`，scope-filtered。
- 返回 `[S]` `contracts.ts:472-485`：`{kind:'allow'} | {kind:'deny'; reason; info?} | {kind:'cancel'} | {kind:'ask'; reason?: string; displayReason?: {en; ...}}`。JSDoc 明写 **"Input rewriting is excluded because arguments are already logged and presented."**
- 不可改参的运行时保证：`pipeline.ts:209-214` 在任何策略前 `deepFreeze` 参数快照；`contracts.ts:304-311` 参数跨 lossless-JSON 边界后深度冻结；`events.ts:20-29` 与 `contracts.ts:332-340` 规定 `ToolDispatchExecution` 只允许 wrapper 改 `signal`。没有"改参数后原样放行"的分支——结论成立。
- 行为 `[S]` `pipeline.ts:305-348`：pre-execute 先于审批解析（`ask` → `:318-320`、`serviceAsk` 在 `:568-609`；无审批服务→ deny `APPROVAL_UNAVAILABLE` `:572-577`）；`allow` 才 `checkGuards`（`:328`）；`cancel`→`toolAbortedBeforeDispatchResult`（`:325-326`）；`deny`/guard 拒绝→ `:329-339` 材质化为 `content:[{type:'text',text:'Error: '+reason}]`、`isError:true`、`error:{message:reason, info?}`，**不进入工具体**，且返回 `kind:'post-result'` → `batch.ts:176-179` → `complete()` `:475-499` → `postExecute`。

### 2.2 `ctx.tools.guard`
- `[RV]` 服务契约与 `contracts.ts:509-525`：`guard(guard: ToolGuard): () => void`；`ToolGuard = (execution: Readonly<ToolExecution>) => string | ToolGuardDenial | undefined`；`ToolGuardDenial = {reason: string; info?: ToolErrorInfo}`。
- **同步**：`index.ts:592-599` 直接 `const denial = guard(exec)`，无 `await`。若误写 async，Promise 被当作非字符串 denial 原样返回，`pipeline.ts:330` 解构得到 `reason===undefined` → 变成一条 "Error: undefined" 的拒绝。**设计约束：guard 绝不能 async。**
- 单调性/顺序：`index.ts:593` 依次检查 global 与继承层，先到先得；pipeline 仅在 pre-execute 最终为 `allow` 时检查（`:328`），因此别的 pre-execute 监听者不能把 guard 拒绝改回允许。报告"顺序无关的拒绝"成立。
- 拒绝同样走 `:329-339` 的 isError 材质化并经 post-execute；post-execute 只能换 `content` 或 `block`，**不能**把 `isError:true` 改成成功（给失败结果传 `value` 会抛 TypeError，`pipeline.ts:644-647`，随后被 `:496-497` 收成 isError）。报告"别用 post-execute 把拒绝翻成成功"成立。

### 2.3 `tools/execute`（waterfall）
- `[RV]`/`[S]` `events.ts:19-29`、`contracts.ts:332-340`：只允许替换 `signal`，注册表在进入工具体前会重新融合调用方 signal（`pipeline.ts:378-390`、`fuseToolSignals` `:858-885`）。不是语义闸门。报告正确。

### 2.4 `tools/post-execute`（waterfall）
- `[RV]` `events.ts:30-41`，形状与报告完全一致。`[S]` `contracts.ts:487-495` 三支：`accept` 换 `content`；`accept` 换 `value`（仅成功结果）；`block{feedback, info?, additionalContexts?}`。
- `[S]` `pipeline.ts:622-658`：`block` → `isError:true`、`content=feedback`、`error.message=failureMessageFromContent(feedback)`（空则 `'tool result blocked by post-execute policy'`，`:773-778`）、`error.info=decision.info`；同时带 `additionalContexts`。`accept` 同时给 `content` 与 `value`（以 `Object.hasOwn` 判定）抛 TypeError（`:637-639`）；给失败结果换 `value` 抛 TypeError（`:644-647`）。`additionalContexts` = 工具 `deferContext` 的 + 决策的（`:640-643`），经 `batch.ts:268` 汇总，`agent.ts:576-578` 在下一 step 前 splice 进 `next-step` inbox。
- typed failure 落盘 `[S]` `batch.ts:252-266`：`tool/result` 携带 `...result.error?.info ? {error: result.error.info} : {}`；`[RV]` `tool/result` 会话事件形状含 `error?: {name, code, reason?}`（`sandboxPolicy` 服务 referencedTypes 的 `SessionEventMap`）。报告正确。

### 2.5 边界条件（报告未写全，可能影响"用 post-execute 兜底"的设计）
- `post-result` 才进 post-execute；**`final-result` 绕过 post-execute**（`pipeline.ts:57-60, 471-480`）。产生 `final-result` 的情形包括：pre-execute 监听器自己抛错（`:345-347`）、`tools/execute` wrapper 抛错（`:448-449`）、调用源拒绝/参数非 lossless-JSON（`:253-267`）。因此：
  - 报告 `:41` "监听器抛错会被收成 isError" 对 post-execute 自身抛错成立（`:496-497`），对 pre-execute / execute-wrapper 抛错只说对"是 isError"，但**这类 isError 不经过 post-execute**，自然也不会带上 post-execute 的 `additionalContexts`。若 REL 依赖 post-execute 注入纠偏上下文，需知道存在这条旁路。
- `tools/result` 是 freeze 后 emit，监听器失败仅 warn（`pipeline.ts:535-554`），不能改结果。报告正确。

## 3. `rel_submit` 方案 —— VERIFIED（作为设计推论；未实测）

- `turn-stopping` 监听器里 `agent.steer(UserMessage)` 可行：`agent.ts:181-183` → `send(input,'next-step',true)`；运行中的 driver 在 `:382` 重读 `inbox.nextStep`，非空就进入下一 step；`turn/end` 只在空时发生。报告"有 steering 就再跑一步"与 `D\subsystems\core.md:1090` 一致。
- 但已发布的最终文本不能撤回（见第 1 节），所以这是"改道到工具 + 事后追加纠偏"，不是提交前拦截。报告已如此定性。
- `present` 方面 `[S]` `P\dsh-tool-present\README.md:32,46,56`：需要 agent Session、工作目录与打开的 turn；只接受 regular file（否则 `FsError` 类 code）；成功最终 `tools/result` 时才记 `deliverables/presented`，**blocked 的结果不发布声明**。因此"对 `present` 加 guard / post-execute block"确实能挡住交付声明；但 `present` 只是可选工具，模型直接写正文仍不受它约束。报告正确。
- 设计提示（报告中已隐含，此处点明）：任何未被 guard 的"出口"（`pwsh`/`write` 写文件、正文直接输出、workflow 内部子代理返回文本）都绕过 `rel_submit`；`rel_submit` 的强制力 = guard 覆盖的工具集合 ∪ 模型配合。

## 4. storageDomain —— 内容 VERIFIED；一处引文 CORRECTED

- `[S]` `P\dsh-storage-domain\README.md`
  - `:12` 读同步自内存态，每次写**后端确认持久化后**才 resolve，并按序发 `domain/changed`；**"does not add tools, prompts, or session events, so it remains invisible to the model and agent loop"**。
  - `:36` `defineDomain({name, version, tables:{...}, global?})`；`:38-45` 示例含 `domainTable(...)`；`:52-58` `open` / `table().put/get/update`、`domain.close()` 生命周期。
  - `:73` 失败码与 `domain/changed`；`:88-90` 内存权威、单一写链、`domain/changed` 不是事务参与者。
  - `:129` 模型看不到、无工具/提示/会话事件；`:146-148` 单进程可见、无跨表事务/二级索引/多段 key、无不兼容值迁移 runner。
- **CORRECTED（仅引文）**：报告 `:95` 写"（`README.md:7` 的日志优先原则）"，但 `README.md:7` 实际是 `English | [中文](README.zh.md)` 语言导航。支持该点的正确位置是 `README.md:12`、`:28`（"session sidecar metadata"）、`:32`（"Avoid it when the data belongs in a session event log — the session persistence seam owns that surface"）、`:129`，以及 `K\practices.md:7`（"The session log is the only source of truth… fork, resume, and replay derive from the log"）。
- **推断而非原文**："分叉/回放不自动复制、恢复会话要 reopen 并按 sessionId 重新关联"不是 README 的显式句子，而是由上列"sidecar 不产生会话事件"＋"fork/resume/replay derive from the log"推出的设计后果。作为设计前提是合理的，但若要写进结论，应标注"推断，待运行验证"（写账→fork/重开→读回）。报告 `:95` 的措辞基本如此，可接受。

## 5. 子代理 / workflow 绕过 —— VERIFIED（附限定）

- `[RV]` Event 目录：`subagent/start`、`subagent/end`、`subagent/provider-added`、`subagent/provider-removed` 均为 **emit**；没有 pre-create waterfall。`subagent/start` 的描述是"A provider established a published child"（事后通知）。`agent/created` 是 serial，但语义是"ready for per-agent initialization after factory setup"，不是创建设决。
- `[S]` `P\dsh-workflow-ptc\src\host.ts:215-233`：`startChild()` 直接 `await this.subagents.startActivation({provider: this.provider, label, delivery:'caller', signal, cwd, prompt:[{type:'text',text:request.prompt}], parent: this.parent, outputSchema?, agentOptions?})`——不经过任何 tool dispatch / `ctx.tools.execute`，因此不会触发 `tools/pre-execute`、`ctx.tools.guard` 或 `tools/post-execute`。父代理对 `workflow` 这个**工具调用本身**的 guard 仍然有效（它是正常的 model tool call）；拦不到的是脚本里每次 `agent()` 派生。报告 `:110` 的表述准确。
- `[S]` 默认 provider：`index.ts:36` 是 JSDoc 注释（"(default `spawn`)"），实际默认值在 `:109` `provider: z.string().default('spawn')`，解析在 `:139`、使用在 `:218-233`。报告引 `:36` 不算错，但 `:109` 更硬。
- `[S]` `P\dsh-subagent\README.md`：`:49` maxDepth 默认 1、0 禁止、由工具继承；`:53-59` `maxActiveSubagents` 默认 8、按树计、满额 `ACTIVATION_LIMIT_REACHED`；`:63` `startActivation` 返回 `{childId,name,messageId?,result,dispose}`，`delivery:'caller'` 不给父发完成通知；`:76` 未指定 preset 时本地子加入父当前 preset revision。与报告一致。
- **限定 1**：workflow 子代理默认 provider `spawn`、未给 `agentPreset`，按 `README.md:76` 会加入父当前 preset revision → 它们**自己**的工具调用若命中同一 guard 仍会被拒。所以"绕过"的准确范围是"父层对子派生的拦截"，不是"子代理的工具调用不过 guard"。
- **限定 2**："替换 provider（同名覆盖行为未验证）"报告已标未验证；本复核未验证。MVP 若采纳"禁 workflow"，还需验证：在插件 Host 作用域注册的 `restrict({deny:['workflow']})` 是否同样覆盖子代理（子代理是否继承该 scope）；本复核未测。

## 6. 外层不可改写边界 —— VERIFIED

- `[RV]` `cordis_inspect Tool.listTools` 本复核会话返回工具表含：`plugin_manager`、`cordis_inspect`、`pwsh`、`read`、`write`、`edit`、`apply_patch`、`subagent`、`subagent_fork`、`workflow`。会话运行上下文给出文件策略 `danger-full-access`；`plugin_manager` 工具描述自述"Every action requires danger-full-access permission or approval"→ 在本会话可用（不需审批）。
- `[S]` `K\host-plugin.md:38`："For a packed or published bundle, verify the actual packed file list. Local directory installation links the checkout instead"——本地目录安装是 link；`:75-77` 描述 `install_bundle`/`set_plugin` 的生效与重组合行为（与报告 §7 一致）。
- `[RV]` `Service.listService(sandboxPolicy)`：`resolve` 是"the fully resolved per-call mode and absolute workspace root"，由"Tool layers call resolve for each execution"；Workspace Root 是 `workspace-write` 的边界；Windows 上额外授予的目录"only harness file tools honor extra grants; process permissions stay unchanged"。它是给工具层调用的能力，不是插件进程/`plugin_manager` 不可改写的边界。
- 因此报告"同进程、同 profile 插件不能独自保证模型不可改自身检查器/权限""本会话不满足外生条件"成立；在 `danger-full-access` 下模型还能直接写 `storageDomain` 后端文件（账本），报告的"soft"定位是对的。

## 其他更正 / 精度说明（不影响设计结论）

- **C1（引文错误）**：报告 `:95` `storage-domain\README.md:7` → 应为 `:12/:28/:32/:129`（辅以 `K\practices.md:7`）。
- **C2（引文不贴切）**：报告 `:24` 用 `pipeline.ts:305-308` 支持"exec 只读且不能改参数"——`:305-308` 只是 `prepare()` 入口；直接证据是 `events.ts:19-29`、`contracts.ts:332-340`，以及 `pipeline.ts:209-214`（deepFreeze）与 `:378-390`（signal 融合）。
- **C3（表述不全）**：报告 `:41` "监听器抛错会被收成 isError"——post-execute 自身抛错是（`:496-497`→isError，带 post-execute 的 additionalContexts 丢失）；pre-execute/execute-wrapper 抛错是 `final-result` isError、**绕过** post-execute。建议在报告里补一句。
- **C4（建议显式写进设计）**：guard 的"同步"是硬性的：async guard 不会被 await，会被当作 denial（`index.ts:595-596`）。报告 `:29` 已说"同步，不能 await"，MVP 实现时应加类型/运行期断言。
- **C5（引文精度）**：报告 `:110` `workflow-ptc\src\index.ts:36` 为 JSDoc；默认值实际在 `:109`。
- **精度说明**：报告 `:13`/`:82` 的"先追加/流式发布"更准确的时序是：生成中先经 `agent/assistant-stream` 流式外发（`:468`），流结束后一次性 append `assistant/message`（`:556-565`），再 `step/end`（`:373-376`），再 `turn-stopping`（`:378-381`）。结论不变。
- **精度说明**：报告 `:115` "同名在同一注册表重复注册失败"——`[RV]` tools 服务契约的准确说法是：同一 scope 内重复、或与 inclusion 同名失败；更近 scope 可遮蔽更远 scope。报告 `:24` 也写"同名重复注册会失败"，用于"只能注册新名字"的论证仍然成立（同 scope 内）。

## 未能独立验证 / 建议的最小实验

- 本复核**没有运行**任何插件、监听器或 steer 实验；"steer → 新 step"、"文本在 turn-stopping 前已显示"来自源码与 `D\architecture.md:106,126`，未抓屏实测。
- "guard 拒绝结果经 post-execute 后最终 `tools/result` 的 isError 落盘"是源码链路（`pipeline.ts`→`batch.ts`→`agent.ts`），未实跑。
- storageDomain 在 fork/重启后的实际行为、workflow 子代理是否继承 Host 作用域 restrict/guard，均未验证（报告 §9 已列为开放问题）。
- 本文件之外未修改任何文件（包括 `R1-HOOKS.md`）；仅使用了 `%TEMP%` 下的只读探针脚本读取 ASAR 目录（非工作区交付物）。
