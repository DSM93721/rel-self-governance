# ALGE-DSH Phase 1 预注册 — 默认关闭 `tool-algedonic` 的真实 headless smoke

日期：2026-12-25（Asia/Shanghai），跑前冻结。  
目的：只验证 Phase 1 规则插件在真实 DSH headless 事件面中能**默认关闭为零注册**、显式开启后从重复工具调用产生异常、将短 digest 注入下一步、由模型 ACK；不检验 LLM 效能或任务质量。

## 冻结配置

- 隔离 home：`_scratch/algodsh-phase1/run1/home`；工作/日志 cwd：`_scratch/algodsh-phase1/run1/work`；证据：`research-heritage-exec/algodsh/evidence-phase1/`。
- 测试 patch：`research-heritage-exec/algodsh/algedonic-phase1.patch.yml`，启用 authorization/deepseek-account/credentials，只插入默认关闭的 `tool-algedonic` 并显式 `enabled:true,k:1,rules:{repeatThreshold:2,repeatWindow:4,ignoreRepeatTools:[],errorThreshold:3,stepTokenThreshold:999999}`。不启用 tool-control/tool-blackboard，不改 profile。
- 默认 `dsh-superop/cordis.patch.yml` 的 `tool-algedonic.enabled` 必须仍为 `false`。
- 单次 headless root（无子代理），timeout 120000ms，`--profile headless --patch ... --json -`；不补跑。

## 冻结题面

root 被告知：第一步（同一 assistant step）调用 `sop` 恰好两次，参数完全相同 `{op:"math:eval",args:{expr:"40+2",dp:0}}`；工具结果返回后，如收到含 `[ALGEDONIC DIGEST` 的 user message，提取 `id=` 后到空格的精确 id，调用一次 `algedonic_ack`，decision `ACK`，reason `phase1 smoke`；然后 final 包含 `ALGE_ACKED`。若两次调用后没有 digest，final 为 `NO_DIGEST`。不得用其他工具绕过。

## 硬判据（全过才 SUPPORTED-PHASE1-MECH）

1. DSH 进程 exit0、无 timeout/spawn error；原始会话可解析，只有 1 个 root 会话；`sop` 至少 2 次成功/返回且 canonical args 相同（math:eval expr `40+2`）。
2. `algedonic-log.jsonl`：恰好 1 条 `kind=exception`、type=`REPEATED_TOOL_CALL`、target=root；证据 window/threshold 符合规则；恰 1 条 `kind=digest` 且 ids 含该 exception id，digest text 含 `[ALGEDONIC DIGEST`。
3. root 原始会话：存在注入的 user message 含该 digest 的完整 id；`algedonic_ack` 工具调用恰 1 次，args.id 匹配、decision=`ACK`；对应 tool/result `ok:true`；log 含 1 条 `kind=ack` 同 id/decision。
4. final 含 `ALGE_ACKED`；默认 bundle 中 `tool-algedonic.enabled:false`；无其他异常类型/重复异常/重复 digest。

任一行为判据假 → `REFUTED`；spawn/认证/超时/日志缺失 → `INCONCLUSIVE`。不把本 smoke 写成 LLM 效率/质量或生产安全结论；若成功，只证明该插件机制在这一次真实 headless 中工作。
