# ALGE-DSH Phase 1B 预注册 — 修复前置工具缺失后的新 one-shot smoke

日期：2026-12-25，跑前冻结。  
Phase 1 原 smoke 得 **REFUTED**：exit0 但模型报告 `sop` 工具不在 headless 会话工具集里（test patch 未挂 `tool-superop`），因此 0 sop 调用、0 异常、0 digest；原结果与原始证据保留，不重跑、不改写为通过。

Phase 1B 是新的预注册（新 patch/新目录/新 marker），唯一变更是测试 patch **显式挂载已存在的 `tool-superop` 行**（`dsh-superop/lib/index.js`），让题面能发起两次相同 `sop` 调用；tool-algedonic 参数、prompt、k=1、规则 `repeatThreshold=2/repeatWindow=4/ignoreRepeatTools=[]/errorThreshold=3/stepTokenThreshold=999999`、timeout120s、10 条硬判据全部同 Phase 1。

其他冻结：
- 新隔离目录：`_scratch/algodsh-phase1b/run1`；新证据 `research-heritage-exec/algodsh/evidence-phase1b/`；新 marker `phase1b-run1.attempted`；新结果 `results-phase1b.json`。
- 仍然只跑一次、不补跑；默认 bundle 的 tool-algedonic 与 tool-superop 默认行为不因此改变（tool-superop 在 bundle 顶层原已启用，Phase1B 只是在无 bundle 的 headless profile 临时显式挂载）。
- 判定：10 条硬判据全过才 `SUPPORTED-PHASE1-MECH`；任一行为判据假→REFUTED；spawn/认证/超时/日志缺失→INCONCLUSIVE。仍只称机制 smoke，不称 LLM 效率/质量/生产安全。
