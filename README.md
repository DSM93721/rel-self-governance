# REL · 自反执行闭环

> GitHub-native self-mirror for the Reflexive Execution Loop research program.

**新页面（GitHub Pages）：** https://dsm93721.github.io/rel-self-governance/

**机器可读自我状态：** [state.json](state.json) · **紧凑工作集：** [brief.json](brief.json) · **协议：** [MIRROR-PROTOCOL.md](MIRROR-PROTOCOL.md) · **研究纲领：** [DIRECTION.md](DIRECTION.md) · **账本：** [LAB.md](LAB.md)

## 当前

- 阶段：ALGE-DSH Phase 1 released: default-off tool-algedonic row in dsh-superop 0.7.0; Phase0 replay + Phase1B smoke; 主目标 blocked（round 98）
- 目标：检验自反执行闭环（REL）是否能在长程受约束任务上，相对提示词-only、映照-only 与固定外部闸门，带来可重复的约束保持/任务成功增量且成本可接受；任一对照追平即降级或停止主张。
- 假设：0/4 已检验；其余仍为 untested。
- 状态版本：rel.self-mirror/v1 · revision 60 · updated 2026-12-25T20:09:34.346+08:00

## 镜像读回

```sh
node tools/read-mirror.mjs --brief
```

日常续读只打印 brief；完整 state.json 在需要计划细节时再读。页面、状态与证据由本地构建脚本从工作区当前文件生成；每次写入保留 Git 历史。公开仓库不含令牌、PII、私有会话原文或本机路径。
