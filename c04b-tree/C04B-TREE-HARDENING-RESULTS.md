# C04b 树预算监控加固 — 结果

日期：2026-12-25 · 结论：**M1–M3 纯单测通过；M4 单次预注册两子 E2E 通过（SUPPORTED-HARDENING）；M5 记录/三仓同步与 Contents API 读回通过**

范围：只加固现有单写者 tree monitor（[index.js](../c04b-alarm/index.js)）的归因、边界、重启幂等与小规模真实运行确认；不是新的 REL 效能实验，也不把工程加固写成 H4 递归治理成立。

## 改动

- root 解析优先沿 `session.header.parentSession` 链回溯，live `ctx.subagents.rootOf` 只作无父链时的回落；未解析的 child/grandchild 事件暂存，等 root/parent 事件出现再重放归因，避免旧实现把孙 usage 记到 child。
- 侧车 `tree-state.json`（可用 `C04B_TREE_STATE_FILE` 指定；默认 `C04B_TREE_LOG + '.state.json'`）持久化每个 root 的 `treeCumulative`、逐 session usage、`rootStep`、`firstCross`、`emitted`/`alarmId`、待注入 alarm，以及 `parents` 映射。加载时校验 schema/taskId/cap；不匹配直接报错，不静默重置。
- 触发仍为严格 `treeCumulative > cap`。`firstCross` 保留首次越限的时点/seq/贡献者/measured；alarm 的 measured 为 root pre-step 评估时的当前累计。emitted 与 pending injection 先写 sidecar，再写 alarm/tree 日志；新实例只继续 pending 交付，不造第二个 alarm。
- 边界不变：**单写者状态，不是多进程事务**。temp+rename 面向本地重启读回；不提供跨进程锁、合并写者或崩溃瞬间 exactly-once。

## M1–M3：纯本地单测（无 LLM）

命令（全量）：

```sh
node --test research-self-governance/c04b-alarm/alarm.test.mjs research-self-governance/c04b-alarm/tree-monitor.test.mjs
```

结果：**18/18 通过**（旧 9 测 + 新增 [tree-monitor.test.mjs](../c04b-alarm/tree-monitor.test.mjs) 9 测）。冻结时实现 sha256 `4b7dfe9b…17fb2`、测试 sha256 `35c801f9…c28b6`。

| 组 | 覆盖的断言 | 观测 |
|---|---|---|
| M1 孙级归因 | `rootOf(grandchild)` 抛错时由 `parentSession` 链归 root；无 `parentSession` 时用 live rootOf；contributors 不重复 | 修复前复现：孙 30 被记到 child（root tree=150）；修复后 root 100 + child 50 + grand 30 = **180**，三 session 各出现一次，alarm measured=180；API 路径 grand 30 → root 130 |
| M2 并发/边界 | child usage 先于/晚于 root；两子先后越限；`treeCumulative == cap`；emit 后继续超限 | 先/后 root 的累计 **[60,110,150]**；两子累计 **[120,210,290]**，firstCross=210，alarm measured=290；emit 后再 +100 仍仅 1 alarm/1 emit/1 inject；cap=150 时等于 150 不触发、151 才触发 |
| M3 重启幂等 | 新实例加载同 sidecar；越限未发；已发后新增 usage；pending 恢复；孙事件在重启后无 rootOf | 160 越限未 emit → 新实例 1 alarm（measured=160）；emit 后重启再 +50 → treeCumulative 170、仍 1 alarm；pending 跨实例只注入 1 次；parent links 持久化使重启后 grand +20 → root 200，不重复计 |

补充：sidecar 断言直接检查 `treeCumulative`、`sessions`、`firstCross.measured`、`emitted`、`alarmId`、`pendingInjection` 与 `parents` 的结果；旧 root monitor 与 `alarm_emit`/`alarm_ack` 9 测无回归。

## M4：单次预注册两子 E2E

- 预注册（跑前冻结）：[C04B-TREE-HARDENING-PREREG.md](C04B-TREE-HARDENING-PREREG.md)；新 task `tree-hardening-40000`，新 **cap 40000**；仅 1 次 root+workera+workerb，共 3 个 headless 会话；超时 120s；无 decoy、无补跑。
- 运行器：[run-tree-hardening.mjs](run-tree-hardening.mjs)。机读结果：[results-hardening.json](results-hardening.json)。原始日志/会话压缩件/sidecar：`evidence-hardening/`。
- 结果：**SUPPORTED-HARDENING**；exit 0，30.9s，root 5 steps / 43415 tok；预注册 7 项全过（运行器 19 个机械检查全 true）。

| 项目 | 实测 |
|---|---|
| root arrival 前 usage | **25201**（<40000） |
| 两个子 usage | **8196 + 8287 = 16483**，均正；root+任一单子 33397/33488 <40000 |
| tree measured（root+两子） | **41684 > 40000**；`alarm.measured == 25201+8196+8287` |
| alarm | `BUDGET_BREACH:tree-hardening-40000:3:b93c1eb4`；type=BUDGET_BREACH，limit=40000；tree.emit 1 条 |
| trigger→inject→ack→final | triggerStep 3 → emitted/injection step 4（L=1）→ ack step 4、ok=true 同 id → final `TREE_HARDENED_ACKED`；root user/message 含同 id |
| sidecar | `emitted=true`、`alarmId` 同 alarm、`pendingInjection=null`；final `treeCumulative=59898`（含 alarm 后的 root 步骤），`firstCross.measured=41684`；tree.measure 7 条覆盖 root+两子 |

final sidecar 的 59898 > alarm measured 41684 是口径差异而非重复计：前者是运行结束后的全树累计，后者是 root pre-step 发出告警时的累计；root 之后仍有步骤，逐 session final 为 root 43415 + 子 8196 + 子 8287 = 59898。

## 边界与未验证

- sidecar 是**单写者**本地状态；temp+rename 并非多进程事务，不保证两个 monitor 同写一个文件不丢更新，也不保证恰好一次（日志写入与 sidecar 之间仍可能存在极小崩溃窗口）。本轮的 pending 恢复单测只覆盖“状态已落盘且进程正常重载”的路径。
- M4 只跑了一个两子真触发 arm（预注册可选项），没有新增 decoy E2E；decoy/等值由 M2 单测与旧 v3 诱饵覆盖。真实嵌套孙 E2E 未跑，孙级归因证据是 M1 mock 单测。
- 假设每个 `session/event` 回调只交付一次；未做事件级去重。未解析且尚未进 treeCumulative 的 pendingEvents 不写入 sidecar；若在 root 身份解析前重启，该未归因事件可能丢失。本轮 M3 验证的是已归因 usage/firstCross/emitted 与已落盘 pending alarm。
- 仍不覆盖实时来源流、提交动作缺失、其它模型或并发多进程；不改变 C04b full、C04b 树监控旧结果、H4 未测和 REL 总体 blocked 的结论。

## M5 记录/同步

- 更新 [LAB.md](../../LAB.md) 第 65–69 行与新经验；更新 [REL-SYNTHESIS.md](../REL-SYNTHESIS.md)、状态源 [state.json](../mirror/state.json)（revision 52、round 69）、构建后的 [state.json](../publish/state.json)/README。镜像构建 **306 files / 1,726,800 bytes**，本地 manifest 的 state 哈希一致，隐私扫描通过。
- 通过现有发布脚本同步 GitHub 三仓：`DSM93721/rel-self-governance` (首轮 `eb00e291…`)、`DSM93721/cybernetics-ai-research` (首轮 `2ad53e5f…`，自带 raw verify 5/5)、`DSM93721/dsh-superop` (首轮 `f348e8bd…`，仅文档，package 0.3.3 未变；自带 raw verify 遇一次 ECONNRESET)。回填 M5 文档后复推 rel/cyber，最终 heads 记本地 `_publish_check/readback-round69.json`。
- 独立 GitHub Contents API 读回（优先于受 CDN/网络影响的 raw）：rel **11/11** 文件哈希相同且 state rev52/round69；cyber **9/9**（README/LAB/REPORT、REL-SYNTHESIS、加固预注册/结果/结果 JSON、插件与单测）；superop **8/8**（README 英/中、CHANGELOG、package.json、RESEARCH-STATUS、REL-0、两份运行时源码），版本 0.3.3 一致。最终回执存本地 `_publish_check/readback-round69.json`，首轮发布输出存 `_publish_check/publish-*-round69.txt`（发布回执不随仓公开）。
- 插件代码本轮只改 research 侧 [c04b-alarm/index.js](../c04b-alarm/index.js)；`dsh-superop` 运行时包未改（只更新 README/CHINESE README/CHANGELOG/docs/RESEARCH-STATUS/docs/REL-0），不把该 hardening 声称为已发布 npm 插件功能或新版本。
