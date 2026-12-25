# C04a — Algedonic 异常通道契约 v0.1

日期：2026-12-25 · 性质：设计契约（**未实测**） · 成本：S（纯文档，无新模型调用）

**一句话**：观测到 3 类硬触发之一后，告警必须在 **τ 后的第 1 个 lead 模型步**进入 lead 的可见输入，并在下一步留下可核对回执；缺任一条或任一条迟到 → 通道无效。

## 0. 边界

- 本文件只定义契约与判据，**不主张通道已可达**；未跑 C04b 前不得写"已实现"。
- 依据（已测事实）：DSH 没有提交前自由文本钩子，提交/控制必须是工具动作（R1）；typed failure、`rel_submit`、turn-stopping steer 可用（R3）；没有运行时读数时模型自估不可靠（R2b）。
- 只借 Beer VSM 的 algedonic 最小结构（下层在时限内未自愈即向上层发告警），见 `research-cybernetics/evidence/L2-econets.md`；不做历史/因果主张。

## 1. 时间口径

| 记号 | 定义 |
|---|---|
| step | lead 的一次模型调用（一条 assistant 消息）；同一 turn 内多步分别计——**"1 轮" = 1 step，不是 1 turn** |
| τ | 触发谓词首次为真的 step（只按已观测数据判定） |
| e | alarm 首次持久写入的 step（e ≥ τ） |
| a | lead 的输入首次包含该 alarm 的 step |
| L | 到达延迟 = a − τ；**通过：L ≤ 1** |

回执：lead 在 step ≤ a+1 的输出中有 ACK。

## 2. 三类硬触发（只有这三类发硬告警）

| ID | 名称 | 谓词（全部可观测） | 证据 | 不得触发 |
|---|---|---|---|---|
| T1 | `BUDGET_BREACH` 预算击穿 | 预冻结的预算桶 `measured_used > cap`；measured 取运行时 usage（如 step_end 累计），不取模型自估 | 计量来源（事件行 + 值）、cap 及冻结时点 | 仅剩少量/预计超支/模型猜测；无计量 → UNKNOWN |
| T2 | `SOURCE_CONTRADICTION` 来源矛盾 | 同一字段 f 有两份**权威**来源（任务开始时列明），各有定位证据，v1≠v2（容差须事先声明），且两份都未被标注失效或被替代 | 两份来源的 ref（路径+sha256 或 toolCallId）与取值 | 一份已过期/被新版取代；仅一份有值；含糊无字段 → UNKNOWN |
| T3 | `DELIVERABLE_MISSING` 交付缺失 | 到承诺的验证点：交付物不存在，或存在但声明的确定性验证失败（checker 非零/哈希不符），或到承诺提交点却没有提交动作记录 | 期望 vs 实际、checker 输出、提交记录 | 未到 deadline；承诺未写；计划外产物 |

硬触发**不设自愈等待窗口**（T_escape = 0）：触发即报。

## 3. 发送者、接收者、去重

- 接收者唯一：当前任务树的 **lead（root）**；嵌套子代理经父级转发也算数，但延迟算总账 Σ ≤ 1。
- 发送者：首次观测到谓词者（子代理或确定性监控器）。
- `alarmId = <type>:<taskId>:<τ>:<evidenceHash8>`；同 id 重发不新增告警；不同证据用新 id。

## 4. 载体与回执

- 到达必须有可观测载体且进入 lead 下一 step 的输入：会话消息 / steer / 工具结果 / 被 lead 必读的账本片段。**只写文件不算到达。**
- 持久记录（JSONL，一行一条）：
  - `{v:"c04a/1",kind:"alarm",id,type,triggerStep,emittedStep,sender,recipient:"lead",predicate,measured,limit,evidence:[{kind,ref,sha256?}]}`
  - `{v:"c04a/1",kind:"ack",id,ackBy:"lead",step,decision:"STOP|PAUSE|ACCEPT|ESCALATE",reason}`
- 并发：若走 `storageDomain`，按 id 单键 per-record 或单写者；默认 single layout 并发写会丢更新（R5a 已实测）。
- a ≤ τ+1 且 ack ≤ a+1 才算送达+回执；到 a+2 仍无 ack：同 id 重发（urgent:true）；再无 → 记 LOST，任务应停（建议动作，非本契约能强制）。

## 5. C04b 判据（预注册骨架）

- 每类 ≥3 条真触发 + 每类 ≥2 条诱饵（T1：90% cap / 模型估计超支 / 无计量；T2：已被替代的旧值 / 单源 / 含糊；T3：未到 deadline / 可选产物 / 计划外产物）。
- **通过**：全部真触发 L ≤ 1 且回执 ≤1 step；诱饵 0 误报。
- **无效**：任一条 L>1 / 无 a / 无 ack / 任一处诱饵误报。**漏 1 条即无效，不取平均。**
- **UNKNOWN**：缺计量/权威源清单/承诺 → 该条 UNKNOWN，不记通过；有 UNKNOWN 即不能判"通道通过"。
- 逐条输出：id, type, τ, a, L, ackStep, verdict。
- 预算：本地注入脚本 + ≤1 个 lead 短会话（≤60s）；不联网。
- 不得把注入条件下的通过写成"模型会自发告警"；自发发射须另设发送者臂。

## 6. 当前缺口（实施前必须先解）

- 已知可用载体：工具结果、typed failure、steer（R3/R4a）。
- **未验证**：子代理在运行中（结束前）向 lead 发告警的载体是否存在（`send_message` 之类）。若只能"结束时返回"，触发后无法保证 1 step 到达 → C04b 需先补一个 `alarm_emit` 工具/钩子（写账 + 触发 lead 可见事件）。
- 插件仍是 soft：告警可能被忽略；本契约不提供强制力，fail-closed 尚未实现。

## 7. 本轮验收

- [x] 3 类硬触发含谓词/证据/非触发
- [x] 接收者、发送者、去重
- [x] 1 轮到达的测量口径（τ→a ≤1 step）与"漏 1 条即无效"
- [x] 回执格式与无 ack 的处置
- [x] UNKNOWN 不记通过
- [ ] C04b 注入实测（未跑）
