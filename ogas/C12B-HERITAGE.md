# C12b — OGAS 存世与复现记录核查

日期：2026-12-25 · 状态：**DONE-INFO（快查，未穷尽）** · 成本：S（web 检索，无模型）

问题：OGAS 的技术/复现能力有没有被传下来？有没有任何国家文献、官方档案或工作复现记录？

## 方法

- 仅用 web_search 快查（未逐页 fetch 全文；web_fetch 当时超时）。以下“摘录级”，不做文献计量。
- 检索式：OGAS Glushkov 1962/1970、OGAS archive documents、OGAS emulator/replica、ОГАС реконструкция、OGAS 中国 借鉴。

## 找到的记录（有）

| 来源 | 内容 | 级 |
|---|---|---|
| [Wikipedia: OGAS](https://en.wikipedia.org/wiki/OGAS) | 1962 启动，1970 被拒必要经费；三层网（约 200 中层 / 2 万终端） | 摘录 |
| [CIA 解密件 §4.4 OGAS](https://www.cia.gov/readingroom/docs/CIA-RDP92B00181R000300270036-0.pdf) | 美国情报记录：OGAS 目标、~60 万组织入网、原计划 1990 完成 | 摘录 |
| [ogas.glushkov.su: 1973 ГСВЦ ТЭО 手稿](https://ogas.glushkov.su/en/library/gosudarstvennaya-set-vychyslytelnyh-tsentrov-gsvts-tehnycheskaya-baza-ogas-rukopys-tehnyko-e.html) | 1973 年技术经济论证手稿；原为保密材料，近年从私人档案公开 | 摘录 |
| [Glushkov & Valakh,《Что такое ОГАС?》1981](https://archive.org/details/chto_takoe_OGAS/page/1/mode/2up) | 公开科普书（1981） | 摘录 |
| [Glushkov 1975 专著（CiNii）](https://cir.nii.ac.jp/crid/1970586434819188259) |《Макроэкономические модели и принципы построения ОГАС》 | 摘录 |
| [Kuteinikov 论文（MSU）](http://www.hist.msu.ru/Science/Disser/Kuteinikov.pdf) | 档案在 ГАРФ、РГАЭ、ВНИИПВТИ；后期方案 200 ВЦКП、2.5k 集群、22.5k 个体中心，目标 1990 | 摘录 |
| [Peters 2016, MIT Press](https://doi.org/10.7551/mitpress/9800.001.0001) | 《How Not to Network a Nation》：苏联多次组网尝试均未成 | 摘录 |

- 1963-05-21 苏共中央+部长会议决议的档号（ГАРФ ф.5446, оп.106, д.1324）仅见搜索摘录引注 → **U 未亲验**。

## 没找到的

- **没有工作复现**：未找到任何国家/团队建成 OGAS 式全国网络的可运行副本、模拟器、源码或可复现实验台。
- **没有技术血统**：本仓 L2 抽查 30 条 2026 年 AI 治理 refs：OGAS/Glushkov 0 条，VSM 系 6 条。“从 OGAS 到电子俄罗斯”类文献是政策/思想史叙述，不是技术复现。
- 同名噪声：GitHub 的 `V2t-Nostalgia/OGAS-research-evidence` 是游戏材料，不是苏联 OGAS。
- 谣言已辟：DeepSeek “基于 OGAS 代码” 源自讽刺媒体 Panorama 的虚构采访，后被俄国家电视台当新闻（[UNITED24 辟谣](https://united24media.com/latest-news/russian-state-tv-claims-chinas-deepseek-ai-is-built-on-soviet-era-code-from-1985-5557)）。

## 判定

- **有官方/国家记录**（俄档案、CIA 解密件、公开书籍）；**有设计文献**（1973 手稿、1975 专著）。
- **无工作复现**；**无公开可运行代码**；工程能力没有被整体传承。
- **UNKNOWN**：未公开的内部尝试/未索引档案（本次检索面有限，不能说不存在）。

## 对 C12 的影响

- 只能做“功能性微缩复现”（Mini-OGAS），不能声称历史复现。
- 历史证据只作动机与边界，不进实验判据。
