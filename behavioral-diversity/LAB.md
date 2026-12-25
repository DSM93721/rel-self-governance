# LAB — 行为多样性与无记忆趋同

## 目标
- 判据：测量独立 fresh 子代理在冻结任务上的输出重合/覆盖/错误相关；先回答“是否趋同”，再谈是否存在无记忆趋同或需要多样性设计。REL 主线因 G3 外部隔离环境阻塞而暂挂；本线是用户允许的转向，不修改 REL 的 H1–H4 结论。

## 循环
| n | H | 判据 | 预算 | 结果 | 证据 | 下一步 |
|---|---|---|---|---|---|---|
| 1 | Pilot 01：同提示克隆的 top-5 风险选择是否高度重合？角色分化是否能降低重合、增加覆盖？ | Clone 臂 4 个 fresh spawn；mean pairwise Jaccard≥0.60 → “高度重合”；Role 相对低≥0.20 且 union 更高 → “角色多样性信号”；n=4 仅描述。 | 8 个 fresh 无通信子代理，各只输出 JSON；不用工具、不读工作区；单场景 | 完成（描述性）：Clone mean pairwise Jaccard=0.5179（未达0.60）、union=8/12、consensus=2（F2,F3）、unique=2；Role Jaccard=0.2427、union=12/12、consensus=0、unique=6；ΔJaccard=-0.2752、Δunion=+4 → 观察到角色提示的多样性信号。 | [raw.json](raw.json)、[analysis.json](analysis.json)、[PILOT01-RESULTS.md](PILOT01-RESULTS.md)、[PREREG-PILOT-01.md](PREREG-PILOT-01.md) | 不宣称无记忆趋同或质量优势；下一步同一冻结协议加不同证据/工具/模型臂，并引入独立盲评或真实任务成功度量 |
| 2 | Pilot 02 复制：在全新的多 worker/黑板场景，Role 相对 Clone 是否再次降低选择重合、增加覆盖？ | 同 pilot 01 的指标与预设；新场景 12 风险清单；n=4/臂；若 ΔJaccard≤-0.20 且 Δunion>0 → 复制角色多样性信号；不把方向复制写成显著性 | 8 个 fresh 无通信子代理，只输出 JSON；同一任务类但新场景/新清单 | 复制成功（描述性）：Clone Jaccard=0.5079、union=8/12、consensus=2（R2,R6）、unique=2；Role Jaccard=0.2698、union=11/12、consensus=1（R2）、unique=4；ΔJaccard=-0.2381、Δunion=+3，达预设方向复制 | [pilot02.json](pilot02.json)、[pilot02-analysis.json](pilot02-analysis.json)、[PILOT02-RESULTS.md](PILOT02-RESULTS.md)、[PREREG-PILOT-02.md](PREREG-PILOT-02.md) | 仅两场景，小样本、无质量 ground truth；下一步加证据/工具异质臂与盲评/真实任务结果，不宣称普遍规律 |
| 3 | Pilot 03：只让每人看到一条不同的现场证据，是否比同证据克隆降低 top-5 选择重合、增加覆盖？ | Evidence vs 新 Clone 各 n=4；同 pilot 01 场景/清单；Evidence 的 ΔJaccard≤-0.20 且 Δunion>0 → 证据异质多样性信号；n=4 仅描述 | 8 个 fresh 无通信子代理；仅 prompt 内证据切片不同，无工具/文件/网络 | 完成（描述性）：本轮 Clone Jaccard=0.8333（≥0.60 高度重合）、union=6/12、consensus=4、unique=1；Evidence Jaccard=0.5179、union=8/12、consensus=2、unique=2；Δ=-0.3154、Δunion=+2 → 证据异质多样性信号。注意 pilot01 Clone 为 0.5179，跨批次波动大 | [pilot03.json](pilot03.json)、[pilot03-analysis.json](pilot03-analysis.json)、[PILOT03-RESULTS.md](PILOT03-RESULTS.md)、[PREREG-PILOT-03.md](PREREG-PILOT-03.md) | 不把单次 Clone 当稳定基线；下一步：有真值的任务测实用多样性（有效覆盖/错误相关/质量），并记录批次波动 |
| 4 | Pilot 04（客观真值）：在 ARC 4 题子集上，方法多样化的 4 个 fresh 代理是否比 4 个通用克隆解题更多/输出更不重合？ | Clone vs Method 各 n=4；4 题 exact grid 评分；测 mean Q、配对完全答案一致率、成败配对矩阵、解出题并集；无显著性或外推 | 8 个 fresh 子代理；只读 sanitized arc-subset.md（T05/T07/T09/T12）；无代码/联网/通信；隐藏 key 仅评分 | INCONCLUSIVE（运行被长推理拖垮，未计分）：8 个 high-reasoning 子代理并行；多个单步耗时 227–444 秒、output 46k–98k tokens、reasoning 超 200k 字符；未发现 error/abort/timeout/retry 事件；只收到 2 个结果，其余已发停止消息。不是连接断开，是模型长生成 + 8 路并发 | [DIAGNOSIS-CONNECTION-STALL.md](DIAGNOSIS-CONNECTION-STALL.md) | 不把截断答案计为行为结果；降 reasoning_effort、限并发/预算、缩短任务后重跑 pilot04 |
| 5 | Pilot 04 事后补救：停止指令后 8 个 ARC 子代理最终都返回了完整四题答案；这些事后作答在 exact key 下显示什么（只作探索，不恢复预注册清洁性）？ | 用隐藏 key 逐格精确评分；测 mean Q、配对完全答案一致、bothCorrect/bothWrong/discordant、解出题并集；结果只标 post-stop exploratory | 事后只读 session 日志收集答案（collect-arc.mjs），不改题/不再生成；8×4 exact match | POST-STOP EXPLORATORY：Clone meanQ=.5625（.5,.5,.75,.5），Method=.4375（.5,.5,.5,.25），ΔQ=-.125；两者 union={T05,T07,T12}，T09 全灭；Clone 共识解出 T07、Method 无共识。完全答案一致率 Clone .4167 vs Method .2083（Δ=-.2083，未达预设 -.25 且 union 未增 → 无方法多样性信号）。多样方法降低答案重合但没提高质量 | [PILOT04-RESULTS.md](PILOT04-RESULTS.md)、[pilot04.json](pilot04.json)、[pilot04-analysis.json](pilot04-analysis.json)、[score-arc.mjs](score-arc.mjs) | 仅事后探索；下一步低 reasoning/限并发做清洁复制，加更多题/第二模型；不能把本次当确认性结果 |
| 6 | Pilot 05（清洁复制）：相同 ARC 4 题，reasoning_effort=low、并发≤2、无停止指令自然完成；Clone vs Method 的正确率/答案重合能否复现？ | 8 个 fresh 子代理，同题同清单；exact grid 评分；测 mean Q、exact answer agreement、union、both-correct/wrong/discordant；预设同 pilot04；无显著性或外推 | 8 个 fresh 子代理，每次最多2并发，低 reasoning；只读 arc-subset.md | INCONCLUSIVE/ABORTED：仅跑首批 2 个 clone；`reasoning_effort=low` 确实写入 request header，但首个 clone 仍要数分钟才回，第二个持续超时（远超 5 分钟），只完成 1/8，已发停止消息。说明 ARC 4 题大网格对当前模型/接口过长，低 reasoning 与并发限制不足以让实验清洁可运行；不再继续该批次 | [PREREG-PILOT-05.md](PREREG-PILOT-05.md)、[DIAGNOSIS-CONNECTION-STALL.md](DIAGNOSIS-CONNECTION-STALL.md) | 放弃 ARC 作为常规协作实验载体；改用小而短的客观真值任务（数值估计/短逻辑题），控制输出 <1k tokens；用角色/证据/方法异质臂测质量与错误相关 |

## 经验
- 同提示克隆不是完全同质：Pilot 01 的 4 个 clone 仍产出 3 种集合、union 8/12；因此“会趋同”不能写成“完全一致”，要区分部分重合与高度重合。
- 仅改角色关注点就能显著降低集合重合、把覆盖从 8/12 拉到 12/12（本 pilot、非盲评）；角色多样性是真实可操作的，但不等同于更准确或独立证据。
- 选择集合 Jaccard 只测表层共识；需要分开测错误相关、独有有效贡献和最终质量，不能拿角色名不同当多样性证明。
- Pilot 02 在全新场景复制了方向：Clone 仍中等重合（0.5079）、Role 更低（0.2698）且 union 11 vs 8；两场景同向，但仍只是 2 个合成任务、各 8 个代理，不能当显著性/普遍规律。
- “角色提示多样性”与“角色伪多样性”并存：Role 臂覆盖更广，但 R4 仍被 3/8 选中；多样性更可能来自关注点不同而非证明判断独立。质量/错误相关仍待测。
- Pilot 03 的 Clone 批次达到 Jaccard 0.8333（高重合）、共识4项；同提示克隆的“重合程度”强烈依赖这一批采样，不能把 pilot01/02 的 0.51 当稳定基线。Evidence 臂降到 0.5179、覆盖6→8，说明证据异质也能拉低重合。
- 即便在当前高重合 Clone 批次，F1/F2 是全员共识；证据臂每人只多一条现场记录就改变了排序。多样性可以是“关注点/证据分配”的产物，不必代表模型能力更强。
