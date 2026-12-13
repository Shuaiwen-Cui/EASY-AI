# 特征映射与核方法

线性可分性取决于表示。加入乘积特征后，原空间的非线性边界可以由新空间中的平面表示。

## 从二维样本到三维分离平面 { #intuition }

$$
\phi_t(x)=(x_1,x_2,t x_1x_2)
$$

正类是 $(1,1)$ 和 $(-1,-1)$，负类是 $(1,-1)$ 和 $(-1,1)$。每类的中点都是原点。直线打分 $w^\top x+b$ 在两个端点上的平均值，恰好等于它在中点的值。要把正类都判正，原点就得拿正分。负类又要求原点得负分，矛盾。

把 $z=t x_1 x_2$ 作为第三个坐标。斜视图里灰点留在原平面，虚线沿新轴升降。增加 $t$ 时，注意四点的原始坐标一直没变。

<div data-ai-demo="kernellift" data-autoplay="true"></div>

当 $t>0$ 时，平面 $z=0$ 就能分开两类。把它翻译回原坐标，分界满足 $x_1x_2=0$，对应两条坐标轴。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>若改用两个坐标的平方和作为第三维呢？</strong>
  <button type="button" data-why="新增坐标如果恒定，就没有增加可用于区分类别的信息。">也能分开</button>
  <button type="button" data-correct="true" data-why="四个新坐标全为 2，只是把整张正方形平移了。">仍分不开</button>
  <output aria-live="polite"></output>
</div>

## 从显式坐标走到核函数 { #derive }

把提升后的向量写成 $\phi_t(x)=(x_1,x_2,t x_1 x_2)$。两点在新空间的内积叫这里的核。设 $u$ 是另一个输入。

$$
\begin{aligned}
K_t(x,u)&=x^\top u\\
&\quad+t^2x_1x_2u_1u_2.
\end{aligned}
$$

[支持向量机](../BASICS/13.md#soft-margin)的打分可以写成若干内积的加权和。为了只看核如何替代内积，这里手工给四个角各设系数 $y_i/4$，其中 $y_i$ 为正负 1，偏置取零。下面这组系数只用来证明可分性，尚未求最大间隔。

$$
f(u)=\tfrac14\sum_i y_i K_t(x_i,u).
$$

把四个角逐一代入。第一项中，正类两个坐标相加抵消，负类也抵消。第二项里每个 $y_i x_{i1}x_{i2}$ 都为 1，所以 $f(u)=t^2u_1u_2$。在 $t=1$ 时，新点 $(0.5,-0.5)$ 得到 $-0.25$。用显式坐标或四次核计算都得到同一答案。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>把 t 从 1 改成 2，固定上述系数，分界如何改变？</strong>
  <button type="button" data-correct="true" data-why="乘上正数不会改变符号或零点。">分数乘 4，分界不变</button>
  <button type="button" data-why="这里始终以坐标乘积为零作分界。">分界移动两倍</button>
  <output aria-live="polite"></output>
</div>

## 任意相似度都能当内积吗？ { #research }

任取有限个样本，把两两核值排成 Gram 矩阵 $G$。若真能写成实向量内积，矩阵必须对称，而且任意实系数 $c$ 都满足

$$
c^\top G c=\left\|\sum_i c_i\phi(x_i)\right\|^2\ge 0.
$$

这叫半正定。若两个点与自身的相似度都为 1，彼此相似度为 2，取 $c=(1,-1)$ 得 $1+1-4=-2$，便能否定这种内积解释。只检查一批样本通过，仍无法证明对所有输入都成立。

**什么时候值得用核？** 此处显式加一列很便宜。若特征空间非常大，内积却能直接算出，就可以避免生成所有坐标。代价是完整核矩阵要存 $n^2$ 个元素。对大数据还需比较直接算特征、近似映射和分块计算。参见[成对度量与核函数](https://scikit-learn.org/stable/modules/metrics.html)。

## 最后用 Python 核对

```python
from itertools import product
def lift(x, t):
    a, b = x
    return a, b, t*a*b
def dot(x, y):
    return sum(a*b for a, b in zip(x, y))
def kernel(x, u, t):
    return dot(x, u) + t*t*x[0]*x[1]*u[0]*u[1]
u = (0.5, -0.5)
for t in (0, 1, 2):
    corners = list(product((-1, 1), repeat=2))
    y = [a*b for a, b in corners]
    w = [sum(v*p for v, p in zip(y, col))/4
         for col in zip(*(lift(x, t) for x in corners))]
    f = sum(v*kernel(x, u, t) for v, x in zip(y, corners))/4
    print(t, dot(w, lift(u, t)), f)
```
