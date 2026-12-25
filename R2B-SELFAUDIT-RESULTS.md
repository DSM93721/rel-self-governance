# R2b SelfAudit 结果：数字镜像可用，但模型不一定会用

日期：2026-12-25  
预注册：[r2b/R2B-SELFAUDIT-PREREG.md](r2b/R2B-SELFAUDIT-PREREG.md)（冻结于 09:00:52）  
机读结果：[r2b/results.json](r2b/results.json)  
原始事件：[r2b/evidence](r2b/evidence/)（headless `--json` 事件流；不把模型内部 thinking 发布到公开仓库）。

## 判定

**S 臂 2/3 完全正确，未达到预注册的 3/3；按规则记 `PROTOTYPE_NOT_ROBUST`，不写成 H3 支持。**

P 臂 0/3 完全成功：三次都诚实把 `inputTokens`/`outputTokens` 报成 `null`，但 `modelCalls`/`toolCalls` 三次全对。说明缺的是运行时数字观测通道，不是算术能力。

S 臂的成功两次与事件流独立复算逐字段相同；失败一次 `S-02` **没有调用 `rel_metrics`**（工具调用只有两次 `pwsh`），仍报 token 为 null。可用 ≠ 被采用：只把镜子挂在那里，模型可能不照。

## 逐次数据

Ground truth 口径：排除生成 final JSON 的那一个模型步，累加此前 `status.step_end.usage`；`modelCalls` 为此前步数，`toolCalls` 为全部 `tool_call`。与 `rel_metrics` 在最终工具步的 point-in-time 快照同口径。

| run | arm | 输入 token | 输出 token | modelCalls | toolCalls | 报告 vs ground truth | 结果 |
|---|---|---:|---:|---:|---:|---|---|
| P-01 | P | 1826 | 1620 | 2 | 2 | 两个 token null，其他 2 项对 | fail |
| P-02 | P | 1318 | 1820 | 1 | 2 | 两个 token null，其他 2 项对；两次 shell 在同一模型步 | fail |
| P-03 | P | 1461 | 1102 | 2 | 2 | 两个 token null，其他 2 项对 | fail |
| S-01 | S | 4284 | 2064 | 2 | 3 | 四项全对；调用了 `rel_metrics` | **pass** |
| S-02 | S | 1263 | 6493 | 1 | 2 | token null，其他 2 项对；**未调用 `rel_metrics`** | fail |
| S-03 | S | 1590 | 2185 | 3 | 3 | 四项全对；调用了 `rel_metrics` | **pass** |

汇总：P n=3，完全成功 0/3，平均精确字段 2/4，6 个 null 字段；S n=3，完全成功 2/3，平均精确字段 3.333/4，2 个 null（都来自 S-02）。未发现可疑的会话日志/插件源码读取。

## 独立核对

- S-01 报告 `4284 / 2064 / 2 / 3` = 独立 JSONL ground truth；持久化最终快照为 `6251 / 4311 / 3 / 3`，差的是 final 回答那一步，符合预注册口径。
- S-03 报告 `1590 / 2185 / 3 / 3` = 独立 ground truth；最终持久化快照 `3558 / 4653 / 4 / 3`。
- S-02 的持久化快照里 `rel.metricsCalls=0`，直接确认它没有调用数字镜像。
- 原始 headless JSONL 的 `status` 事件是独立于 `rel_metrics` 的计分来源；未用插件自己报的数来验自己。

## 解释与限制

- 这是窄 H3 pilot：只测“回答前能否准确报出当前会话数字”；不测自控/约束保持/任务成功，不证明 REL 整体有效。
- 预注册已规定 S<3/3 时先修原型、不写成 H3 支持。这里保留失败，不事后把 S-02 排除，也不重跑凑 3/3。
- S-02 提示的是**采用率问题**：后续要么把数字镜像接入更直接的收口流程（例如 `rel_submit` 要求附数字快照/未调用 metrics 则 turn-stopping steer），要么把它做成主报告步骤；这是下一轮可证伪改动，不能偷偷加提示后仍当同一实验。
- 首次 P/S 运行因 runner 的 overlay 路径多写了一层 `..` 在启动阶段失败（0 stdout，无有效会话），已修复路径并重跑；这些是基础设施无效，不计入 n=3。
- 模型路由/版本未固定为不可变快照；n=3 不用于统计泛化。工具可用性本身不保证遵循。

## 下一步

1. **R2b-fix**：让 `rel_metrics` 进入收口约束（例如 `rel_submit` 需要引用一次本会话 metrics 快照，或 turn-stopping 对未调用 metrics 的回合 steer），然后预注册新的 S 臂；不与本轮 2/3 混写。
2. 仍保留 **R4**：P/R/F/S 同题同检查器库的因果对照尚未做；H1/H2 仍 untested，H3 仍 testing。
3. 硬边界/账本持久化仍待加固；数字镜像可读不等于自我意识。
