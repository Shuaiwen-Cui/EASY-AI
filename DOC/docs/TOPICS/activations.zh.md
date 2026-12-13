---
hide:
  - toc
---

# 八种激活函数的响应与输出分布

逐点看函数值，整批看分布。固定 256 个输入，比较各方法对负半轴、零点和正尾部的处理。ReLU 与 ReLU² 都把一半样本映射到零，为什么输出方差仍相差很大？

## 跟一个点走，再看一整批 { #intuition }

先点 **−2**。从底部的灰色柱子往上，碰到曲线上的橙点，再沿点线向右读输出。底部柱子统计每段输入有多少个数，右侧柱子统计每段输出有多少个数。橙色虚线是切线，数值读数里的斜率告诉你输入稍微增加时，输出往哪边走。

<div data-gallery="flow"></div>

**扫描输入**时，滑块控制一枚探针，整批样本保持不动。换成**逐个累计**，点播放，橙点就跟着最新进来的样本走。点 **2**，第一对是约 $+1.424$ 和 $-1.424$。再点 **256**，找找有多少个点落在了同一高度。

读图时有三处容易看错。

- **看柱子时要找分母。** 每幅图都按自己的满批最高柱缩放，不能跨图比较柱子长度。右侧一个区间可能同时包含零和接近零的数。「零值」单独数精确等于零的输出。
- **看曲线时要看刻度。** ReLU² 需要显示超过 9 的输出，Sigmoid 的输出始终在 0 和 1 之间。各图纵轴不同，比较斜率要读数值。
- **最后一张图还有一个输入。** 先把另一路 $b$ 固定为 1。此时 SwiGLU 和 SiLU 两张图重合。选 −1，整条曲线翻转。选 0，256 个输出全都归零。

### 两次停顿，辨认两种完全不同的零

**停在 0。** ReLU 和 ReLU² 的高度都是 0。把探针向右挪到 0.05，前者升到 0.05，后者只升到 0.0025。向左挪，两条线都不动。ReLU 的左右斜率分别为 0 和 1，所以这里没有唯一导数。ReLU² 的右侧差商是 $h^2/h=h$，右极限和左极限都是 0，因此**零点可导，导数为零**。

**停在 −2。** ReLU 原地不动。Leaky ReLU 输出 −0.2，斜率仍然是 +0.1。SiLU 输出约 −0.238，斜率却约为 −0.091。把探针往右拖一点，它的输出会变得更负。可以回到[激活函数](../DEEP_LEARNING/index.md)把上游梯度也改掉，观察传回输入的信号。

<div class="ai-quiz" role="group" aria-label="看图判断">
  <strong>同一批 256 个输入没有零。ReLU 和 ReLU² 都有 128 个零输出，还能确定哪一项也相同？</strong>
  <button type="button" data-why="正数平方后，小于 1 的变小，大于 1 的变大。这一批的均值约为 0.396 和 0.500。">平均输出</button>
  <button type="button" data-correct="true" data-why="两者都只在输入为正时输出正数，平方不会改变哪些位置为正。">正输出出现的位置</button>
  <button type="button" data-why="在 x=2 处，ReLU 的斜率是 1，ReLU² 的斜率是 4。">每个位置的斜率</button>
  <output aria-live="polite"></output>
</div>

## 从门的形状推到分布和梯度 { #derive }

### 哪些输入被合在一起？

把每个输入看作带着一票。函数把票搬到输出位置，再把同一段里的票相加，就是右侧直方图。对 ReLU，所有非正输入都投给精确的 0。对 Sigmoid，不同的实数输入在数学上给出不同的输出，但很大的正数都会挤在接近 1 的小段里。**一根高柱并不能证明那里有很多完全相同的数。**

这一批输入来自 128 个正态抽样和各自的相反数，再除以总体标准差。成对取样让均值恰好为 0，缩放后平均平方为 1。每对正负数恰有一个正数，故

$$
\begin{aligned}
&\frac{1}{256}\sum_i\max(0,x_i)^2\\
&=\frac{1}{512}\sum_i x_i^2=\frac12.
\end{aligned}
$$

这解释了 ReLU² 卡片上看似巧合的 **0.500**。将全部输入乘 2，零值数不变，ReLU 的平均输出翻倍，ReLU² 的平均输出则变成 2。不成对的 256 个随机数一般不会给出精确的 0.500。

### 两条柔和的曲线为什么不同？

用 $s=\sigma(x)$ 表示 Sigmoid。$\Phi(x)$ 是标准正态随机数不大于 $x$ 的概率，$\phi(x)$ 是它的概率密度。把输入乘上随输入变化的权重时，乘积法则要算两项。

| 函数 | 输出 | 对输入的导数 |
| --- | --- | --- |
| Sigmoid | $s$ | $s(1-s)$ |
| Tanh | $t=\tanh(x)$ | $1-t^2$ |
| ReLU | $\max(0,x)$ | 负侧 0，正侧 1 |
| Leaky ReLU | $\max(0.1x,x)$ | 负侧 0.1，正侧 1 |
| [GELU](https://arxiv.org/pdf/1606.08415#page=2) | $x\Phi(x)$ | $\Phi(x)+x\phi(x)$ |
| [SiLU](https://arxiv.org/pdf/1702.03118#page=4) | $xs$ | $s+xs(1-s)$ |
| [ReLU²](https://arxiv.org/pdf/2109.08668#page=5) | $\max(0,x)^2$ | $2\max(0,x)$ |
| [SwiGLU 的单通道切片](https://arxiv.org/pdf/2002.05202#page=2) | $b\,xs$ | 固定 $b$ 时为 $b[s+xs(1-s)]$ |

GELU 和 SiLU 在 0 处都是 0，斜率都是 0.5。到 −2 时，$\Phi(-2)\approx0.0228$，而 $\sigma(-2)\approx0.1192$。乘以 −2 后，GELU 输出约 −0.046，SiLU 约 −0.238。图中按正态累积分布函数数值计算 GELU。

### 一路被关掉，另一路还能学吗？

真正的 SwiGLU 会从同一输入向量做两次投影。只取一个通道，记两路结果为 $a,b$。图中的 $x$ 扮演 $a$。若 $y=\mathrm{SiLU}(a)b$，则

$$
\begin{aligned}
\frac{\partial y}{\partial a}&=b\,\mathrm{SiLU}'(a),\\[4pt]
\frac{\partial y}{\partial b}&=\mathrm{SiLU}(a).
\end{aligned}
$$

把 $b$ 设为 0、$a$ 设为 2。图上高度和对 $a$ 的偏导都是 0。但对 $b$ 的偏导仍约为 **1.762**。若上游梯度不为零，第二路仍能收到信号。若两路都随同一变量变化，例如 $a=b=x$，就要把两条路径加起来，得到 $x\,\mathrm{SiLU}'(x)+\mathrm{SiLU}(x)$。

## 读论文前，先决定要数哪一种稀疏 { #research }

用下方代码复算同一批输入。小输出指 $|y|<0.05$，小斜率指 $|f'(x)|<0.05$，阈值只为演示。将 $b$ 设回 1，三种计数分别如下。

| 函数 | 精确为零 | 小输出，含零 | 小斜率 |
| --- | ---: | ---: | ---: |
| ReLU | 128 | 133 | 128 |
| ReLU² | 128 | 153 | 132 |
| Leaky ReLU | 0 | 59 | 0 |
| GELU | 0 | 31 | 18 |
| SiLU | 0 | 23 | 16 |

为什么 ReLU² 比 ReLU 多出 20 个小输出？在正半轴，前者只需 $x<\sqrt{0.05}\approx0.224$，后者必须 $x<0.05$。只在输出端改阈值就可能改变我们对稀疏程度的判断。

### 删掉 0.01 真的没关系吗？

三个隐藏值是 $1,1,0.01$。下一层分别乘上 $1,c,w$ 再相加。橙条表示准备删除的最后一项，条形从中间的零线向左或向右延伸。先选 $w=1$，把第二项从 $+1$ 切换成 $-0.99$。

<div data-gallery="trim"></div>

删掉的量始终是 0.01。前两项相加为 2 时，完整输出为 2.01，相对误差约 0.50%。两项几乎抵消时，完整输出只剩 0.02，相对误差变成了 **50%**。保持第二项为 −0.99，把 $w$ 改成 −1，完整输出恰好为零。此时要报告绝对误差。

[Zhang 等的研究，式 (3) 与图 3](https://arxiv.org/pdf/2402.03804#page=4)用阈值筛出对前馈层输出贡献较小的神经元，再比较删去的贡献向量之和与整层输出的范数。图中预先指定删第三项，只演示相对误差的分子和分母。论文的受控比较中，在相同累积截断误差下，ReLU² 在多数情形允许更高的稀疏率。单看本页 128 个零，推不出这样的结论，也不能据此估计设备上的加速比。

<div class="ai-quiz" role="group" aria-label="小激活能否直接剪掉">
  <strong>前三个隐藏值仍是 1、1、0.01。令第二项系数为 −0.98，最后一项系数为 −1。删掉最后一项，输出的相对误差是多少？</strong>
  <button type="button" data-why="0.01 是删掉的量的绝对值。要换算成相对误差，还要除以完整输出的绝对值。">1%</button>
  <button type="button" data-correct="true" data-why="完整输出为 1 − 0.98 − 0.01 = 0.01，删后变成 0.02。改变量恰好等于原输出。">100%</button>
  <button type="button" data-why="除以删后的 0.02 会得到一半。这里以完整输出 0.01 为基准。">50%</button>
  <output aria-live="polite"></output>
</div>

### 怎样比较两个模型才公平？

普通前馈层有两张权重表，忽略偏置，输入输出宽度为 $d$、中间宽度为 $h$，共 $2dh$ 个参数。带门的前馈层多一路投影，共 $3dh'$ 个。要对齐参数量，令 $h'=2h/3$。

[Shazeer 的表 1](https://arxiv.org/pdf/2002.05202#page=2)将中间宽度从 3072 调到 2048。在 C4 文本补全任务训练 524,288 步后，ReLU 与 SwiGLU 的留出集对数困惑度分别为 1.677 和 1.636，越小越好。表中较短训练的括号给出多次运行的波动，长训练列没有这项信息。这组结果支持特定训练条件下的比较。若要研究速度，另需在同一设备和批量下测量延迟。

再看表 1 的 524,288 步这一列。普通前馈层用 Swish 时的读数为 1.683。[式 3](https://arxiv.org/pdf/2002.05202#page=1)里的 Swish 取系数 1，正好就是本页的 SiLU。

<div class="ai-quiz" role="group" aria-label="分清替换激活和加入门控">
  <strong>两种前馈层都用两张权重表，中间宽度都是 3072。只把 ReLU 换成 SiLU，留出集对数困惑度变了多少？用新值减旧值。</strong>
  <button type="button" data-correct="true" data-why="1.683 − 1.677 = +0.006。这次读数略高。引入另一条投影并缩窄中间层后，才是表中的 SwiGLU。">+0.006</button>
  <button type="button" data-why="1.636 − 1.677 比较的是 SwiGLU 和 ReLU。SwiGLU 还多了一路相乘的投影，不能把这 0.041 全归给激活曲线。">−0.041</button>
  <button type="button" data-why="1.636 − 1.683 比较的是 SwiGLU 和 Swish。题目要求从 ReLU 那一行的 1.677 出发。">−0.047</button>
  <output aria-live="polite"></output>
</div>

### 用标准库复算，换一个假设

下方用 Python 的余误差函数计算正态累积概率，用中心差分独立检验小斜率。输出依次为名称、均值、总体标准差、零值数、小输出数和小斜率数。固定种子和样本顺序可以逐项核对动画。

```python
from math import cos, erfc, exp, log, pi, sqrt, tanh
from statistics import fmean, pstdev

seed = 173
def uniform():
    global seed
    seed = (1664525 * seed + 1013904223) % (2**32)
    return (seed + 0.5) / 2**32

samples = []
for _ in range(128):
    v = sqrt(-2 * log(uniform())) * cos(2 * pi * uniform())
    samples.extend([v, -v])

scale = pstdev(samples)
xs = [v / scale for v in samples]
def sigmoid(x):
    return 1 / (1 + exp(-x))

def silu(x):
    return x * sigmoid(x)

b = 1
functions = {
    "Sigmoid": sigmoid,
    "Tanh": tanh,
    "ReLU": lambda x: max(0, x),
    "Leaky": lambda x: max(0.1*x, x),
    "GELU": lambda x: x * erfc(-x / sqrt(2)) / 2,
    "SiLU": silu,
    "ReLU²": lambda x: max(0, x)**2,
    "SwiGLU": lambda x: silu(x)*b,
}
h = 1e-5
for name, f in functions.items():
    ys = [f(x) for x in xs]
    slopes = [(f(x+h)-f(x-h))/(2*h) for x in xs]
    print(name, round(fmean(ys), 4), round(pstdev(ys), 4),
          ys.count(0), sum(abs(y) < .05 for y in ys),
          sum(abs(d) < .05 for d in slopes))

assert min(abs(x) for x in xs) > h
assert abs(fmean(max(0, x)**2 for x in xs) - .5) < 1e-12
```

把 `b` 换成 −1。SwiGLU 的均值从约 +0.2055 变成 −0.2055，标准差和三种计数都不变。再换成 0，三种计数都会变成 256。回到图上检验你的判断。

<div class="dl-next" markdown>

曲线给出了局部斜率。损失怎样沿着这些斜率，影响更早的权重？

[特征与梯度](../ROUTES/dl.md#features) [反向传播 :material-arrow-right:](../DEEP_LEARNING/backprop.md)

</div>
