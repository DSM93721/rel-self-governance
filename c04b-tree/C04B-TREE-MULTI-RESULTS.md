# C04b 两子会话树 usage — 多子尝试结果（未成立）

日期：2026-12-25 · 状态：**NOT-ESTABLISHED（v1 编排失败；v2 true 未满足两子判据、decoy 无子用量）** · 成本 S/M（4 个根会话 ×2 子尝试）

## 先保留结论：H55 单子树 pilot 仍成立

[C04B-TREE-RESULTS.md](C04B-TREE-RESULTS.md)：1 根+1 子，rootBefore 16348<22000、child 8286、tree 24634>22000，触发/注入/ACK 齐全。多子尝试不改变该结果，也不作为 C04b full 之外的新通过。

## v1（`pwsh Start-Sleep` 等子）

[C04B-TREE-MULTI-PREREG.md](C04B-TREE-MULTI-PREREG.md)：root 调了两次 subagent_fork，但子会话在父最终回复前未完成/未落日志，`childUsages=[]`、tree measure 只有 root 3 步、无 alarm（true final NO_ALARM）；decoy 也无子用量。**编排失败（INCONCLUSIVE-INFRA），不能用于判断树聚合。**

## v2（`wait_agent` 等子）

[C04B-TREE-MULTI2-PREREG.md](C04B-TREE-MULTI2-PREREG.md)：

- `T_tree_multi2_true`：两个子都产生用量（8212、8310），rootBefore=25877，tree 累计确实由 root+子聚合；alarm `measured=34089`、triggerStep=3→injectionStep=4（L=1），lead ACK、final `TREE_MULTI_ACKED`。但 **pre-registered 判据要求 `measured = rootBefore + childA + childB`（=42399）**；实际 alarm 在第二个子 usage 到来前已触发（34089 = 25877+8212）→ 未证明“必须两个子一起越限”。
- 根因：cap=30000 设得太低；root 的两次 wait 步已用 25877，root+第一个子已 >30000（34089），不需要第二个子。不是 monitor 聚合 bug，而是阈值/编排设计与“两个子都必需”的目标不一致。
- `T_tree_multi2_decoy`：final NO_ALARM、无 alarm/ack/inject，但 `childUsages=[]`（子未落/未用）→ 该 decoy 没有实际覆盖两子，不能算多子无误报证据。

## 判定与边界

- **多子联合触发：NOT-ESTABLISHED**；不把 v2 true 的“两子都在 tree measure 里”写成“两个子都是触发必需”。v1 INFRA、v2 true 判据失败、v2 decoy 缺子用量；不加样本硬追。
- 单子树 pilot（H55）与 C04b full（根会话）边界不变；若要继续多子，需新预注册：cap 须高于 rootBefore+单子、低于 rootBefore+两子（本次数据提示约 38000），并验证两个子都完成、decoy 也实际有子用量。本轮止步于此，不宣称多子鲁棒。

## 证据

v1：[results-multi.json](results-multi.json)、`evidence-multi/T_tree_multi_true`、`evidence-multi/T_tree_multi_decoy`；v2：[results-multi2.json](results-multi2.json)、`evidence-multi2/`；代码：[run-tree-multi.mjs](run-tree-multi.mjs)、[run-tree-multi2.mjs](run-tree-multi2.mjs)。
