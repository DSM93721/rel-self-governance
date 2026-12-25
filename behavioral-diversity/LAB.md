# LAB — 行为多样性与无记忆趋同

## 目标
- 判据：测量独立 fresh 子代理在冻结任务上的输出重合/覆盖/错误相关；先回答“是否趋同”，再谈是否存在无记忆趋同或需要多样性设计。REL 主线因 G3 外部隔离环境阻塞而暂挂；本线是用户允许的转向，不修改 REL 的 H1–H4 结论。

## 循环
| n | H | 判据 | 预算 | 结果 | 证据 | 下一步 |
|---|---|---|---|---|---|---|
| 1 | Pilot 01：同提示克隆的 top-5 风险选择是否高度重合？角色分化是否能降低重合、增加覆盖？ | Clone 臂 4 个 fresh spawn；mean pairwise Jaccard≥0.60 → “高度重合”；Role 相对低≥0.20 且 union 更高 → “角色多样性信号”；n=4 仅描述。 | 8 个 fresh 无通信子代理，各只输出 JSON；不用工具、不读工作区；单场景 | 完成（描述性）：Clone mean pairwise Jaccard=0.5179（未达0.60）、union=8/12、consensus=2（F2,F3）、unique=2；Role Jaccard=0.2427、union=12/12、consensus=0、unique=6；ΔJaccard=-0.2752、Δunion=+4 → 观察到角色提示的多样性信号。 | [raw.json](raw.json)、[analysis.json](analysis.json)、[PILOT01-RESULTS.md](PILOT01-RESULTS.md)、[PREREG-PILOT-01.md](PREREG-PILOT-01.md) | 不宣称无记忆趋同或质量优势；下一步同一冻结协议加不同证据/工具/模型臂，并引入独立盲评或真实任务成功度量 |
| 2 | Pilot 02 复制：在全新的多 worker/黑板场景，Role 相对 Clone 是否再次降低选择重合、增加覆盖？ | 同 pilot 01 的指标与预设；新场景 12 风险清单；n=4/臂；若 ΔJaccard≤-0.20 且 Δunion>0 → 复制角色多样性信号；不把方向复制写成显著性 | 8 个 fresh 无通信子代理，只输出 JSON；同一任务类但新场景/新清单 | 复制成功（描述性）：Clone Jaccard=0.5079、union=8/12、consensus=2（R2,R6）、unique=2；Role Jaccard=0.2698、union=11/12、consensus=1（R2）、unique=4；ΔJaccard=-0.2381、Δunion=+3，达预设方向复制 | [pilot02.json](pilot02.json)、[pilot02-analysis.json](pilot02-analysis.json)、[PILOT02-RESULTS.md](PILOT02-RESULTS.md)、[PREREG-PILOT-02.md](PREREG-PILOT-02.md) | 仅两场景，小样本、无质量 ground truth；下一步加证据/工具异质臂与盲评/真实任务结果，不宣称普遍规律 |

## 经验
- 同提示克隆不是完全同质：Pilot 01 的 4 个 clone 仍产出 3 种集合、union 8/12；因此“会趋同”不能写成“完全一致”，要区分部分重合与高度重合。
- 仅改角色关注点就能显著降低集合重合、把覆盖从 8/12 拉到 12/12（本 pilot、非盲评）；角色多样性是真实可操作的，但不等同于更准确或独立证据。
- 选择集合 Jaccard 只测表层共识；需要分开测错误相关、独有有效贡献和最终质量，不能拿角色名不同当多样性证明。
- Pilot 02 在全新场景复制了方向：Clone 仍中等重合（0.5079）、Role 更低（0.2698）且 union 11 vs 8；两场景同向，但仍只是 2 个合成任务、各 8 个代理，不能当显著性/普遍规律。
- “角色提示多样性”与“角色伪多样性”并存：Role 臂覆盖更广，但 R4 仍被 3/8 选中；多样性更可能来自关注点不同而非证明判断独立。质量/错误相关仍待测。
