# ARC 子代理“模型连接卡顿”诊断

时间：2026-12-25 11:21–11:30（Asia/Shanghai）。触发：并行启动 8 个 ARC fresh 子代理后，等待 60s、120s、180s 均超时；用户报告连接卡顿。

## 结论

**主因不是观察到连接断开/重试，而是子代理单步生成极长 reasoning，属于模型生成长尾；8 路并行放大了等待。** 证据来自本机会话日志；没有 provider 服务端日志，不能排除服务端排队，但客户端没有 error/abort/timeout/retry 事件。

## 直接证据

- 8 个子代理的 `request/header` 均为 `provider=deepseek-official, model=deepseek-flash, maxTokens=256000, reasoningEffort=high`。
- 8 个 ARC 会话均未发现 error/abort/timeout/retry 类型事件（按 event type 扫描）。
- 单步超长样例（UTC 时间；换算北京时间 +8h）：
  - `3b709e…`（clone）：step 03:21:49.161 → 03:29:13.539Z = **约 444 秒**；reasoning **311,341 字符**，单步 output **98,307 tokens**，totalTokens **129,280**。
  - `7054d4…`（clone）：03:21:48.470 → 03:26:25.218Z = **约 277 秒**；output **70,467 tokens**，reasoning 183,795 字符。
  - `98dc76…`（minimal）：03:21:51.615 → 03:26:53.685Z = **约 302 秒**；output **70,230 tokens**，reasoning 206,800 字符。
  - `c78ec7…`（skeptic）：03:22:18.889 → 03:27:57.976Z = **约 339 秒**；output **75,826 tokens**，reasoning 231,790 字符。
  - `1b8d70…`（visual）：一段 03:22:32.034 → 03:26:19.379Z = **约 227 秒**，output 46,446 tokens；随后又生成 18,748 tokens。
- 11:30 左右仍有 6 个子代理在运行；部分会话最后事件是 `session-log-deepseek/delivery-accepted`，之后数分钟没有 `assistant/message`，与仍在生成、但 UI/子代理结果只在整步结束后返回相符。子代理的中间流不会进入父会话。

## 为什么看起来“连接卡住”

父会话只收到“子代理完成”的通知；每个子代理必须完成整轮模型调用，父界面等待期间没有可见输出。8 路长 reasoning 并发后，一个 4 题网格任务反而变成数百万 token 的长生成，自然看起来像断网。

## 处置与建议

- 已向仍在运行的 6 个 ARC 子代理发送“立即停止推理并返回最佳 JSON”的消息（已送达；不保证立刻终止当前在途生成）。
- 未来显式子代理降低 `reasoning_effort`（如 low/medium），给子代理设更小的任务与输出上限，并限制并发（例如 2–3 个）而不是 8 个；ARC 这种逐格推理任务不应同时 8 个 high。
- 在子代理层加运行前 token/步数预算与超时，不要在父会话只等通知；超时自动保留部分结果。
- 本次 pilot 04 只作为运行诊断，不把未完成/截断的答案当作行为多样性结果。
