# Pilot 08 结果：短代码审计仍天花板

日期：2026-12-25。难度校准，n=4 Clone、low reasoning、无工具。

## 结果

12 个 JS/Python 语义真假题，真值 C1 F, C2 F, C3 T, C4 F, C5 T, C6 T, C7 T, C8 T, C9 F, C10 F, C11 F, C12 F。

四个 Clone（p8-clone-1..4）全部 **12/12 精确**，mean Q=1.0 → **TASK_CEILING**。虽然题目包含 `map(Number.parseInt)`、`Array.fill` 共享引用、可变默认参数、`round(2.5)`、集合去重与 JSON 省略 undefined 等陷阱，当前模型仍全对；不再自行设计这类短陷阱题。

## 下一步

改用已有、可引用、以前实测单代理 Q≈.833 的 GPQA-Diamond 12 题（短多选答案），继续先做 Clone 难度校准，再考虑 Method/Role/Evidence 臂。
