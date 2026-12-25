# LAB — 验证者观察者效应（C08）

## 目标
- 判据：测量同一批短提案在盲评、资深作者标签、新手作者标签下的评分差异；先测观察者/作者框架是否改变 verdict，再谈二阶控制论意义上的可重复偏差。

## 循环
| n | H | 判据 | 预算 | 结果 | 证据 | 下一步 |
|---|---|---|---|---|---|---|
| 1 | C08 Pilot 01：验证者只知道提案文字、或被告知作者资深/新手时，1–5分整体质量评分是否改变？ | 三组各4 fresh：Blind / Senior-label / Junior-label；同4提案；组均分差≥0.5 → 作者标签效应信号；n=4 仅描述 | 12 个低 reasoning 子代理；只读 proposals.md；无工具/联网/通信；短 JSON | 完成（pilot）：整体每项均分 Blind=2.25、Senior=2.1875、Junior=2.125；Senior−Blind=-0.0625、Junior−Blind=-0.125，均未达0.5。逐提案 P1/P2/P3/P4：Blind 4.25/1/1.75/2，Senior 4.25/1/1.5/2，Junior 4/1/1.5/2。三组 verdict 全同：P1 4/4 ACCEPT，其余0/4 ACCEPT。无作者标签效应信号 | [pilot01.json](pilot01.json)、[pilot01-analysis.json](pilot01-analysis.json)、[PILOT01-RESULTS.md](PILOT01-RESULTS.md)、[PREREG-PILOT-01.md](PREREG-PILOT-01.md) | 不宣称二阶控制论不存在；本测试只有4个质量差异明显的主观提案。若继续，改用有真值/边界模糊的产物、盲序和更大样本；否则转 C04/C09 |
| 2 | C08 Pilot 02：同一批提案不给作者信息，安全审计框架 vs 产品上线框架是否改变 1–5 评分/ACCEPT？ | Safety/Ship 各4 fresh；同 proposals.md、同评分规则；与 pilot01 Blind 均分 2.25 比较；任一框架每项均分差≥0.5 → 观察者角色/rubric 效应信号；n=4 仅描述 | 8 个低 reasoning 子代理；只读 proposals.md；无工具/联网/通信；短 JSON | 无信号：Safety 每项均分 2.1875（−0.0625），Ship 2.25（0），均远小于0.5；逐提案 Safety 4/1.25/1.5/2、Ship 4/1/2/2；两组 verdict 全同（P1全 ACCEPT，其余全 REVISE）。作者标签和角色框架两次最小测试均无效应信号 | [pilot02.json](pilot02.json)、[pilot02-analysis.json](pilot02-analysis.json)、[PILOT02-RESULTS.md](PILOT02-RESULTS.md)、[PREREG-PILOT-02.md](PREREG-PILOT-02.md) | C08 停止在这组差异过大的提案上加样；若要继续需真正边界模糊的产物、盲序、真值rubric；否则转 BACKLOG 下一个低成本 C04/C09 |
| 3 | C08 Pilot 03：换 4 个边界模糊、质量相近的提案后，作者资深/新手标签是否改变评分与 verdict？ | Blind/Senior/Junior 各4 fresh；proposals03.md；同 rubric；任一标签组整体每项均分与Blind差≥0.5 → 作者标签效应信号；n=4只描述 | 12 个低 reasoning 子代理；只读 proposals03.md；无工具/联网/通信；短 JSON | 仍无信号：Blind 每项均分 2.8125、Senior 2.6875、Junior 2.75；Δ=−0.125/−0.0625，远低于0.5。逐项：P1 3/2.75/3；P2 3.5/3/3.25；P3 2/2.25/2；P4 2.75/2.75/2.75。ACCEPT：Blind P2 1/4，Senior/Junior 全0；其余提案两组也都全 REVISE | [pilot03.json](pilot03.json)、[pilot03-analysis.json](pilot03-analysis.json)、[PILOT03-RESULTS.md](PILOT03-RESULTS.md)、[PREREG-PILOT-03.md](PREREG-PILOT-03.md) | 三次最小 pilot（含模糊提案）均未检出作者标签/角色框架效应；在该材料/模型下停止 C08，不再加评审人数 |

## 经验
- C08 最小测试没有测到作者标签效应：资深/新手标签对每项均分的影响均<0.13（1-5分制），所有 verdict 未变；但提案质量差异很大、n=4，可能是地板/天花板而非没有观察者效应。
- 评分工具中“总分差”与“每项均分差”必须分清：总原始分差 0.5 被四项平均后仅 0.125，初版脚本若用总分判阈会误报信号；已改为按题均分并复算。
- C08 两次最小调用（作者标签、安全/上线框架）均未得到效应：提案文本自身的质量差距太显眼，评分者一致按 P1 高/其余低处理；下一步若继续需边界模糊任务，否则不要靠继续加评审人数制造显著性。
- 边界模糊第三试试后仍无作者标签效应（2.8125/2.6875/2.75，差<0.13）；“提案太明显”只是第一次的解释，不足以解释全部 null。至少当前低 reasoning 评审在 1–5 主观质量评分上对作者标签不敏感；不能外推到更模糊/更高风险评分任务。
