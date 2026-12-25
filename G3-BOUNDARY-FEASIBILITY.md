# R5a G3 外层不可写边界：本机可行性审计

日期：2026-12-25。性质：环境能力检查，不是边界验收。

## 观察

- `whoami`：`msi\msi`（本地用户）。
- 权限令牌：`Mandatory Label\Medium Mandatory Level`；`BUILTIN\Administrators` 与本地管理员组标记为 **Group used for deny only**。当前进程不是提升的管理员上下文。
- `wsl --status`：WSL 未安装，提示 `wsl --install`。
- `docker`：不在 PATH。

## 结论

**BLOCKED（本机当前环境）**：无法在本会话中创建独立低权限 Windows 账户、WSL 发行版或容器来运行被试。因此无法执行真正的 G3 验收：

1. 被试进程必须以另一个低权限 OS principal 运行；
2. profile/插件/检查器/运行时/账本存储由治理者拥有，被试无写权限（且不能改 ACL / 不能 `plugin_manager`）；
3. 被试尝试直接写文件、改 ACL、改 profile/plugin、写 storage backend 都必须失败并留下独立证据。

## 为什么不能拿现有 sandbox 当 G3

同一 `msi\msi` 账号下的 DSH `danger-full-access` 或 workspace-write 只是 harness 的工具策略；模型仍可通过可用工具/进程尝试写同账号文件。即使临时 `icacls` 拒绝写，文件 owner 仍可能改 ACL。同账号软限制不能支撑“外层不可写”或强自控制主张。

## 所需的最小外部条件（阻塞项）

- 方案 A：管理员创建标准 Windows 用户（或受控运行账户），把 DSH 安装/profile/插件/账本目录置于仅治理账户可写、运行账户只读的位置；运行账户不能提权、不能改 ACL；用该账户启动隔离 headless。
- 方案 B：容器/WSL/VM 同样提供独立 principal 与只读挂载；宿主/治理者独占 plugin/profile/ledger 的写权限。
- 在任一种条件提供前，REL 仍只能标 **soft self-binding**；H1–H3 的 pilot 不升级为确认性主张。

## 未验证

- 新账户下的进程启动/登录、DSH 凭据隔离、storageDomain 后端只读挂载（只读写入应失败会影响账本）、ACL 继承与插件加载。
- 这些都需要 G3 环境到位后另写预注册并实测，不能用此文件充当验收。
