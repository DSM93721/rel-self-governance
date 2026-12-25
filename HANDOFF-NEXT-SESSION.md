# Handoff — 下一会话续读（2026-12-25）

## 先读这四份

1. [research-readme.md](../research-readme.md)（全仓入口与最新摘要）
2. [RESEARCH-BACKLOG.md](RESEARCH-BACKLOG.md)（按成本/速度拆分的小实验、已完成判定、下一步）
3. [mirror/state.json](mirror/state.json)（公开自我状态；当前 stage、revision、证据索引）
4. 各研究线的 LAB：`research-self-governance/LAB.md`、`../research-behavioral-diversity/LAB.md`、`../research-observer-effect/LAB.md`、`../research-trace-checker/LAB.md`、`../research-auditor-value/LAB.md`

## 当前结论（可带走）

- **REL 机制成立、任务效能未确认**：soft guard、typed failure、`rel_submit`、turn-stopping steer、数字镜像、`storageDomain` 读写/崩溃/重开均测过；但 CounterRun/PolicyShift 天花板、H2 pilot 双 3/3。BudgetReply pilot：P 1/3 → R 2/3 → 固定外部 gate 3/3 → 自选绑定 S 3/3；**S 未优于 F**，不是确认性 R4。
- **强自控不能主张**：G3 外层不可写 profile/OS 边界被环境阻塞（`msi\msi` 标准令牌，无管理员/WSL/Docker）。插件仍是 soft JSON sidecar；`storageDomain` 默认 single layout 跨进程并发写会丢更新，`per-record` 只证明不同 key 的缓解；fork 子会话不自动继承父账本键。
- **C01 行为多样性**：克隆风险选择 Jaccard .5179/.5079/.8333 批次波动大；Role/Evidence 降重合、增覆盖，但 GPQA clone meanQ=.875、Q08 四人全错且答案分裂 A/D → **答案不一致 ≠ 错误独立**；ARC 方法更不重合但正确率更差；短数学/代码题全天花板。
- **C08**：作者标签、角色框架、边界模糊提案三次最小 pilot 均未检出观察者效应（n=4/组、主观 rubric）；停止同一材料加评审。
- **C09**：A–G checker 21/21 通过；C 在真实 DSH trace 结构 PASS、篡改 callId 检出；A 依赖 observer 分区（coarse 下 PS-03 翻 VIOLATION）；D 原始 trace 无风险尺度预算字段 → UNKNOWN。R/G/B 未映射。
- **C07a**：3/3 既有 verifier/S3* 审计发现执行者遗漏并改变结论（回顾性，不是受控）。
- **C04a（设计，未实测）**：algedonic 异常通道契约 v0.1 已冻结（3 类硬触发、lead 为唯一接收者、1 轮=lead 1 step 且 τ→a≤1、回执、漏 1 条即无效）；缺口是运行中子代理→lead 的载体未验证。
- **C03a（设计，信度未验）**：GRT 登记卡+盲评 rubric 已冻结（7 槽 1/0/UNKNOWN 门槛、无效项记 UNKNOWN 不折算 0）；1 份非盲试评 7/7，κ 未测；卡片作为干预的 H2/H3/H4 无增益边界照旧。
- **C09d（DONE-PARTIAL）**：D 的外部 eval-plan schema + 确定性 checker 完成（15/15；零支出→VIOLATION、缺失→UNKNOWN）；C04B 真实计划已冻结但 `evalSpend` 空 → UNKNOWN（未跑）。
- **C12（v0 已弃题）**：C12a 预注册、C12b 存世快查（无工作复现）、C12c Mini-OGAS 模拟器+oracle（worldHash 2c221f…，oracle 114）已 DONE；C12d 单代理筛查 3/3=114，**mean Q=1.00 → 按预注册弃题**（v0 天花板），C12e/f 不跑。若续 C12 须新任务族（缺报/矛盾/动态）重新预注册。

- **C09e（判定）**：B 规则 `P(fail) ≥ H(E) − log2 V(G)` 是概率 vs 比特，量纲不成立（clean rhs=−1 自动 PASS；violations rhs=2 强制 VIOLATION）；`check.mjs` 的 B 已改为 UNKNOWN（detail 保留 pFail/H_bits/V_G/rhs_bits），`test.mjs` 21/21 通过（期望更新）；以后不得用 B 判 PASS/VIOLATION。
- **C02a（设计，未实测）**：V_D/V_R 可测类别格 v0.1 已冻结：四层 Λ0–Λ3、决策等价定义（req(d)/eff(a)）、同层比较、成本/误杀表、variety card schema；本轮不跑 agent；C02b 需任务/checker 库 + prereg。
- **C09f（INFO）**：E/F/G 三条规则在 5 条真实 DSH trace 全缺字段 → 5/5 UNKNOWN（adapter `adapt-dsh-efg.mjs`；字段并集只有 14 个）。
- **C09g（机制）**：E/F/G 外部元数据卡 schema + `card-eval.mjs` + 4 fixtures；test 13/13；缺项 UNKNOWN；真实外部卡未提供（真实 E/F/G 仍 UNKNOWN）。

## 下一步（按成本/速度）

已补 S 级三件：**C04a 异常通道契约**（[C04A-ALGEDONIC-CONTRACT.md](C04A-ALGEDONIC-CONTRACT.md)）、**C03a GRT 登记卡+盲评 rubric**（[C03A-GRT-CARD-RUBRIC.md](C03A-GRT-CARD-RUBRIC.md)）、**C09d 外部 eval-plan**（[C09D-RESULTS.md](../research-trace-checker/c09d/C09D-RESULTS.md)），均无新模型调用（C09d 仅本地脚本）。
下一步按成本：C04b（先确认运行中载体或补 `alarm_emit`；跑后回填 evalSpend）、C03b（先筛有区分力任务）、rubric 信度检验（≥10 份×2 评审）。
新增 **C12「OGAS 微缩复现线」**（[C12-OGAS-MINI-REPLICATION.md](C12-OGAS-MINI-REPLICATION.md)）：C12a/b/c/d 已 DONE（[C12A 预注册](../research-ogas/C12A-MAPPING-PREREG.md)、[C12B 快查](../research-ogas/C12B-HERITAGE.md)、[C12c 结果](../research-ogas/RESULTS-C12C.md)、[C12d 结果](../research-ogas/C12D-RESULTS.md)）；**v0 单代理 Q=1.00 → 按预注册弃题**，C12e/f 不跑。若续 C12 须新任务族（缺报/矛盾/动态）；否则回 C09e/C02a。
然后：C01c 小型有真值质量任务、C06a、C07b 受控 ±S3*；C05/C10 需外部环境/真正困难任务；C11 文献线独立。

## 工作方式与坑

- 子代理用 `reasoning_effort=low`、短任务、每次最多 2 个并发；不要为 12 题 ARC 网格一次发 8 个 high 子代理（实测单步 227–444s、46k–98k output tokens）。极端任务直接停止，不把 post-stop 结果当确认性。
- 只可用 provider/model：`deepseek-official/deepseek-flash`；跨模型臂暂不可做。
- 所有 subagent 只读授权文件，不共享目录；需要读文件时给绝对路径、明确只读该文件。
- 研究文件改动后同步 `rel-self-governance`（`tools/build-site.mjs` + GitHub upload）；`dsh-superop` 插件仓库单独同步。**Gitee 暂不处理。**
- `dsh-superop` 最新文档已声明：REL 仍是 soft、无任务效能确认、storageDomain 未接账本、BudgetReply 是 pilot。插件代码未加新的 gate 功能（避免把未验收机制写成产品能力）。
- **GitHub 网络间歇 connect timeout**：DNS 的 20.205.243.168 时好时坏；hosts 改不了（SYSTEM 所有者、Users 只读、无管理员）。现在 `tools/gh-net.mjs` 做每进程 IP pin（默认 140.82.112.5 / 114.5 / 116.5 / 113.5，`GH_API_IPS` 可覆盖；hostname 仍 api.github.com，SNI 正常）；`sync-github.mjs` 的 API/raw/pages 都走它。`privacy-scan.mjs` 同步前扫 token/私钥/本机路径/邮箱，命中即拒绝；`build-site.mjs` 发布前把本机用户名替换为 `<user>`。`publish-research.mjs`（cybernetics-ai-research）也走 `gh-net` + `privacy-scan` + `<user>` scrub + 读回重试。`git credential fill` 需放宽沙箱才可用（否则用 `github_upload` 工具，偶发需重试）。
- **同步节流（用户 2026-12-25 指示）**：不要每轮都 build+sync。每轮照写本地账本/state/backlog；**攒到 ≥3 轮或 ≥10KB 文本变化再一起 build + sync 两个仓库**；小改只留本地，下一次 batch 一并发布。
- `sync-github.mjs` 速度：默认提交后用 Contents API 立刻读回（快），**不再等 raw CDN / Pages**；要等 Pages 构建就用 `--wait-pages`（约 +60s，慢点在第 5 步）。本地 manifest 与远端相同则跳过 commit（noop）。之前 70s 的花费是：推 commit 12.7s，其余 ~57s 全在等 Pages CDN。

## 快捷入口

- 状态/页面：https://github.com/DSM93721/rel-self-governance
- 插件的 REL 研究状态：`dsh-superop/docs/RESEARCH-STATUS.md`（GitHub `DSM93721/dsh-superop`）
- 成本化 backlog：`research-self-governance/RESEARCH-BACKLOG.md`
- 最近校验：`node research-trace-checker/test.mjs` → 21/21。
