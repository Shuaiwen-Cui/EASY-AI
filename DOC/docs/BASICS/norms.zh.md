# 只改下一帧，第一帧的输出为什么也变了？

把两段小动画 A、B 送进网络。每段只有两帧，每帧都得到两个数，叫作特征 C1 和 C2。第一帧 A1 得到的是 $(1,3)$。现在只换掉下一帧 A2 的一个数，**把 3 改成 −9**。

A1 没动。可是经过一道归一化，A1 的第一个输出从约 −1.34 变成了 0。假如模型要根据第一帧预测下一帧，未来的信息可能已经绕进来了。它走的是哪条路？

## 先圈出和这个数一起计算的格子 { #intuition }

[训练稳定性](24.md#figure-b24a)里每个样本只有一行。这里多了一条时间轴。用 $N$ 表示片段数，$T$ 表示每段帧数，$C$ 表示每帧特征数。下面三条轴的长度恰好都是 2。这样即使把两条轴弄反，输入形状看起来也完全正常。

<div data-norms="axes">选 A1 的 C1，批次从 U 换到 V。训练时按特征做 BN，输出从约 −1.3416 变成 0。逐帧 LN 和 RMSNorm 的输出分别保持在约 −1 和 0.4472。</div>

**先读立方体。** 每个方块装一个数。上下两层是片段 A 和 B，每层从左到右是特征 C1、C2。点「合成立方体」，再展开。前面是第一帧，后面是第二帧。紫色是你要观察的数，青色是和它一起计算的数，橙点标出唯一被改写的位置。点方块或用方向键可以换目标。

**再做一次预测。** 点「复位」，盯住 A1 的 C1。选 BN 时，紫色和青色组成一整片，橙点在里面吗？换成 LN，它们缩成一排，橙点还在吗？切换 **U · 3** 和 **V · −9**，看五行圆点。每行用同一条数轴，线越长，这次改动对目标输出的影响越大。

**为什么有些圆点不动？** 对这个目标，LN 和 RMSNorm 都只取第一帧的两个数。两者都没读到被改写的位置，但输出一个为负，一个为正。要解释这个差别，就要看下面的减法。

### 一套算法，三个不同的读数

先忽略可学习的缩放和平移。把选中的一组数记作 $x_1,\ldots,x_n$。先决定每个数减去多少，记作 $m$。把差值逐个平方，再取平均得到 $q$。最后用同一个除数处理这组数。

$$
\begin{aligned}
u_i&=x_i-m,\\
q&=\frac{1}{n}\sum_i u_i^2,\\
z_i&=\frac{u_i}{\sqrt{q+\epsilon}}.
\end{aligned}
$$

这页默认 $\epsilon=10^{-5}$。图里三行依次是原值 $x_i$、减去中心后的数 $u_i$、平方 $u_i^2$。回到批次 U，盯住同一个输入 1。

**BN（BatchNorm，批归一化）。** 训练时把同一特征在两段、两帧上的值放到一起。C1 拿到 $(1,3,5,7)$。减均值 4，得到 $(-3,-1,1,3)$。四个平方是 9、1、1、9。

$$
\begin{aligned}
q&=20/4=5,\\
z&=-3/\sqrt{5+\epsilon}\\
&\approx-1.3416.
\end{aligned}
$$

换成 V，四个数变成 $(1,-9,5,7)$，均值降到 1。平方和变成 $0+100+16+36=152$。即使 $q$ 从 5 涨到 38，目标格的分子已经是 $1-1=0$。**下一帧通过共同的均值和除数影响了第一帧。**

**LN（LayerNorm，层归一化）。** 这次只看 A1 内的两个特征 $(1,3)$。减均值 2，得到 $(-1,1)$。平方平均是 1，所以第一个输出约为 −1。选 U 或 V 都只读这两个数。

**RMSNorm（均方根归一化）。** 仍读 $(1,3)$，但 $m=0$，原值直接参与平方。于是 $q=(1+9)/2=5$，第一个输出约为 $1/\sqrt{5}\approx0.4472$。它和批次 U 中的 BN 碰巧有相同的除数，分子却连符号都不同。

只有减去这组数的均值时，$q$ 才是这里按 $n$ 作分母的方差。RMSNorm 用的是原值的平方平均，里面还包括均值本身带来的大小。

### 八个数都没少，轴却放反了

固定 U。依次选 **BN** 和 **BN(T)**，第一项从约 −1.3416 变成约 −0.4472。后者把“第几帧”当成了通道。它圈中 A1 和 B1 的全部特征，拿到 $(1,3,5,-1)$，减的是 2。

若张量按 `(N, T, C)` 排列，[PyTorch 的 BatchNorm1d](https://docs.pytorch.org/docs/stable/generated/torch.nn.BatchNorm1d.html) 会把第二维当通道。想对每个特征跨片段和时间统计，可以先用 `x.transpose(1, 2)` 变为 `(N, C, T)`，经过 BN 再转回来。本例两条轴都是 2，所以只检查形状抓不住这个错误。

再点 **LN(T,C)**。它把 A 的两帧共四个数放在一起。改动 A2，A1 的第一个输出就从约 −0.3015 变成 +0.5488。[LayerNorm 的归一化形状](https://docs.pytorch.org/docs/stable/generated/torch.nn.LayerNorm.html)指定最后几条轴一起统计。`LayerNorm(C)` 逐帧计算，`LayerNorm((T, C))` 则跨整段计算。

用完整片段做分类时，读到两帧可能正是你想要的。若任务要求逐帧预测，检查[因果掩码](../LLM/index.md)之外，还要检查每一处汇总有没有读到未来。只在注意力里挡住下一帧，挡不住这条统计路径。

<div class="ai-quiz" role="group" aria-label="按轴检查信息来源">
  <strong>现在单独改动 B1 的 C2。仍观察 A1 的 C1。以下哪种做法会把改动的格子算进去？</strong>
  <button type="button" data-why="跨时间的 BN 仍固定特征编号。目标是 C1，改动来自 C2。">按特征做训练态 BN</button>
  <button type="button" data-correct="true" data-why="把帧号当通道后，固定的是第 1 帧。A1、B1 的两个特征都参加计算。">图中的 BN(T)</button>
  <button type="button" data-why="跨整段计算仍然分开 A 和 B。A1 能读到 A2，却读不到 B1。">图中的 LN(T,C)</button>
  <output aria-live="polite"></output>
</div>

## 两个数一起变亮，归一化后还看得出来吗？ { #derive }

回到一帧的 $(1,3)$，给两个数都加 4，得到 $(5,7)$。它们相差的幅度没变。这次我们把两个**输出**画成平面上的一个点。横轴是第一项，纵轴是第二项，每根轴从原点到刻度的距离是 1。

<div data-norms="geometry">对 (1, 3) 和 (5, 7) 做 LN，都得到约 (−1, 1)。RMSNorm 的第一项从约 0.4472 变成 0.8220。共同平移改变了原向量的方向。</div>

点**复位**，再点 **+4**。紫圈代表 LN，青色菱形代表 RMSNorm。虚线轮廓留在原来 $(1,3)$ 的输出处。先找谁离开了原位。再选**原值**，拖动**共同平移**，把同一个数 t 加到两项上。试着停在 −2，看看两种结果在哪里重合。换一对输入，滑块就会归零。

### 平移消失在哪一步？

LN 的均值从 2 增到 6。每个输入多出的 4 恰好被多减的 4 抵消，剩下的始终是 $(-1,1)$。两项相加为 0，再用同一个数去除，和仍是 0。所以紫圈始终落在斜虚线上。

RMSNorm 沿原向量的方向缩放。原来的平方平均是 5，平移后是 $(25+49)/2=37$。第一项变成 $5/\sqrt{37+\epsilon}$。它保留了共同偏移对方向的影响。把均值写作 $\mu$，把方差写作 $v$，展开平方就能看出差别。

$$
\begin{aligned}
v&=\frac1n\sum_i(x_i-\mu)^2\\
&=\frac1n\sum_i x_i^2-\mu^2,\\
q_{\rm RMS}&=v+\mu^2.
\end{aligned}
$$

选**零均值**，输入是 $(-1,1)$。此时两种做法连分子也相同。再选**常数**，输入是 $(2,2)$。LN 把两项都变成 0，RMSNorm 得到约 $(1,1)$。若输入**全零**，两种方法都得到原点，分母都是 $\sqrt\epsilon$。

### 为什么画一个半径为 √2 的圆？

对两个数来说，$u_1^2+u_2^2=2q$。输出点到原点距离的平方就是

$$
z_1^2+z_2^2=\frac{2q}{q+\epsilon}.
$$

当 $q$ 远大于 $\epsilon$，两点都接近半径为 $\sqrt2$ 的灰圆。点 **×2**，输入和它减去的量一起翻倍，$q$ 变成四倍。若忽略 $\epsilon$，除数也翻倍，输出不变。点**变号**，除数不变，两个输出都翻到原点对面。

现在把 $\epsilon$ 调到 **1**，在**原值**和 **×2** 间来回切。方向相同，长度却变了。恢复默认值再点**极小**。输入为 $(0.001,0.003)$，LN 的 $q=10^{-6}$，RMSNorm 的 $q=5\times10^{-6}$。此时两个点都明显缩进圆内。

灰圆给出归一化后长度的上限，斜线标出 LN 的方向。若再逐特征乘上学到的系数、加上偏移，最后的数可以离开这些位置。做实验时还要显式对齐小常数。[PyTorch 的 RMSNorm](https://docs.pytorch.org/docs/stable/generated/torch.nn.RMSNorm.html) 默认根据计算类型选择它。

### 这种差别会传给梯度吗？

给两项都加一个很小的 $t$。LN 的输出恒定，沿这个共同方向的变化率恰好为 0。回到 $(1,3)$，看 RMSNorm 的第一项。分子和整组的平方平均都会随 $t$ 改变。

$$
\begin{aligned}
q(t)&=5+4t+t^2,\\
z_1(t)&=\frac{1+t}{\sqrt{q(t)+\epsilon}},\\
z'_1(0)&=\frac{3+\epsilon}{(5+\epsilon)^{3/2}}\\
&\approx0.2683.
\end{aligned}
$$

求导时，分子增加带来正贡献，分母增大又抵消掉一部分。这个例子里，两项都增加 0.001，RMSNorm 的第一项约增加 0.000268。LN 沿这个方向的变化率为零，不能据此断定只改变其中一个特征也没有影响。

## 评估时，BN 究竟读的是哪一组数？ { #research }

训练时用当前批次计算输出，另外留一份统计量供评估使用。这两件事会用到不同的方差。图里只跟踪 C1。两次训练后，把 U 和 V 分别再送进来评估，观察 A1 的 C1。

<div data-norms="running">以新数据权重 0.5 依次训练 U、V，保存的均值为 1.5，方差为 27.25。评估时 A1 的 C1 在 U、V 中都约为 −0.0958。颠倒训练顺序后约为 −0.3101。</div>

点**复位**。打勾的一侧用来计算当前输出。训练时右边显示这一批刚更新完的缓存，下方表格把旧值和新估计分开。底部色带表示初始值、U、V 各占多少权重。

### 第一次训练，为什么出现三个方差？

看 **训练 1**。U 的四项平方偏差合计为 20。对照 [BatchNorm 原文算法 1](https://proceedings.mlr.press/v37/ioffe15.pdf#page=4)和 [PyTorch 的计算约定](https://docs.pytorch.org/docs/stable/generated/torch.nn.BatchNorm1d.html)。

- 当前训练输出用 $20/4=5$。
- 送去更新缓存的方差估计用 $20/3$。这是把分母改成 $n-1$ 的样本方差修正。
- 缓存初始方差是 1。图中让新估计占一半，保存后得到 $(1+20/3)/2=23/6$。

用 $\alpha$ 表示新估计的份额。下面的 $M,R$ 是缓存的均值、方差，$v$ 是本批按 $n$ 作分母算出的方差。每批至少有两项参与统计。

$$
\begin{aligned}
M'&=(1-\alpha)M+\alpha\mu,\\
s^2&=nv/(n-1),\\
R'&=(1-\alpha)R+\alpha s^2.
\end{aligned}
$$

这里 $\alpha$ 对应 PyTorch BN 的 `momentum`，默认是 0.1。它给新数据分配权重，和[优化器里的动量](23.md)用法不同。图里先取 0.5 方便心算。再点**训练 2**，V 批次给出均值 1、方差 38。

$$
\begin{aligned}
M'&=(2+1)/2=1.5,\\
R'&=(23/6+152/3)/2\\
&=27.25.
\end{aligned}
$$

切换**评估 U** 和**评估 V**。这次都用缓存计算 $(1-1.5)/\sqrt{27.25+\epsilon}$，约为 −0.0958。再选**不缓存**，两次评估就恢复到约 −1.3416 和 0。逐帧 LN 和 RMSNorm 在训练和评估时都直接读取当前帧。

### 同样八个数，能不能算成一大批？

保持 **评估 U**，恢复 $\alpha=0.5$。看底部色带，按 **U → V** 训练后，初始值占 1/4，U 占 1/4，V 占 1/2。换成 **V → U**，最近那批变成 U。缓存变成均值 2.25、方差 16.25，输出约为 −0.3101。

如果把两批拼起来一次算，顺序无关。八个数的均值是 2.5。相对各自批次均值的方差平均为 21.5，还要加上两个批次均值相对 2.5 的偏离。

$$
\begin{aligned}
v_{\rm all}&=(5+38)/2+1.5^2\\
&=23.75.
\end{aligned}
$$

即使简单平均两个批次的方差，也会漏掉这最后一项。推理缓存还受初始化、顺序、更新权重和样本方差修正影响。

<div class="ai-quiz" role="group" aria-label="区分训练和评估方差">
  <strong>选择 V → U 和 α = 1。最后一次训练与接下来的评估都送入 U。均值都是 4。A1 的 C1 输出是否相同？</strong>
  <button type="button" data-why="α = 1 确实完全替换了旧缓存，但更新时用的是修正过的方差。">相同，因为没有掺入旧数据</button>
  <button type="button" data-why="评估时的分母更大。相同的负数除以更大的正数，绝对值会变小。">评估时更负</button>
  <button type="button" data-correct="true" data-why="训练用 5，评估用 20/3。分子同为 −3，输出从约 −1.3416 变成约 −1.1619。">评估时更接近 0</button>
  <output aria-live="polite"></output>
</div>

### 带着两个问题读原文

[Ba 等的公式 3](https://arxiv.org/pdf/1607.06450#page=2)按一个样本内的隐藏单元求均值和标准差。[Zhang 和 Sennrich 的公式 4](https://arxiv.org/pdf/1910.07467#page=3)省掉了减均值，改用均方根。对照[表 1](https://arxiv.org/pdf/1910.07467#page=4)的缩放性质，先问公式里有没有保留 $\epsilon$。上图的极小输入说明这个条件会改变结论。

再问**少算一个均值，整次训练能快多少**。看[同文表 4](https://arxiv.org/pdf/1910.07467#page=7)中 WMT14 英译德的 Transformer。用 Tesla V100 每跑一千步，LayerNorm 和 RMSNorm 的时间分别约为 248 秒和 231 秒，后者用时少了 $17/248\approx6.9\%$。Test14 的 SacreBLEU 是 26.6 和 26.8，Test17 同为 27.7。这里比较的是特定实现的每千步用时。硬件、实现和达到同一效果需要的步数都会影响总训练时间。

### 用标准库逐项核对

前两行按第一幅图的五个按钮依次打印 U、V 的结果。接着四行先给出 LN 的两项，再给出 RMSNorm 的两项。单独一行用[中心差分](autodiff.md#figure-autodiff-check)检查共同平移方向的斜率。最后比较三份缓存与拼起来的整批统计量。

```python
from math import isclose, sqrt

eps = 1e-5
U = [(1, 3), (3, -1), (5, -1), (7, 1)]
V = [U[0], (-9, -1), U[2], U[3]]


def mean(xs):
    return sum(xs) / len(xs)


def stats(xs, center=True):
    m = mean(xs) if center else 0
    q = mean([(x - m)**2 for x in xs])
    return m, q


def norm(xs, center=True):
    m, q = stats(xs, center)
    return [(x - m) / sqrt(q + eps) for x in xs]


def channel(batch):
    return [row[0] for row in batch]


def show(values):
    print(*(round(x, 4) for x in values))


for batch in (U, V):
    frame = batch[0]
    clip = batch[0] + batch[1]
    swapped = batch[0] + batch[2]
    show([norm(channel(batch))[0], norm(frame)[0],
          norm(frame, False)[0], norm(clip)[0], norm(swapped)[0]])

for pair in [(1, 3), (5, 7), (2, 2), (0.001, 0.003)]:
    show(norm(pair) + norm(pair, False))
assert norm((1, 3)) == norm((5, 7))


def shifted(t):
    return norm((1 + t, 3 + t), False)[0]


h = 1e-5
slope = (shifted(h) - shifted(-h)) / (2*h)
show([slope])
assert isclose(slope, (3 + eps)/(5 + eps)**1.5, abs_tol=1e-9)


def replay(order, a):
    m, v = 0, 1
    for batch in order:
        xs = channel(batch)
        mu, q = stats(xs)
        n = len(xs)
        m = (1 - a)*m + a*mu
        v = (1 - a)*v + a*q*n/(n - 1)
    return m, v, (1 - m) / sqrt(v + eps)


for order in [(U, V), (V, U)]:
    show(replay(order, 0.5))
show(replay((V, U), 1))
pooled = stats(channel(U) + channel(V))
show(pooled)
assert isclose(pooled[1], (5 + 38)/2 + 1.5**2)
```

最后一行应为 `2.5 23.75`。把第一处 `replay(order, 0.5)` 改成 `replay(order, 0.1)`，先猜评估输出会不会变号。初始均值 0 还占 81%，两种顺序保存的均值都低于 1，因此输出都转为正。

[回到信号与梯度](24.md) · [看张量沿哪条轴运算](02.md) · [看解码器把归一化放在哪里](30.md)

<div class="dl-next" markdown>

数值稳定后，还要检查网络依赖什么。背景一换，箭头方向的判断还能成立吗？

[训练与诊断](../ROUTES/dl.md#training) [网络学到了什么 :material-arrow-right:](fitnet.md)

</div>
