# ALGE-DSH Phase 1 结果 — 规则插件、原 smoke REFUTED、修正新 smoke SUPPORTED

日期：2026-12-25（Asia/Shanghai）  
阶段：**Phase 1 机制实现完成；原 Phase 1 smoke 因前置工具缺失 REFUTED 保留；新预注册 Phase 1B smoke SUPPORTED-PHASE1-MECH（仅机制 smoke）**。未上传、未改当前 profile。

## 实现

- 规则核心：[rules.js](../../dsh-superop/lib/algedonic/rules.js)：`REPEATED_TOOL_CALL` / `TOOL_ERROR_STREAK`（区分 fatal 与 benign） / `STEP_TOKEN_SPIKE`，纯状态机、无 I/O/无模型。
- Host 行：[algedonic/index.js](../../dsh-superop/lib/algedonic/index.js)，默认关闭；开启时注册 `algedonic_ack`，监听可信 `session/event`，异常先队列到最近 live 父（fallback root），在 `agent/pre-step` 注入每步至多 K 条 `ALGEDONIC DIGEST`，写 JSONL log + state sidecar（pending/seen/acked），只 advisory 不自动停。
- bundle `cordis.patch.yml` 新增默认 `tool-algedonic.enabled:false` 行。
- 单测 **12/12 PASS**：[rules.test.mjs](../../dsh-superop/test/algedonic/rules.test.mjs) 7 项 + [row.test.mjs](../../dsh-superop/test/algedonic/row.test.mjs) 5 项。包括 default-off 零注册、子重复调用路由到 live 父/root、K 限制、已读重启 pending、benign claim_task not fatal、ACK 记录、未知 id 拒绝。

## 原 Phase 1 smoke — REFUTED（保留）

- [预注册](ALGE-DSH-PHASE1-PREREG.md)、[结果](results-phase1.json)、[证据 run-meta](evidence-phase1/run-meta.json)。
- exit0、25.399s，但 `sopCalls=0, exceptions=0, digests=0, acks=0`；模型 final 说明 `sop` 工具不在该 headless 会话工具集里，因而未执行两次调用。10 条中 7 条失败。
- 原因：测试 patch 只插入 `tool-algedonic`，未给无 bundle 的 headless profile 挂 `tool-superop`。这是**测试前置缺失**，不是规则/插件错误；按预注册原结果 REFUTED 不改写，不重跑同一预注册。

## 新预注册 Phase 1B smoke — SUPPORTED-PHASE1-MECH

- [Phase 1B 预注册](ALGE-DSH-PHASE1B-PREREG.md) 是新 patch/新目录/新 marker，唯一修复是显式挂载现成的 `tool-superop`；插件参数、prompt、k/规则、timeout 和 10 条判据同 Phase 1。
- [结果](results-phase1b.json)、[原始 stdout](evidence-phase1b/stdout.jsonl)、[原始 log](evidence-phase1b/algedonic-log.jsonl)、[state](evidence-phase1b/algedonic-state.json)。
- **10/10 硬判据 PASS**；exit0、28.318s、无 timeout/spawn error；root 会话执行 **2 次 `sop math:eval 40+2`**（canonical args 相同）；产生 **1 条 `REPEATED_TOOL_CALL`** exception `ALG:REPEATED_TOOL_CALL:e7cba827`（target=root session，evidence count2/window4/threshold2）；1 条 digest 含同 id；root 原始会话出现注入消息；1 次 `algedonic_ack` 参数 id 匹配、decision ACK、tool result `ok:true`；1 条 ACK log 匹配；final=`ALGE_ACKED`；bundle 默认 `tool-algedonic.enabled:false`。
- 这只证明确认的路径：**重复工具事件 → 规则异常 → 下一步注入短 digest → 模型 ACK → 审计留痕**，在一个真实隔离 headless root 会话中工作。它没有验证子→父真实 E2E（仅单测 fake ctx）、错误连击/token spike 真实 E2E、K>1、模型行为质量、启动成本/上下文影响；不称效率提升、生产安全或 LLM 收益。

## 下一步

- 若要上传：更新 package 版本/CHANGELOG/README/`docs/ALGEDONIC.md`，把默认关闭新行与这些结果纳入发布器，并重新跑 control/algedonic 全套测试；上传前再做一次完整回归（不能只上传通过 smoke）。
- 若要继续实验：新预注册子→父真实 E2E、fatal error streak + benign decoy、token spike + 长上下文 decoy；先评估 digest 是否真的减少父模型读全量 telemetry，再谈本机模型 A/B。
