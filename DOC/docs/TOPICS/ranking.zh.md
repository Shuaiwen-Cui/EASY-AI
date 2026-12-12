# 最想读的那本书，为什么没上推荐榜？

你常借天文书，这个周末却要去海边。书架上有本 **F《潮池里的小世界》**，正是你最想读的那一本。推荐页只摆五本。系统先挑来五本候选，没看见 F。多找一本，F 上榜了。再多找一本，F 又消失了。

沿着 F 走一遍。你会发现，两次没看见它，要改的地方完全不同。

## 第一步没找到，后面还能补救吗？ { #intuition }

先把七本书的两份成绩单摊开。模型根据已有线索打出 $s$ 分，满分 100。你读完每本书的简介，给出自己的兴趣等级 $y$。0 表示没兴趣，1 表示愿意翻翻，2 表示想读，3 表示最想读。**模型看不到这列等级**，我们把它留给评估用。书和分数都是为这堂课设计的。

| 书 | 主题 | $s$ | $y$ |
| :--- | :--- | ---: | ---: |
| A 月球地图 | 天文 | 100 | 2 |
| B 星座手册 | 天文 | 95 | 2 |
| C 追流星 | 天文 | 90 | 1 |
| D 木星之夜 | 天文 | 85 | 1 |
| E 望远镜 | 天文 | 80 | 1 |
| F 潮池里的小世界 | 海岸 | 70 | 3 |
| G 烤饼干 | 烘焙 | 20 | 0 |

先用一种快办法找出少量**候选**，这一步叫**召回**。再花更多计算给候选打分，决定先展示谁，这一步叫**排序**。[Covington 等的 YouTube 推荐系统论文](https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/)介绍了这种两阶段做法。这里直接给定第一步找书的顺序 **A B C D G F E**，第二步才按 $s$ 从高到低排。试着在上排找到 F，沿着青色连线看它会落到下排哪一格。

<div data-ranking="pool">只留 5 本，F 进不了候选。留 6 本，F 排第 5。留 7 本，E 把 F 挤到第 6，前五变成 A B C D E。</div>

点**复位**，保持**按模型分**。上排橙色竖线左侧的书才能参加排序。虚线封面的书没进候选，连线末端的叉表示进了候选却没进前五。下排从左到右是第 1 到第 5 名。

1. **候选数 5。** 上排只取到 G。F 根本没有参加排序。切到**按读者等级**，让排序器破例知道答案，也放不进 F。切回**按模型分**。
2. **候选数 6。** F 以 70 分超过 G 的 20 分，刚好坐上第五个位置。
3. **候选数 7。** E 得了 80 分，把 F 挤到第六。此时再按读者等级排，F 能到第一名。第二次消失发生在排序阶段。

### 找到的越多，最终榜单一定越好吗？

先把 $y>0$ 的书都算作相关书，全架共有 6 本。下方三个分数的分母都固定为 6，和[第 10 讲](../MACHINE_LEARNING/index.md)里从所有真猫照片中找回了多少张是同一个问题。

- **候选命中**看候选里有几本相关书，记作 $h$。候选召回率为 $h/6$。
- **最多命中**假设能把候选里的相关书全放在前面。五个位置至多放五本，也放不进没找到的书。
- **前五命中**只数最后展示的相关书。若排序只能从候选中选书，便有

$$
\mathrm{Recall}@5\le\frac{\min(5,h)}{6}.
$$

从 6 本候选增加到 7 本，候选召回率从 $5/6$ 变成 $6/6$。前五的召回率两次都是 $5/6$，而且都达到了上限。可是最想读的 F 换成了只想翻翻的 E。把所有正等级合成一类，恰好擦掉了这个区别。

<div class="ai-quiz" role="group" aria-label="定位 F 消失的环节">
  <strong>保留 5 本候选 A B C D G，只把排序时 F 的模型分改到 100。前五最多能命中几本相关书？</strong>
  <button type="button" data-correct="true" data-why="候选里相关的只有 A 到 D。排序时根本不会读取 F 的新分数。">4 本</button>
  <button type="button" data-why="五个位置都能填满，但 G 的等级是 0。展示位数量和可用的相关书数量要分开数。">5 本</button>
  <button type="button" data-why="6 是全架的相关书总数。这里既有候选限制，也只有五个展示位。">6 本</button>
  <output aria-live="polite"></output>
</div>

## 同样五本书，为什么换个位置就差这么多？ { #derive }

现在七本全进了候选。暂时摘出 F，其他书仍按模型分排成 A B C D E G。把 F 插回不同位置，后面的书顺次后移。**这是一次人为调整，用来单独测量名次的影响。** 先猜一下，从第 6 名到第 5 名，和从第 5 名到第 4 名，哪一步更值？

<div data-ranking="discount">指数增益下，F 在第 6、5、4、3、2、1 名时，nDCG@5 依次约为 0.554、0.761、0.784、0.822、0.868、1.000。</div>

每列代表一个位置。从上到下读，封面下面是这本书的**增益**，乘号后面是这个位置的**折扣**。浅色柱表示把等级 3 的书放在这里最多能拿多少分，实色柱表示这本书实际拿到的分。图中各项分别四舍五入，总分用未舍入的数计算。

### 从一列算到整榜

先用**指数增益**。等级 0、1、2、3 分别换成 0、1、3、7 分。第 $i$ 名的权重记作 $d_i$，第一名权重为 1，第三名为 $1/2$。我们只评前五，之后权重为 0。

$$
\begin{aligned}
g(y)&=2^y-1,\\
d_i&=1/\log_2(i+1).
\end{aligned}
$$

五列得分加起来叫**折损累计增益**，简称 DCG。令 $y_i$ 是第 $i$ 名的兴趣等级，把榜单的 DCG 记为 $D$。在全书架能排出的最大值叫 IDCG，记为 $D^*$。除以这个理想值，就得到归一化分数 nDCG。

$$
D=\sum_{i=1}^5 d_i\,g(y_i)
$$

$$
\mathrm{nDCG}@5=D/D^*
$$

采用的是 [Burges 技术报告第 3 节、式 5](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/MSR-TR-2010-82.pdf#page=5)中的增益和折扣形式。这里选以 2 为底的对数。若换成另一个大于 1 的底，分子和分母同乘一个正数，比值不变。如果所有书的等级都是 0，分母也是 0。下面的程序返回 `None`，汇总多名读者时需要说明怎样处理这样的书单。

**把 F 调到第一名。** 榜单为 F A B C D，等级从高到低。为什么这已经最好？如果前面放了低等级书，后面放了高等级书，交换它们，收益就是**两本书的增益差乘以两个位置的权重差**。高等级书得到更大的权重，总分只会升高或不变。榜外的书也可以参加这种交换，权重按 0 算。

$$
\begin{aligned}
D^*&=7+3d_2+3d_3\\
   &\quad +d_4+d_5\\
   &\approx11.210.
\end{aligned}
$$

**把 F 调到第三名。** 现在是 A B F C D。与理想顺序相比，第二格里仍是等级 2 的书，只需算第一格和第三格的差。损失恰为 $(7-3)(1-1/2)=2$。所以 $D\approx9.210$，nDCG 约为 **0.822**。把模式换成**线性增益**，直接取 $g(y)=y$，书一动没动，nDCG 却升到 **0.918**。等级 3 与 2 之间的增益差从 4 缩小到 1，理想值也随之改变。比较两个分数前，先确认增益规则相同。

<div class="ai-quiz" role="group" aria-label="核对第五名的增量">
  <strong>切回指数增益。把 F 从第 6 名移到第 5 名，DCG 大约增加多少？</strong>
  <button type="button" data-why="这是 F 放在第五名的全部贡献。E 原先在这个位置也有分数。">2.708</button>
  <button type="button" data-correct="true" data-why="第五格从 E 的 1 分增益换成 F 的 7 分，净增 6 乘以 0.38685。">2.321</button>
  <button type="button" data-why="这接近第四名和第五名之间交换 F 与一本等级 1 的书所得的增量。第六名在计分范围外。">0.263</button>
  <output aria-live="polite"></output>
</div>

把 F 从第五再推到第四，只增加 $6(d_4-d_5)\approx0.263$。同样前进一格，跨过第五名这道界线的影响大得多。[LambdaRank 的推导，式 6](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/MSR-TR-2010-82.pdf#page=8)把交换一对结果导致的 nDCG 变化绝对值，乘到这对结果的训练信号上。这里算出的两次增量还要分别除以 $D^*$ 才是相应的 nDCG 变化。直接微调模型分，只要顺序没动，nDCG 本身就没有变化，这也是训练排序模型时需要另想办法的原因。

### 为什么漏了一本最重要的书，还能得满分？

回到第一幅图的 5 本候选 A B C D G。它们已经按等级从高到低排好，$D\approx5.823$。如果只在这 5 本里找理想顺序，分母也是 5.823，结果就是 **1**。若评估读者面对整架书的推荐结果，分母必须回到 11.210，结果约为 **0.519**。一个分数在问候选内部有没有排错，另一个还会追究候选漏了什么。

可以把两次判断合起来。把候选中能拿到的最高 DCG 记作 $U$。只要 $U>0$，就可以在分子和分母之间补上同一个数。

$
\frac{D}{D^*}=\frac{D}{U}\times\frac{U}{D^*}
$

第一项看**排序拿到了候选最高分的几成**。第二项是**这组候选能达到的全架 nDCG 上限**。5 本候选时约为 $1\times0.519$。7 本全进时约为 $0.554\times1$，损失已经完全转到排序端。若 $U=0$ 而 $D^*>0$，所有候选的等级都是 0，最终只能得 0 分，此时第一项没有定义。

## 前五本全是天文书，怎样添点新意？ { #research }

把候选数固定为 7。每本书单看都有一个模型分，放进书单后，还要问另一个问题。前面已经选了 A《月球地图》，B《星座手册》与 F《潮池里的小世界》，哪一本更能带来新内容？

[Carbonell 与 Goldstein 提出的最大边际相关性（MMR），第 2 节](https://www.cs.cmu.edu/afs/cs/Web/People/jgc/publication/MMR_DiversityBased_Reranking_SIGIR_1998.pdf)每次从剩下的候选里选一本。把已选书的集合记为 $S$，将模型分除以 100 得到 $r_i$。两本同主题，相似度取 1，否则取 0。这是为了手算而简化的相似度。

$$
p_i=\max_{j\in S}\mathrm{sim}(i,j)
$$

$$
M_i=\lambda r_i-(1-\lambda)p_i
$$

没选过书时规定 $p_i=0$。每次选净分 $M_i$ 最高的，平分时先看谁原本模型分高，再按字母顺序。注意这里取**最大值**。已经有一本天文书和已有三本天文书，下一本天文书受到的惩罚相同。

<div data-ranking="mmr">λ 为 1、0.80、0.75、0.50 时，前五分别是 ABCDE、ABFCD、AFBCD、AFGBC。最后一次多了烘焙主题，也放进了读者没兴趣的 G。</div>

点**复位**。上排短橙线标出当前填入的位置。下面每行左边是书和 $r_i$，青条向右加相关分，橙条向左扣重复分。菱形标出相减后的净分，最右边是数值。每选一本，就用更新后的书单重算下一轮。把滑块移到第 5 本才显示完整的 nDCG@5。

### 第二本的决定，能提前算出来吗？

第一本总是 A，因为图里所有 $\lambda$ 都大于零。停在第 2 本，选 **0.75**。B 与 A 同主题，F 与 A 不同。

$$
\begin{aligned}
M_B&=0.75(0.95)-0.25\\
   &=0.4625,\\
M_F&=0.75(0.70)=0.525.
\end{aligned}
$$

F 领先。要使 F 严格胜过 B，省下的重复惩罚必须大于原始分差带来的损失。

$$
1-\lambda>0.25\lambda
$$

所以临界点是 **0.80**。切到这一档，两本都是 0.56，按约定 B 先上。再看第 3 本，C 的净分为 0.52，F 仍是 0.56，于是 F 入选。此时的前三本正好对应第二幅图里的 A B F。

<div class="ai-quiz" role="group" aria-label="检查重复惩罚">
  <strong>保持 0.80，已经选了 A 和 B。C 的模型分是 90，为什么它还能拿 0.52？</strong>
  <button type="button" data-why="如果把两份重复惩罚相加才会得到 0.32。公式只看最大相似度。">重复两次，各扣 0.20</button>
  <button type="button" data-correct="true" data-why="最大相似度仍是 1。相关部分是 0.72，减去 0.20 就是 0.52。">只扣一次 0.20</button>
  <output aria-live="polite"></output>
</div>

### 多出一个主题，读者就更满意吗？

把权重从 **0.75** 降到 **0.50**，都停在第 3 本。前两本都是 A 和 F。权重为 0.50 时，B 得 $0.475-0.5=-0.025$。G 从未与已选主题重复，得 $0.5\times0.2=0.1$，抢到了第三格。它不是读者感兴趣的书。

| $\lambda$ | 前五 | 主题数 | nDCG |
| ---: | :--- | ---: | ---: |
| 1.00 | ABCDE | 1 | 0.554 |
| 0.80 | ABFCD | 2 | 0.822 |
| 0.75 | AFBCD | 2 | 0.868 |
| 0.50 | AFGBC | 3 | 0.811 |

从第二行到第三行，主题数不变，F 提前了一位。从第三行到第四行，主题数增加，相关书反而从 5 本减到 4 本。nDCG 在这里只看逐本等级和名次，也没有直接奖励主题丰富。准备专门研究月球的人，甚至可能希望整页都是天文书。

[MMR 原论文第 3 节](https://www.cs.cmu.edu/afs/cs/Web/People/jgc/publication/MMR_DiversityBased_Reranking_SIGIR_1998.pdf)报告了 5 名学生参加的初步研究。最后一次搜索任务有 80% 选择 MMR，换算过来是 4 人。这个比例衡量的是选择哪种搜索方式。它无法替读者选出 0.75，更不能把上表当作真实读者的满意度实验。

### 用同一批书复算三幅图

下面的程序先跑三种候选数，再从 7 本里挑 5 本，把 2520 种顺序全部试过，独立核对理想值。中间六行比较两种增益。最后四行依次输出权重百分数、书单、主题数、相关书数和 nDCG。MMR 用分数计算，免得 0.80 那一档的平局被浮点误差打破。

```python
from fractions import Fraction
from itertools import permutations
from math import isclose, log2

ids = "ABCDEFG"
retrieval = "ABCDGFE"
s = dict(zip(ids, [100, 95, 90, 85, 80, 70, 20]))
y = dict(zip(ids, [2, 2, 1, 1, 1, 3, 0]))
topic = dict(zip(ids, "1111123"))

def dcg(order, linear=False):
    gains = [y[i] if linear else 2**y[i] - 1 for i in order[:5]]
    return sum(g/log2(r+1) for r, g in enumerate(gains, 1))

def ndcg(order, universe=ids, linear=False):
    ideal = sorted(universe, key=y.get, reverse=True)
    best = dcg(ideal, linear)
    return dcg(order, linear)/best if best else None

def hits(order):
    return sum(y[i] > 0 for i in order)

for m in (5, 6, 7):
    pool = retrieval[:m]
    shown = "".join(sorted(pool, key=lambda i: (-s[i], i))[:5])
    assert hits(shown) <= min(5, hits(pool))
    print(m, shown, hits(pool), hits(shown), round(ndcg(shown), 3))

ideal = max(dcg(p) for p in permutations(ids, 5))
assert isclose(ideal, dcg("FABCD"))
assert isclose(ideal - dcg("ABFCD"), 2)
assert ndcg("ABCDG", "ABCDG") == 1
assert ndcg("ABCDG") < 0.52 and ndcg("G", "G") is None
for pos in range(6, 0, -1):
    row = list("ABCDEG")
    row.insert(pos-1, "F")
    print(pos, round(ndcg(row), 3), round(ndcg(row, linear=True), 3))

def mmr(pool, weight, unit=100):
    chosen = ""
    for _ in range(min(5, len(pool))):
        def value(i):
            dup = max((int(topic[i] == topic[j]) for j in chosen), default=0)
            return weight * Fraction(s[i], unit) - (1-weight)*dup
        rest = [i for i in pool if i not in chosen]
        chosen += min(rest, key=lambda i: (-value(i), -s[i], i))
    return chosen

for percent in (100, 80, 75, 50):
    row = mmr(ids, Fraction(percent, 100))
    count = len({topic[i] for i in row})
    print(percent, row, count, hits(row), round(ndcg(row), 3))

w = Fraction(3, 4)
assert mmr(ids, w) == "AFBCD" and mmr(ids, w, unit=1) == "ABCDE"
assert mmr(ids, Fraction(4, 5)) == "ABFCD"
assert "F" not in mmr(retrieval[:5], w)
```

**再改两处条件。** 先把 90 加进最后一组权重百分数里。第 5 本轮到 E 和 F 竞争，E 得 $0.9(0.8)-0.1=0.62$，F 得 $0.9(0.7)=0.63$。预测书单应是 ABCDF，nDCG 约 0.761。再看代码结尾的 `unit=1` 情形。直接用百分制模型分，E 仍能拿 $0.75(80)-0.25=59.75$，远高于 F 的 52.5。即使权重仍为 0.75，书单也退回了五本天文书。复现论文时，相关分和相似度各自的尺度也要核对。

要把实验换成自己的书单，可以先让同一批读者分别按“找一本指定主题的书”和“探索没读过的主题”给书打分。固定候选集合、增益和并列规则，在[验证集](../BASICS/03.md)上选权重，用未参与挑选的读者做最后检查。把候选召回、全架 nDCG 和主题数分开报告。若只拿到展示后的点击记录，看不到 F 的人也没机会点 F，不能据此把它的兴趣等级填成 0。

[回看精确率与召回率](../MACHINE_LEARNING/index.md) · [分清排序和概率校准](../BASICS/11.md) · [看看检索怎样影响问答](rag.md)
