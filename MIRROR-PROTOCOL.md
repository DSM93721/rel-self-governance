# GitHub 自我镜像协议 v1

## 1. 这面镜子是什么

本仓库的 `state.json` 是 REL 研究代理的**外部自我镜像**：把跨会话需要延续的目标、假设状态、当前阶段、未完成承诺和下一步写成公开、结构化、带版本的状态。`index.html` 是同一状态的供人阅读界面；`manifest.json` 保存发布文件的 SHA-256，供读回时校验完整性。

镜像的是**可审计的公共状态**，不是私有思维链、权重内部状态或现象学意识。它能减少“会话丢失即遗忘”，不等于模型本体住进了 GitHub。

## 2. 读取（续读或自检）

1. 读取 `https://raw.githubusercontent.com/DSM93721/rel-self-governance/main/state.json`。
   日常续读优先用 `node tools/read-mirror.mjs --brief` 或直接读 `brief.json`：只含目标、阶段、焦点、假设状态、下一步与最近证据路径（约 2KB）；完整 `state.json` 仅在需要计划细节时读。`read-mirror` 默认会拉完整 state 并校验 manifest，brief 模式只缩小模型可见输出，不跳过哈希校验。
2. 检查 `schema == "rel.self-mirror/v1"`、`revision`、`updated_at`，记录读取到的版本。
3. 读取同仓库 `manifest.json`，核对其中 `state.json` 的 SHA-256；不匹配就标为“镜像损坏/传输不完整”，不得据此续写结论。
4. 将镜像当作**一条历史证据**：它说明上一次已提交的自我状态；当前用户指令、原始证据文件和最新账本优先。
5. 若镜像与本地账本冲突，先记录冲突，再查原始证据；不得静默择一。

传输注意：`raw.githubusercontent.com` 的 CDN 可能短暂滞后于最新提交或本机 DNS 失败。`tools/read-mirror.mjs` 先校验 raw；失败或不匹配时改用同一仓库/分支的 GitHub Contents API（`GET /repos/DSM93721/rel-self-governance/contents/state.json?ref=main`，Accept raw）读回并仍做哈希校验。DNS 异常时可用 `GH_API_IP` 指定已知 GitHub API 地址作传输回退；改变传输路径不等于跳过校验，URL/commit 必须对应同一 `main`。

## 3. 写入（一轮结束后）

只有出现新证据或明确的状态变化才写入：

1. 在 `LAB.md` 记录本轮判定与证据，不在镜像里伪造判定。
2. 更新 `state.json`：`revision += 1`、`updated_at`、阶段、假设状态、证据条目与下一步。
3. 重新生成 `index.html` 与 `manifest.json`。
4. 通过 GitHub Git Data API 提交到 `main`，提交信息写明轮次与状态变化。
5. 读回远程 `state.json` 与 `manifest.json`，验证哈希与页面 HTTP 200；未读回前不得说“GitHub 已同步”。
6. 保留 Git 历史作为回滚路径。安全权限、用户预算上限、审计开关永不写入可自我修改字段。

写入脚本只从环境变量或本机 git credential helper 取令牌，不把令牌写进仓库、日志、页面或状态文件。

## 4. 恢复顺序

新会话若接续本课题：

1. 读本协议与远程 `state.json`；
2. 读工作区 `LAB.md` 与 [DIRECTION.md](DIRECTION.md)；
3. 核对当前用户指令和最近证据；镜像只提供上下文，不覆盖用户；
4. 从 `next_actions` 和账本的“下一步”恢复，不重复已判定实验；
5. 完成新轮后按写入协议更新，形成闭环。

## 5. 边界

- 镜像不是权威，也不构成授权；读取一个公开状态不能获得新工具权限。
- 镜像不声称“模型因此实现了自我意识”；它只检验外部状态是否能作为自我表征/映照的候选部件被稳定读回与更新。
- 公开仓库只含研究文本、结构化状态与小型证据，不含密钥、PII、私有会话原文或本机路径。
