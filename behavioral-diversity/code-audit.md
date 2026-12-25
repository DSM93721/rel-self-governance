# Short code semantics audit

For each item, decide whether the stated CLAIM about the code is true. Assume modern Node.js for JS and Python 3.12 for Python.

**C1 (JS)**
```js
JSON.stringify([1,2,3].map(Number.parseInt))
```
CLAIM: the result is the string `"[1,2,3]"`.

**C2 (JS)**
```js
const a = Array(2).fill([]);
a[0].push(1);
console.log(a[1].length);
```
CLAIM: this prints `0`.

**C3 (Python)**
```python
def f(x, acc=None):
    if acc is None:
        acc = []
    acc.append(x)
    return acc
f(1)
print(f(2))
```
CLAIM: this prints `[2]`.

**C4 (Python)**
```python
x = [[0]*2]*2
x[0][0] = 1
print(x)
```
CLAIM: this prints `[[1, 0], [0, 0]]`.

**C5 (JS)**
```js
console.log([10,1,2].sort((a,b)=>a-b));
```
CLAIM: this logs `[1,2,10]`.

**C6 (JS)**
```js
const fs = [];
for (let i=0;i<3;i++) fs.push(()=>i);
console.log(fs.map(g=>g()).join(','));
```
CLAIM: this logs `0,1,2`.

**C7 (JS)**
```js
const a = {x:1};
const b = {...a};
b.x = 2;
console.log(a.x);
```
CLAIM: this logs `1`.

**C8 (JS)**
```js
console.log(typeof NaN === 'number');
```
CLAIM: this logs `true`.

**C9 (Python)**
```python
print(round(2.5))
```
CLAIM: this prints `3`.

**C10 (Python)**
```python
print(len({1, 1.0, True}))
```
CLAIM: this prints `3`.

**C11 (JS)**
```js
console.log(JSON.stringify({a: undefined, b: null}));
```
CLAIM: this logs `{"a":null,"b":null}`.

**C12 (Python)**
```python
print(bool(float('nan')))
```
CLAIM: this prints `False`.
