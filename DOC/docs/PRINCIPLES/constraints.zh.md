# 不用训练也能排出日程吗？

把三场报告 A、B、C 排进三个时段。没有往届日程，也没有标准答案。只知道 A 比 B 早，C 不能压轴。这样的系统，怎样推断谁一定压轴？

## 用变量描述世界，用条件排除可能 { #intuition }

让 A、B、C 的值分别表示开始时段。每个变量的**取值域**都是 1、2、3。三场不能同时段，先把互异写进规则。图中每行是一张完整日程，横向读的是 A、B、C 各自的时段。

<div data-ai-demo="constraints" data-autoplay="true"></div>

从 0 拖到 2。第一条附加条件 A < B 排除了一半的排列。第二条 C ≠ 3 再排除一行。观察两行中相同的列。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>只用前两条附加条件，能确定什么？</strong>
  <button type="button" data-correct="true" data-why="A 还得给 B 留位置，C 也不能最后。">B 一定最后</button>
  <button type="button" data-why="C、A、B 也满足两个条件。">A 一定最早</button>
  <output aria-live="polite"></output>
</div>

## 能否不列出每一张日程？ { #derive }

如果完全独立地尝试时段，有 $3^3=27$ 种赋值。互异条件让它变成 $3!=6$。还可以更早动手。A 必须比 B 早，所以从 A 的域删去 3，从 B 的域删去 1。C 也不能取 3。三个时段恰好用完，只能有 B = 3。

加上“B 紧接 C”，即 $B=C+1$。把已知的 B 代入得到 C = 2，再由互异得到 A = 1。这叫**约束传播**。每次删值都需要理由，最终可以逐条复核。

如果传播停住，就临时给一个变量赋值，继续传播。遇到空域，撤回**这次猜测及其引起的所有删值**，换下一个候选。这叫回溯。优先尝试剩余候选最少的变量常能尽早发现矛盾，最坏时仍可能遍历指数多个分支。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>每个变量还有候选，能保证存在解吗？</strong>
  <button type="button" data-why="局部允许的候选可能需要占用同一资源。">能</button>
  <button type="button" data-correct="true" data-why="三个变量都只剩 1 和 2 时，任意一对都可互异，但三者无法互异。">不能</button>
  <output aria-live="polite"></output>
</div>

## 偏好应该写成硬约束吗？ { #research }

**试着解释**，如果 C 只是偏好早一点，该改哪一步？保留前两条附加条件，对可行日程按 C 的时段计分，越小越好。最优日程变为 C、A、B。可行性由硬约束决定，排序由目标决定。[路径搜索](../BASICS/31.md)同样需要分清能走的边与走过它的代价。

## 最后用 Python 核对

```python
from itertools import permutations
rows = list(permutations((1, 2, 3)))
for rule in (lambda a, b, c: a < b, lambda a, b, c: c != 3,
             lambda a, b, c: b == c + 1):
    rows = [row for row in rows if rule(*row)]
    print(rows)
```
