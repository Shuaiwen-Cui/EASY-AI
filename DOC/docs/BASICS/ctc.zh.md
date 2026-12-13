# 只听见两声鼓，哪一帧该写字？

一段录音，配的文字只有“咚咚”。你知道敲了两次，却没人告诉你每一声从哪里开始。假如模型把录音分成四小段，第一声该写在第 1 段还是第 2 段？**教它听懂“咚咚”，一定得先标出这两个时刻吗？**

[RNN、LSTM 与 GRU](27.md)里，网络按顺序读入信息。现在让网络每读到一个位置，就给几个可能的符号打分。**连接时序分类**（Connectionist Temporal Classification，CTC）提供了一种训练方法。我们只给出按顺序写好的答案，把所有能读成这个答案的走法都算进去。

## 看图 · 一个空白怎样把两声鼓分开？ { #intuition }

### 先把耳朵听到的和纸上写下的分开

用 **A** 记鼓声“咚”，**B** 记铃声“叮”。圆点 **·** 表示空白，这一格不写字。模型输出一组概率的时间位置叫一帧。一声鼓可以跨好几帧，空白也不要求录音里绝对安静。

先用四帧试一试。`AA·A` 和 `A·AA` 都能读成“咚咚”。前者在第一声上多停一帧，后者在第二声上多停一帧。我们没有时间标注，没必要挑一条当作唯一的标准答案。

为了把每一种可能都算完，接下来把例子缩到**三帧**。下面是为手算编的模型输出。每行是一个符号，每列是一帧，列内相加等于 1。可以想象网络在每一帧都做了一次 [Softmax](09.md#figure-b09)。

| 符号 | 第 1 帧 | 第 2 帧 | 第 3 帧 |
| --- | ---: | ---: | ---: |
| A 鼓 | 0.6 | 0.2 | 0.6 |
| B 铃 | 0.1 | 0.3 | 0.1 |
| · 空白 | 0.3 | 0.5 | 0.3 |

每列选一个符号，按顺序连起来叫一条**路径**。先看 `A·A`。如果先把圆点擦掉，再把挨着的相同字母合成一个，会丢掉什么？

<div data-ctc="collapse">路径 A·A 的概率是 0.6 × 0.5 × 0.6 = 0.18。先合相邻重复，再去空白，得到 AA。反过来会误写成 A。</div>

点**复位**，按**下一步**逐帧核对。也可以直接点路径，停到最后两行比较结果。

1. **读三帧。** 边框圈出选中的概率。先选 A 有 0.6，再选空白剩下 $0.6\times0.5=0.3$，最后选 A 得到 $0.3\times0.6=0.18$。
2. **先合并相邻的重复符号。** `AAA` 合成 A，`ABB` 合成 AB。`A·A` 中间隔着圆点，两个 A 都留下。
3. **再去掉所有空白。** `A·A` 变成 AA，到这里就结束。红行演示顺序反过来会少写一声。试试 `···`，三个空白最后留下空串 ∅，也就是一个字都没写。

### 为什么可以把三项相乘？

把这段录音记作 $x$，第 $t$ 帧给符号 $k$ 的概率记作 $p_t(k)$。给定整段输入，标准 CTC 把路径上每一帧选符号的概率相乘。三帧路径 $\pi$ 的概率是

$$
\begin{aligned}
P(\pi\mid x)&=p_1(\pi_1)\\
&\quad\times p_2(\pi_2)\\
&\quad\times p_3(\pi_3).
\end{aligned}
$$

这里有一个建模假设。给定输入后，选出的前一个符号不会再改变下一帧的概率表。表里的数字仍可以来自读过上下文的网络。相邻的声波当然可以很相似。对照 [Graves 等人的原论文第 3.1 节和式 (2) 至 (3)](https://www.cs.toronto.edu/~graves/icml_2006.pdf#page=3)，特别留意他们的两个路径例子。

**帧数够不够也有硬条件。** AB 两帧就能写出。AA 中间至少要有一个空白，需要三帧。一般地，答案长 $U$，其中有 $r$ 对相邻重复字，最少要 $U+r$ 帧。每个字占一格，每对重复字再插一格空白，恰好够用。若原本有三帧，网络压缩时间轴后只输出两帧，给 AA 的概率就只能为 0。

<div class="ai-quiz" role="group" aria-label="检查合并次序">
  <strong>四帧的路径是 A A · A，最后应该写什么？</strong>
  <button type="button" data-why="先擦圆点才会把三个 A 连成一段。圆点在合并时还在，能把最后一个 A 隔开。">A</button>
  <button type="button" data-correct="true" data-why="开头两个 A 相邻，先合成一个。剩下 A · A，去掉空白就得到 AA。">AA</button>
  <button type="button" data-why="只去空白会得到三个 A。开头两个 A 没有空白隔开，只算一次。">AAA</button>
  <output aria-live="polite"></output>
</div>

## 推导 · 不知道发生在哪一帧，怎样训练？ { #derive }

### 一声鼓有六种写法

保留同一张概率表，先问它给**一声鼓 A** 多少概率。三个位置里，A 可以从任一帧开始，但必须连成一段。出现 B 就多了一声铃，出现 `A·A` 就多了一声鼓。

把概率 1 当作 1000 份。比如 `A··` 占 $0.6\times0.5\times0.3=0.09$，也就是 90 份。

| 连续的 A 占几帧 | 路径 | 各占多少份 |
| --- | --- | --- |
| 1 | `A··`、`·A·`、`··A` | 90、18、90 |
| 2 | `AA·`、`·AA` | 36、36 |
| 3 | `AAA` | 72 |

一条路径内部用乘法算“而且”。不同路径互斥，用加法算“或者”。所以 A 共占 $198+72+72=342$ 份，概率为 **0.342**。

三帧能列出 $3^3=27$ 条路径。三十帧就有 $3^{30}$ 条。能不能把许多路径已经做过的相同工作只算一次？

### 让走到同一格的路径共用后面的计算

把目标 A 写成三格 **· A ·**。开头空白、鼓声、末尾空白分别叫 s0、s1、s2。s0 和 s2 都读空白，但一个还没敲鼓，一个已经敲完。**只有读到同一帧、走到同一格，后面能接的内容才一样。**

图中从左往右读时间。每格填的是走到这里的所有前半条路径合计多少份。第 0 列还没读声音，1000 份全在 s0。上面的“第 2 帧”和“第 3 帧”直接定位到该帧的目标末字。

<div data-ctc="forward">目标 A 的末列为 45、198、144。只加末两格，198 + 144 = 342。把目标改为 AA 得到 180 份，改为 AB 得到 120 份。</div>

按**复位**，保持 **A**。每次右移一列都要用掉一帧。紫箭头表示留在原格，青箭头表示前进一格。**先把来源加起来，再乘上本帧读到这一格符号的概率。**

1. **第 1 帧。** s0 留下 $1000\times0.3=300$ 份。s1 收到 $1000\times0.6=600$ 份。直接出 B 的 100 份已经没办法读成 A，不进表，也不用把剩下的数凑回 1000。
2. **点“第 2 帧”。** 到 s1 可以从 s1 留下，也能从 s0 前进。两者合计 $600+300=900$，乘 0.2 得 180。同一列，s0 是 150，s2 是 300。
3. **点“第 3 帧”。** s1 收到 $(180+150)\times0.6=198$。再走一步，s2 收到 $(300+180)\times0.3=144$。
4. **点“求和”。** s1 是以 A 结尾的路径，s2 是末尾还有空白的路径。合计仍为 342。s0 的 45 份一直没写字，不能算进去。

这里的 198 与上一张表的第一行恰好相同。核对成员就能发现区别。图中的 198 来自 `··A`、`·AA`、`AAA`，分别占 90、36、72 份。

### 为什么换成 AB 就能多走一条箭头？

选 **AA**，点**第 2 帧**。目标展开成 **· A · A ·**，第二个 A 在 s3。第 1 帧还在第一个 A 的 600 份能直接过来吗？红叉挡住了这条路。连续两帧都选 A 只会读成一个 A。得先去 s2 读一次空白，最早第 3 帧才能写第二个 A。点**求和**，只有 `A·A` 的 180 份。

换成 **AB**，点**第 2 帧**。橙箭头出现了。两个不同的字母挨在一起不会合并，可以从 s1 直接跳到 s3。那 600 份乘 B 的 0.3，得到 180。第 3 帧走到 s3 的有 $(180+300+180)\times0.1=66$ 份，走到尾部空白的有 54 份，合计 120。

用 $F_t(j)$ 表示第 $t$ 帧走到第 $j$ 格的份数，$c_j$ 是这一格写的符号。把来源合计记为 $S$。令 $i=t-1$，越界的项按 0 计算。

$$
\begin{aligned}
S&=F_i(j)+F_i(j-1)\\
 &\quad+\delta_j F_i(j-2),\\
F_t(j)&=S\,p_t(c_j).
\end{aligned}
$$

把 $\delta_j$ 看作开关。格子编号 $j\ge 2$，当前格是字母，且和往前数两格的字母不同，三个条件都满足时开关取 1。其余情况取 0。对于非空目标，最后只加末字和尾空白两格。空目标只有一格，只能一路选空白。

这种把相同进度的计算合并起来的做法叫**动态规划**。对照[原论文第 4.1 节的前向递推](https://www.cs.toronto.edu/~graves/icml_2006.pdf#page=4)与[图 3、式 (8) 的收尾](https://www.cs.toronto.edu/~graves/icml_2006.pdf#page=5)。这里从 s0 编号，保留了还没来得及走完目标的前缀。目标有 $U$ 个字，展开后有 $2U+1$ 格。$T$ 帧只需计算 $T(2U+1)$ 个格子，每格最多三个来源。单求一个目标的概率，只用保留前后两列。

### 没有逐帧标签，第 2 帧跟谁学？

假设这份训练样本的文字确实是 **A**。选 **A**，点**训练**。只看那 342 份合格路径，按第 2 帧的符号重新分组。

- **第 2 帧写 A。** `·A·`、`AA·`、`·AA`、`AAA` 共 $18+36+36+72=162$ 份。
- **第 2 帧写 B。** 没有这样的合格路径，0 份。
- **第 2 帧空白。** `A··` 和 `··A` 共 $90+90=180$ 份。

于是，已知正确转写时，第 2 帧选 A 的条件概率是 $162/342=9/19$，约 47.37%。选空白是 $10/19$，约 52.63%。这叫**后验概率**。图中左列是原模型的概率，右列只在符合答案的路径中计算。右列给训练提供方向，并没有测出鼓声的真实起止时刻。

保持在“训练”，把目标改回 **AA**。三帧写 AA 只有一种办法，所以中间空白的后验变成 **100%**。同一张概率表，换了转写，给同一帧的学习信号就变了。

切回 **A**，点**训练**，再按一次**下一步**。下方右列从后验换成训练一次以后的模型预测。第 2 帧给 A 的概率变成 26.33%，整段转写为 A 的概率则从 34.2% 升到 39.84%。上表保留原数，方便来回比较。后面会算清这一步是怎么走的。

## 研究 · 训练时求和，听写时能只挑最大的吗？ { #research }

### 一条最强的路径，输给六条较弱的路径

训练时老师给了目标。现在收起文字，让模型自己听写。逐帧选概率最大的符号叫**贪心解码**。由于三项直接相乘，这确实能找到概率最大的路径。

<div data-ctc="decode">按概率依次计入 27 条路径。第 1 条 A·A 给 AA 180 份。到第 5 条，A 已有 252 份。最后 A 有 342 份，超过 AA 的 180 份。</div>

保持首尾两帧的 A 概率为 **0.6**。上面每次读出一条路径，下面按转写记账。紫段是之前的份数，橙段是这次新增的份数，青框标出当前领先者。每行条形满格代表 400 份。相同概率按 A、B、空白的顺序逐帧比较。

1. **第 1 条。** `A·A` 得 180 份，贪心交卷写 AA。
2. **第 5 条。** 第 3、4 条已经给 A 各加了 90 份。第 5 条 `AAA` 又添 72 份，A 以 252 份反超。剩下的路径还没加完。
3. **全部。** 27 条路径汇成 9 个结果，合计 1000 份。A 的 342 份与第二张图完全对上。贪心找到的 AA 只有 180 份。

[原论文第 3.2 节式 (4)](https://www.cs.toronto.edu/~graves/icml_2006.pdf#page=3)特意写了约等号。**最可能的路径折叠后，未必得到最可能的转写。** 第二张图能高效地给一个指定答案打分，却没有替我们列出所有候选答案。原文还讨论了按前缀搜索的方法。这里的 27 条全枚举只适合小实验。

<div class="ai-quiz" role="group" aria-label="检查路径与转写的区别">
  <strong>首尾两帧的 A 概率都改成 0.8，B 仍为 0.1，剩余 0.1 为空白。中间一帧不变。哪种说法成立？</strong>
  <button type="button" data-why="路径数没变，路径的概率却变了。A 的六条路径合计只有 242 份。">A 有六条路径，所以还是 A 赢</button>
  <button type="button" data-correct="true" data-why="A·A 有 0.8 × 0.5 × 0.8 = 0.32。全部加完，AA 的 320 份超过 A 的 242 份和其他各行。">贪心和求和这次都选 AA</button>
  <button type="button" data-why="中间空白只表示这一帧不写字。空串需要三帧都选空白，只有 0.1 × 0.5 × 0.1 = 0.005。">中间空白最大，所以结果是空串</button>
  <output aria-live="polite"></output>
</div>

### 从后验算出一次真实更新

回到原表，目标仍为 **A**。训练损失取目标概率的负自然对数，$L=-\ln(0.342)\approx1.07294$。第 2 帧在 Softmax 之前有三个分数 $z_k$，分别控制 A、B 和空白。把该帧原概率记作 $p_k$，刚才的后验记作 $q_k$。[原论文式 (16)](https://www.cs.toronto.edu/~graves/icml_2006.pdf#page=6)的训练信号可以写成

$$
\frac{\partial L}{\partial z_k}=p_k-q_k.
$$

为什么是这两个数相减？先看一条路径，它在第 2 帧选了 $i$。把 Softmax 取自然对数，记 $Z=\sum_j e^{z_j}$，就有

$$
\begin{aligned}
\ln p_i&=z_i-\ln Z,\\
\frac{\partial\ln p_i}{\partial z_k}
 &=\mathbf 1_{i=k}-p_k.
\end{aligned}
$$

下标相同，第一项贡献 1，否则贡献 0。其他帧的分数固定，所以整条路径的对数概率也有这个导数。再把合格路径的概率记为 $w_\pi$，合计为 $P$。对 $L=-\ln P$ 求导时，每条路径都带上自己的权重。

$$
\begin{aligned}
\partial L&=-\frac{\sum_\pi\partial w_\pi}{P}\\
&=-\sum_\pi\frac{w_\pi}{P}
  \,\partial\ln w_\pi.
\end{aligned}
$$

这些权重合计为 1。用它们平均“是否选中 $k$”，得到的恰好是 $q_k$。把前面的负号算进去，就是 $p_k-q_k$。实际长序列可以用前向和后向两张表算这些权重。图里从第 2 帧往后只剩一步。s1 的 180 份既可以用 A 收尾，也可以用空白收尾。把这两种收尾的概率加起来再乘，得到 $180(0.6+0.3)=162$。不必逐条列出四条路径，也能算出 A 的贡献。

| 第 2 帧 | 原概率 | 后验 | 梯度 |
| --- | ---: | ---: | ---: |
| A | 0.2 | 0.4737 | −0.2737 |
| B | 0.3 | 0 | +0.3000 |
| · | 0.5 | 0.5263 | −0.0263 |

取 $z_k=\ln p_k$ 作起点，步长为 1，从三个分数分别减去各自的梯度。重新做 Softmax，第 2 帧给 A 的概率从 0.2 升至约 0.2633，损失从 1.07294 降到 0.92035。空白的分数也上升了，因为它的后验概率略高于原概率。

### 用枚举检查递推，再用微小扰动检查梯度

代码用 `-` 代替圆点。前三行依次打印首尾的 A 概率、贪心转写、求和后最可能的转写和它的概率。最后一轮把首尾恢复为 0.6，再检查三个分数的[有限差分](autodiff.md#figure-autodiff-check)。

```python
from itertools import product
from math import exp, isclose, log, prod

letters = "AB-"

def collapse(path):
    return "".join(c for i, c in enumerate(path)
                   if c != "-" and (i == 0 or c != path[i-1]))

def forward(rows, target):
    states = "-" + "".join(c + "-" for c in target)
    old = [1.] + [0.] * (len(states)-1)
    for row in rows:
        new = []
        for j, c in enumerate(states):
            mass = old[j]
            if j >= 1:
                mass += old[j-1]
            if j >= 2 and c != "-" and c != states[j-2]:
                mass += old[j-2]
            new.append(mass * row[c])
        old = new
    return sum(old[-2:])

middle = dict(zip(letters, [.2, .3, .5]))
for a in [.4, .8, .6]:
    edge = dict(zip(letters, [a, .1, .9-a]))
    rows = [edge, middle, edge]
    scores = {}
    joint = dict.fromkeys(letters, 0.)
    for path in product(letters, repeat=3):
        y = collapse(path)
        p = prod(row[c] for row, c in zip(rows, path))
        scores[y] = scores.get(y, 0.) + p
        if y == "A":
            joint[path[1]] += p
    assert len(scores) == 9 and isclose(sum(scores.values()), 1)
    for y in scores:
        assert isclose(scores[y], forward(rows, y))
    greedy = collapse([max(r, key=r.get) for r in rows])
    winner = max(scores, key=scores.get)
    print(a, greedy or "empty", winner, round(scores[winner], 3))

assert collapse("A-A") == "AA" and collapse("AAA") == "A"
assert forward(rows[:2], "AA") == 0
assert isclose(scores["AA"], .18) and isclose(scores["AB"], .12)

def loss(z):
    norm = sum(exp(x) for x in z)
    row = dict(zip(letters, [exp(x)/norm for x in z]))
    return -log(forward([edge, row, edge], "A"))

z = [log(middle[c]) for c in letters]
q = [joint[c] / scores["A"] for c in letters]
g = [middle[c]-v for c, v in zip(letters, q)]
for i in range(3):
    plus, minus = z.copy(), z.copy()
    plus[i] += 1e-5
    minus[i] -= 1e-5
    slope = (loss(plus)-loss(minus)) / 2e-5
    assert abs(slope-g[i]) < 1e-8
after = [x-dx for x, dx in zip(z, g)]
print("posterior", [round(x, 4) for x in q])
print("gradient", [round(x, 4) for x in g])
print("loss", round(loss(z), 5), round(loss(after), 5))
assert loss(after) < loss(z)
```

试着把 0.74 和 0.75 插在循环的 0.6 前面。为什么贪心答案没变，求和的赢家却会变？令首尾 A 概率为 $a$，空白就是 $0.9-a$。中间写 A 时，两端只要不出现 B 就能读成 A，贡献固定为 $0.2\times0.9^2=0.162$。中间为空白时，两端必须恰好一个 A，另一个空白。于是

$$
\begin{aligned}
P(A)&=0.162+a(0.9-a),\\
P(AA)&=0.5a^2.
\end{aligned}
$$

这两式只比较了两个结果。用代码检查其他七个结果，才能确认谁赢。手算例只更新第 2 帧的三个独立分数。真实网络还要把梯度传回各帧共用的参数。长序列的概率连乘容易小到被舍成 0，[原文第 4.1 节末尾](https://www.cs.toronto.edu/~graves/icml_2006.pdf#page=5)介绍了逐步缩放。这里验证的是求和与梯度，没复现论文第 5 节在语音数据上的识别实验。

<div class="dl-next" markdown>

音频拉长，文字可能不变。把箭头水平翻转，方向标签和像素标签还能原样保留吗？

[预测目标与输出结构](../ROUTES/dl.md#outputs) [数据增强 :material-arrow-right:](../TOPICS/augmentation.md)

</div>
