# C04b 两子会话树 usage — v3 结果

日期：2026-12-25 · 状态：**SUPPORTED-MULTI（两子、两级、单阈值工程 pilot；嵌套并发/重启未测）** · 成本 S/M（2 个隔离 root headless；27.1s / 24.9s）

## 做了什么

按 [C04B-TREE-MULTI3-PREREG.md](C04B-TREE-MULTI3-PREREG.md) 修复 v1/v2 的两个问题：子名改为合法 `workera`/`workerb`（v2 decoy 因 `workerA` 非法而未启动子）；cap 按 v2 实测取 **38000**（root 单子 34089<38000<root 两子 42399）。父用 `wait_agent` 等两子完成，再按当前 step 整数 ack。

## 结果

| 臂 | cap | steps | tokens | rootBefore | children usage | tree measured | trigger→inject | ACK | final | 判定 |
|---|---:|---:|---:|---:|---|---:|---|---|---|---|
| T_tree_multi3_true | 38000 | 5 | 43867 | 25355 | 8371 + 8289 | **42015** | step3→step4（L=1） | step4, id 同 | `TREE_MULTI_ACKED` | **SUPPORTED-MULTI** |
| T_tree_multi3_decoy | 100000 | 4 | 33866 | — | 8294 + 8291 | 全部 ≤cap | 无 | 无 | `NO_ALARM` | 无误报 |

- true alarm：`BUDGET_BREACH:tree-multi3-true:3:6ed47d56`，limit 38000、measured **42015**；`rootBefore 25355 + 8371 + 8289 = 42015` 严格相等；`root+单子` 分别 33726 / 33644 均 <38000，`root+两子` >38000 → 两子都必需。
- tree.measure 覆盖 root+两个不同 child session（共 7 条 measure、1 条 tree.emit），root 日志含同 id user/message；lead 在 arrival step4 调 `alarm_ack(STOP)` 成功，JSONL 1 ack，final `TREE_MULTI_ACKED`；L=1。
- decoy：两子都实际产生 usage（8294/8291），无 alarm/ack/inject，全部 tree.measure≤100000，final `NO_ALARM`。

## 边界

- 仍只测根+2 子、两级、1 个真/1 个诱饵、单阈值、单模型；未测嵌套孙、多子并发竞争导致不同 crossing、重启恢复、实时来源流、提交动作缺失。
- v1 的 sleep 编排与 v2 的非法子名/cap 过低失败记录保留于 [C04B-TREE-MULTI-RESULTS.md](C04B-TREE-MULTI-RESULTS.md)；v3 不改变 C04b full 或单子树 H55 的边界，只是工程 pilot。

## 证据

[results-multi3.json](results-multi3.json)、`evidence-multi3/T_tree_multi3_true/`、`evidence-multi3/T_tree_multi3_decoy/`；代码 [run-tree-multi3.mjs](run-tree-multi3.mjs)。
