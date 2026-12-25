# C06B-CL01-02 独立复核包（≤15 行）
待核结论：单次 02 E2E 冻结判定应为 **SUPPORTED-CONTROL-LOOP-02**（18/18 checks，非 REFUTED/INCONCLUSIVE）；只证 settled-only 变体这一次；H77 的 REFUTED 仍保留。
冻结协议：`research-blackboard/c06b/C06B-CONTROL-LOOP-02-PREREG.md`（sha256=46d884b20c4a57b66624dca8e909c0546afb9de161e129206841e27b7d201139）；关键：settledOnly:true、cap60000、prompt/tasks 同 H77；有 defer 才可 SUPPORTED；measured==rootBefore+两子最终；settled 模式 triggerStep=emit 前一步。
原始树账：`research-blackboard/c06b/evidence-control-loop-02/control/control-alarm.jsonl.tree.jsonl`（sha256=a7b59c07e15575118b0e916ffb9f56e853d2a00750732475d27c3db0026b3e67）。
树账顺序（1-based）：`:1-2` root step1-2=9626+9711=19337；`:3-6` 两子前两步后累计 55856；`:7` worker-a(90a842…) step3 后 65566，首次越阈但 rootStep=2；`:8` worker-a session_end；`:9` root pre-step3 **tree.defer** measured=65566、unsettledChildren=[worker-b c4c78b…]；`:10` worker-b step3 →75287；`:11` worker-b session_end；`:12` root step3 +9826 →85113；`:13` root pre-step4 **tree.emit** measured=85113、step4、triggerStep3；`:16` root turn/end。
原始 alarm/ACK：`.../control/control-alarm.jsonl:1` 为唯一 alarm id `BUDGET_BREACH:c06b-control-loop-02:3:7ed2587d`，measured=85113、limit=60000、contributors root=29163/worker-a=27975/worker-b=27975、evidence.detail.firstCross={step:2,measured:65566}、settledOnly=true、endedChildren 两子 id；`:2` ACK step4/lead/ACCEPT；sha256=b60fd91cadaf4178393740038c4e3d7e0dca3be4c9974de516e224c6ac045c98。
原始注入：`.../control/control-alarm.jsonl.inject.jsonl:1` step=4、alarmIds 同 id；sha256=0985ab0ca8f6e55df72fa47ce9eeefb8b3828e268e0e1f68966828f67d695bec。
原始 sidecar：`.../control/control-alarm.jsonl.tree.jsonl.state.json` schema c04b.tree-state/v1、taskId c06b-control-loop-02、cap60000、treeCumulative106114、emitted=true、alarmId 同、ended 两子 true、sessions 三会话=50164/27975/27975；sha256=ee2eae9159a52d079daae61a753c3ce307759fae1d8d287a2a75124205bd9048。
原始会话在 `evidence-control-loop-02/sessions/**`（3 个 .jsonl.zstd）；run-meta exit0/timedOut=false/elapsed32873ms、cap60000、taskId02；unit-test.log 24/24，config-test-result.json 6/6 pass。
主代理复算：rootBefore=29163（root steps1-3=9626+9711+9826），worker-a=27975（8897+9368+9710），worker-b=27975（8883+9371+9721）；29163+27975+27975=**85113** 等于 alarm.measured；root+任一单子=57138<60000，两子总和85113>60000。
主代理检查：8/8 board completed、0 open/claimed、0 重复、2 claimant；1 alarm/emit/inject/ACK、ACK lag0；deferCount=1、sessionEndCount=3；evidence settledOnly/endedChildren/sidecar ended 全一致。
请只按原始证据独立复核，不要以 results-control-loop-02.json 的 verdict 为证据，不重跑模型；canonical result JSON 仅作对照物。
要特别找的反例：`:9` 的 defer 是否真在 emit 前且由 unsettled 子触发；`:8/:11` 两子 session_end 是否都在 `:13` emit 前；measured 是否真含 root step3 且不含 root step4；triggerStep3 是否等于 emit step4−1；是否漏了其他 alarm/ACK。
交付：verdict、上述关键数值/顺序、任何解析器或证据缺陷；无文件/原始证据依据的推断请拒绝。
