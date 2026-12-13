# 只准测一次，应该挑最拿不准的那一档吗？

桌上有一盏灯和七个亮度档位，编号从 1 到 7。灯有一个小毛病，档位不够高时完全不亮。假设它亮过一次后，**更高的档位一定也能亮**。每测一个档位都得等一分钟。弄清整盏灯的规律，最坏要等七分钟吗？

把每个档位当成一条还没有答案的数据，把测一次当成请人给一条数据标注。**主动学习**允许模型根据已经得到的答案，自己挑下一条要问的数据。

## 七个空格，只用三次测试 { #intuition }

用 $k$ 记不亮的档位数。如果 $k=5$，前五档暗，第六、七档亮。如果 $k=0$，所有档位都亮。**真实 k** 由你来设，下面两种方法都看不到它。它们只能使用已经测过的结果。

<div data-acquire="ask">真实 k 为 5 时，从第一档向上要测 6 次才见到灯亮。先测第 4、6、5 档，只用 3 次就能推断全部档位。</div>

按**复位**，看下图的边框。实线框内是花了一分钟买来的答案。没有实线框的灯也可能已经有颜色，那是根据单调性推出来的。底下一排 $k$ 列出还没排除的分界位置。点加号逐步检查。

| 测哪档 | 看到什么 | 还可能的 k |
| --- | --- | --- |
| 4 | 暗 | 4、5、6、7 |
| 6 | 亮 | 4、5 |
| 5 | 暗 | 5 |

为什么不能保证两次就够？有八种可能的分界，每次只有亮或暗两种回答。两问最多分出 $2^2=4$ 种回答序列。三问能分出八种，而每次对半分恰好做到了。这就是[阈值学习中的二分查找，见 Dasgupta 图 1](https://cseweb.ucsd.edu/~dasgupta/papers/greedy.pdf#page=2)。

试试把**首问档位**改成 1。若第一档就亮了，一问结束。若它没亮，另一边仍有七种可能。追求最坏情况下省时，和押注某一种情况，策略会不同。

<div class="ai-quiz" role="group" aria-label="单调性有什么用">
  <strong>有人发现第 6 档会单独接触不良，即便第 5 档亮了，第 6 档也可能不亮。刚才的三问保证还能直接使用吗？</strong>
  <button type="button" data-why="先测 4 只能平分原先八种可能。出现断点以后，单个分界 k 无法描述所有情况。">可以，先问 4 就行</button>
  <button type="button" data-correct="true" data-why="例如已经测过第 5 档亮，仍然需要检查第 6 档。原先推出来的一部分标签失去了依据。">不行，推断规则变了</button>
  <button type="button" data-why="只在第 6 档可能有额外故障，其他六档仍有次序信息。可以把特殊档位单独检查。">一定要测完七档</button>
  <output aria-live="polite"></output>
</div>

## 最不确定，和最值得问，是同一回事吗？ { #derive }

换一盏灯。八种 $k$ **等可能**。这回只够测一次。之后要替别人预测各档亮不亮，猜错一次扣一分。允许根据答案更新所有预测。先想想，这盏灯最常用在哪一档，会不会影响选择？

<div data-acquire="risk">第 6 档使用十次，其余各一次。把八种分界都试一遍，总共评判 128 次。完全不测会错 34 次，问第 4 档后还错 26 次，问第 6 档后只错 10 次。</div>

第一行显示查询可能得到的两种回答。中间每对柱子是各档在查询前后的错误次数。最下面的柱子换了横轴，**一根柱子代表把唯一一次机会花在这一档**，越短越好。

### 为什么第 4 档的信息最多？

测第 $j$ 档，只要 $k<j$ 就亮。满足条件的分界有 $j$ 种，亮的概率是 $p=j/8$。二元回答的[信息熵](../BASICS/information.md)以比特计，等于

$$
\begin{aligned}
H&=-p\log_2 p\\
 &\quad-(1-p)\log_2(1-p).
\end{aligned}
$$

因为给定 $k$ 后答案完全确定，这个回答的熵等于它给我们带来的分界信息量。第 4 档各有一半机会，能给出 1 比特。第 6 档亮的概率是 $6/8$，只有约 0.8113 比特。

### 为什么测第 6 档却能少错更多？

在八个可能的世界里，先数每档亮几次、暗几次。要让平均错误最少，就猜多数一方，平局任选。比如第 6 档有六次亮、两次暗。猜亮，错两次。若每个世界都用这一档十次，这一列共错 $2\times10=20$ 次。

点**复位**，保持第 6 档用十次。

1. **测第 4 档**。一旦亮了，第 6 档必亮。若暗，剩下的 $k$ 是 4、5、6、7，第 6 档恰好两亮两暗。合起来这一列依旧会错 20 次。别的档位从这次测试中受益，总数从 34 降到 26。
2. **把滑块移到 6**。第 6 档的 20 次错误全消失了。若灯亮，剩下 $k=0$ 到 $5$ 六种，第 1 到 5 档分别错 1、2、3、2、1 次。若灯暗，剩下 $k=6,7$，只有第 7 档还会错一次。合计 10 次。

试试纸笔推一遍。设 $w_i$ 是第 $i$ 档使用次数，$S$ 是尚未排除的分界集合。用 $n_i$ 记其中让第 $i$ 档亮的个数。把这些世界都过一遍，最少错误总数是

$$
\begin{aligned}
n_i&=\sum_{k\in S}\mathbf{1}[k<i],\\
d_i&=\min(n_i,|S|-n_i),\\
C(S)&=\sum_{i=1}^7 w_i d_i.
\end{aligned}
$$

问完第 $j$ 档，分成 $S_+=\{k:k<j\}$ 和 $S_-=\{k:k\ge j\}$。分母把八种世界的所有使用次数算在一起，得出问完之后的平均错误率

$$
R(j)=\frac{C(S_+)+C(S_-)}
{8\sum_{i=1}^7 w_i}.
$$

分子按每种分界出现一次计数。若已分别算成两组的错误率，就要按 $j/8$ 和 $(8-j)/8$ 加权，直接各乘一半通常会出错。

<div class="ai-quiz" role="group" aria-label="只换使用频率">
  <strong>把最常用的一档从 6 镜像换到 2，其余条件不变。哪档回答的信息最多？问哪档之后的错误最少？</strong>
  <button type="button" data-why="只有使用次数变了，八种分界仍等可能。问第 2 档，只有 2/8 的机会亮。">都是 2</button>
  <button type="button" data-why="4 仍把八种可能平分。但把中间图里十倍重的那一列清零，省下的错误更多。">都是 4</button>
  <button type="button" data-correct="true" data-why="分界的分布没变，第 4 档仍给出 1 比特。左右镜像后，最少的 10 次错误出现在查询第 2 档时。">信息最多在 4，错误最少问 2</button>
  <output aria-live="polite"></output>
</div>

这就是两种选题标准的分歧。一个问「这个回答能告诉我多少」，另一个问「得到这个回答后，我在关心的任务上还会错多少」。[Roy 与 McCallum 的算法，第 3 页](https://groups.csail.mit.edu/rrg/papers/icml01.pdf#page=3)试着给每个候选填入可能的标签，估算更新模型后在其他样本上的损失。这里用八个世界穷举，并把将来重复使用已测档位的收益也算进去。

**多拿一些无标签数据就能学得更好吗？** 逐轮检查[半监督学习](../MACHINE_LEARNING/pseudolabel.md)里的第一个错标，追踪它会影响谁。

## 挑题能省标注，能拿挑过的题直接评分吗？ { #research }

换一个目标。现在**冻结模型**，它始终预测前 4 档暗，其余亮。想估计在七档等频使用时它会错多少。假设真实 $k=6$，它只错第 5、6 档，错误率为 $2/7$。图里把真相全部亮出来供你核算，真实评测中每次只能拿到抽中那一档的答案。

<div data-acquire="audit">十四张签中，第 5 档有五张，第 6 档只有一张。直接数错签是 6/14。按抽中概率校正后，五张各贡献 0.4，另一张贡献 2，平均又是 2/7。</div>

**复位**后看 14 张等可能的签。签上数字是档位，叉号表示模型猜错。每次抽一张，测完放回。滑块依次展示每张签的一次贡献，底下的数把所有签平均了一遍。它们描述这种抽法长期会得到什么。

抽题偏爱第 4、5 档。第 5 档错一次，却在签盒里占了五份。直接数错签给出 $6/14=3/7$。若仍想估计等频使用的错误率，就得让抽得频繁的档位每次少算一点。

### 一次贡献怎么会超过 1？

第 $i$ 档有 $a_i$ 张签，抽中概率为 $q_i=a_i/14$。错记作 $\ell_i=1$，对记作 0。只要每档都有机会被抽中，就可以用**目标概率除以抽中概率**作为权重。

$$
\begin{aligned}
Z_i&=\frac{1/7}{q_i}\ell_i
=\frac{2\ell_i}{a_i},\\
\mathbb E_q[Z]&=\sum_i q_i Z_i
=\frac17\sum_i\ell_i.
\end{aligned}
$$

第 5 档五张错签，每张贡献 0.4。第 6 档一张错签，贡献 2。合计 4，除以 14 正是 $2/7$。**2 是给平均值的一次加权贡献**，所以可以大于 1。少数几次抽签的平均结果也可能超过 1。

| 抽法 | 直接算错签 | 校正后均值 | 单次贡献方差 |
| --- | ---: | ---: | ---: |
| 均匀 | 2/7 | 2/7 | 0.2041 |
| 偏 4、5 | 3/7 | 2/7 | 0.2612 |
| 偏 5、6 | 9/14 | 2/7 | 0.0469 |

三个均值校正后相同，波动大小却不同。偏 4、5 的方案偶尔遇到贡献为 2 的签，比均匀抽样还不稳定。偏 5、6 的方案碰巧把更多机会给了出错的两档。实际中要在揭晓答案前选抽法，不能先看错题再声称自己节省了标注。

<div class="ai-quiz" role="group" aria-label="从未被抽到的档位">
  <strong>改成「只测 4、5」，两档都暗。只凭这两档的观察，能确定七档等频时的错误率吗？</strong>
  <button type="button" data-correct="true" data-why="切换真实 k。取 5 时只错一档，取 6 时错两档，但抽得到的签完全一样。多抽也无法区分。">不能，至少两种真相符合观察</button>
  <button type="button" data-why="有一半错签只能描述这两个档位的抽法。第 6 档抽中概率为零，无法靠权重补回来。">能，错误率就是一半</button>
  <button type="button" data-why="单调性让我们知道第 1 到 4 档都暗，但更高档位的转折点仍未知。">能，单调性会补齐答案</button>
  <output aria-live="polite"></output>
</div>

### 找论文里的两个分母

- [Roy 与 McCallum，图 3](https://groups.csail.mit.edu/rrg/papers/icml01.pdf#page=7)用六个职位类别轮流做一类对其余五类的分类，每类十次试验后再平均。图注中，降低后续熵的方法达到 82% 准确率用 5 篇文档，另两种方法用 36 篇。它比较的是这组任务上达到同一准确率所需的文档数。该方法看更新后其他样本的熵，和只看候选自身的熵有区别。
- [Kossen 等，图 D.1](https://arxiv.org/pdf/2103.05331#page=19)研究固定模型的评测。看横轴到底数抽取次数还是新标注数。放回抽样可能重复抽同一个样本。再看[式 (19)](https://arxiv.org/pdf/2103.05331#page=18)，它用权重之和作分母。这里除以抽取次数，采用的是另一种估计。论文正文的主动测试又使用不放回抽样，剩余池和每步概率都会变，不能直接照搬这盒签的公式。

### 不用随机数，逐项复核

只要 Python 标准库。前两行比较查明全部档位的代价，接下来三行依次把「均匀」「6 档 ×10」「2 档 ×10」里七种首问都试一遍。最后用分数核对加权平均和方差。

```python
from fractions import Fraction as F

cuts = range(8)
levels = range(1, 8)

def search(k, split):
    left = list(cuts)
    tests = []
    while len(left) > 1:
        j = left[len(left)//2] if split else left[1]
        tests.append(j)
        left = [b for b in left if (b < j) == (k < j)]
    assert left == [k]
    return tests

for split in (False, True):
    costs = [len(search(k, split)) for k in cuts]
    print(costs, F(sum(costs), 8))

def mistakes(possible, usage):
    total = 0
    for i, count in zip(levels, usage):
        on = sum(k < i for k in possible)
        total += count * min(on, len(possible) - on)
    return total

for busy in (None, 6, 2):
    usage = [10 if i == busy else 1 for i in levels]
    after = []
    for j in levels:
        groups = [[k for k in cuts if (k < j) == y]
                  for y in (True, False)]
        after.append(sum(mistakes(g, usage) for g in groups))
    print(mistakes(cuts, usage), after)

def audit(counts, k):
    m = sum(counts)
    if min(counts) == 0:
        return "missing"
    raw, corrected = [], []
    for i, n in zip(levels, counts):
        loss = int((i > 4) != (i > k))
        raw += [loss] * n
        corrected += [F(m*loss, 7*n)] * n
    mean = sum(corrected)/m
    assert mean == F(abs(k-4), 7)
    var = sum((u-mean)**2 for u in corrected)/m
    return F(sum(raw), m), mean, var

for counts in ([2]*7, [1,1,1,4,5,1,1], [1,1,1,1,4,5,1]):
    for k in cuts:
        audit(counts, k)
    print(*audit(counts, 6))
print(audit([0,0,0,7,7,0,0], 6))
```

先核对 `34 [30, 28, 26, 26, 17, 10, 21]`。再把使用权重里的 10 改成 1。第 3、4、5 档都只剩 8 次错误，信息熵最大的第 4 档也只是并列最优。最后把「只测 4、5」的签盒换成 `[1,1,1,4,4,2,1]`，先猜第 6 档一次会贡献多少，再用 `audit` 查。两张签各贡献 1，旧的极端值 2 消失了。

[别让测试信息进入训练](../BASICS/03.md) · [信息熵与交叉熵](../BASICS/information.md) · [比较时谁是抽签单位](../BASICS/36.md#randomization)
