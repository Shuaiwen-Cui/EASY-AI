# 自监督学习与表示坍塌

同一样本的两个视图经编码得到 $z$ 和 $z'$。只最小化配对距离 $\lVert z-z'\rVert^2$ 时，常量映射也能把损失降到零，却丢失了全部样本差异。

固定四组配对，依次看同一对的距离、不同样本间的方差以及各维度的协方差。这三项分别能排除哪些退化解？

## 让同一张图换色后仍能认出来 { #intuition }

在这个**自监督学习**例子里，训练信号来自制图过程。我们自己给一张图印上两种颜色，自然知道哪两份应该对应。每份叫一个**视图**。模型给每份写下的两个数 $(x,y)$，就是这里要研究的表示。

先选「只去颜色」，看每行中间的点和圈靠拢。停在第 5 步，换成「一起缩小」。**配对误差**和**不同图之间的差别**，哪一个变了？

<div data-selfsupervised="views">每行左右两张图只差颜色。第 5 步，两种做法的配对误差都是 0。只去颜色时两列极差都是 2。一起缩小时四张图都写成 (0, 0)，两列极差都是 0。</div>

### 一个误差，两种解法

为了手算，先假设模型能读出两个特征。用 $p$ 表示形状，圆取 $-1$，方取 $1$。用 $q$ 表示大小，小取 $-1$，大取 $1$。这些数帮我们描述候选输出，训练时不用提供形状或大小标签。按图从上往下读。

$$
\begin{aligned}
p&=(-1,-1,1,1),\\
q&=(-1,1,-1,1).
\end{aligned}
$$

$s$ 控制图形信息的强弱，$b$ 控制颜色影响。每行取对应的 $p_i,q_i$，两种颜色得到

$$
\begin{aligned}
A_i&=(sp_i,sq_i-b),\\
B_i&=(sp_i,sq_i+b).
\end{aligned}
$$

第 1 步 $s=b=1$。小圆写成 $(-1,-2)$ 和 $(-1,0)$。横线标出第二个数相差 2，第一个数相差 0。把两个差各自平方再平均，得到 $(0+4)/2=2$。四行的误差相同，所以整批的**不变性损失**也是 2。一般地，

$$
I=\frac{0^2+(2b)^2}{2}=2b^2.
$$

关键在于 **$s$ 在相减时消掉了**。两种做法都让 $b$ 从 1 降到 0。「只去颜色」保持 $s=1$，四张底稿还分得开。「一起缩小」令 $s=b$，最后所有输入都映到同一个点，发生**表征坍塌**。图中极差是同一列最大值减最小值，正好从 2 降到 0。

这些帧比较的是手工选定的表示，实际网络需要自己找出有用的特征。[图文配对中的 CLIP](clip.md#intuition)让不同候选参与竞争。这里用的 VICReg 不需要指定负样本，它会检查整批数值的分布。

<div class="ai-quiz" role="group" aria-label="配对与坍塌">
  <strong>第 3 步 b = 0.5。把 s 从 1 改为 0.5，配对误差 I 怎么变？</strong>
  <button type="button" data-why="把 s 减半会缩小底稿之间的差别。每对图的 y 差仍然是 2b = 1。">从 0.5 降到 0.125</button>
  <button type="button" data-correct="true" data-why="每对图的 x 差为 0，y 差为 1。两个数的平方平均为 0.5，与 s 无关。">仍是 0.5</button>
  <button type="button" data-why="1 是每对图两个平方差的和。本页按坐标取平均，还要除以 2。">从 0.5 升到 1</button>
  <output aria-live="polite"></output>
</div>

## 两列都分散，就存了两份信息吗？ { #derive }

让两种颜色的结果完全一致。每种颜色各算一支，后面只画其中一支。**沿一列读四张图**，如果四个数都相等，这一列对分辨底稿毫无帮助。

把滑块移到 $a=1$。在「复制」「大小」「清零」之间切换，先看四行标记的位置，再看两条标准差读数。竖刻线标出目标 1。

<div data-selfsupervised="spread">横坐标表示这一列的数值。取 a = 1，第一列记形状。第二列复制它或记录大小，两个标准差读数都是 1.155，平均缺口都是 0。把第二列清零，平均缺口变成 0.495。</div>

### 算一列离目标还有多远

第一列 $x=ap$。先把每个数减去列均值，再平方求和。这里有 4 张图，按[样本方差的算法](https://docs.pytorch.org/docs/2.9/generated/torch.var.html)，除以 $4-1=3$。四个值为 $-a,-a,a,a$，均值为 0。

$$
\begin{aligned}
C_{xx}&=\frac{4a^2}{3},\\
S_x&=\sqrt{C_{xx}+0.0001},\\
g_x&=\max(0,1-S_x).
\end{aligned}
$$

$S_x$ 是加了小常数的标准差读数。**只罚低于目标的缺口** $g_x$。同样算 $g_y$，取平均 $v=(g_x+g_y)/2$。VICReg 分别检查两种颜色所在的批次。本页跟随作者代码，再把两支的 $v$ 取平均，记作 $V$。这里两支相同，$V=v$。

- **清零**。取 $a=1$，第一列读数约 1.155，第二列只有 0.01。平均缺口是 $(0+0.99)/2=0.495$。把第一列放大到 $a=1.25$ 也不能抵消第二列的缺口。
- **复制**。取 $a=1$，两列都达标。可是小圆和大圆都写成 $(-1,-1)$。把第二列换成「大小」，四张图才各有一组不同的数。$V$ 看不出这次变化。

这和[批归一化](../BASICS/norms.md#intuition)有个容易混淆的地方。这里把标准差放进损失里，影响下一次更新，当前表示没有除以它。

<div class="ai-quiz" role="group" aria-label="逐列算缺口">
  <strong>保持「复制」，取 a = 0.5。两列的平均缺口约是多少？</strong>
  <button type="button" data-why="0.667 来自 1 减方差 1/3。这里要先加小常数，再开方。">0.667</button>
  <button type="button" data-why="0.577 是标准差读数。问题问距离目标 1 还有多远。">0.577</button>
  <button type="button" data-correct="true" data-why="方差为 1/3。标准差读数约 0.577，两列各缺约 0.423，平均仍是 0.423。">0.423</button>
  <output aria-live="polite"></output>
</div>

### 有惩罚就一定能从坍塌中恢复吗？

仍选「复制」，让 $a$ 可以取正也可以取负。在 $a=0$ 附近，缺口还没消失。按[导数](../BASICS/06.md)算它对 $a$ 的斜率。

$$
\begin{aligned}
V(a)&=1-S_x,\\
V'(a)&=-\frac{4a}{3S_x}.
\end{aligned}
$$

恰在 0，惩罚为 0.99，斜率却是 0。往任一侧挪一点都能减小缺口，但只沿当前梯度走，第一步就迈不出去。这里保留了根号里的小常数，去掉它会得到含绝对值的尖点。**让坏解付出代价**和**保证优化能逃离坏解**是两个问题。

## 协方差排除了哪种重复？ { #research }

回到 $a=1$。图里每张底稿占一个点，横轴是第一列，纵轴是第二列。点上出现 ×2，表示两张底稿落在同一处。先选「形状与大小」，看 $r$ 从 1 走到 0，再走到 $-1$。注意矩阵对角线上的两个数一直没变。

<div data-selfsupervised="covariance">固定两列的样本方差为 4/3。当 r 从 1 变为 0，再变为 −1，协方差从 4/3 降到 0，再降到 −4/3。两支合计惩罚约为 3.556、0、3.556。切到平方关系并令 r = 0，惩罚仍为 0，却有两张底稿重合。</div>

### 怎样只改变两列的关系？

把第二列混入一部分第一列。$r$ 决定混入多少，$w$ 保证两列的方差相等。

$$
\begin{aligned}
x&=p,\\
y&=rp+wq,\\
w&=\sqrt{1-r^2}.
\end{aligned}
$$

两列均值都是 0。协方差要把两列各自减去均值，再逐行相乘、求和、除以 3。这里 $p_i q_i$ 依次是 $1,-1,-1,1$，总和为 0，$p_i^2$ 和 $q_i^2$ 各自加起来都是 4。展开就得到

$$
\begin{aligned}
C_{xy}&=\frac{4r+0w}{3},\\
C_{yy}&=\frac{4r^2+4w^2}{3}\\
&=\frac43=C_{xx}.
\end{aligned}
$$

矩阵中橙框圈出两个非对角项。按 [VICReg 式 (3) 和 (4)](https://arxiv.org/pdf/2105.04906#page=5)，把它们平方求和，再除以列数 2，得到一支的惩罚 $c$。两支相加得到 $C$。

$$
\begin{aligned}
c&=(C_{xy}^2+C_{yx}^2)/2\\
 &=C_{xy}^2,\\
C&=c_A+c_B.
\end{aligned}
$$

图中最多显示三位小数，后续计算保留原值。停在 $r=0.6$。第二列是 $(-1.4,0.2,-0.2,1.4)$。逐行乘积的和为 2.4，所以协方差为 0.8，两支合计 $2\times0.8^2=1.28$。反号复制也会重复信息。$r=-1$ 和 $r=1$ 的惩罚一样大。

### 三项都为 0，还可能丢掉什么？

切到「平方关系」，停在 $r=0$。用原来的形状和大小构造另一套表示。

$$
\begin{aligned}
x&=(p+q)/\sqrt{2},\\
y&=x^2-1=pq.
\end{aligned}
$$

小圆和大方块分别在左右两端。**大圆和小方块都在 $(0,-1)$**。四个乘积依次为 $-\sqrt{2},0,0,\sqrt{2}$，恰好相消。两列方差仍为 $4/3$，三个惩罚全为 0。可只要知道 $x$，就能准确算出 $y$。零协方差还允许这样的非线性依赖。

<div class="ai-quiz" role="group" aria-label="输出够不够用">
  <strong>只给这套平方关系的两个数，四张图等概率出现。判断圆或方，最高准确率是多少？</strong>
  <button type="button" data-why="左右两端各只有一张图，都能答对。只有中间需要猜。">50%</button>
  <button type="button" data-correct="true" data-why="两端都能答对。中间两张的数值完全相同，形状却不同，最多再答对其中一张。总共 3/4。">75%</button>
  <button type="button" data-why="任何只看这两个数的分类器，遇到 (0, −1) 都分不出是哪张图。增加分类器的层数也无济于事。">100%</button>
  <output aria-live="polite"></output>
</div>

### 如果一批只放两张图呢？

每列减去自己的均值以后，第一列只可能是 $(u,-u)$，第二列只可能是 $(v,-v)$。两列的标准差都达标，就要求 $u,v$ 都不为 0。此时协方差是

$$
C_{xy}=\frac{uv+uv}{2-1}=2uv.
$$

这个数不可能为 0。**批次太小时，两个要求本身就会冲突。** 更一般地，$n$ 张图的每一列居中后，最后一个数由前面的数决定。两列协方差为 0，等价于居中后的两列点积为 0，也就是两列垂直。这样的空间最多放下 $n-1$ 个两两垂直的非零方向。超过这个列数，就别期待单批中每列都有足够变化、每对协方差又恰好为 0。

### 对照论文、实现与真实实验

[VICReg 第 4 节](https://arxiv.org/pdf/2105.04906#page=4)先用编码器提取表示，再用一个扩展网络得到计算损失的嵌入。预训练后丢掉扩展网络，使用编码器的输出。本页的两个数对应**嵌入**。上题的上限只约束能看到这两个数的分类器，编码器输出还可能保有别的信息。

按[作者的训练代码](https://github.com/facebookresearch/vicreg/blob/main/main_vicreg.py#L176-L200)和[默认系数](https://github.com/facebookresearch/vicreg/blob/main/main_vicreg.py#L51-L56)，本页计算

$$
L=25I+25V+C.
$$

复算时留意两处平均。[论文式 (5) 和 (6)](https://arxiv.org/pdf/2105.04906#page=5)把每对的平方距离按样本数平均，两支的缺口相加。实现中的 [MSE](https://docs.pytorch.org/docs/2.9/generated/torch.nn.MSELoss.html) 还除以列数，两支的缺口也取了平均。对两列的例子，论文里的这两项分别对应 $2I$ 和 $2V$。

[附录 D.4 与表 7](https://arxiv.org/pdf/2105.04906#page=19)报告了 ImageNet 实验。按不变性、方差、协方差的顺序，权重取 $(25,0,1)$ 时出现坍塌。取 $(1,1,0)$ 时首选类别准确率为 57.5%，取 $(25,25,1)$ 时为 68.6%。三项都开但取 $(1,1,1)$ 也出现了坍塌。两次有准确率记录的实验相差 11.1 个百分点，期间多个权重一起变了，不能把全部差值归给协方差项。

### 用四张图复算，再换一个条件

下面只计算给定嵌入的损失。每行依次打印 $I,V,C,L$，最后一项是 A 支中互不相同的点数。对比 `shape_size` 和 `curve` 两行。

```python
from math import sqrt
from statistics import mean

p = [-1, -1, 1, 1]
q = [-1, 1, -1, 1]
u = [-sqrt(2), 0, 0, sqrt(2)]
zero = [0] * 4

# A and B each contain two feature columns, with one entry per image.
def branch(x, y):
    mx, my = mean(x), mean(y)
    a = [v - mx for v in x]
    b = [v - my for v in y]
    n = len(x)

    def cov(s, t):
        return sum(i * j for i, j in zip(s, t)) / (n - 1)

    def gap(s):
        return max(0, 1 - sqrt(cov(s, s) + 0.0001))

    return (gap(a) + gap(b)) / 2, cov(a, b) ** 2

def report(name, A, B):
    I = mean((i - j) ** 2 for x, y in zip(A, B) for i, j in zip(x, y))
    va, ca = branch(*A)
    vb, cb = branch(*B)
    V, C = (va + vb) / 2, ca + cb
    loss = 25 * I + 25 * V + C
    print(name, *(f"{v:.3f}" for v in (I, V, C, loss)), len(set(zip(*A))))

report("tint", (p, [v - 1 for v in q]), (p, [v + 1 for v in q]))
for name, columns in [
    ("constant", (zero, zero)),
    ("copy", (p, p)),
    ("mix", (p, [0.6 * x + 0.8 * y for x, y in zip(p, q)])),
    ("shape_size", (p, q)),
    ("curve", (u, [1, -1, -1, 1])),
]:
    report(name, columns, columns)
```

**再试一次。** 把 `copy` 那行的第二列换成 `[-v for v in p]`。两个圆的数值是否还相同？此时协方差从 $4/3$ 变成 $-4/3$，两支的惩罚仍约 3.556，还是只能得到两个点。

<div class="dl-next" markdown>

若让两个视图的表示越来越像，新任务需要的那一点差异还在吗？

[学习信号与迁移](../ROUTES/dl.md#supervision) [迁移学习 :material-arrow-right:](../PRINCIPLES/transfer.md)

</div>
