# ALGE-DSH Phase 0 结果 — 已有日志离线回放与规则校准

日期：2026-12-25（Asia/Shanghai）  
阶段：**Phase 0 DONE（纯本地、无 LLM、无 profile 改动、未上传）**  
代码：[rules.js](../../dsh-superop/lib/algedonic/rules.js)（纯规则核心）、[rules.test.mjs](../../dsh-superop/test/algedonic/rules.test.mjs)、[phase0-replay.mjs](phase0-replay.mjs)  
数据：[phase0-results.json](phase0-results.json)、首版未分类回放 [phase0-results-raw.json](phase0-results-raw.json)

## 1. 回放语料（已有冻结日志）

5 个目录、**35 个会话**、**221 次 tool/call**、**117 个带 usage 的 assistant step**：

- `c04b-tree/evidence-multi3`：6 会话，9 calls；
- `c04b-tree/evidence-hardening`：3 会话，5 calls；
- `c06b/evidence-control-loop-02`：3 会话，21 calls；
- `c06b/evidence-v4`：8 会话，166 calls；
- `c04b-full/evidence`：15 会话，20 calls。

显式 `tool/result.ok=false` 共 **48** 个，全部是 `claim_task` 的 `reason="already-claimed"`；按业务拒绝与致命失败分类后：**benignFailures=48，fatalFailures=0**。48 个分别集中在 v4 的两个黑板臂子会话（各 24 个）。

## 2. 规则核心与候选阈值

`AlgedonicMonitor` 是纯状态机（无 I/O、无模型调用），三类规则：

1. **REPEATED_TOOL_CALL**：同 session 最近 `repeatWindow` 次工具调用中，同 tool + canonical args 出现达到 `repeatThreshold`；默认 **3/6**；默认忽略 `wait_agent`、`alarm_ack`、`board_list`、`rel_status`、`list_agents`。触发恰好一次（count==threshold），避免同一串刷屏。
2. **TOOL_ERROR_STREAK**：同 session 连续显式致命失败达到 `errorThreshold`；默认 **3**。`fatal=false` 的已知业务拒绝（如 `already-claimed`）不延长致命连击；成功结果重置。
3. **STEP_TOKEN_SPIKE**：单 assistant step 的 committed token ≥ `stepTokenThreshold`；候选 **15000/20000/25000**。

单测 **7/7 PASS**：canonical args 顺序无关、重复阈值/窗口/忽略轮询、错误连击/成功重置、良性拒绝不计数、token 阈值/非法值、session 独立状态。

## 3. 回放结果（每候选）

| 候选 | repeat/window | error | stepToken | 未分类 raw 触发 | 分类 fatal 后触发 |
|---|---:|---:|---:|---|---|
| default | 3/6 | 3 | 20000 | 2 会话 / 2 条：2 个 v4 子各 TOOL_ERROR_STREAK | **0 会话 / 0 条** |
| strict | 2/4 | 2 | 15000 | 3 会话 / 7 条：2 个 error streak + 1 个 root 的 5 个 STEP_TOKEN_SPIKE | 1 会话 / 5 条：仅该 root 的 5 个 token spike（15358/15592/16159/16793/16913，steps6–10） |
| permissive | 4/8 | 4 | 25000 | 2 会话 / 2 条：仍是 2 个 error streak | **0 会话 / 0 条** |

- **REPEATED_TOOL_CALL：所有候选 0 触发**。本语料没有固定 mutating 调用的重复串（轮询 `wait_agent` 被忽略），所以是低扰动但不是正例验证。
- **未分类错误连击：2/35 会话报警**，恰好是在正常 `claim_task` 抢锁竞争中连续 `already-claimed` 的两个 worker。若把业务拒绝当异常，会把正常的并发协调误报成故障。
- **分类后错误连击：0 触发**（本语料没有 fatal failure；真正的成功/失败由结构化 `ok` 和 reason 分类）。
- **严格 token 阈值 15000：1/35 会话、5 个 step 报警**，都是 v4 的一个长上下文 root；这是正常长任务消耗增长，说明固定单步阈值容易把正常增长当异常。默认 20000 在本语料 0 触发，仅说明当前阈值保守，不能证明它对真实异常足够敏感。

**重要边界**：这些日志没有“此刻是否真的应该干预”的人工 ground truth；上面的数字是 **operational trigger / 已知正常诱饵上的误报风险**，不是精确的 precision/recall，更不能写成模型质量/成本收益。严格阈值那 5 个 token spike 在缺少干预标签前只能叫潜在伪告警，不能宣称它们一定是误报。

## 4. Phase 0 决策（进入 Phase 1 前的门槛）

满足进入 Phase 1 的条件：规则核心有单测、错误/业务拒绝可区分、默认配置在现有 35 个会话中不刷屏。进入 Phase 1 的最小插件设计约束：

- 先做 **默认关闭** 的新行 `tool-algedonic` 或纯实验模块；不修改默认 `cordis.patch.yml` 的 enabled:false 行为与其他行。
- 异常输入只来自结构化运行时事件；`tool/result` 必须把业务拒绝和 fatal 失败分开，绝不能把 `already-claimed` 这类正常业务返回计入错误连击。
- 第一版只用 advisory：读取/记录/ACK，不自动停止、不自动重启、不自动改派。
- Phase 1 必须先补至少一个**真实 fatal 失败**与一个**重复 mutating 调用**的正例（单测 fixture 或隔离运行），同时保留正常诱饵：`claim_task already-claimed`、`wait_agent` 连续轮询、长上下文 token 增长。没有真正触发 → INCONCLUSIVE，不宣称通过。
- 单步 token 阈值 20000 只作候选；Phase 1 若要启用，需预注册多步/预算速度判定，并单独记录误报风险，不在本语料上调参追绿。

## 5. 下一步

Phase 1（尚未做）：把规则核心接到默认关闭的 DSH Host 行，实现可信事件适配、最近祖先/root 的 pre-step digest、K/去重/ACK 与默认关闭零注册测试；随后才是隔离 E2E。Phase 2 本机模型 A/B 仍未开始，不能用 CALG 的 82.47% 或本 phase 的 0 触发替代 LLM 效果证据。
