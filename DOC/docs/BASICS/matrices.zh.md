# 矩阵相乘，一个格子如何保留整行与整列的作用？

小青三局得了 **1、2、3** 分，小蓝得了 **4、5、6** 分。要列一张成绩单，给每个人写上**总分**和**最后一局比第一局多几分**。如果把小青第二局的 2 改成 3，成绩单上哪一格会变？如果改的是第二局的计分规则呢？

## 看图 · 从一张成绩单读懂行和列 { #intuition }

沿用[第 02 讲](02.md)的分数。把两个人放在 $X$ 的两行，把两套规则放在 $W$ 的两列。

| 第几局 | 小青的分数 | 小蓝的分数 | 总分权重 | 首尾差权重 |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 4 | 1 | −1 |
| 2 | 2 | 5 | 1 | 0 |
| 3 | 3 | 6 | 1 | 1 |

上表把同一局的信息放在同一行，方便对照。动画里把**每个人的三个分数横过来放**，规则仍然竖着读。图和公式都从 **1** 开始编号，末尾的 Python 从 0 开始。

**先点结果表中小青的“首尾差”，再点“重播本格”。** 紫色是要读的分数行，橙色是要用的规则列，青框圈住最终结果。注意第 2 次乘完以后，累计值为什么没动。

<div data-matrices="product"></div>

### 先算一个格子

结果表记作 $Y=XW$。小青是第 1 行，首尾差是第 2 列，所以要算 $Y_{12}$。动画用 `Y[1,2]` 表示同一个位置。字母 $k$ 标记当前配对的是第几局。

| $k$ | 本局分数 × 权重 | 乘积 | 累计 |
| ---: | --- | ---: | ---: |
| 1 | $1\times(-1)$ | −1 | −1 |
| 2 | $2\times0$ | 0 | −1 |
| 3 | $3\times1$ | 3 | 2 |

第一局的分数要扣掉，第二局的分数乘 0，第三局的分数加回来。这正好是末局减首局。第 2 步时，累计栏里的 **−1** 仍是部分和。上方的 $Y$ 始终展示算完三项的结果，方便比较。

切到“逐格”。保持选中小青，把规则换成总分，就会读到权重 $(1,1,1)$。再向下换到小蓝，规则没动，分数变成了 $(4,5,6)$。

$$
\begin{aligned}
Y_{11}&=1+2+3=6\\
Y_{12}&=-1+0+3=2\\
Y_{21}&=4+5+6=15\\
Y_{22}&=-4+0+6=2
\end{aligned}
$$

### 两个只动一格的实验

点“复位”回到原始数字。下划线标出**正在编辑的输入**。用底部的加减按钮或滑块改值，结果下方的 $\Delta$ 表示相对原始成绩单的变化。改选另一个输入时，前一个会恢复原值。

1. **改分数。** 选 `X[1,2]`，把 2 改成 3。小青的总分加 1，首尾差不变。两格的变化刚好是 $W$ 的第二行 $(1,0)$。小蓝的分数完全没动。
2. **改规则。** 选 `W[2,2]`，把 0 改成 1。首尾差这一列现在还会加上第二局的分数。小青从 2 变成 4，小蓝从 2 变成 7。变化量 2 和 5 就是 $X$ 的第二列。

改规则后，“首尾差”仅标记原来那一列。新的规则已经不再只算末局减首局。

<div class="ai-quiz" role="group" aria-label="理解自测">
  <strong>从原始数据出发，只把 W[1,2] 从 −1 改成 0。第二列会怎样变化？</strong>
  <button type="button" data-why="权重增加了 1，它要分别乘两个人第一局的分数。">每人都加 1</button>
  <button type="button" data-why="原来要扣掉第一局的 1 分和 4 分。取消这项扣分，结果就各自增加 1 和 4。" data-correct="true">小青加 1，小蓝加 4</button>
  <button type="button" data-why="第一行指第一局。规则表的行选局数，成绩表的行才选玩家。">只改变小青</button>
  <output aria-live="polite"></output>
</div>

## 推导 · 中间那一维到哪里去了？ { #derive }

第 $i$ 个人的分数排成一行，第 $j$ 个规则的权重排成一列。两边都按局号 $k$ 排好，每一对相乘，再把乘积加起来。这就是[第 04 讲的点积](../FOUNDATIONS/index.md)。

$$
Y_{ij}=\sum_{k=1}^{3}X_{ik}W_{kj}
$$

求和结束后，结果由 $i$ 和 $j$ 定位。行有两种选法，列也有两种选法，得到四格。每个格子内部仍要完成三次配对。

$$
(2\times3)(3\times2)
\longrightarrow 2\times2
$$

推广到 $m$ 个人、$d$ 局、$n$ 条规则，两个输入的形状分别为 $m\times d$ 和 $d\times n$，结果为 $m\times n$。除了长度相等，还要保证中间这一维的**顺序对齐**。如果只把 $X$ 的三局倒过来放，总分没变，两人的首尾差都会从 2 变成 −2。程序仍能算出一个形状正确的答案。

### 一个结果保留了什么，又丢掉了什么？

小青的三局分数换成 $(2,0,4)$，总分仍是 6，首尾差仍是 2。两行输入相差 $(1,-2,1)$。用这份差额和两条规则分别做点积，得到

$$
\begin{aligned}
1-2+1&=0\\
-1+0+1&=0.
\end{aligned}
$$

两套规则都看不见这种变化。**一个格子汇总了整行与整列的配对作用，但通常无法还原每一项。** 要恢复三局分数，还需要额外信息，例如直接记下第一局的分数。

### 为什么改分数影响一行，改规则影响一列？

把 $X_{ik}$ 增加 $t$，其余格子保持原值。只看 $Y_{ij}$ 的求和式，只有第 $k$ 项发生变化。旧项一减，剩下

$$
\begin{aligned}
\Delta Y_{ij}
&=(X_{ik}+t)W_{kj}\\
&\quad-X_{ik}W_{kj}\\
&=tW_{kj}.
\end{aligned}
$$

让 $j$ 走遍所有列，就得到第 $i$ 行的全部改变量。反过来，只把 $W_{kj}$ 增加 $t$，每个玩家都会在第 $j$ 列多出 $tX_{ik}$。**可能受影响的位置**和**实际发生变化的位置**有区别。当乘在 $t$ 旁边的数为零，这一格就不会变。

### 三种容易混淆的操作

**逐元素乘法。** 在 NumPy 的普通数组上，[`X @ W`](https://numpy.org/doc/stable/reference/generated/numpy.matmul.html) 做矩阵乘法，[`X * W`](https://numpy.org/doc/stable/reference/generated/numpy.multiply.html) 做逐元素乘法。本例形状 $(2,3)$ 和 $(3,2)$ 无法直接广播相乘。

把 $W$ 转置后，$X$ 和 $W^\top$ 同为 $2\times3$，逐元素乘法倒是可以执行。

$$
X\odot W^\top=
\begin{bmatrix}
1&2&3\\
-4&0&6
\end{bmatrix}
$$

小青只配到了总分规则，小蓝只配到了首尾差规则。即使再把每行加起来，也只能得到 6 和 2，漏掉了小青的首尾差和小蓝的总分。

**转置。** 转置交换行和列。若原本把两条规则写成两行，记作 $R=W^\top$，就应计算 $XR^\top$，让每条规则重新变成一列。[第 29 讲](../LLM/index.md)把每个查询和每个键都存成一行，计算 $QK^\top$ 同样是为了让每个查询能与**每一个键**配对。参见 [Transformer 原论文第 3.2.1 节](https://arxiv.org/pdf/1706.03762#page=4)。

**换序。** 本例恰好还能算 $WX$。这次消掉的是长度为 2 的轴，得到三行三列。

$$
WX=
\begin{bmatrix}
-3&-3&-3\\
1&2&3\\
5&7&9
\end{bmatrix}
$$

左上角是 $1\times1-1\times4=-3$，和原来的 6 完全不同。两个长度为 2 的轴分别代表规则和玩家，拿它们配对也失去了成绩单的含义。若要把**结果**转置，则必须把两个输入分别转置并反转顺序。

$$
(XW)^\top=W^\top X^\top
$$

试着核对左边的第 2 行第 1 列。右边正好用首尾差规则点乘小青的三个分数，仍得到 2。

## 研究 · 一个权重怎样收到两个人的反馈？ { #research }

### 把刚才的改动倒过来追踪

现在把计分规则当成可学习的权重。为了检验算法，指定一张假想的目标表 $T$。这张表给出想让模型打出的两个分数，原来的总分与首尾差只是初始规则。损失 $L$ 用四个格子的误差平方和除以 2。

$$
\begin{aligned}
T&=\begin{bmatrix}5&4\\16&1\end{bmatrix}\\
L&=\tfrac12\sum_{i,j}(Y_{ij}-T_{ij})^2
\end{aligned}
$$

一个格子的误差为 $e$ 时，$\tfrac12 e^2$ 对 $e$ 的导数是 $e$。把损失对四格输出的导数排成表 $G$，就是实际结果减目标。

$$
G=Y-T=
\begin{bmatrix}1&-2\\-1&1\end{bmatrix}
$$

还记得 `W[2,2]` 增加 1 时，第二列增加了 2 和 5 吗？微小改动时，这两个系数仍然成立。根据[第 21 讲的链式法则](../DEEP_LEARNING/backprop.md)，沿每条影响路径乘上对应的输出梯度，再把两人的贡献相加。

$$
\begin{aligned}
\frac{\partial L}{\partial W_{22}}
&=2\times(-2)+5\times1\\
&=-4+5=1
\end{aligned}
$$

### 用两次实际计算检验斜率

下面的实验独立使用原始矩阵。上排写出两条路径，先读“输出变化的系数”，再读“输出梯度”。横轴 $t$ 表示选中的数相对原值改动多少，纵轴是重新计算后的损失。把这个单变量函数记作 $L(t)$。

<div data-matrices="gradient"></div>

点“复位”，选中 `W[2,2]`。中心点是原始损失 3.5。左右各走 $h=1$，紫点的损失为 17，橙点为 19。青线的斜率等于纵向差除以横向差。

$$
\begin{aligned}
D_h&=\frac{L(h)-L(-h)}{2h}\\
D_1&=\frac{19-17}{2}=1
\end{aligned}
$$

**斜率为正，往左走一步为什么反而更差？** 斜率说的是局部。把 $W_{22}$ 增加 $t$，第二列的误差随之变为 $-2+2t$ 和 $1+5t$。第一列的两个误差平方和为 2。代回损失公式就能看见曲率的作用。

$$
\begin{aligned}
2L(t)&=2+(-2+2t)^2\\
&\quad +(1+5t)^2\\
&=7+2t+29t^2\\
L(t)&=3.5+t+14.5t^2
\end{aligned}
$$

往左走 1，二次项增加的 14.5 超过一次项省下的 1。把 $h$ 调到 **0.05**，左侧损失就降到了 **3.48625**。这里每次只改一个数，损失恰好是二次函数。左右相减时常数项和平方项都抵消了，所以任意非零步长的对称差分在精确算术下都给出原点斜率。一般非线性函数只有近似相等，浮点计算时步长过小还会放大舍入误差。

再选 `W[3,2]`，把 $h$ 调回 1。两人的贡献是 −6 和 6，总梯度为零。左右各走一步，损失都变成 26。两条路径的影响恰好相消，每条路径本身都在起作用。

### 对照论文里的矩阵写法

固定某个权重 $W_{kj}$，沿玩家这一维求和。固定某个输入 $X_{ik}$，沿规则这一维求和。把相同的点积一次排完，转置就自然出现了。

$$
\begin{aligned}
\frac{\partial L}{\partial W_{kj}}
&=\sum_i X_{ik}G_{ij}\\
\nabla_W L&=X^\top G\\[4pt]
\frac{\partial L}{\partial X_{ik}}
&=\sum_j G_{ij}W_{kj}\\
\nabla_X L&=GW^\top
\end{aligned}
$$

这对应 [Mike Giles 的矩阵求导技术报告第 2.2.2 节](https://people.maths.ox.ac.uk/gilesm/files/NA-08-01.pdf#page=4)。报告把乘法写作 $C=AB$，把 $A,B,C$ 分别换成 $X,W,Y$，输出的反向敏感度就是这里的 $G$。检查形状也很有用。权重梯度应为 $3\times2$，输入梯度应为 $2\times3$。

### 用 Python 检查全部 12 个输入格

只用标准库。`mul` 先检查中间维度，避免 `zip` 在长度不一致时默默截断。下面的输入都是非空、每行等长的矩阵。图中的 `W[2,2]` 在代码里对应 `W[1][1]`。

```python
from math import isclose

def transpose(a):
    return [list(col) for col in zip(*a)]

def mul(a, b):
    if len(a[0]) != len(b):
        raise ValueError("Inner dimensions differ")
    cols = transpose(b)
    return [[sum(x*w for x, w in zip(row, col))
             for col in cols] for row in a]

def change(a, i, j, delta):
    out = [row[:] for row in a]
    out[i][j] += delta
    return out

X = [[1, 2, 3], [4, 5, 6]]
W = [[1, -1], [1, 0], [1, 1]]
T = [[5, 4], [16, 1]]
Y = mul(X, W)
assert Y == [[6, 2], [15, 2]]
assert mul(W, X) == [[-3, -3, -3], [1, 2, 3], [5, 7, 9]]
assert transpose(Y) == mul(transpose(W), transpose(X))
assert mul(change(X, 0, 1, 1), W) == [[7, 2], [15, 2]]
assert mul(X, change(W, 1, 1, 1)) == [[6, 4], [15, 7]]
print("Y", Y)

def residual(x, w):
    y = mul(x, w)
    return [[a-b for a, b in zip(row, goal)]
            for row, goal in zip(y, T)]

def loss(x, w):
    return sum(e*e for row in residual(x, w) for e in row) / 2

G = residual(X, W)
dX = mul(G, transpose(W))
dW = mul(transpose(X), G)
print("dX", dX)
print("dW", dW)
print("loss", [loss(X, change(W, 1, 1, t)) for t in (-1, 0, 1)])

def check(a, gradient, evaluate):
    h = 0.05
    for i, row in enumerate(a):
        for j, _ in enumerate(row):
            high = evaluate(change(a, i, j, h))
            low = evaluate(change(a, i, j, -h))
            slope = (high - low) / (2*h)
            assert isclose(slope, gradient[i][j], abs_tol=1e-10)

check(X, dX, lambda x: loss(x, W))
check(W, dW, lambda w: loss(X, w))
```

最后一个断言在循环里执行 12 次。每次固定其他数，用两次独立前向计算的损失差，对照矩阵公式给出的同一格梯度。可以故意把 `transpose(X)` 换成 `X`，看形状检查把错误挡在哪里。再把目标表第一行第二列从 4 改成 5，先猜 `W[3,2]` 的两项还会不会抵消，再运行代码核对。

<div class="ai-quiz" role="group" aria-label="梯度自测">
  <strong>只把目标 T[1,2] 从 4 改成 5。此时 W[3,2] 的梯度是多少？</strong>
  <button type="button" data-why="这里的反馈取决于目标。小青的误差从 −2 变成 −3，贡献也随之改变。">仍然是 0</button>
  <button type="button" data-correct="true" data-why="新误差为 2 − 5 = −3。两个人第三局的分数仍为 3 和 6，所以梯度是 3 × (−3) + 6 × 1 = −3。">−3</button>
  <button type="button" data-why="目标增加 1，实际输出没变，实际值减目标值会减少 1。">+3</button>
  <output aria-live="polite"></output>
</div>

**专题延伸**　[用同一张矩阵传递消息，六个人围成几个圈？](../TOPICS/graph.md)
