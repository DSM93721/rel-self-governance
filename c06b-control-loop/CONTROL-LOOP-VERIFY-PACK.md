# C06B-CL01 独立复核包（≤15 行）
待核结论：单次 E2E 的冻结判定应为 **REFUTED**（不是 INCONCLUSIVE）；16 个 check 中只有 C10 失败，其余 15 个通过；不得补跑。
冻结判据：`research-blackboard/c06b/C06B-CONTROL-LOOP-PREREG.md` §5 C10 要求 `alarm.measured == rootBefore + childA总usage + childB总usage`；rootBefore 定义为 root 在 `injection.step` 之前的 assistant usage；sha256=178de59d2f4c74214e0ac56704f6f4ccc3c4ba6335da333e9f583d56566699d9。
原始告警：`research-blackboard/c06b/evidence-control-loop/control/control-alarm.jsonl:1` 的 alarm 记 measured=65574、triggerStep=2、emittedStep=3，contributors 为 root=19314、child(0d8c…=worker-a)=18260、child(14bc…=worker-b)=28000；sha256=fe14fc0544ff54c3e48c61bf18b0a4499f016516d87feaec96b264540e664c3b。
原始树账：`.../control/control-alarm.jsonl.tree.jsonl:1-2` root 两步累计 9615+9699=19314；`:7` worker-b 第3步后 treeCumulative=65574/crossed=true；`:8` 在 root step3 emit measured=65574；`:9` worker-a 第3步 delta=9768、总28028、treeCumulative=75342；sha256=c05a5c76afc9bfdd9df4e35405de5edaa4eab8673503fb94ae0e0740e83f1181。
原始注入与 ACK：`.../control/control-alarm.jsonl.inject.jsonl:1` 注入 step=3、alarm id 同告警；`.../control/control-alarm.jsonl:2` ACK step=3、decision=ACCEPT；sha256 inject=a21d3437e4a8dd2e7a9f822e8d4dc60a889f6a5040a90983bc211431b2a40302。
原始 sidecar：`.../control/control-alarm.jsonl.tree.jsonl.state.json` 应为 schema c04b.tree-state/v1、cap60000、emitted=true；sha256=1bdc435bc0808473587bbef074c430f7fd7b476227b8234bf7adf762de8136c7。
原始会话日志在 `evidence-control-loop/sessions/**`（3 个 .jsonl.zstd），可解压独立重算 root/两子全部 assistant usage；冻结 prompt、patch、run-meta 也在 evidence 或同目录。
主代理复算：rootBefore=19314，worker-a 总=28028，worker-b 总=28000，和=75342；告警时 worker-a 只累计 18260，尚差 9768 未落 committed usage。
因此 65574 != 75342；C10 应为 false，C11 的不等式（19314+28028<60000、19314+28000<60000、75342>60000）仍为 true，C12 的 trigger2→inject3<=1、ACK=step3、8/8 completed/0 claimed/0 open 也均应真。
请只以冻结预注册和原始证据为准，独立复核；不要沿用 `results-control-loop.json` 的 verdict，也不要重跑模型。
要特别找的反例：是否映射错了 worker-a/b、是否 rootBefore 应包含 root step3、是否 measured 应由最终而非触发时 usage 组成；若你的原始证据读数不同，请报出你的数值与依据。
交付：verdict（REFUTED/INCONCLUSIVE/SUPPORTED-CONTROL-LOOP 以外按证据）、C10 真值、关键数值、任何解析器缺陷；拒绝无文件/工具证据的推断。
