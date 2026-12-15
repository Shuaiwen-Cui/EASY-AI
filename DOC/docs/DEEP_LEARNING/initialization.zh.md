# 权重初始化

第一次参数更新之前，网络已经做了两件事。它把输入逐层变换为表示，又把输出端的误差信号传回各层。**初始化决定了这两次传递各自能保留多大的信号。**

## 六种起点，同一批输入 { #intuition }

先看 **Xavier 和 He**。固定 ReLU，在第 20 层比较青色读数，再回到第 0 层比较紫色读数。两组权重每层只差一个 $\sqrt{2}$，经过 20 层，为什么两端都能差到 1024 倍？

<div data-ai-demo="initatlas" data-autoplay="true"></div>

**读图。** 青线从左往右读激活，紫线从右往左读梯度。纵轴是均方根 RMS 的常用对数，0 代表 RMS 为 1，底部单列圆点表示精确的零。橙线指向当前层，箭头旁给出实际 RMS。线性和 ReLU 模式下，后三组共用放大的纵轴（−4 到 4），跨组比较请看实际读数。

右图将本层激活除以自身 RMS 后分箱，超出 $\pm3$ 的值并入两端，全零时放在中央。柱高相对本图最高频数缩放。下方是原始激活的均值、标准差和零值占比。**看左图比较量级，看右图比较形状。** RMS 满足 $\mathrm{RMS}^2=\mathrm{SD}^2+\mu^2$。

### 实验条件与对照

32 个标准高斯输入向量，每个 64 维。串联 20 个等宽全连接层，不加偏置、残差或归一化。用固定的标准高斯向量 $u$ 构造标量目标 $\langle u,h_{20}\rangle$，因此输出梯度就是 $u$。这样更换激活函数时，反传的起点也保持一致。

| 初始化 | 每层权重 | 能观察到什么 |
| --- | --- | --- |
| 全零 | $W=0$ | 输出是否随输入变化 |
| 小随机 | $0.01G$ | 尺度逐层收缩 |
| 大随机 | $G$ | 无界激活的放大或有界激活的饱和 |
| Xavier | $G/\sqrt{64}$ | 线性层的尺度平衡 |
| He | $\sqrt{2/64}\,G$ | 补偿 ReLU 的门控 |
| 正交 | $Q^\top Q=I$ | 线性变换保长，激活仍可改变长度 |

每层单独生成标准高斯矩阵 $G$，四组随机权重共用该层的 $G$，正交组由它的行正交归一化得到。图中固定随机种子，展示一次有限宽度实验。$v$ 表示权重方差，$\sigma$ 表示权重标准差。

- **Linear → ReLU。** 正交组在每一层都保持线性输入的长度。加入 ReLU，负分量被清除，青线开始下降。
- **Sigmoid。** 全零组从第一层起输出恒为 0.5，标准差为零，输入梯度也为零。一个非零的 RMS 可以完全来自均值。
- **Tanh 与 GELU。** 大权重会让 Tanh 的许多局部导数接近零。GELU 在原点附近的斜率约为 0.5，远离原点的正半轴接近线性，尺度变化会改变有效增益。图中 GELU 用 tanh 近似及其对应导数。

[异或网络](../BASICS/xor.md)展示了另一个限制。若同层单元的输入权重、偏置和对应输出权重完全相同，在确定性、对称的更新下，它们会持续收到相同梯度。全零只是这种对称性的极端情形。权重方向已经随机时，偏置通常可以从零开始。

<div class="ai-quiz" role="group" aria-label="激活的统计量">
  <strong>Sigmoid 全零组的激活 RMS 为 0.5，能否区分两个不同输入？</strong>
  <button data-why="均方根包含均值的贡献，常量向量也能有非零均方根。">能，信号没有消失</button>
  <button data-correct="true" data-why="每个输入都映射到同一个向量，所有样本间距离都等于零。">不能，表示与输入无关</button>
  <output aria-live="polite"></output>
</div>

## 从二阶矩推导初始化尺度 { #derive }

一层写成 $z=Wh,\ h'=\phi(z)$。设 $W$ 有 $m$ 行、$n$ 列，每个神经元读入 $n$ 个数，每个输入连接到 $m$ 个输出。它们分别是 **fan-in** 和 **fan-out**。记输入分量的平均二阶矩为 $q=\mathbb E\|h\|^2/n$。

假设各权重独立、均值为零、方差为 $v$，并独立于本层输入。先固定 $h$，展开平方后，不同列的交叉项因权重独立且零均值而消失。

$$
\begin{aligned}
z_i&=\sum_j W_{ij}h_j,\\
\mathbb E_W[z_i^2\mid h]&=v\sum_j h_j^2,\\
\mathbb E[z_i^2]&=nvq.
\end{aligned}
$$

这里没有要求上一层激活的均值为零。ReLU 之后均值一般为正，这正是推导要保留二阶矩的原因。

### 为什么 Xavier 同时使用两个宽度？

在线性层，前向每个分量的二阶矩乘以 $nv$。反向经过 $W^\top$，每个输入梯度汇集 $m$ 项。在上游梯度与权重独立的近似下，反向倍率为 $mv$。真实训练中二者可能相关。

<div data-ai-demo="fangain" data-autoplay="true"></div>

每组上方青条表示前向倍率，下方紫条表示反向倍率。橙线标出 1，横轴按倍数排列。对 $64\to256$ 的线性层，保前向需要 $v=1/64$，保反向需要 $v=1/256$。同一方差无法同时满足。

**LeCun** 取 $v=1/n$，优先保持前向。**Xavier（Glorot）** 令两种线性倍率的算术平均为 1。

$$
\begin{aligned}
\frac{nv+mv}{2}&=1,\\
v&=\frac{2}{n+m}.
\end{aligned}
$$

图中两个倍率分别为 0.4 和 1.6。等宽时，Xavier 与 LeCun 的目标方差相同。若采样自均匀分布 $U[-a,a]$，因为 $v=a^2/3$，边界应取 $a=\sqrt{3v}$。正态采样对应的标准差是 $\sqrt v$。

### 为什么 He 初始化多出一个 2？

若 $z$ 关于零对称，正、负两侧对平方和的贡献相等，ReLU 只保留正侧。即使 $z$ 在零点有概率质量，这个前向等式也成立。

$$
\begin{aligned}
\mathbb E[\mathrm{ReLU}(z)^2]
&=\tfrac12\mathbb E[z^2],\\
q'&=\tfrac12 nvq.
\end{aligned}
$$

要让 $q'=q$，**He（Kaiming）** 的 fan-in 版本取 $v=2/n$。反向若门控以一半概率打开，并近似独立于被传回的梯度与权重平方，倍率为 $mv/2$，对应 fan-out 版本 $v=2/m$。图中切到 ReLU 即可比较。对负半轴斜率为 $a$ 的 Leaky ReLU，前向保留比例变成 $(1+a^2)/2$。

**回到 1024 倍。** 在第一幅图中，He 和 Xavier 共用随机方向，等宽且没有偏置。因为 $\mathrm{ReLU}(cx)=c\,\mathrm{ReLU}(x)$ 对 $c>0$ 成立，逐层放大不会改变任何门控。末层激活和输入梯度都多乘了 20 次 $\sqrt 2$，于是比例精确为 $2^{10}$。这是两组结果的相对比例。He 组自身的末层 RMS 约为 1.59，保持期望二阶矩并不保证单次实验恰好得到 1。

<div class="ai-quiz" role="group" aria-label="非等宽层的传播">
  <strong>64 个输入、256 个输出的 ReLU 层使用 He fan-in。反向二阶矩的近似倍率是多少？</strong>
  <button data-why="这个选择维持的是前向二阶矩，反向求和项更多。">1</button>
  <button data-correct="true" data-why="256 项乘以方差 2/64，再乘以门控比例 1/2，得到 4。">4</button>
  <button data-why="8 是未考虑 ReLU 门控时的线性倍率。">8</button>
  <output aria-live="polite"></output>
</div>

## 平均尺度稳定，哪些方向仍会消失？ { #research }

令 $J$ 为输入到输出的局部雅可比矩阵。将单位方向 $u$ 转一圈，观察 $\|Ju\|$。下图在奇异向量坐标系中作图，青色表示输入，橙色表示输出，紫色轨迹表示所有方向的像。

<div data-ai-demo="initaxes" data-autoplay="true"></div>

三个变换的平均平方增益都是 1。正交变换的两个奇异值都为 1。第二种情况的奇异值为 1.4 和 0.2，两个主方向的增益相差 7 倍。再选 ReLU 门控，局部矩阵取 $\sqrt2\,\mathrm{diag}(1,0)$，纵向扰动完全消失。即便给正交权重乘上补偿系数，也无法恢复门控截掉的方向。

对 $d$ 维各向同性的随机单位方向，$\mathbb E[uu^\top]=I/d$，因此

$$
\mathbb E\|Ju\|^2
=\frac{1}{d}\sum_i \sigma_i^2.
$$

这条等式只约束平均值。[奇异值分解](../BASICS/svd.md)能进一步说明哪些方向被放大或压缩。**动态等距性**关注整个输入输出雅可比矩阵的奇异值是否集中在 1 附近。

### 残差网络与 Transformer 的起点

把一条残差支路写成 $y=x+\alpha F(x;\theta)$，则 $J=I+\alpha J_F$。即使支路内部的每层都选好了方差，反复相加仍会改变尺度。假设 $L$ 次残差增量彼此不相关、与初始输入不相关且方差相同，累积的额外方差正比于 $L\alpha^2$。因此 $1/\sqrt L$ 是这种假设下值得检查的尺度。注意力与前馈支路的相关性、归一化位置都会改变这个估计。

[ReZero](https://arxiv.org/abs/2003.04887) 在残差网络和 Transformer 中给支路设置初值为零的可学习门。此时主路为恒等映射，支路参数的梯度初始为零，但门的梯度为 $\langle g,F(x;\theta)\rangle$，其中 $g$ 是上游梯度。支路内部保留随机权重，门就有机会先被更新。可结合 [Transformer 的反向传播](transformer.md#figure-adjointblock)追踪这两条路径。

<div class="ai-quiz" role="group" aria-label="平均增益与奇异值">
  <strong>平方奇异值的均值为 1，最小奇异值能否等于 0？</strong>
  <button data-correct="true" data-why="平方奇异值为 2 和 0 时，均值仍是 1，矩阵却已经降秩。">可以，某些方向可能被完全消除</button>
  <button data-why="均值相同的谱可以有不同的离散程度。">不可以，每个方向都保长</button>
  <output aria-live="polite"></output>
</div>

### 用二维网络复算

把随机矩阵换成固定旋转矩阵，保持零偏置和 ReLU。下面的短程序单独验证逐层缩放的比例，再比较三组奇异值的均方与最小值。

```python
from math import sqrt

# Equal-width layers, one orthogonal rotation per layer.
def propagate(gain):
    x, y = 1.0, 2.0
    for _ in range(20):
        u = 0.8 * x - 0.6 * y
        v = 0.6 * x + 0.8 * y
        x = max(0.0, gain * u)
        y = max(0.0, gain * v)
    return x, y

a = propagate(1.0)
b = propagate(sqrt(2))
print(round(b[1] / a[1], 5))
assert a[0] == b[0] == 0
assert abs(b[1] / a[1] - 1024) < 1e-8
for x, y in [(1, 1), (1.4, 0.2), (sqrt(2), 0)]:
    print(round((x*x + y*y) / 2, 5), y)
```

进一步阅读可从 [Glorot 与 Bengio 的初始化推导](https://proceedings.mlr.press/v9/glorot10a.html)、[He 等人的整流网络分析](https://arxiv.org/abs/1502.01852)和 [Pennington 等人的雅可比谱研究](https://arxiv.org/abs/1711.04735)入手。[初始化参数表](https://keras.io/api/layers/initializers/)可用来核对采样分布和尺度。

<div class="dl-next" markdown>

初始尺度决定第一批梯度有多大。给定相同起点，优化器怎样改变接下来的更新轨迹？

[训练与诊断](../ROUTES/dl.md#training) [优化器 :material-arrow-right:](../BASICS/23.md)

</div>
