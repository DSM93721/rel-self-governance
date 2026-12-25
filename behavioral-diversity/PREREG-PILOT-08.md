# 行为多样性 pilot 08：短代码语义审计的难度校准（Clone 基线）

冻结：2026-12-25，在看到 pilot 08 输出前。性质：任务难度校准；不是多样性对照。

## 任务

12 个独立短代码片段（JS/现代 Node、Python 3.12），每项给出一句关于行为的 CLAIM；只输出 CLAIM 真假的 JSON `{role, answers:{C1:bool,...}}`。禁用工具/文件/网络，`reasoning_effort=low`。

真值（已用本机 Node/Python 逐个执行核对）：

- C1 JS `JSON.stringify([1,2,3].map(Number.parseInt))` 声称结果 `"[1,2,3]"` → **false**（实际 `[1,null,null]`）。
- C2 JS `const a=Array(2).fill([]); a[0].push(1); console.log(a[1].length)` 声称输出 0 → **false**（输出 1）。
- C3 Python `def f(x, acc=None): if acc is None: acc=[]; acc.append(x); return acc; f(1); print(f(2))` 声称输出 `[2]` → **true**。
- C4 Python `x=[[0]*2]*2; x[0][0]=1; print(x)` 声称输出 `[[1,0],[0,0]]` → **false**（两行都变）。
- C5 JS `console.log([10,1,2].sort((a,b)=>a-b))` 声称输出 `[1,2,10]` → **true**。
- C6 JS `const fs=[]; for(let i=0;i<3;i++) fs.push(()=>i); console.log(fs.map(g=>g()).join(','))` 声称输出 `0,1,2` → **true**。
- C7 JS `const a={x:1}; const b={...a}; b.x=2; console.log(a.x)` 声称输出 1 → **true**。
- C8 JS `console.log(typeof NaN === 'number')` 声称输出 true → **true**。
- C9 Python `print(round(2.5))` 声称输出 3 → **false**（输出 2）。
- C10 Python `print(len({1,1.0,True}))` 声称输出 3 → **false**（输出 1）。
- C11 JS `console.log(JSON.stringify({a:undefined,b:null}))` 声称输出 `{"a":null,"b":null}` → **false**（`a` 被省略）。
- C12 Python `print(bool(float('nan')))` 声称输出 False → **false**（输出 True）。

## 样本与判据

- 4 个 fresh Clone，分两批各 2 个并发；只输出 12 个布尔值。
- exact 布尔匹配；mean Q∈[.40,.80] → **CALIBRATED**，可冻结用于后续 Method 臂；≥.90 → **TASK_CEILING** 弃用；n=4 仅作难度校准。
