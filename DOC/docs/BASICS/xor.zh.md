# 初始化、对称性与决策边界

把[异或](19.md)重新编码到 $[-1,1]^2$，只在四个角提供类别标签。训练误差为零只约束了四个位置。哪些因素决定边界在内部怎样延伸？

| $x$ | $y$ | $t$ |
| ---: | ---: | ---: |
| −1 | −1 | ■ 0 |
| −1 | +1 | ● 1 |
| +1 | −1 | ● 1 |
| +1 | +1 | ■ 0 |

固定测试点 $(0.25,0.25)$，比较不同初始化下的正类概率。

## 从训练样本到连续决策区域 { #intuition }

方块与圆点表示标签，背景色表示预测。青色越浓，正类概率 $p$ 越接近 1，紫色越浓则越接近 0。两者之间的细线是 $p=0.5$ 的等值线。

<div data-xor="train">网络 A 训练七步答对两个角，第八步答对四个角。训练到第 60 步，正类区域成为一条从左上指向右下的斜带。</div>

点**复位**，保持 **A · 和**。横轴为 $x$，纵轴为 $y$。每步对四个样本的梯度取平均，再更新所有参数。曲线显示右上和左上两个角的正类概率。

1. **第 0 步**　四个角的 $p$ 都是 0.5。我们规定平局判为正类，所以两个方块都被橙圈标错。常量分类器也能达到 50% 的准确率。
2. **第 7 → 8 步**　两个方块的 $p$ 从约 0.5044 变成 0.4997。同时越过 0.5，正确数从 2 跳到 4。平均损失只从 0.635 降到 0.621。正确数只看概率落在阈值哪边，损失还关心给正确答案的概率有多大。
3. **第 60 步**　四角仍然全对，损失已经降到约 0.075。点 **B · 差**，留意两个角的颜色，再看正中央。颜色翻转的是哪里？

浏览器按下面的式子计算每一步，并留住算过的结果。换网络会在同一步数下重放另一种初始化。**A、B 都有两个隐藏单元**，唯一的初始差别是输入 $y$接进来的两个权重变号。**A + B** 把两对单元放进同一个网络一起训练。**全零**把两个单元的所有参数都置零。

<div class="ai-quiz" role="group" aria-label="检查曲线读法">
  <strong>第 8 步到第 60 步，训练正确数一直是 4，能判断网络已经停止变化吗？</strong>
  <button type="button" data-why="正确数只看概率在哪一侧。右上角的概率继续减小，仍在负类一侧。">能，所有标签都猜对了。</button>
  <button type="button" data-correct="true" data-why="两条曲线还在分开。给正确标签的概率继续上升，交叉熵会下降。">不能，概率和平均损失还在变。</button>
  <button type="button" data-why="训练中只有四个标签。平面上不同的位置用于展示当前预测，不会偷偷加入梯度。">不能，因为每一步都补充了新样本。</button>
  <output aria-live="polite"></output>
</div>

## 算出第一步，再拆开第二步 { #derive }

### 隐藏单元的投影方向

一个隐藏单元接收 $x,y$。先分别乘权重 $a_j,b_j$，再加偏移 $d_j$，用 [tanh](../TOPICS/activations.md) 把结果压进 $(-1,1)$。输出层给每个单元一个权重 $v_j$，把加权和加上偏移 $c$，经 sigmoid 变成正类概率。

$$
\begin{aligned}
r_j&=a_jx+b_jy+d_j,\\
h_j&=\tanh(r_j),\\
z&=c+\sum_j v_j h_j,\\
p&=1/(1+e^{-z}).
\end{aligned}
$$

| 初始化 | $a$ | $b$ | $d$ | $v$ |
| --- | ---: | ---: | ---: | ---: |
| A 的单元 1 | 0.5 | 0.5 | 0.5 | 0 |
| A 的单元 2 | −0.5 | −0.5 | 0.5 | 0 |
| B 的单元 1 | 0.5 | −0.5 | 0.5 | 0 |
| B 的单元 2 | −0.5 | 0.5 | 0.5 | 0 |

各网络的 $c$ 都从 0 开始。看第一行，单元 1 先把两个输入相加再缩小一半。单元 2 读取相反数。它们都有 0.5 的偏移，因而两路输出一般不会正好抵消。

### 为什么第一步只有输出权重在动？

对一个样本，用[二元交叉熵](09.md)。把标签 $t$ 固定，代入 sigmoid，再对 $z$ 求导。

$$
\begin{aligned}
\ell&=\ln(1+e^z)-tz,\\
\frac{\partial\ell}{\partial z}&=\frac{e^z}{1+e^z}-t=p-t.
\end{aligned}
$$

把这个差记作 $\delta=p-t$。沿某个单元往回走，输出权重收到 $\delta$ 乘以它读到的信号 $h_j$。想再走到输入权重，必须经过输出权重和 tanh 的局部斜率。

$$
\begin{aligned}
\ell_{v_j}'&=\delta h_j,\quad \ell_c'=\delta,\\
q_j&=\delta\, v_j(1-h_j^2),\\
\ell_{a_j}'&=q_jx,\quad\ell_{b_j}'=q_jy,\\
\ell_{d_j}'&=q_j .
\end{aligned}
$$

**偏置为什么直接收到 $\delta$？** 单看一个样本，把 $c$ 增加一点，打分 $z$ 就等量增加，所以 $\partial z/\partial c=1$。按链式法则，$\partial\ell/\partial c=(p-t)\times1$。第一行标签为 0，预测为 0.5，梯度为正。单独用这行更新就会把偏置调小。

这里下标指定对哪个参数求偏导。图里每行算一条样本，横条以零为中心。梯度为负时向左画，为正时向右画。横条按当前四项的最大绝对值缩放，跨步骤比较时读数字。

<div data-xor="trace">在 A 的第一次更新中，输出权重 v₁ 从 0 增至约 0.06015，输入权重 a₁ 保持 0.5。第二次更新后，a₁ 增至约 0.50462。</div>

先选 **0 → 1** 和**输出权重**。点第一行 $(-1,-1)$。$r_1=-0.5$，$h_1\approx-0.4621$。标签为 0，$\delta=0.5$，所以 $v_1$ 收到约 $-0.23106$。把四行加起来再除以 4。

$$
\begin{aligned}
\bar g&\approx\tfrac14(3\times(-0.23106)\\
&\qquad +0.45257)\\
&\approx-0.06015 .
\end{aligned}
$$

学习率固定为 1。旧值减去平均梯度，$v_1$ 从 0 变为约 0.06015。对照另外两个量。

- **输出偏移 $c$**。四个差值是 $+0.5,-0.5,-0.5,+0.5$。每一项都在推，合起来正好为零。
- **输入权重 $a_1$**。切换按钮，四根条全都消失。用来反传的还是旧 $v_1=0$，每个样本的梯度都已经是零。一次更新中，各个梯度都要在同一组旧参数上计算。

点 **1 → 2**。现在 $v_1$ 已经非零。四个输入梯度约为 $-0.02397$、$+0.02300$、$-0.02300$、$+0.00551$，均值约 $-0.00462$。所以第二步后 $a_1\approx0.50462$。试着在[自动微分](autodiff.md)中追踪一条分叉路径。

**为什么全零一直不动？** 这个平衡批次中，$c$ 的梯度相互抵消，$v_j$ 乘到的 $h_j$ 也为零。下一步所有量原封不动。若四个样本里有三个正类，$c$ 的导数会变成 $0.5-0.75=-0.25$。这时常数预测也会改变，但全零的隐藏单元和对应输出权重仍然收不到信号。

### 在隐层坐标里看同一次更新 { #representation }

左图是输入平面，右图以两个隐层激活为坐标。每条网格线上的点都经过同一个网络。橙线是输出层的零分数线 $v_1h_1+v_2h_2+c=0$。初始时所有输出权重为零，整片平面同分，没有唯一边界。

<div data-ai-demo="hiddenmap" data-autoplay="true"></div>

在 A 中，每个单元只依赖 $s=x+y$，二维网格被压到一条弯曲的轨迹上。两个正样本都满足 $s=0$，映射后重合。两个负样本分别落在 $s=-2,2$ 的位置。若把 tanh 换成恒等映射，中点仍是两端的均值，直线无法把中点和两端分开。非线性使中点偏离连接两端的弦，输出层便有机会用一条直线完成分类。

切换到 B，观察重合的是哪两个样本。**同一隐层坐标上的输入，无论输出层怎样训练，都只能得到相同预测。** 因而判断泛化还要检查训练点之间的区域。

## 用 100 个新位置区分两条规律 { #research }

给测试区域补充一条规则。$xy<0$ 为正类，$xy>0$ 为负类，坐标轴不参与评价。这是一条额外假设，四个训练点本身无法唯一确定它。

两幅图都完成了 500 步。点任意一幅图，另一幅的准星会同步移动。也可以用下方两根滑条，方向键每次移动 0.05。图里的 × 是固定检查网格上与规则不符的位置。每根轴取 $-0.9,-0.7,\ldots,0.9$，两两组合成 100 点。检查点不参与训练。

<div data-xor="compare">只用四个角训练，A 和 B 各答对 80 个检查点，但有 40 处判断相反。改为训练八点，各答对 74 个检查点，分歧增至 52 处。</div>

按**复位**，依次试三种变化。

| 保持不变 | 只改一件事 | 观察结果 |
| --- | --- | --- |
| 四个角训练，A 与 B | 把 $(0.25,0.25)$ 换成 $(0.25,-0.25)$ | 第一处 A 的正类概率约 0.9875，B 约 0.0043。换到第二处，正确的模型从 B 变为 A。 |
| A 与 B，500 步 | 点**再加四点**，四个新样本是原来坐标各除以 4 | 两个模型都学对了这四点。切到 $(0.9,-0.1)$，A 却从正类变为负类。两条带都变窄了。 |
| 八点训练，500 步 | 右图换成 **A + B** | 两对不同方向的单元共同训练，能在这个网格上答对 100 点。 |

### 再给 A 训练一百万步，能补上缺口吗？

A 的每个单元一开始都有 $a_j=b_j$，只读取 $x+y$。交换两个输入，输出不变，标签也不变。数据中每个 $(x,y)$ 都有权重相同的 $(y,x)$。这两个样本对 $a_j$ 和 $b_j$ 的梯度之差加起来是

$$
q_j(x-y)+q_j(y-x)=0.
$$

所以全批次更新保持 $a_j=b_j$。反复使用这个论证，在精确算术下 A 始终只能读到和。比如 $(0.1,0.1)$ 和 $(-0.3,0.5)$ 的和都是 0.2，理想答案却不同。**无论训练多久，这两个位置至少错一个。** 换成小批次或扰动起始方向，就要重新检查对称条件。这个限制来自这条训练路径，不能推广到所有两个单元的网络。

### A + B 为什么能分开？

看末尾代码在 AB units and bias 后打印的四行参数。四角训练 500 步后，舍入到四位小数，两对单元有同样的斜率幅值 $a\approx1.6722$、偏移 $d\approx1.6722$ 和输出权重幅值 $v\approx3.3977$。第一对取正输出权重，第二对取负，$c$ 约为零。把这个对称形式单独写出来。

$$
\begin{aligned}
F(s)&=\tanh(d+as)\\
&\quad+\tanh(d-as),\\
z&=v[F(x+y)-F(x-y)] .
\end{aligned}
$$

$F$ 是偶函数。当 $a,d>0$ 且 $s>0$ 时，$|d+as|>|d-as|$。tanh 离零越远斜率越小，故 $F'(s)<0$。当 $v>0$，要使 $z>0$，必须有 $|x+y|<|x-y|$。两边平方相减得到 $4xy<0$，刚好对应一正一负。这个结论针对上面的对称形式。100 个格点全对本身只证明那 100 次比较通过。

<div class="ai-quiz" role="group" aria-label="检验对称条件">
  <strong>把 A 的训练集增加一对新点，仍然是全批次更新。哪种操作会使“永远只读到和”的证明缺少一个前提？</strong>
  <button type="button" data-why="求平均时样本顺序不影响精确值。交换对称仍然存在。">每一步都重新排列样本。</button>
  <button type="button" data-correct="true" data-why="两条路的差值不再能逐对抵消。这让打破对称成为可能，实际是否打破还要看梯度。">加入两个不同的非对角点，却不加入它们交换坐标后的对应点。</button>
  <button type="button" data-why="若梯度相同，乘同一个学习率仍然相同。损失下降速度可能改变。">把所有权重的学习率都减半。</button>
  <output aria-live="polite"></output>
</div>

### 把分歧带到论文里

[D’Amour 等，第 5.1 节与图 4](https://www.jmlr.org/papers/volume23/20-1335/20-1335.pdf#page=14)比较了 50 次仅随机种子不同的 ResNet-50 训练。看图时，先看常规 ImageNet 验证，再看最高强度的 ImageNet-C 图像扰动。作者发现某些扰动下模型间的准确率波动明显放大。常规评估很接近，不能保证对新条件的反应也接近。

这里的 A、B 刻意改变初始方向，四角是训练数据，网格是人为设计的压力测试。论文比较随机训练结果和独立验证数据。要把课堂问题改成研究问题，可以预先固定一批不同初始化、训练预算和若干种网格，再分别报告每个模型的准确率、两两预测分歧率和各自错在哪里。用过的网格若参与设计，就再留一批新位置做最终检验。

### 用 Python 独立复算

只用标准库。前四行打印**更新前**的步数、答对数、平均损失，以及**更新后**的 $a_1$。后两组分别用四点和八点训练，每行依次给出网络、训练答对数、平均损失、准星 $(0.25,0.25)$ 的正类概率和网格答对数。其中还会输出 A + B 的四行参数 $[a_j,b_j,d_j,v_j]$ 与 $|c|$。代码使用数值稳定的等价交叉熵写法。

**先核验偏置。** 程序把偏置故意调到 0.2，免得正负梯度恰好抵消，掩盖符号错误。让偏置分别向两边移动 $10^{-5}$，用平均损失的变化估计斜率，再和四个 $\delta$ 的平均值比较。输出权重从 0 开始，所以四个预测概率都约为 0.549834。两个标签为 1，两个为 0，梯度均值约为 0.049834。学习率为 1，更新后偏置应降到约 0.150166。

```python
from math import exp, log1p, tanh

corners = [(-1,-1,0), (-1,1,1), (1,-1,1), (1,1,0)]
extra = [(x/4, y/4, t) for x, y, t in corners]
axis = [i/10 for i in range(-9, 10, 2)]

def start(kind):
    def pair(sign):
        return [[.5, .5*sign, .5, 0], [-.5, -.5*sign, .5, 0]]
    if kind == "zero":
        return [[0]*4, [0]*4], 0
    return (pair(1) if "A" in kind else []) + (pair(-1) if "B" in kind else []), 0

def read(net, x, y):
    units, c = net
    h = [tanh(a*x + b*y + d) for a,b,d,v in units]
    z = c + sum(u[3]*r for u,r in zip(units,h))
    return h, z, 1/(1 + exp(-z))

def step(net, data):
    units, c = net
    g = [[0]*4 for u in units]
    dc = loss = hits = 0
    for x,y,t in data:
        h,z,p = read(net,x,y)
        hits += (p >= .5) == t
        loss += max(z,0) - t*z + log1p(exp(-abs(z)))
        delta = p - t
        dc += delta
        for j,(a,b,d,v) in enumerate(units):
            r = delta * v * (1 - h[j]**2)
            for i,q in enumerate([r*x, r*y, r, delta*h[j]]):
                g[j][i] += q
    n = len(data)
    new = [[w-q/n for w,q in zip(u,du)] for u,du in zip(units,g)]
    return (new,c-dc/n), hits, loss/n

units, _ = start("A")
bias, eps = 0.2, 1e-5
def mean_loss(c):
    return step((units, c), corners)[2]

g = (mean_loss(bias+eps) - mean_loss(bias-eps)) / (2*eps)
expected = 1/(1+exp(-bias)) - 0.5
updated, _, _ = step((units, bias), corners)
assert abs(g - expected) < 1e-8
assert abs((bias - updated[1]) - g) < 1e-8

def check(net):
    return [read(net,x,y)[2] >= .5 for x in axis for y in axis]

for data in (corners, corners+extra):
    result = {}
    for kind in ("A","B","AB","zero"):
        net = start(kind)
        for k in range(500):
            net,hits,loss = step(net,data)
            if len(data)==4 and kind=="A" and k in (0,1,7,8):
                print(k, hits, round(loss,5), round(net[0][0][0],5))
        _,hits,loss = step(net,data)
        if len(data)==4 and kind=="AB":
            print("AB units and bias")
            for u in net[0]:
                print([round(w,4) for w in u])
            print(round(abs(net[1]), 8))
        pred = result[kind] = check(net)
        truth = [x*y < 0 for x in axis for y in axis]
        score = sum(a==b for a,b in zip(pred,truth))
        print(kind,hits,round(loss,5),round(read(net,.25,.25)[2],5),score)
    print("disagree",sum(a!=b for a,b in zip(result["A"],result["B"])))
```

再试一次。只把 A 的第一个单元的 $b_1$ 改成 0.51。记录第 1、8、500 步的 $a_1-b_1$，再比较那对和为 0.2 的点。证明的前提已变，能否分对仍需计算。

<div class="dl-next" markdown>

同一批数据可以学出不同的分界。若固定起点，只换更新规则，路径会怎样改变？

[训练与诊断](../ROUTES/dl.md#training) [优化器 :material-arrow-right:](23.md)

</div>
