# 激活函数的输出与局部梯度

设 $y=f(x)$。前向传播读取曲线的高度，反向传播用局部斜率 $f'(x)$ 缩放上游梯度。把输入固定在 **0**，比较 Tanh、ReLU 和 SiLU。三者的输出相同，导数却分别为 1、不存在和 $1/2$。注意区分数学导数与框架在折点采用的约定。

<div data-ai-demo="activation" data-autoplay="true"></div>

## 把高度和斜率分开看

三个函数的输出都是 0。把输入向右挪一点，Tanh 的输出几乎增加同样多，SiLU 只增加约一半。ReLU 向左挪时输出不变，向右挪时输出与输入等量增加。两侧斜率不同，图里就没有画这一点的切线。梯度栏的「—」表示这里没有唯一的导数。

| 函数 | 输出 $f(x)$ | 局部导数 $f'(x)$ | $x=0$ 处的斜率 |
| --- | --- | --- | --- |
| Sigmoid | $s=1/(1+e^{-x})$ | $s(1-s)$ | $1/4$ |
| Tanh | $t=\tanh x$ | $1-t^2$ | $1$ |
| ReLU | $\max(0,x)$ | 负侧为 0，正侧为 1 | 不可导 |
| SiLU | $x\,s$ | $s+x\,s(1-s)$ | $1/2$ |

记 Sigmoid 为 $\sigma$，表中的 $s$ 都指 $\sigma(x)$。把输入从 0 移到 0.01，用起点的斜率乘以 0.01 估算输出的**变化量**。Sigmoid 从 0.5 增到约 0.5025，Tanh 从 0 增到约 0.01。把输入改到 4，观察这两条曲线接近水平的部分，同样小的扰动对输出的影响就弱多了。

为什么需要非线性？先把两层仿射运算展开，观察输入 $x$ 前面的系数和后面的常数项。

$$
\begin{aligned}
y&=W_2(W_1x+b_1)+b_2\\
 &=Wx+b,\\
W&=W_2W_1,\\
b&=W_2b_1+b_2.
\end{aligned}
$$

两层仍能合并成一层。现在让两个 ReLU 分别接收 $x$ 和 $-x$，再把输出相加。正半轴上只有第一个单元输出正数，负半轴上只有第二个，合起来就得到[导数与梯度](../BASICS/06.md)的 V 形曲线 $|x|$。输入 −1、0、1 时输出依次为 1、0、1。穿过两端的直线在中间也只能给出 1，画不出这个折角。

## 为什么负斜率会让梯度反向？

设激活输出为 $a=f(x)$，损失为 $L$。后续计算传回的**上游梯度** $g=\partial L/\partial a$ 表示输出多一点时损失会怎样变化。先看可导的位置，假设 $x$ 只通过 $a$ 影响损失。沿这条路，两个变化率相乘。

$$
\begin{aligned}
\Delta a &\approx f'(x)\Delta x,\\
\Delta L &\approx g\,\Delta a,\\
\frac{\partial L}{\partial x}&=g\, f'(x).
\end{aligned}
$$

点击 **−2**，把上游梯度改为 **−2**。此时 $s\approx0.1192$。对 SiLU 的乘积 $x\,s$ 求导，一项来自 $x$ 的变化，另一项来自 $s$ 的变化。

$$
\begin{aligned}
f'(-2)&=s-2s(1-s)\\
      &=s(2s-1)\\
      &\approx -0.0908.
\end{aligned}
$$

现在把输入增大一点，SiLU 输出反而略有下降。上游梯度为负，输出下降会让损失上升。两个负数相乘，传回输入的梯度约为 **+0.1816**。同样的条件下，ReLU 在负半轴平坦，这条路径传回 0。

保持输入为 −2，把 $g$ 换成 0。点和切线都留在原处，四个函数传回的梯度却全变成了 0。切线只取决于激活函数和输入，损失对输出的敏感程度则由后面的计算决定。若 $x$ 还沿其他路径影响损失，要把[各条路径的贡献相加](../BASICS/autodiff.md#intuition)。

再把 $g$ 设回 −2，拖到 $x=-1.28$，用方向键向右走一格到 −1.27。SiLU 两次输出都显示为 −0.2785，斜率却从约 −0.000334 变为约 +0.00185，输入梯度从约 +0.000668 变为约 −0.00371。两点恰好分居谷底两侧，四位小数看不出高度差。

<div class="ai-quiz" role="group" aria-label="理解自测">
  <strong>换个位置。输入为 0，上游梯度为 −2，SiLU 传回多少？</strong>
  <button type="button" data-why="这是函数值。要乘的是局部斜率。">0</button>
  <button type="button" data-why="SiLU 在零点的斜率为 1/2，上游梯度乘 1/2 得到 −1。" data-correct="true">−1</button>
  <button type="button" data-why="零点斜率为正，所以应当保留上游梯度的负号。">+1</button>
  <output aria-live="polite"></output>
</div>

零点处 $s=1/2$。乘积求导的第二项带有因子 $x$，恰好消失，第一项仍然是 $1/2$。所以输入梯度为 $(-2)\times(1/2)=-1$。这也解释了为什么只盯住点的高度会猜错。

## 换成一批输入，会有多少梯度变小？

让四个函数接收**完全相同的 256 个数**。先猜一下，把均值从 0 移到 −2，ReLU 的零输出会多还是会少？

<div data-ai-demo="distribution" data-autoplay="true"></div>

沿着橙色看。上方横条的橙色部分是非正输入。ReLU 把它们全映射到同一个输出 0，所以它的橙色柱段和横条代表同一批样本。把输入均值移到 0，区间 $[0,0.125)$ 共有 141 个输出，橙色部分占 128 个，顶端紫色的 13 个是小于 0.125 的正数。

横轴是输出值，纵轴是每个区间内的样本数。各行纵轴上限随最高计数变化，跨行比较请读数字。**零输出**只数严格等于 0 的值。**小斜率**统计 $|f'(x)|<0.05$ 的点，0.05 是观察用的阈值。

当上游梯度非零时，这些点传回的梯度大小不到原来的 5%。它的绝对值也一定小于 0.05 吗？[回到第一张图，取输入 3、上游梯度 −2](?lab=activation&x=3&mode=1#figure-activation)。Sigmoid 的斜率约为 0.0452，符合条件。乘上 −2，输入梯度约为 −0.0904，绝对值已经超过阈值。

取固定的 128 个正态样本，给每个数配上它的相反数，统一缩放到总体标准差 1，再平移均值。从均值 −2 切到 +2，ReLU 的零输出从 248 个降到 8 个，Sigmoid 两次都没有零输出，却都有 52 个点的斜率小于 0.05。为什么？把前一批数全部取反，再交换每对数的顺序，就得到后一批。Sigmoid 的输出从 $s$ 变成 $1-s$，斜率 $s(1-s)$ 在左右两侧完全对称。

!!! question "一个样本的 ReLU 输出为 0，就意味着神经元失活了吗？"
    还不能下结论。一个样本可能落在负半轴，其他样本仍会激活该单元。要跟踪同一单元在不同批次、多个训练步骤中的激活和参数梯度。这里的直方图只展示一个批次。

<div class="ai-quiz" role="group" aria-label="从柱子读出零值">
  <strong>均值为 0 时，ReLU 包含 0 的那一柱有 141 个输出。若把这个区间改得更窄，哪一个计数一定不变？</strong>
  <button type="button" data-why="其中有 13 个很小的正数。缩窄区间，有的正数可能落入下一柱。">柱高一定还是 141</button>
  <button type="button" data-correct="true" data-why="分箱只决定一根柱子收哪些数。输入和函数都没变，所以被截到 0 的那 128 个值仍在。">精确等于 0 的仍有 128 个</button>
  <button type="button" data-why="只要把首柱的上界降到最小正输出以下，首柱里就只剩精确的零了。">小正数一定还是 13 个落在首柱</button>
  <output aria-live="polite"></output>
</div>

**同步对照**　[让这 256 个输入再走过八种激活函数](../TOPICS/activations.md)。看看 ReLU²、GELU 和 SwiGLU 怎样改变输出分布。

## 用独立计算检验

用中心差分检查 SiLU 在 −2 处的斜率。把输入分别向右和向左移动 $h$，两次输出之差除以 $2h$，结果应接近切线斜率。

```python
import numpy as np

def silu(x):
    return x / (1 + np.exp(-x))

x, h, g = -2.0, 1e-5, -2.0
p = 1 / (1 + np.exp(-x))
slope = p * (1 + x * (1 - p))
numeric = (silu(x + h) - silu(x - h)) / (2 * h)
assert np.isclose(numeric, slope)
print(round(slope, 4), round(g * slope, 4))
```

预期输出为 `-0.0908 0.1816`。前一个数是局部斜率，后一个数是传回输入的梯度。如果 $h$ 太小，两数相减容易受舍入误差影响。下面用 PyTorch 检查第二个数。传给 [`backward`](https://docs.pytorch.org/docs/2.9/generated/torch.Tensor.backward.html) 的 −2 就是图中的 $g$，碰巧和输入取值相同。

```python
import torch

x = torch.tensor(-2.0, requires_grad=True)
y = torch.nn.functional.silu(x)
y.backward(torch.tensor(-2.0))
print(round(x.grad.item(), 4))
```

!!! warning "中心差分在 ReLU 零点算出了 0.5，能当作导数吗？"
    不能。对称差分把左右两侧各算了一半，结果是 0.5。分别从左、从右取差商会得到 0 和 1。左右极限不相等，因此数学上不存在唯一导数。

## 两层 Sigmoid 串联，能直接说梯度至多剩下 1/16 吗？

Sigmoid 的局部斜率不超过 $1/4$，因为 $s(1-s)=\tfrac14-(s-\tfrac12)^2$。若两个 Sigmoid 直接相连，两个斜率相乘，绝对值的确不超过 $1/16$。

如果中间还有一个可学习的权重，结果就变了。设 $a=\sigma(x)$，$y=\sigma(wa+b)$，那么

$$
\begin{aligned}
\frac{dy}{da}&=w\,y(1-y),\\
\frac{dy}{dx}&=\frac{dy}{da}\,a(1-a),\\
\left|\frac{dy}{dx}\right|&\le\frac{|w|}{16}.
\end{aligned}
$$

取 $x=0,w=16,b=-8$。第一层输出 0.5，第二层的输入 $16\times0.5-8=0$。两层都在最陡的位置，整条路径的导数恰好为 1。

只把偏置改成 $b=0$，上界仍是 1。第二层的输入却变成了 8，输出接近 1，整条路径的导数 $4y(1-y)$ 只剩约 0.00134。权重决定了这里的上界，偏置也会影响实际落在曲线的哪一段。

延伸阅读可看 [《动手学深度学习》的激活函数图解](https://d2l.ai/chapter_multilayer-perceptrons/mlp.html)和 [Elfwing 等人的 SiLU 论文](https://arxiv.org/abs/1702.03118)。

<div class="dl-next" markdown>

一个点的斜率很小，整批样本的梯度也会很小吗？

[特征与梯度](../ROUTES/dl.md#features) [激活函数图鉴 :material-arrow-right:](../TOPICS/activations.md)

</div>
