# R1 综合判定：可行，但必须收窄主张与改道交付

日期：2026-12-25  
范围：R1 钩子/权限审计（独立复核通过，有更正）＋R1 前作边界（独立复核通过，有更正）＋R2 CounterRun-24 pilot（任务天花板）。  
状态：**没有 REL 有效性证据。** 本轮只决定下一步怎么设计。

## 1. DSH 钩子审计判定

两份材料：[R1-HOOKS.md](R1-HOOKS.md)（原审计）、[R1-HOOKS-VERIFY.md](R1-HOOKS-VERIFY.md)（fresh 子代理独立复核，**PASS-WITH-CORRECTIONS**）。证据到运行时契约/安装内源码层；未安装插件、未运行任何钩子行为实验。

### 可用

- 工具前拦截：`tools/pre-execute`（异步，允许/拒绝/取消/询问）＋`ctx.tools.guard`（同步拒绝；**必须同步**，返回 Promise 会被当拒绝）。拒绝物化为 `isError`，工具本体不执行。
- 工具后纠偏：`tools/post-execute` 可 `accept` 改写展示内容或 `block` 成 typed error，并带 `additionalContexts` 进入下一步。
- 步骤/提示：`ctx.systemPrompt.section()/context()` 注入；`turn-stopping` 可通过 `agent.steer` 重开一步。
- 持久账本：`ctx.storageDomain` 可做按会话命名空间的 sidecar 状态；它默认对模型不可见。

### 不可用 / 只能近似

- **没有最终自由文本的提交前硬拦截。** 复核确认：流式外发与 `assistant/message` 追加都发生在 `agent/turn-stopping` 被 await 之前；后者没有撤回/替换通道，只能 steer 追加下一步。
- 因此“提交前强制验证”只能改为**工具化提交**：注册 `rel_submit`，把最终校验与放行收口到该工具；用 guard 拦未验证的关键工具，用 turn-stopping 对未提交就收尾的回合 steer。若模型直接输出完整答案且不调它，已显示文本无法收回。这是改道，不是拦截。
- 权限包络在当前 profile **不可能是模型不可改写的**：当前有 `danger-full-access` 与 `plugin_manager/write/edit/pwsh`。同进程插件只能提供“自我约束（soft）”。要主张硬边界，必须由用户/OS/独立 profile 把插件与检查器置于被试不可写处，并移除其改配置/装插件能力。
- workflow 的工具前闸门拦不到父工具调用之外的每次子派生（`host.ts` 直接 `startActivation`）；子代理自己的工具若同 preset 仍可能受 guard。MVP 先限定单代理并禁/不使用 `workflow`，H4 后置。
- 复核更正：pre-execute/execute-wrapper 抛错的 `final-result` 会绕过 post-execute（post-execute 自身抛错才被收成 isError）；原文 storageDomain 一处引文行号已在复核中改正。它们不改变 MVP 方向，但实现与测试必须覆盖。

## 2. 前作边界判定

两份材料：[R1-PRIOR-ART.md](R1-PRIOR-ART.md)（原报告，已按复核修订）、[R1-PRIOR-ART-VERIFY.md](R1-PRIOR-ART-VERIFY.md)（fresh 子代理独立来源复核，**PASS-WITH-CORRECTIONS**）。核到的是原论文/摘要页文本，不是独立复现实验；2026 年重点证据多为预印本/在审作者自报。

### 不能宣称的新颖性

- 不能说首次让 agent 声明/生成可检查规则/承诺并由确定性运行时强制：ActPlane、AgentSpec、RuntimeTickets 等已有先例。
- 不能说首次做运行中约束更新与单调收窄：Progent v3。不能说首次用外部承诺账与确定性执行测目标漂移：arXiv:2608.04066。
- 不能说首次做任务特异策略 vs 静态固定 allow-list：RuntimeTickets 有同 gate 的准对照。
- 不能说完整“自写可执行规则并受其约束”本身新：ActPlane、GovSim-SelfGovern。也不能把不可写外层当概念创新。

### 修正后的最窄候选

> 在本次已读文献内，**行动者自己选择并绑定哪些任务/质量检查器**，相对**同样强、同样可执行、外部固定的检查表**，在等模型/算力/检查器库下，是否带来可重复的任务成功、违规、恢复与成本增量？

这仍是待检验的因果问题，不是已确认贡献，也不能说“世界上唯一”。核到的近作没有直接检验完整末段：偏差反馈后行动者识别并修订自己的任务承诺/控制参数，并改善后续任务结果。

复核更正（已在原报告修订）：ActPlane 的 83%/74% 分母不是“全部语句”；RuntimeTickets 是独立模型在运行前一次性提议并冻结，不是运行时更新/行动者自写。两者及其数字均不应外推。

## 3. 对下一步设计的硬约束

1. **对外提交物**：REL-0 用 `rel_submit` 工具承载最终验收；自由文本不是可强制收口。任何“最终答案被拦截”的说法禁止使用。
2. **外层权限**：先做无安全宣称的 soft 原型；若做 H1/H2 确认性实验，必须使用独立受限 profile/OS 边界，且先验证被试改不了插件/检查器/profile。做不到就只报“soft self-binding”。
3. **范围**：MVP 单代理，暂不含子代理/workflow；账本先接受 sidecar（需实测重开读回与分叉行为），不宣称自动随会话重放。
4. **四臂混淆**：R4 的 F 必须是强外部固定检查表（同检查器库、同 gate、同预算），不能拿 P 当 F；S/F/R 要等算力/检查次数/信息；主结果用外部评分器，并同时测承诺覆盖率、目标降级、误拦截。参见前作报告末节。
5. **R2 任务选择**：CounterRun-24 已天花板（P 3/3），弃用；下一候选需有动态/语义约束选择、且先证明 P 失败。R2 的 P 成功不能写成 REL 成立，也不能写成“提示词一概无效”。

## 4. 当前能说的话

| 命题 | 当前证据 | 判定 |
|---|---|---|
| DSH 可用 guard/pre-execute/post-execute 做工具层强制与 typed feedback | 运行时契约＋源码，fresh 复核 | 已证（实现层），未运行行为验证 |
| 可用插件硬拦最终自由文本 | 全量事件目录＋源码、fresh 复核 | 已反证：无此钩子；只能工具化改道 |
| “自写规则→强制→反馈”整体是首创 | 前作核查＋fresh 复核 | 已反证：前段已有先例 |
| REL-0 能提升任务成功/约束保持 | 尚无插件、无对照 | 未判定；R4 前不得宣称 |
| 提示词-only 在 24 步低负荷自计时任务会失败 | CounterRun n=3，fresh 被试 | 未观察到；3/3 成功，该任务弃用 |
| 行动者自选检查器相对强外部固定检查表有增量 | 仍需新任务＋原型＋R4 | 待检验（本课题最有希望的窄问题） |

## 5. 下一步

- **R2b**：不再加重复；设计需语义/动态选择且可确定性评分的任务族，先 P 筛查。
- **R3**：在隔离环境做 soft REL-0 原型（承诺账＋`rel_submit`＋guard＋typed feedback＋turn-stopping steer），先验证前/后置钩子实际改变行为；未验前只写“原型”。
- **R4 入口条件**：R2b P 失败可重复、R3 外层边界与检查器健全性验收、预算与样本量预注册后才跑四臂。
