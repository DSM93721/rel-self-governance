# research-heritage-exec — 可执行控制论遗产

主线从“引用计数/文献祖先”转向 **executable heritage**：把 Cybersyn 的 algedonic 异常上浮/递归监测与 OGAS 的延迟分层反馈压缩成可运行、可反证、可复现的小模拟器。它是机制实验，不是历史复原或经济/组织能力律。

## 已冻结/可复现内容

- [HERITAGE-EXEC-01-CHARTER.md](HERITAGE-EXEC-01-CHARTER.md)：机制卡、历史置信边界、为什么先做无 LLM。
- [calg01/CALG01-PREREG.md](calg01/CALG01-PREREG.md) → [CALG01-RESULT.md](calg01/CALG01-RESULT.md)：主点 L=2,K=2,θ=4、seeds1..30；**GO-CALG-01**（D meanLoss 30.229 → A 5.299；相对减 82.47%；30/30 胜）。只限该参数网格。
- [calg01/replica-calg01.mjs](calg01/replica-calg01.mjs) + [replica-calg01-check.json](calg01/replica-calg01-check.json)：不复用 sim.mjs 的独立 reference implementation，逐种子 630 字段 + aggregate + verdict `pass=true, mismatches=0`。
- [calg01/CALG02-GRID-PREREG.md](calg01/CALG02-GRID-PREREG.md) → [CALG02-GRID-RESULT.md](calg01/CALG02-GRID-RESULT.md)：36 格全因子首版 **INVALID-GRID 原样保留**（L0 格数断言 9 写 12；H2 与 CAPPED 优先级冲突）。首版 [results-grid.json](calg01/results-grid.json) 不覆盖。
- [calg01/CALG03-GRID-PREREG.md](calg01/CALG03-GRID-PREREG.md) → [CALG03-GRID-RESULT.md](calg01/CALG03-GRID-RESULT.md)：新 seeds31..60、修正分类，**GRID03-COMPLETE**；CAPPED18 / GO12 / NO-ADVANTAGE6；默认点在新种子仍 GO。
- **独立只读复核已过**：fresh `verify-calg-package` 逐格重算 CALG-02/CALG-03 标签、确认 CALG02 INVALID 与 CALG03 五项检查、实跑 independent replica（pass/mismatches0）。复核边界：网格 JSON 只存聚合，逐 world 重放是同实现；独立 replica 只覆盖 CALG-01 默认点。未重跑一次性 runner，未发现隐藏失败样本。

## 复现命令（无第三方依赖、无模型调用）

```powershell
node research-heritage-exec/calg01/sim.test.mjs
node research-heritage-exec/calg01/replica-calg01.mjs
node research-heritage-exec/calg01/run-pilot.mjs          # 一次性；已有 results.json 会拒绝
node research-heritage-exec/calg01/run-grid.mjs          # 一次性 CALG-02；已有结果会拒绝
node research-heritage-exec/calg01/run-grid-03.mjs       # 一次性 CALG-03；已有结果会拒绝
```

复核旧结果时不要删除结果文件；只需重跑 `sim.test.mjs` 与 `replica-calg01.mjs`（后者只写自己的 check json），并读 `results*.json`。若要重新生成一次性文件，另复制目录或换新预注册，不要覆盖冻结证据。

## 解读

L=2/3 的未 CAPPED 区域，θ=4/6（能触发告警的阈值）12/12 格 GO；θ=8 时本世界所有冲击 |Δ|<8，A 无信号、与 D 精确相同，6/6 格 NO-ADVANTAGE；L=0 时 D=F，9 格全 CAPPED；L=1 时 D 平均损失不到容量 1%，按预注册也 CAPPED（即使 A 仍可能改进）。这说明收益不是无边界：它依赖延迟实际造成浪费、异常通道可达阈值；理想即时信息或过高阈值下无优势。

## 边界

小世界（8 单元、24 期、B=64、4 drop+4 spike、固定 L/K/θ 网格）上的确定性机制信号，不是 Cybersyn/OGAS 完整复原，也不是 LLM/组织/经济能力主张。上传前必须同时保留 CALG-01 GO、CALG-02 INVALID、CALG-03 外样本结果和 replica-check；不要只发布通过的曲线。
