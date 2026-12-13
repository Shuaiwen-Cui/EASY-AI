# 训练损失降到 0.008，为什么换个背景就全错？

网络看一张有箭头的图，要判断箭头向左还是向右。我们把图简化成两个数。$x$ 表示方向信号，正数向右，负数向左。$b$ 表示背景亮暗，正数亮，负数暗。答案只由 $x$ 决定。偏偏训练时，所有向右的箭头都在亮底上。

把[反向传播](../DEEP_LEARNING/backprop.md)、[训练循环](22.md)和[数据增强](../TOPICS/augmentation.md)放在同一个问题里。目标是抓住网络开始依赖背景的那一步。

## 先把验证集换成反常的搭配 { #intuition }

先固定一个向右的箭头。调暗背景只改变 $b$，答案仍是“右”。水平翻转则改变 $x$ 的符号，答案也应改成“左”。我们选择第一种干预，才能在标签不变的条件下检验网络是否借用了背景。

| 数据 | 向右，标签 1 | 向左，标签 0 |
|---|---|---|
| 训练 | (1, 2)、(0.5, 2) | (−1, −2)、(−0.5, −2) |
| 验证 | (0.9, −1.8)、(0.4, −1.8) | (−0.9, 1.8)、(−0.4, 1.8) |

横轴是方向 $x$，纵轴是背景 $b$。青色向右，橙色向左。实心圆是原训练样本，菱形是验证样本。紫线是预测概率为 0.5 的位置，线右侧判为向右。红圈标出做错的验证题。

<div data-ai-demo="fitnet" data-autoplay="true"></div>

回到第 0 步，分界线竖直。顺着纵轴移动，只换背景，答案不变。第 1 步训练损失已经下降，验证损失却从 0.4271 升到 0.4953。到第 40 步，训练题全部答对，四个菱形全部答错。曲线显示的是**每次更新之后，用当前网络重新计算的平均损失**，第 0 步是初值。

再选「加入反色背景」。每张训练图保留方向，再配上一个相反的背景，图中用空心圆表示。两种方案用相同的初始参数、学习率和更新次数。为方便比较，青色曲线始终只在原来四张图上计算。增强方案每次更新实际使用八张图，计算量也更大。

<div class="ai-quiz" role="group" aria-label="训练全对，验证全错。先改变什么最能检验背景假说？">
  <strong>训练全对，验证全错。先改变什么最能检验背景假说？</strong>
  <button type="button" data-why="在相同配对上多练，不能分离两条线索。">加倍训练轮数</button>
  <button type="button" data-why="无法判断哪项改变导致预测翻转。">同时反转箭头和背景</button>
  <button type="button" data-correct="true" data-why="标签相同。若预测改变，就能直接看见模型对背景敏感。">固定箭头，只改变背景</button>
  <output aria-live="polite"></output>
</div>

## 是哪一个乘法让分界线倾斜？ { #derive }

隐藏层有两个 ReLU，每个单元有两个输入权重 $a_j,c_j$ 和一个输出权重 $v_j$，没有偏置。两个单元初值为 $(1,0,1)$ 和 $(-1,0,-1)$。

$$
\begin{aligned}
h_j&=\max(0,a_jx+c_jb),\\
z&=\sum_j v_jh_j,\\
p&=\sigma(z).
\end{aligned}
$$

初始分数 $z=\max(0,x)-\max(0,-x)=x$。故意从一个已经分类正确、但置信度不高的解出发，才能单独观察训练会把它推向哪里。二元交叉熵对分数的导数是 $p-y$。沿着[链式法则](06.md)走到背景权重，单样本给出

$$
\begin{aligned}
g_j&=\mathbf 1[a_jx+c_jb>0],\\
\frac{\partial L}{\partial c_j}&=(p-y)v_jg_jb.
\end{aligned}
$$

看第一张图 $(1,2,1)$。第一个单元打开，$p\approx0.7311$。背景梯度是 $(0.7311-1)\times1\times2\approx-0.5379$。第二张图给出约 $-0.7551$，两张向左的图在这个单元上贡献 0。四张取平均，学习率 0.4，第一次更新后 $c_1\approx0.1293$。**即使一次也没分错，交叉熵仍奖励更高的正确类别概率。**

加入背景相反的副本时，每对样本在 $c_j=0$ 处有相同的输出和相反的背景梯度。全批次平均后正好抵消。每次都把配对样本一起更新，背景权重就能留在零附近。若拆到不同小批次，第二次计算面对的是更新后的权重，逐步抵消一般就不成立了。

<div class="ai-quiz" role="group" aria-label="在初始权重下把 (1, 2, 1) 和 (1, −2, 1) 放在同一批，第一单元的背景梯度相加是多少？">
  <strong>在初始权重下把 (1, 2, 1) 和 (1, −2, 1) 放在同一批，第一单元的背景梯度相加是多少？</strong>
  <button type="button" data-correct="true" data-why="背景相反，其他因子相同。">0</button>
  <button type="button" data-why="第二项是正的，两项不能同号相加。">−1.0758</button>
  <button type="button" data-why="这只是第一张图的贡献。">−0.5379</button>
  <output aria-live="polite"></output>
</div>

## 保存哪一个模型，怎样验证它？ { #research }

事先约定四十次全批次更新，在两个方案间按验证交叉熵选模型。这里验证集刻意检查反常搭配，衡量的是**背景反转时的稳健性**。换成与训练集同样偏的验证集，就很难暴露这个问题。

```python
from math import exp, log1p
from statistics import mean

# (contrast, background, label)
train = [(1, 2, 1), (0.5, 2, 1), (-1, -2, 0), (-0.5, -2, 0)]
valid = [(0.9, -1.8, 1), (0.4, -1.8, 1), (-0.9, 1.8, 0), (-0.4, 1.8, 0)]
test = [(0.8, 1, 1), (0.6, -1.5, 1), (-0.8, -1, 0), (-0.6, 1.5, 0)]

def forward(net, x, b):
    return sum(v * max(0, a*x + c*b) for a, c, v in net)

def loss(net, rows):
    return mean(log1p(exp((1-2*y) * forward(net,x,b))) for x,b,y in rows)

def fit(augment):
    rows = train + (flip_background(train) if augment else [])
    net = [[1.,0.,1.], [-1.,0.,-1.]]
    for step in range(41):
        if step in (0, 1, 10, 40):
            print(augment, step, round(loss(net,train), 4), round(loss(net,valid), 4))
        if step == 40:
            break
        grads = [[0.,0.,0.] for _ in net]
        for x,b,y in rows:
            d = (1/(1+exp(-forward(net,x,b))) - y) / len(rows)
            for g,(a,c,v) in zip(grads, net):
                h = max(0, a*x + c*b)
                if h > 0:
                    g[0] += d*v*x
                    g[1] += d*v*b
                    g[2] += d*h
        net = [[w - 0.4*g for w,g in zip(unit,grad)] for unit,grad in zip(net,grads)]
    return net

def flip_background(rows):
    return [(x,-b,y) for x,b,y in rows]

models = [fit(False), fit(True)]
winner = min(models, key=lambda model: loss(model,valid))
print([int(forward(winner,x,b) >= 0) for x,b,y in test], round(loss(winner,test), 4))
```

代码用 Python 标准库，先算完全部梯度再一起更新。第 40 步，原方案和增强方案在验证集上的损失分别约为 1.7555 和 0.0906。选增强方案。在四个此前没参与选择、背景有正有反的测试点上，输出类别为 1、1、0、0，平均损失约为 0.0506。这只能核实这四个点。

**把这套检查迁移到自己的网络。** 先试着拟合一小批固定样本。训练损失几乎不动，检查标签配对、梯度和参数更新。训练降而验证升，按背景、来源或时间拆开看错误，再做一次只改变背景的配对测试。保存验证表现最好的参数副本和预处理规则，重新载入后用同一批输入核对输出。遇到 Dropout 或 BatchNorm，记得区分[训练与评估模式](24.md)。

如果背景本来就决定标签，强行反转它会制造错题。回到[增强的前提](../TOPICS/augmentation.md)，再看[图文模型怎样利用背景](../TOPICS/clip.md)。

<div class="dl-next" markdown>

刚才把箭头方向直接写成了一个特征。若只给像素，怎样从相邻的明暗变化中找到边缘？

[训练与诊断](../ROUTES/dl.md#training) [卷积与感受野 :material-arrow-right:](25.md)

</div>
