# LAB — C12 OGAS 微缩复现线（Mini-OGAS）

## 目标
- 判据：在 Mini-OGAS 的确定性小任务上，用可测对照检验“层级上报→中央计划→反馈”的微缩结构；先过单代理筛查，才谈异常通道/自缚的增量。不复建 OGAS、不声称历史复现。

## 循环
| n | H | 判据 | 预算 | 结果 | 证据 | 下一步 |
|---|---|---|---|---|---|---|
| 1 | C12a：OGAS 要素能否映射到可测代理并冻结 Mini-OGAS 预注册？ | 四类映射列齐；世界/臂/指标/Q 门（≤0.60 才跑，≥0.80 弃题）/停止规则写死 | S，纯文档 | DONE-DESIGN：C12A v0.1 完成；臂 A/B/C + oracle D；C12e 的 C 臂前置 C04b | [C12A-MAPPING-PREREG.md](C12A-MAPPING-PREREG.md) | C12c 实现模拟器（oracle 做分母） |
| 2 | C12b：OGAS 的存世/复现记录有没有传下来？ | 只采信可溯源来源；分别回答 官方记录/设计文献/工作复现 | S，web 快查 | DONE-INFO：有档案与书籍（GARF/RGAE、CIA 解密、Glushkov 1975/1981、1973 ТЭО）；无工作复现、无公开源码；“DeepSeek 基于 OGAS”是讽刺谣言 | [C12B-HERITAGE.md](C12B-HERITAGE.md) | 只做功能微缩，不声称历史复现 |
| 3 | C12c：Mini-OGAS 的确定性世界与 oracle 能否被写成可复算的分母？ | 固定种子可复现；贪心 oracle 对 brute-force 一致；不合法分配被标记；测试通过 | S/M，纯本地 Node | DONE：test 12/12；worldHash 2c221ff09b03ca2c；oracle 114（38/38/38） | [sim.mjs](sim.mjs)、[sim.test.mjs](sim.test.mjs)、[RESULTS-C12C.md](RESULTS-C12C.md) | C12d 单代理筛查（1–3 个 ≤60s）；Q≤0.60 才跑 C12e |

| 4 | C12d：单代理在全量信息的 Mini-OGAS v0 上能否打到 oracle（Q）？ | n=3、≤60s、prompt-only；Q=served/114；mean Q≤0.60 才许 C12e，≥0.80 弃题 | S，3 个 headless 会话 | DONE-CEILING：3/3 得 114，mean Q=1.00（31.9/29.8/36.2s，1 step，9696/9487/11294 tok）→ 按预注册弃题，不跑 C12e/f | [C12D-PREREG.md](c12d/C12D-PREREG.md)、[C12D-RESULTS.md](C12D-RESULTS.md)、[results.json](c12d/results.json) | 本题不加样本；若继续 C12 须新任务族（含缺报/矛盾/动态）并重新预注册筛查 |

## 经验
- 全量信息的 Mini-OGAS v0 单代理一步拿满分：公开数据+线性贪心类规划对模型太容易；要让“异常通道/自缚”有头寸，任务必须真的是信息不完备或动态多轮的。
- 固定种子 + oracle 让“复现”从叙事变成可复算的分母；先有分母再谈超越。
