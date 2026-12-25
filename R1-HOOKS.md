# R1 · DSH 钩子与权限面审计（REL 用）

- 对象：DeepSeek Harness `0.3.0-rc.5`（`cordis_inspect Runtime.getVersion`），profile `desktop`，Electron 打包 `app.asar`。审计日期 2026-12-25。
- 方式：只读。`cordis_inspect` 实时目录/契约 + 读安装内 `src/*.ts`/`README.md`。**没有安装插件、没有注册任何监听器、没有运行钩子实验。**
- 标记：`RV` = 本会话运行时自省直接看到的契约/版本/条目；`S` = 仅安装内源码或文档；`NF` = 未找到。行为结论即使契约是 RV 也仍是 S。
- 复核状态：**未独立复核**（单代理只读核对；长上下文结论在交付/写入账本前未由全新 subagent 重读原源）。主代理若要当决策依据，建议先做第 9 节的最小实验。
- 路径前缀（下文绝对路径的缩写）：
  `P = C:\Users\<user>\AppData\Local\Programs\DeepSeek Harness\resources\app.asar\dsh\node_modules\@deepseek-ai`
  `K = C:\Users\<user>\AppData\Local\Programs\DeepSeek Harness\resources\app.asar\dsh\node_modules\@deepseek-ai\dsh-agent-preset\skills\dsh-doc\references`

## 0. 先给结论

1. **没有可直接拦“最终回复文本”的提交前钩子。** 助手消息先 `session.append('assistant/message')` 并流式发布，之后才轮到 `agent/turn-stopping`（S：`P\dsh-agent-loop\src\agent.ts:556-565`、`:378-382`）。`turn-stopping` 能让回合**重新打开**（`agent.steer`），但不能撤回已提交文本。
2. 最强的合法工具闸门是 `ctx.tools.guard`（同步拒绝，必定不进入工具体）；`tools/pre-execute` 可异步 allow/deny/cancel/ask，但**不能改写参数**；`tools/post-execute` 能改写/阻断结果并附加纠偏上下文。拒绝会变成普通 `isError` 工具结果，且仍会经过 `tools/post-execute`。
3. “提交前强制”今天可行的最窄实现：把交付动作收口到一个自定义工具（如 `rel_submit`），用 guard 拦未验证的关键动作、由 `rel_submit` 做最终校验并放行；再用 `agent/turn-stopping` 对“未通过 `rel_submit` 就想用文本收尾”的回合 `steer` 回去。这是**把最终交付改道到工具**，不是拦截自由文本。
4. “不可自我改写的外层权限”**不能由同进程、同 profile 的插件独自保证**。本会话运行时工具表含 `plugin_manager`、`apply_patch`、`write`、`edit`、`pwsh`，且文件策略为 `danger-full-access`；开发式本地安装还是 link 到工作区（`K\host-plugin.md:38`）。需要用户侧安装/OS 权限/沙箱边界，见 §7。

## 1. 工具执行面

### 1.1 `tools/pre-execute`（工具前闸门）
- 签名（RV 目录 + S）：`'tools/pre-execute'(this: Scoped<ToolsService>, exec: ToolExecution, next: () => Promise<PreToolDecision>): Promise<PreToolDecision>`，waterfall，scope-filtered（按 `exec.agent`）。证据：`P\dsh-tools\src\events.ts:18`；`P\dsh-tools\src\pipeline.ts:314-316`。
- 返回：`PreToolDecision = {kind:'allow'} | {kind:'deny'; reason: string; info?: ToolErrorInfo} | {kind:'cancel'} | {kind:'ask'; reason?: string; displayReason?}`；`ToolErrorInfo = {name: string; code: string; reason?: string}`。证据：`P\dsh-tools\src\contracts.ts:376-388,481-490`；运行时 `Event.listEvents(event:'tools/pre-execute')` 的 referencedTypes。
- 行为（S）：`allow` 才继续跑同步 `ctx.tools.guard`；deny/cancel/ask 物化为 `isError` 结果（文本 `Error: <reason>`），不进入工具体；`ask` 无审批支持时按拒绝。证据：`pipeline.ts:318-343`；`tools/pre-execute` 运行时描述。
- **不能改写参数**：契约里没有改参数分支；`exec` 是输入快照且字段 readonly，`ToolDispatchExecution` 只允许 wrapper 改 `signal`（`events.ts:20-29`；`pipeline.ts:305-308`）。要“先规范化参数再执行”只能：注册一个**新名字**的包装工具（同名重复注册会失败，`P\dsh-tools\src\registry.ts:20`），或拒绝并让模型重试。没有“改参数后原样放行”的原生钩子（NF）。
- 风险：异步监听必须观察 `exec.signal`（`events.ts:10-13`）；waterfall 改写依赖注册顺序（`K\practices.md:10`）。

### 1.2 `ctx.tools.guard`（要“与顺序无关的拒绝”用这个）
- 签名（RV 服务契约）：`guard(guard: ToolGuard): () => void`；`ToolGuard = (execution: Readonly<ToolExecution>) => string | ToolGuardDenial | undefined`；`ToolGuardDenial = {reason: string; info?: ToolErrorInfo}`。证据：`P\dsh-tools\src\contracts.ts:517-524`；`cordis_inspect Service listService(service:'tools')`。
- 行为（S）：仅当 pre-execute 返回 `allow` 时被检查；返回拒绝后同样物化为 `isError` 结果，工具体不执行（`pipeline.ts:328-340`）。**同步**，不能 await；需要等待的检查走 `tools/pre-execute` 的异步监听或独立“验证工具”。
- 风险：拒绝结果仍会经过 `tools/post-execute`（`pipeline.ts:57-60,328-340`），所以其他 post-execute 监听者可改写它的展示内容；但已无法让工具体重跑。不要用 post-execute 去“把拒绝翻成成功”。
- 安装位置（S，实践文档）：per-agent 注册挂 `agent.ctx` 并在插件 side 保留 disposer，卸载插件不会自动清 `agent.ctx`；`practices.md:8,17,19`。

### 1.3 `tools/execute`（围绕 dispatch）
- 签名（RV）：`'tools/execute'(this: Scoped<ToolsService>, exec: ToolDispatchExecution, next: () => Promise<ToolExecutionResult>): Promise<ToolExecutionResult>`。只供超时/重试/指标包装；**wrapper 仅可改 `exec.signal`**，注册表会重新融合调用方 signal。证据：`events.ts:20-29`。不适合做语义闸门（改写返回值不是受支持用法）。

### 1.4 `tools/post-execute`（工具后处理）
- 签名（RV）：`'tools/post-execute'(this: Scoped<ToolsService>, exec: ToolExecution, result: Readonly<ToolExecutionResult>, next: () => Promise<PostToolDecision>): Promise<PostToolDecision>`。
- 返回（RV referencedTypes）：`{kind:'accept'; content?: ContentBlock[]; value?: never; additionalContexts?} | {kind:'accept'; value: JsonValue; content?: never; additionalContexts?} | {kind:'block'; feedback: ContentBlock[]; info?: ToolErrorInfo; additionalContexts?: UserMessage[]}`。
- 行为（S）：`accept` 可只换 `content` 或只换成功结果的 `value`（两者同给、或给失败结果换 value 会抛 TypeError）；`block` 把结果变成 `isError:true`，`content=feedback`，`error.message=feedback` 的文本，`error.info=info`。`additionalContexts` 进入本批 FIFO，由 loop 插进下一 step 的 inbox。证据：`pipeline.ts:622-658`；`P\dsh-agent-loop\src\agent.ts:576-578`。
- typed failure 落盘（S）：`tool/result` 会话事件带 `error: result.error.info`。证据：`P\dsh-tools\src\batch.ts:256-259`；`tool/result` 的会话事件形状含 `error?: {name, code, reason?}`（运行时 `listService(sandboxPolicy)` 的 referencedTypes `SessionEventMap`）。
- 风险：监听器抛错会被收成 `isError`；顺序敏感；适用于“纠偏反馈/结果改写”，不要拿它当唯一硬闸门。

### 1.5 观察与 PTC
- `tools/result`（RV，emit）：最终冻结结果的只读观察，监听器失败被隔离；用于审计/证据账，不能改结果。证据：`events.ts:42-49`。
- `tools/change`（RV，emit）：工具注册/限制/根注册表变化。
- `tools/ptc-dispatch-log`（RV，waterfall）：只替换 `run_code` 子派发的**持久日志副本**内容；PTC 程序调用还带 `exec.parent` 标记（`P\dsh-tools\src\contracts.ts:268-277`）。本会话工具表没有 `run_code`；若试验用 PTC 预设，需另验内层调用是否全部过 pre-execute/guard。
- 文件层另有 `fs/write-intent`、`fs/edit-intent`、`fs/delete-intent`（RV 事件目录，waterfall/single-slot，针对 `FileSystem` 服务）。本轮未核对返回结构、也未核对是否覆盖 bash/pwsh 直接写盘——不作为 MVP 依赖。
- 参数改写：NF。工具前拦截：有；工具后改写：有；工具前改参数：无。

## 2. 模型步骤与提示/状态注入

### 2.1 `agent/pre-step`（每步进入前，可换消息或拒绝）
- 签名（RV）：`'agent/pre-step'(this: Scoped<Agent>, payload: {agent; messages: UserMessage[]; turn; step; signal; modelSelection}, next: () => Promise<PreStepDecision>): Promise<PreStepDecision>`；`PreStepDecision = {kind:'reject'} | {kind:'enter'; messages: UserMessage[]; startsRequestSeries?: true}`。证据：运行时 `Event.listEvents('agent/pre-step')`；`P\dsh-agent\src\runtime-types.ts:340-351`；`P\dsh-agent-loop\src\agent.ts:286-311`。
- 行为（S）：先 `inbox.claim` → `systemPrompt.assemble` → waterfall；默认 `next()` 把运行上下文渲染后并入 `messages`。监听者可替换“进入本步的 inbox 消息”或拒绝本步（拒绝→回合 `blocked`，`agent.ts:335-339`）。**不能**改已有对话/系统提示/工具 schema；能改的只是 `messages` 这一批 user 消息。`modelSelection` 是 readonly，单步模型选择在之前已捕获。

### 2.2 提示注册：`ctx.systemPrompt.*`
- `section(section: PromptSection): () => void`；`PromptSection = {name; order; text: string | ((ctx: AssembleContext)=>string); interpolate?; complete?; replacement?; retirement?}`。证据：`P\dsh-system-prompt\src\index.ts:66-101,550`；RV 服务契约。
- `context(context: PromptContext): () => void`；`PromptContext = {name; order; text; interpolate?; required?}`，是“物化为持久 user 角色快照的动态上下文”。`index.ts:113-125,595`。
- `variable(name, provider)`、`assemble()`、`refreshContext()`、`suppressRuntimeContext()`：`index.ts:640-664,803`；RV 服务契约。
- `system-prompt/assemble`（RV，waterfall）：`(assembly: PromptPresentation, context: AssembleContext, next)`。但**有 complete section 时 waterfall 之后会恢复它**，监听器不能往该 scope 的系统提示里加/改文本；官方实践明确“不要监听它来加提示或改工具”。证据：`index.ts:30-42`；`practices.md:17-18`。→ REL 不用它注入，改用 `section()/context()`。
- 工具随附提示：`ToolDefinition.guidance` 只在该工具可用时渲染（`P\dsh-system-prompt\README.md:74`）。

### 2.3 放上下文/唤醒：`agent.inject` / `steer` / `followup`
- `Agent` 形状（RV 契约 + S）：`readonly session: Session`、`readonly ctx: Context`、`readonly model`、`readonly inbox`、`readonly status`；方法 `send`、`followup(UserMessage)`、`steer(UserMessage)`、`inject(UserMessage)`、`cancel`、`whenIdle`、`runMaintenance`。证据：`P\dsh-agent\src\runtime-types.ts:190-271`。
- `inject`：排到下一步 inbox、**不唤醒**；call time 即记 `agent/inbox/spliced`，若 pre-step 已 claim 本批则会错过，等后续 step/唤醒。`steer`：最近一步、会唤醒；`followup`：新一轮。证据：`runtime-types.ts:247-271`；`P\dsh-agent-loop\src\agent.ts:168-187`；`practices.md:18,29`。
- 风险：`inject` 不能保证“这一轮模型马上看到”；要求模型必须看到的纠偏用 post-execute 的 `additionalContexts` 或 `turn-stopping` 的 `steer`。

### 2.4 provider 请求层
- `llm/stream`（RV，waterfall）：`(this: LlmRuntime, options: GenerateOptions, next: () => AsyncIterable<StreamChunk>): AsyncIterable<StreamChunk>`。**loop 构造的请求深冻结，监听器只读、永不改写**（改会抛）。可包流/直接 yield 自己的 chunk（short-circuit）。证据：`P\dsh-llm\src\index.ts:66-78`；`GenerateOptions` 见 `P\dsh-llm\src\types.ts:564-606`。
  → “provider request hook 注提示”对 loop 请求不可行（S）。用流包装改写模型输出不属于受支持用法，会绕过“模型所见纯由会话日志决定”的原则，不推荐进 MVP。
- `agent/request`（S；**运行时 event 目录未列出**）：`(payload:{agent,turn,step,signal}, next) => Promise<LlmCallConfig>`；源码注明 **deprecated，不能改 messages**，只能换调用控制参数且必须保留 provider/model/effort。证据：`P\dsh-agent\src\runtime-types.ts:352-374`；`agent.ts:613-621`。不当提示入口。
- `llm-pi-ai/request-headers`（RV）：只管 pi-ai 推理的 HTTP 头，与提示无关。

### 2.5 步骤后观察
- `agent/assistant-stream`（RV，emit）：实时 stream 帧，仅观察。
- `agent/status`、`agent/error`、`session/event`（RV，emit）：观察型；`session/event` 是提交后 fire-and-forget；`session/flush`（RV，parallel）是等待式持久化检查点，但**无否决权**。
- `agent/request-error`（RV，waterfall）：只处理模型请求失败后的重试决策，不影响内容。

## 3. 最终答案 / 呈现动作

- **提交前拦截 final answer：NF。** 事件目录里没有 `final-answer*`、`agent/response` 之类的异步否决事件；`system-prompt/assemble` 与 `llm/stream` 都不提供对已生成答案的提交前审查。
- 顺序（S）：`assistant/message` 在 `agent.ts:556-565` 追加；无工具调用→ `step()` 返回 `{kind:'completed'}`（`:568-569`）；回到 `turn()` 后，只有 `turnEnds && inbox.nextStep.length===0` 才 `await agent/turn-stopping`（`:378-382`）。即文本先落盘并已流式发布，`turn-stopping` 才运行。
- `agent/turn-stopping`（RV，serial）：`'agent/turn-stopping'(payload:{agent; turn; signal}): Promise<void>|void`；await 到全部监听器结束；监听器可 `agent.steer(...)`，machine 重读 inbox：有 steering 就再跑一步，否则关回合；“listener order cannot change the outcome”。证据：运行时 `Event.listEvents('agent/turn-stopping')`；`agent.ts:378-384`。
  → 只能做**“回合关闭闸门/重开循环”**：未满足义务就 steer 一条纠偏要求。不能撤回/替换已显示的最终文本；有无限 steer 烧预算的风险（需自带上限与降级记录）。
- `present`（工具，非钩子）：`files:[{path, description?}]`，校验 regular file、要求 agent Session 与打开中的 turn，记录 `deliverables/presented`；父代理需自己为子代理的产物调用。证据：`P\dsh-tool-present\README.md:12,30,32,46,56`。它是模型可选调用，本身不强制、也不拦截最终文本。
- 因此 REL 的“提交”应定义成工具动作（自定义 `rel_submit`，或对 `present` 加 guard），不是“模型输出最后一段话”。

## 4. 持久状态 / 命名空间存储

- **会话日志是唯一事实源**；插件内存是派生缓存（`K\practices.md:7,26-27`）。`Session` 可读 `ownEvents()/snapshotEvents()/readEvents()`、`deriveMessages()`；`session/event` 监听 post-commit 事件（RV referencedTypes/Session 契约）。
- **推荐账本存储：`ctx.storageDomain`**（RV 服务契约；S 行为）：
  - `await ctx.storageDomain.open(defineDomain({name, version, tables:{...}, global?}))` → `Domain`；`domain.table(name)` → `get(key)/put(key,value):Promise<void>/update(key,fn):Promise<V>/delete/deleteMany/keys/entries/size`；类型由 zod schema 定；`defineDomain/domainTable` 来自 `@deepseek-ai/dsh-storage-domain`。
  - 每次写先持久化后解析，再发 `domain/changed`；读为同步内存态；跨重启保留；对模型默认不可见。证据：`P\dsh-storage-domain\README.md:12,36-58,73,88-90,129`。
  - 限制：单进程可见（无跨进程变更推送）；无跨表事务、无二级索引、无多段 key；版本不兼容要迁移（`README.md:146-148`）。按 `sessionId` 作 key 即得每会话命名空间；并发更新用 `update` 在同一写链串行。
  - 它**不在会话日志里**：压缩/分叉/回放不会自动复制账本；恢复会话时插件要 reopen 并按 sessionId 重新关联（`README.md:7` 的日志优先原则）。是否可接受见 Q4。
- **不要**用 `session.appendPluginRecord`/自造事件类型：`appendPluginRecord` 只服务 DSH 实验包且仅是尽力保留；`appendPluginRecord()` 写 `plugin:` 记录，第三方插件不该依赖（`practices.md:21`）。`sessionProjections` 适合从日志折叠的只读派生视图，不适合当可任意写的账本（`practices.md:26-27`）。

## 5. 子代理 / 分叉

- 服务（RV）：`ctx.subagents.startActivation(spec)` → `SubagentActivation{childId;name;messageId?;result:Promise<SubagentResult>;dispose()}`；`registerProvider(provider)`；`resolveMaxDepth`、`capacityOf`、`rootOf`、`sendMessage`、`interrupt` 等。证据：`cordis_inspect Service listService(service:'subagents')`；`P\dsh-subagent\README.md:61-65`。
- 创建约束（S）：
  - `maxDepth` Host 默认 `1`；工具配置 `maxDepth` 覆盖它，`0` 禁止委派；数值深度要求 provider 有 `depthLimit` 能力，否则加载报错或只能 `'provider-managed'`。证据：`P\dsh-subagent\README.md:49`；`P\dsh-tool-subagent\README.md:52-54,64`；`P\dsh-tool-subagent\src\index.ts:164-174`。
  - `maxActiveSubagents` Host 默认 `8`，按 tree 计；满额创建/冷恢复抛 `ACTIVATION_LIMIT_REACHED`；调低不杀已有子代理。`README.md:53-59`。
  - `SubagentStartRequest`：`cwd?, agentPreset?, label?, prompt: ContentBlock[], parent, signal, agentOptions?, outputSchema?, maxDepth?`；prompt 由调用方给。`cwd` 省略用父当前目录；子保留父 origin 元数据，模型选择在创建时捕获一次。`README.md:28,63,81`。
- prompt / 上下文继承（S）：
  - fork provider：`inheritsParentContext = true`，`capabilities.agentPreset=false`。子只拿父**已完成**的 turns（到最后一个 `turn/end`），不含 in-flight turn。证据：`P\dsh-subagent-fork-in-process\src\index.ts:35-41`；`P\dsh-subagent-fork-in-process\README.md:12,72,82`。
  - spawn：干净上下文；可选独立 `agentPreset`（需 `allowedAgentPresets` 白名单才允许模型选）。fork 和外置后端拒绝 `agentPreset`。**未指定时子加入父当前 preset revision** → 继承父的工具面/沙箱面。`P\dsh-subagent\README.md:74-76`；`P\dsh-tool-subagent\README.md:69-71`。
- 可挂的钩子：`subagent/start`、`subagent/end`、`subagent/provider-added/removed` 都是 **emit（只观察，不能否决）**（RV event 目录）。没有 pre-create waterfall（NF）。能做的约束：
  - 对父的委派工具调用（本会话工具表有 `subagent`、`subagent_fork`）用 guard/pre-execute/restrict 按工具名拦；或注册自己的 provider/工具。
  - **workflow 绕过**：workflow 引擎直接 `this.subagents.startActivation({provider, label, delivery:'caller', signal, cwd, prompt:[{type:'text',text:request.prompt}], parent, outputSchema?, agentOptions?})`，不经过父的工具派发；默认 provider `spawn`。证据：`P\dsh-workflow-ptc\src\host.ts:215-233`；`P\dsh-workflow-ptc\src\index.ts:36`。→ 工具前闸门/guard 拦不到 workflow 脚本里的每个 `agent()`；除非把父的 `workflow` 工具本身拒绝，或替换 provider（同名覆盖行为未验证）。
- “父的承诺自动覆盖子”：没有原生继承机制（NF）。需要子也挂同一插件（同 preset 则自动有工具/钩子），但账本是否按 tree 共享、是否把父承诺转成子约束，要自己实现。

## 6. 工具注册 / schema

- `ctx.tools.register(tool: ToolDefinition): () => void`，返回精确 disposer；同名在同一注册表重复注册失败（RV 契约 + `registry.ts:20`）。
- `ToolDefinition`（RV referencedTypes；`P\dsh-tools\src\contracts.ts`）：`name; description; parameters: Record<string,unknown>（JSON Schema）; deferLoading?; output:{schema: JsonSchemaNode; render(args,value): ContentBlock[]; presentationMeta?}; execute(args: unknown, exec: ToolRunContext): Promise<unknown>; timeoutMs?; guidance?: {section?,order,text,retirement?}; host?: 'bound'|'explicit'|'independent'; projectContent?; finalizeContent?; presentCall?; presentResult?`。
- `ToolRunContext extends ToolExecution`：多了 `deferContext(context: UserMessage): void`、`concludeTurn(): void`。返回 `concludeTurn` 可提前结束工具循环（`agent.ts:579` 的 `result.concluded` 分支）。
- 作用域：`ctx.tools.restrict({allow?: string[]; deny?: string[]}): () => void` 只能移除可见工具，使 schema、查找、执行一致（`practices.md:17`）；`include/setRoot/setHosts` 管理根注册表。
- 风险：工具参数校验与渲染是你的责任；`parameters` 是普通 JSON Schema 对象；错误要自己转成 `isError`（或让 guard 拒绝）才能成为 typed failure。

## 7. 插件 bundle 安装与生效边界

- 形态（S）：bundle = `package.json` 的 `dsh.bundle.patch` 指向 YAML，插入/覆盖 Loader row；Host 入口 `export function apply(ctx, config)` + 可选 `inject`/`Config`，或默认导出 service class；安装走 `plugin_manager install_bundle`（需 Full 或审批）。证据：`K\host-plugin.md:1-29,60-75`；`K\plugin-development.md:3,15-20`。
- 本机运行态：`Config.listConfigs(name:'@deepseek-ai/dsh-hmr')` 返回 `entry id=include:hmr, patchId=hmr`；服务目录含 `hmr` → **本 profile 有 HMR 插件行**（RV）。未进一步验证实际重载行为。
- 语义（S，plugin-manager README）：
  - 有 HMR：配置变更立即应用；无 HMR：运行中的组合保持到重启（`:14`）。live profile 重组合 → 插件在运行中挂载，结果 `applied`；startup-only profile → 保持当前 entries 直到重启，结果 `restart-required`（`:83`）。没有 HMR 时包替换需重启；在 Manager 之外 relink 等重启（`:192`）。
  - 新装 bundle 在 HMR 下激活；链接目录的源码改动在下一次 profile 重组合时加载（对已启用行再 `set_plugin enabled:true` 可强制重组合）；`install_bundle` 对已装 spec 返回 `already-installed` 且不重载（`K\host-plugin.md:77`）。
  - **既有会话**：`Existing sessions and their children keep the plugin revision they started with; validate changed behavior in a new session.`；preset revision 一次激活、由选择它的 Agents 共享（`K\compositions.md:69,73`）。→ 验证新行为必须开新会话；已运行回合是否立即受 Host 新插件影响未验证。
  - 资源所有权：`ctx.on/ctx.effect` 注册随插件卸载析构；`agent.ctx` 上的注册需插件自己保留 disposer，卸载插件不会自动清（`practices.md:8,19`）。
- 运行时上下文另称“改 `engine/*.mjs` 缓在 Host 进程、需重启应用才注册”——本轮未查证该路径，不计为已验证。
- 权限面：沙箱模式 `read-only | workspace-write | danger-full-access`（RV referencedTypes `SandboxMode`）；`ctx.sandboxPolicy.resolve()` 按 session cwd 定 `workspace-write` 边界，Windows 上额外授权仅 harness 文件工具认（RV `sandboxPolicy` 服务契约；`P\dsh-sandbox-policy\README.md:36-51`）。它约束 bash/fs/terminal，**不是插件自身或 plugin_manager 的不可改写边界**。

## 8. REL-0 最小可行 MVP

### 8.1 方案（最小切口）
1. **承诺账**：`storageDomain` 一个 domain（如 `rel-ledger`），表 `commitments`（key=`sessionId`，value 含 version、目标、承诺[]{id, condition, checkerId, params, scopeTools, expiresAt, status, hash}）、`evidence`（校验/拒绝/纠偏事件及哈希链）、`control`（预算余量、策略参数版本）。模型只能通过插件工具写账；账本对模型不可见、不占提示前缀，只把摘要注入。
2. **绑定工具**（`ctx.tools.register`，JSON Schema 验证）：`rel_bind`（选定 checkerId+params+scopeTools）、`rel_verify`（跑确定性 checker，写 evidence）、`rel_status`、`rel_amend`（只许改白名单字段，必填 reason，记旧/新哈希）。checker 实现固定在插件代码里，模型只能选与配参——防止把检查器改成恒真。
3. **动作闸门**：`ctx.tools.guard`（或 agent.ctx.guard）同步读内存域，对 `scopeTools` 内工具（例如 `edit`/`write`/`apply_patch`/`pwsh`/`present`）检查相关承诺是否 `verified`；否则返回 `ToolGuardDenial{reason:'REL_VERIFY_REQUIRED: c1 ...', info:{name:'RELGate', code:'REL_VERIFY_REQUIRED', reason}}`。需要异步/昂贵的校验先由 `rel_verify` 完成并落证据；guard 只做同步状态判定。`rel_submit` 不列入 scopeTools：它是收口工具，由自身 `execute` 重读全部 checker 后才记账放行。范围尽量窄（提交类工具），避免把只读检查也卡死。
4. **typed failure + 偏差反馈**：guard 拒绝自带 code/reason；`rel_verify` 失败用 `tools/post-execute` `block` + `feedback`（含 code、失败项、要求的修复动作）+ `info` + `additionalContexts`；`tool/result.error` 持久化，之后可重放审计。对所有工具挂 `tools/result` 观察器写证据（不阻挡）。
5. **提交口收口**：注册 `rel_submit`（或只允许通过它的校验后才放行 `present`）。`rel_submit.execute` 重读 checker；未过返回 `isError`/由 post-execute block 给纠偏；过了记账并标 `submitted`。提示要求模型“完成时调用 `rel_submit`，而不是直接写结论”。
6. **最终回答近似**：`agent/turn-stopping` 监听器检查：本回合是否处于 `submitted` 或不存在未结承诺；否则 `agent.steer(<纠偏 UserMessage>)`，迫使再走一步。已 `submitted` 则放行关回合。设最大 steer 次数（如 2）；超限后停止 steer、在账本记 `unverified_at_close` 并在给用户的文本里如实暴露（steer 不能撤回文本，只能追加新 step）。用户中断/取消信号必须尊重。

### 8.2 今天就能做（有原生契约，未实测）
- 结构化承诺账 + 哈希版本：storageDomain；工具注册/schema；同步 guard 拒绝；异步 pre-execute 检查；post-execute block/替换/附加纠偏上下文；typed error code 落盘；`tools/result` 审计。
- 覆盖顶层工具动作（含 `present`、`edit`、`write`、`pwsh` 等凡是模型直接调的工具）。
- 回合关闭前用 `turn-stopping` + `steer` 强制继续验证；用 `agent.inject`/`context()` 注入当前承诺摘要。
- 同 preset 的子代理自动拥有同一套工具与钩子（账本要自己按 session/tree 设计）。

### 8.3 只能近似
- **“最终文本提交前强制验证”**：原生无入口。只能“改道到 `rel_submit` 工具 + turn-stopping 重开”。若模型偷跑输出完整答案且不调 `rel_submit`，那段文本已经显示；我们只能 steer 追加纠正/未验证声明，不能阻止或改写它。
- **工具前改参数/脱敏**：只能 deny+retry 或换名包装工具。
- **语义级写动作闸门**：对 `pwsh` 只能按命令字符串/工具名粗筛；shell 可间接写文件、调 git commit、起进程。真正的“提交”应尽量收口到专门工具；若允许任意 `pwsh`，闸门可被绕开（需要 restrict 掉或另行沙箱）。
- **子代理递归治理**：对 `workflow` 内部 `agent()` 无逐子拦截；只能禁父的 `workflow` 或自注册 provider/改预设。fork 子只继承已完成 turns，不自动继承承诺状态/账本。
- **账本与会话日志一致性**：账本在 sidecar，不在日志；分叉/回放/压缩不自动复制或回滚它。

### 8.4 不可行（本轮证据下）
- 用插件（同进程、同 profile、可被模型间接写配置/源码）把自己的检查器与策略变成“模型不可自我改写的外层权限”。要外生：用户从非工作区路径安装（不要 link 工作区），profile/插件目录放在模型沙箱不可写处（`read-only`/`workspace-write` 且边界不含它），并在治理层禁用 `plugin_manager`、禁止改 profile/patch/preset；本会话是 `danger-full-access` 且带 `plugin_manager`，不满足。
- 无模型配合地强制任意自由文本答案满足检查器（无 final hook）。
- 撤回或就地替换已追加的 `assistant/message`。

## 9. 写代码前请主代理确认的开放问题 / 最小实验判据

1. **外层权限包络是否真外生？** 先确认 REL 试验在哪种权限配置跑：若模型仍可 `plugin_manager` 或写 profile/工作区插件源码，账本/闸门只能标“自我约束（soft）”，不能声称“不可自我改写”。最小实验：在目标 profile 装好 guard 后，从被监护会话尝试 `plugin_manager set_plugin` 与改 patch 文件；两者都应失败才算外生。
2. **最终交付协议是否接受“工具化提交”？** 即强制模型调用 `rel_submit`，并用 `agent/turn-stopping` steer 未提交的回合。若研究问题必须是“对自由文本最终答案的提交前硬拦截”，DSH 0.3.0-rc.5 不受支持，需要改研究设计或改 DSH 本体。最小实验（临时 profile）：注册一个只记录并在缺提交时 `steer` 一次的 turn-stopping 监听器，确认 `assistant/message` seq 先于 steer、之后确实新增 step；同时确认 steer 消息 `UserMessage` 的合法构造方式。
3. **workflow/子代理是否在试验范围内？** 建议 MVP 先 `restrict` 掉 `workflow` 或只允许父直接 `subagent`，并明确承诺是否随 tree 共享。最小实验：guard 拒绝 `subagent`/`subagent_fork` 时跑一段含 `agent()` 的 workflow，预期子代理仍被创建 → 证实绕过；再决定禁 workflow 还是换 provider 方案。
4. **账本放 `storageDomain` 还是必须进会话日志？** 若要求“fork/resume 后账本自动随会话可重放”，sidecar 方案不够；但第三方又不该造 session 事件类型。请决定可接受的持久性/可重放口径，并核对会话恢复（冷/热）时 `storageDomain` 重新 open 与按 sessionId 关联的行为。最小实验：写账→关会话→重开→读回；对照 `tool/result` 日志证据是否一致。
5. **HMR/会话卫生与“改写近似”的接受度**：为可重复对照，每个 arm 是否固定为“新会话 + 同一 profile 快照”，避免 live recompose 让不同 arm 拿到不同插件修订？同时确认 deny+retry（不改参数）足以支持 REL 的检查器反馈，还是需要专门的参数规范化包装工具。判据：同一 task 跑两轮，工具 schema/版本与账本 schema 版本一致，才计入对照。
