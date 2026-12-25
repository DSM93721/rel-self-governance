# CALG-01 预注册 — Cybersyn-like 异常上浮 vs OGAS-like 延迟全报

日期：2026-12-25（Asia/Shanghai）  
状态：**冻结于任何 CALG-01 试跑之前**；这是 [HERITAGE-EXEC-01-CHARTER.md](../HERITAGE-EXEC-01-CHARTER.md) 的第一个无 LLM 可执行机制试点，不是历史复原、不是确认性组织实验。

## 1. 问题与臂

在总可分配容量小于需求、常规逐单元报告延迟 L 期、各单元有暂时冲击时，带时间戳的 **algedonic 异常快速上浮**（有限每期带宽）能否减少“把容量分给已下滑单元”的浪费，使总服务接近理想即时信息上界？

- **D（OGAS-like delayed full reporting）**：中央每期获得全部 N 个单元 L 期前的完整报告；用这个过时向量分配全部容量。
- **A（Cybersyn-like algedonic）**：每单元把当前实际与“中央按常规延迟已有的值”比较，偏差绝对值 ≥ θ 时申请快速异常；每期最多接受 K 条，按绝对偏差降序、i 升序取前 K；被接受者以当前实际替换该单元估计，其余仍用延迟报告；中央据此分配。
- **F（ideal immediate full reporting，上界）**：中央当期看到全部实际需求并分同样容量；只作理想信息上界/天花板检查，不是可部署臂。 

臂外不加入：递归多级、政治制度、价格、缺报/冲突、LLM 语义猜测。它们是后续机制，不在本轮偷跑。

## 2. 确定性世界冻结

- N=8 单元；T=24 期（t=0..23）；总容量每期 **B=64**；基准需求 `base=[10,9,11,8,12,10,9,11]`（合计 80>B）。
- 每期每单元真实需求 `d_i(t)=base_i + shock_i(t)`；所有冲击暂时、区间固定 3 期，单元内不重叠。
- 每种子 `seed∈{1..30}`：`mulberry32(seed)`（与 C12 系列同算法）；先对 i=0..7 生成 `start_i=3+floor(rand()*(T-6))`（3..20）；再生成 kinds 数组 `[drop,drop,drop,drop,spike,spike,spike,spike]` 用同一 PRNG 做 Fisher–Yates 洗牌并赋给 i；drop 在 `t∈[start_i,start_i+3)` 加 **-4**，spike 加 **+6**。需求始终非负。
- 常规报告延迟 **L=2**：t 期收到的常规值是各单元 `d_i(t-2)`；t<2 时用 `base_i`（等价 d(t<0)=base）。D 估计向量=该延迟向量。
- A 估计：先取与 D 相同的延迟向量；每单元申请条件 `abs(actual_i - delayed_i) >= θ=4`；每期 K=2 条上限；发送的 alert 把对应估计设为 actual_i。未被发送的申请记 dropped，不改变估计。
- 分配规则（三臂相同）：给定估计向量 e，若 `sum(e)>0`，`alloc_i = B * e_i / sum(e)`；`served_i = min(actual_i, alloc_i)`。记录连续容量单位（不取整）。F 的 e=actual。
- 以上参数、PRNG、种子范围、臂定义和指标冻结；不因看到的试点结果改阈值/L/K/种子。若结果无区分力，另立新预注册改机制或增加延迟/缺报变量。

## 3. 指标（每臂每种子，逐期可复算）

1. `totalDemand = Σ_i,t actual_i(t)`；`totalServed = Σ_i,t served_i(t)`；`totalUnserved = totalDemand-totalServed`。
2. `lossVsF = F.totalServed - arm.totalServed`（容量单位，非负）；`lossFractionCapacity = lossVsF/(B*T)`。
3. `lossPeriods = #{t: F_served(t)-arm_served(t)>0.5}`；`maxPeriodLoss`；`dropRecoveryLag`：对每个 drop 冲击，从冲击结束期 `start_i+3` 起找首个 `t` 使 arm_served(t) ≥ F_served(t)-0.5，lag=t-(start_i+3)，未恢复记 T-(start_i+3) 并同时报告未恢复数；对多个 drop 取均值。
4. A 的 `eligibleAlerts`、`sentAlerts`、`droppedAlerts`、`alertPeriods`；D/F 预期 0。记录每期 sent 数最大不超过 K。
5. 账本：每种子每臂的逐期 actual/estimate/alloc/served/loss/alerts（JSON）与汇总；不用模型自报。

## 4. 冻结预判与停止规则

- **天花板检查（CAPPED-DROP）**：若 30 种子上 `mean(D.lossVsF)/(B*T) < 0.01`（D 已损失不到容量 1%，或接近零），任务对延迟全报基线无区分力；记 **CAPPED**，不进入 LLM 版，不用加种子救。
- **机制信号（GO-CALG）**：必须同时满足：① `mean(loss_D - loss_A) > 0`；② `mean(loss_A) < 0.9 * mean(loss_D)`（相对减少至少 10%）；③ 在至少 **20/30** 种子上 `loss_A < loss_D`；④ `mean(dropRecoveryLag_A) < mean(dropRecoveryLag_D)`。全部真才记 **GO-CALG-01**（仅此确定性 pilot 的机制信号）。
- 若未 CAPPED 但 ①–④ 不全真：记 **REFUTED-CALG-01（本机制/参数）**；保留失败，不改判据追绿。
- 统计只报确定性汇总与逐种子配对差；不以概率声称历史/一般经济规律。所有30种子都跑，不看中间结果停。
- 一次运行：`node research-heritage-exec/calg01/run-pilot.mjs`；无模型调用；不重跑调参。结果写 `results.json` 与 `RESULT.md`。

## 5. 可证伪边界

即使 GO，也只说明这个抽象延迟全报系统中，偏差阈值+每期 K 条快速通道在这个小世界/参数下减少了浪费；不证明 Cybersyn 或 OGAS 历史有效，不证明任何组织/AI 制度优越，不证明 REL/H4/质量提升。反之 REFUTED 只否定这个简单机制版本，不否定整个控制论遗产；下一合法步骤是新预注册的机制变体（如不同延迟分布、缺报/冲突、递归层级），不是在这个数据集上改阈值。
