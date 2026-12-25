# LAB — C09 A–G trace 自检

## 目标
- 判据：确定性 checker 对 clean / violations / insufficient 三组合成 trace 的 A–G 状态逐项符合预期；缺数据一律 UNKNOWN，不误报 PASS。

## 循环
| n | H | 判据 | 预算 | 结果 | 证据 | 下一步 |
|---|---|---|---|---|---|---|
| 1 | C09 Pilot 01：A–G 概念不等式能否落成可运行、可区分 PASS/VIOLATION/UNKNOWN 的 trace 检查器？ | 三组 fixture 逐项状态匹配预期；重复运行同输出；缺字段不抛错、不误 PASS | 纯本地 Node；无 LLM/网络；1 个 CLI + 3 fixtures + 单测 | 完成（工程 pilot）：21/21 断言通过；clean = 7 PASS；violations = 6 VIOLATION + E UNKNOWN；insufficient = 7 UNKNOWN。重复运行 SHA256 同为 179BEE...C60A7。缺字段不误标 PASS | [check.mjs](check.mjs)、[fixtures/](fixtures/)、[test.mjs](test.mjs)、[PILOT01-RESULTS.md](PILOT01-RESULTS.md) | checker 仅验证给定字段的一致性，不是定理证明；下一步考虑接入真实 DSH trace 的哪些字段及观察者粒度定义 |

## 经验
- A–G 可以作为“带显式未知”的数据一致性检查器落地，不应当成系统安全性的自动证明：V(O)/V(D) 的类别粒度、G 的 MI 真值、C 的 typing/relation 语义都需要观察者先定义；缺字段必须返回 UNKNOWN。
- 设计检查器时先写三组 fixture（干净/违例/数据不足）再写代码，能防止“缺数据当作通过”和把阈值强行写死的假阳性。
