# 主动学习与查询价值

主动学习根据已有标签选择下一条标注请求。最能降低当前参数不确定性的查询，未必最能降低未来样本的平均预测损失。

## 单调阈值模型的假设空间 { #intuition }

$$
y(x)=\mathbf1[x>k]
$$

设 $x=1,\ldots,7$，标签 $y=\mathbf1[x>k]$，未知阈值 $k$ 取 0 到 7 的整数。每次查询一个标签，删除所有与观测冲突的阈值。

<div data-acquire="ask">当 k=5 时，从 1 顺序查询需要 6 次才能确定阈值。依次查询 4、6、5 只需 3 次。</div>

实线框表示实际查询的样本。其余着色点由单调性推断，下方标出尚未排除的阈值。比较每一步后版本空间的大小。

| 查询位置 | 标签 | 剩余阈值 |
| --- | --- | --- |
| 4 | 0 | 4、5、6、7 |
| 6 | 1 | 4、5 |
| 5 | 0 | 5 |

为什么不能保证两次就够？有八种可能的分界，每次只有正或负两种回答。两问最多分出 $2^2=4$ 种回答序列。三问能分出八种，而每次对半分恰好做到了。这就是[阈值学习中的二分查找，见 Dasgupta 图 1](https://cseweb.ucsd.edu/~dasgupta/papers/greedy.pdf#page=2)。

把首次查询位置改为 1。若标签为 1，立刻确定 $k=0$。若标签为 0，仍剩七种可能。二分查询最小化最坏情况下需要的查询次数。

<div class="ai-quiz" role="group" aria-label="若标签含噪声，位置 5 可能为正、位置 6 为负，三次查询的保证还成立吗？">
  <strong>若标签含噪声，位置 5 可能为正、位置 6 为负，三次查询的保证还成立吗？</strong>
  <button type="button" data-why="有噪声时单次观测可能错误地排除真实阈值。">成立</button>
  <button type="button" data-correct="true" data-why="二分排除依赖标签的单调性与无噪声假设。">不成立</button>
  <output aria-live="polite"></output>
</div>

## 最不确定，和最值得问，是同一回事吗？ { #derive }

设八个阈值等可能，只能再查询一次。按部署时各输入出现的频率加权，比较不同查询带来的预期分类风险下降。

<div data-acquire="risk">第 6 档使用十次，其余各一次。把八种分界都试一遍，总共评判 128 次。完全不测会错 34 次，问第 4 档后还错 26 次，问第 6 档后只错 10 次。</div>

第一行显示查询可能得到的两种回答。中间每对柱子是各档在查询前后的错误次数。最下面的柱子换了横轴，**一根柱子代表把唯一一次机会花在这一档**，越短越好。

### 为什么第 4 档的信息最多？

测第 $j$ 档，只要 $k<j$ 标签为正。满足条件的分界有 $j$ 种，为正的概率是 $p=j/8$。二元回答的[信息熵](../BASICS/information.md)以比特计，等于

$$
\begin{aligned}
H&=-p\log_2 p\\
 &\quad-(1-p)\log_2(1-p).
\end{aligned}
$$

因为给定 $k$ 后答案完全确定，这个回答的熵等于它给我们带来的分界信息量。第 4 档各有一半概率，能给出 1 比特。第 6 档为正的概率是 $6/8$，只有约 0.8113 比特。

### 为什么测第 6 档却能少错更多？

对每个输入位置，在八个候选阈值下统计正负标签个数。最小错误率对应多数类决策。位置 6 在六个假设下为正，在两个假设下为负。若该位置的权重是 10，误分类计数就是 $2\times10=20$。

点**复位**，保持第 6 档用十次。

1. **查询 4**。标签为正时，位置 6 必为正。标签为负时，剩余四个假设对位置 6 的预测各占一半。该列仍有 20 次加权错误，全部位置的错误从 34 降至 26。
2. **查询 6**。该列的 20 次错误全部消失。若为正，剩余 $k=0,\ldots,5$，前五列分别错 1、2、3、2、1 次。若为负，剩余 $k=6,7$，第七列错 1 次。合计 10 次。

设 $w_i$ 为位置 $i$ 的使用频数，$S$ 为与当前观测相容的阈值集合。令 $n_i$ 统计在位置 $i$ 给出正标签的阈值数。取少数类计数并按频数加权，得到最小错误总数。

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

这就是两种查询准则的分歧。一个问「这个回答能告诉我多少」，另一个问「得到这个回答后，我在关心的任务上还会错多少」。[Roy 与 McCallum 的算法，第 3 页](https://groups.csail.mit.edu/rrg/papers/icml01.pdf#page=3)试着给每个候选填入可能的标签，估算更新模型后在其他样本上的损失。这里用八个世界穷举，并把将来重复使用已测档位的收益也算进去。

**多拿一些无标签数据就能学得更好吗？** 逐轮检查[半监督学习](../MACHINE_LEARNING/pseudolabel.md)里的第一个错标，追踪它会影响谁。

## 选择性标注与重要性加权 { #research }

冻结模型，令预测阈值为 4，真实阈值为 6。仅位置 5、6 预测错误。目标分布对七个位置均匀采样，因此真实风险为 $2/7$。若标注策略改变了采样分布，直接求平均得到什么？

<div data-acquire="audit">14 个等概率单元中，位置 5 对应五个，位置 6 对应一个。原始错误率为 6/14，重要性加权后的均值为 2/7。</div>

图中每个方格代表 1/14 的采样概率，格内数字是输入位置，叉号表示误判。移动滑块，比较不同位置对加权均值的贡献。

位置 5 的采样概率为 $5/14$，位置 6 为 $1/14$。在这个分布下直接平均误差会得到 $6/14=3/7$，高于目标风险。

### 重要性权重为什么可能超过 1？

设位置 $i$ 对应 $a_i$ 个方格，采样概率为 $q_i=a_i/14$，错误指示量为 $\ell_i$。当每个目标位置都满足 $q_i>0$ 时，权重等于目标概率与采样概率之比。

$$
\begin{aligned}
Z_i&=\frac{1/7}{q_i}\ell_i
=\frac{2\ell_i}{a_i},\\
\mathbb E_q[Z]&=\sum_i q_i Z_i
=\frac17\sum_i\ell_i.
\end{aligned}
$$

位置 5 的五格每格贡献 0.4，位置 6 的一格贡献 2。合计 4，除以 14 正好是 $2/7$。单次加权贡献可以超过 1，因此有限样本的均值也可能超过 1。

| 抽法 | 未加权均值 | 校正后均值 | 单次贡献方差 |
| --- | ---: | ---: | ---: |
| 均匀 | 2/7 | 2/7 | 0.2041 |
| 偏 4、5 | 3/7 | 2/7 | 0.2612 |
| 偏 5、6 | 9/14 | 2/7 | 0.0469 |

三种策略的加权期望相同，方差不同。偏向 4、5 时，位置 6 被采到的概率小，权重大，方差高于均匀采样。偏向 5、6 时，标注集中在误判区域，方差反而降低。策略必须在观察待标注数据的真值之前确定。

<div class="ai-quiz" role="group" aria-label="从未被抽到的档位">
  <strong>改成「只测 4、5」，两处标签均为负。只凭这两档的观察，能确定七档等频时的错误率吗？</strong>
  <button type="button" data-correct="true" data-why="切换真实 k。取 5 时只错一档，取 6 时错两档，但抽得到的签完全一样。多抽也无法区分。">不能，至少两种真相符合观察</button>
  <button type="button" data-why="有一半错签只能描述这两个档位的抽法。第 6 档抽中概率为零，无法靠权重补回来。">能，错误率就是一半</button>
  <button type="button" data-why="单调性让我们知道第 1 到 4 档均为负，但更高档位的转折点仍未知。">能，单调性会补齐答案</button>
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

先核对 `34 [30, 28, 26, 26, 17, 10, 21]`。再把使用权重里的 10 改成 1。第 3、4、5 档都只剩 8 次错误，信息熵最大的第 4 档也只是并列最优。最后把「只测 4、5」的签盒换成 `[1,1,1,4,4,2,1]`，预测第 6 档一次会贡献多少，再用 `audit` 查。两张签各贡献 1，旧的极端值 2 消失了。

[别让测试信息进入训练](../BASICS/03.md) · [信息熵与交叉熵](../BASICS/information.md) · [比较时谁是抽签单位](../BASICS/36.md#randomization)
