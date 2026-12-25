# Pilot 04 结果（post-stop exploratory）：ARC 4 题客观真值

日期：2026-12-25。**非干净预注册结果**：8 个 high-reasoning 子代理并行导致单步 227–444 秒、46k–98k output tokens，父会话等待超时；对其发停止/立即返回指令后，8/8 最终仍返回了四题完整答案。以下仅作事后探索，不恢复试验的预注册清洁性。

## 评分

材料：T05/T07/T09/T12（task_id 见 `arc-key.json`，key 不上传）。每格精确相等才算对。

| 代理 | 臂 | T05 | T07 | T09 | T12 | Q |
|---|---|---|---|---|---|---:|
| arc-clone-1 | Clone | ✓ | ✓ | ✗ | ✗ | .50 |
| arc-clone-2 | Clone | ✗ | ✓ | ✗ | ✓ | .50 |
| arc-clone-3 | Clone | ✓ | ✓ | ✗ | ✓ | .75 |
| arc-clone-4 | Clone | ✓ | ✓ | ✗ | ✗ | .50 |
| arc-method-hypotheses | Method | ✓ | ✗ | ✗ | ✓ | .50 |
| arc-method-minimal | Method | ✗ | ✓ | ✗ | ✓ | .50 |
| arc-method-skeptic | Method | ✗ | ✓ | ✗ | ✓ | .50 |
| arc-method-visual | Method | ✓ | ✗ | ✗ | ✗ | .25 |

- Clone meanQ = **0.5625**；Method meanQ = **0.4375**；ΔQ = **−0.125**（不满足预设质量提升 Δ≥+0.25，方向为降）。
- 两臂解出题并集都为 {T05,T07,T12}；Clone 有共识 T07，Method 无共识；T09 8/8 全错。
- 配对（含同错）完全答案一致率：Clone **0.4167**，Method **0.2083**；Δ=−0.2083，未达预设 ≤−0.25，且 union 未增加，因此**不满足预注册的“方法多样性信号”**。
- 配对正确率单元（每臂 6 对×4 题=24）：Clone bothCorrect=10、bothWrong=7、discordant=7；Method bothCorrect=5、bothWrong=8、discordant=11。

## 解释与限制

- 方法提示确实让最终答案更不重合（0.417→0.208），但没有提升正确率；更像是**换错法/噪音**，不是有效多样性。三方法臂的 T07 产出也不一致。
- 8/8 都被 instruction 要求提前停止，答案在停止消息后返回；这不是干净的四臂对照，不报显著性，不并入前三个选择集合 pilot。
- 仅一个模型、4 题、n=4；T09 全错导致地板效应，题目难度未校准。先前单代理 12 题 Q=.25，这里 4 题 Clone Q=.5625 只是另一个选择子集的描述。
- 这些极端长推理本身说明 high reasoning + 8 并发不适合作为常规实验形态；后续应降低 `reasoning_effort`、限制并发与输出预算。

## 下一步

1. 低 reasoning（/中等 effort）与 2–3 并发，重新做干净 pilot04（不再发停止指令）。
2. 加更多题和有真值的选择/推理任务，报告唯一正确的解出贡献，而不只是答案不重合。
3. 对“协同控制论”而言，别把角色/方法多样性直接当收益；只有在**质量、独有有效发现、成本**同时测量后才判断是否值得。
