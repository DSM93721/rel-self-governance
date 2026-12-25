# R1-HOOKS 独立复核包
待核报告：research-self-governance/R1-HOOKS.md（由 r1-hooks 单代理只读审计，标为未独立复核）。
原源前缀：C:\Users\<user>\AppData\Local\Programs\DeepSeek Harness\resources\app.asar\dsh\node_modules\@deepseek-ai
1. 无最终自由文本的提交前硬拦截：assistant/message 先追加/流式发布，随后才 await agent/turn-stopping；后者只能 steer 重开，不能撤回已发文本。原源：dsh-agent-loop\src\agent.ts:556-565、378-384；runtime Event 目录 `agent/turn-stopping`。
2. `tools/pre-execute` 可异步 allow/deny/cancel/ask，但不能改参数；`ctx.tools.guard` 同步拒绝；拒绝变 isError 且仍经 post-execute；`tools/post-execute` 可 accept/block 并注入 additionalContexts。原源：dsh-tools\src\events.ts:18-29、pipeline.ts:314-343,622-658、contracts.ts:376-388,481-490,517-524。
3. 提交口可行方案：自定义 `rel_submit` 工具承载最终校验，未提交时用 turn-stopping steer；这是改道，不是拦截自由文本。原源同上，加 dsh-tools/src/pipeline.ts 与 runtime Event 契约。
4. 持久账本推荐 `ctx.storageDomain.open(defineDomain(...))`；其为 sidecar，不在会话日志里，分叉/回放不自动复制。原源：dsh-storage-domain\README.md:7,12,36-58,73,88-90,129,146-148。
5. 子代理：`subagent/start` 等是 emit；workflow 在 host.ts 直接 startActivation，绕过父工具守卫。原源：dsh-workflow-ptc\src\host.ts:215-233、dsh-subagent\README.md:61-65、runtime Event 目录。
6. 外层不可改写边界：本会话有 danger-full-access、plugin_manager、write/edit/pwsh；同进程插件不能独自保证模型不可改自身检查器/权限。原源：运行时工具表/沙箱策略，加 dsh-doc 的 host-plugin.md。
请独立重读上述原源并逐条给 VERIFIED / CORRECTED / UNSUPPORTED；特别查：是否把源码契约说成已运行实测、是否存在更强的原生 final-answer 钩子、行号是否准确。只写 research-self-governance/R1-HOOKS-VERIFY.md，不改报告或其他文件。只接受有原始文件/运行时证据的 verdict；不必重复审计全部细节，抓会改变 MVP 设计的结论。
