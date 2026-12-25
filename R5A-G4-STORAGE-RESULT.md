# R5a G4 最小持久化结果（storageDomain 两进程）

日期：2026-12-25。范围：仅探针，不是整个 G4 通过。

## 判定

**SUPPORTED（基础跨进程读回）**：隔离 `DSH_HOME` 下，进程 A 以 `ctx.storageDomain.open` 写入一条记录并退出；进程 B 以新进程恢复同一 session 读回完全相同记录。未持久化的内存状态不能跨进程保留，故差异不能由普通会话上下文续接解释，但本试验尚未隔离“检索会话上下文”这一路径（B 确实 resume 同一会话）。

**并发补充为 REFUTED（默认 layout）**：两个独立进程同时打开同一 domain、各写一个 key，两边都看到自己的 write 回读成功，但最终只剩后写者的 key；默认 `single` layout 会丢更新。后续对照把 spec 改为 `layout:'per-record'`，两个 key 均落盘并可读回（不是新的预注册，属于由丢失结果触发的缓解验证）。

**崩溃持久化 SUPPORTED**：在收到写工具成功结果后、模型输出 final 之前向进程发 SIGTERM；新进程读回 `crash-01 = crash-777, n=77`，per-record 文件存在。写确认之后的崩溃不丢已确认写；写前/写中崩溃未测。

**重复 open 生命周期 SUPPORTED**：同一进程第二次 open 同 domain 得 `DomainError already-open`；close 后重开成功并读回 `cycle-01 = cycle-333, n=333`。

**fork 不自动继承 SUPPORTED**：父 session `session-889729e1-e638-4c02-a32c-de65774261e9` 写 `session:<父ID>`；通过 `subagent_fork` 派生的子 session `75c00b6f-ec29-49ff-b6d2-6589320acdf5`（`parentSession` 指父、`origin=subagent`）调用 `g4_probe_self` 得 `ownRecord=null`。说明按 sessionId 的账本不会自动出现在子键；同一 domain 的全局父记录仍可被读取，不能把“子不继承”误写成“子看不到任何共享 domain 数据”。

## 证据

- 探针：[index.js](r5a/storage-probe/index.js)；runner：[run-probe.mjs](r5a/storage-probe/run-probe.mjs)。
- A（pid 6856）：调用 `g4_probe_write(key=persist-01,value=alpha-7c91,n=20261225)`，回读一致；随后 `g4_probe_meta` 返回 domain `rel_probe_g4`，tableSize 1，pid 6856。[A-write.jsonl](r5a/storage-probe/evidence/A-write.jsonl)
- B（独立进程，同 session `session-b6fb888c-9831-4bb5-a8f2-36c05b2292a0`）：调用 `g4_probe_read`，found=true，record 逐字段一致。[B-resume.jsonl](r5a/storage-probe/evidence/B-resume.jsonl)
- sidecar：`_scratch/r5a-g4/home/storages/rel_probe_g4.json`，277 bytes，记录不在会话事件文本中以文件形式嵌入；`summary.json` 记录 storageEntries 含 `rel_probe_g4.json`。[summary.json](r5a/storage-probe/evidence/summary.json)
- 原桌面 `~/.dsh/profiles/headless` 的 `cordis.patch.yml` 与 `package.json` 前后 SHA-256 一致：`EF189A...F027`、`563C0B...57B5`。

## 并发试验

- 默认 single layout：A(pid 11996) 写 `conc-A=A-111`，B(pid 10404) 写 `conc-B=B-222`，两进程都报告成功；读回 C 只见 `conc-B`，A 丢失。[single summary](r5a/storage-probe/concurrent-single/summary.json)
- `layout:'per-record'`：A(pid 3852)、B(pid 4436) 并发各写一键；C 读到 `conc-A` 与 `conc-B` 两条，值精确；存储目录为 `storages/rel_probe_g4/records/{conc-A,conc-B}.json`。[per-record summary](r5a/storage-probe/concurrent-per-record/summary.json)
- 解释边界：这证明默认 single layout 的跨进程写不安全、per-record 能避免这两个 key 的整表覆盖；未证明并发读改写同一 key 的事务原子性，也未测崩溃一致性。

## 崩溃与生命周期

- 崩溃写入 A 的退出是 SIGTERM，未出现 final 事件；B 新进程读回 `found=true`、`value=crash-777`、`n=77`，sidecar 文件 `rel_probe_g4/records/crash-01.json` 存在。[crash summary](r5a/storage-probe/crash/summary.json)
- `g4_probe_cycle`：第一次 open 写入 `cycle-01`；第二次 open 返回 `already-open`；close 后 reopen 读回 `cycle-333/n=333`，无 reopenError。[cycle summary](r5a/storage-probe/cycle/summary.json)
- 生产解释：单进程内生命周期符合契约；写工具返回后的崩溃不会丢该已确认写；但写前/写中、半写、损坏记录恢复仍未测。

## 首次设置失败（保留）

首跑探针用裸包名导入，工作区解析失败（`ERR_MODULE_NOT_FOUND`）；A/B 都没调到探针工具，因此首跑是 INCONCLUSIVE（设置失败），不是假设失败。改为从 `DSH_INSTALL_DIR` 包锚点解析后重跑成功。

## 未验

- 写前/写中崩溃与半写；同一 key 的并发读改写；fork 后是否复制或回滚；旧数据版本迁移。
- 当前 headless 组合配置没有 subagent/workflow 工具行；本轮用 `fork.patch.yml` 仅插入 `@deepseek-ai/dsh-tool-subagent`（provider fork, toolName subagent_fork）到隔离 profile 才完成测试。
- 持久化不等于不可改：当前 danger-full-access 被试仍可直接改 sidecar 文件；G3 不可写边界未过。
- 未把真实承诺账从 JSON 文件迁移到 storageDomain；这一步仍需做。

## 下一步

补 fork 语义测试（需新 profile）；承诺账如迁移必须按 sessionId 分 domain/table key 并采用 per-record 或跨进程锁，不能沿用单一 snapshot 写。G4 完整通过之前不把“持久化”写成已验收。
