# 从一张有缺失值的表格到一次独立测试

发车前，你有路线类型和预计里程。乘客想知道还要坐多少分钟。说一个固定数字也能给出答案，费心做模型到底能少错几分钟？

这次把[数据划分](03.md)、[绝对误差](../EXPERIMENTS/two-lines.md)和[最近邻](13.md)接成一次完整预测。假设每次行程相互独立，未来来自相同环境。若每天重复同一趟车，这个假设就要重新检查。

## 拿到 12 条记录，为什么先收起 3 条？ { #intuition }

最后 3 条是**测试集**，用来估计整个选择过程最终交出的模型有多准。先封存它们。其余 9 条是开发集，按下面的顺序分成三份。A、B 是两类路线，问号表示出发前里程缺失。时间是要预测的答案，不能拿来算相似度。

| 组 | 编号 | 里程（千米） | 路线 | 实际分钟 |
|---|---|---|---|---|
| 1 | 1、2、3 | 1、5、8 | A、B、A | 6、25、19 |
| 2 | 4、5、6 | 2、?、7 | B、A、B | 19、12、29 |
| 3 | 7、8、9 | 3、4、9 | A、B、A | 10、22、21 |

**先定规则，再看结果。** 每错一分钟付同样的代价，因此比较平均绝对误差（MAE）。基线永远报训练时间的中位数。另三个候选模型找最近的 $K=1,3,5$ 条训练记录，报邻居时间的中位数。距离并列时先取原表中靠前的一条。

<div data-ai-demo="pipeline" data-autoplay="true"></div>

点「复位」。第一折藏起前三条。实心点是真实时间，空心点是预测，橙线长度就是错了几分钟。第一条报 10 分钟，实际 6 分钟。其余两条分别报 22 和 21 分钟。三段长度相加再除以 3，得到 $(4+3+2)/3=3$。

把模型切到「中位数基线」。三次都猜 20，误差变为 $(14+5+1)/3\approx6.67$。**基线也要逐折重算。** 拖到第三折，固定答案变成了 19。

<div class="ai-quiz" role="group" aria-label="第一折第 5 条缺里程。可以借哪一组数？">
  <strong>第一折第 5 条缺里程。可以借哪一组数？</strong>
  <button type="button" data-why="第 1 组也会改变填补值，验证就参与了拟合。">全部 9 条的已知里程</button>
  <button type="button" data-correct="true" data-why="它们是本折训练数据，中位数为 4。">第 2、3 组的已知里程</button>
  <button type="button" data-why="即使没看时间，预处理也见到了测试输入。">整张表，包括测试行</button>
  <output aria-live="polite"></output>
</div>

## 距离缺了一格，类别又没法相减 { #derive }

第一折训练里能看到的里程是 2、7、3、4、9。排序后的中位数是 4，于是第 5 条暂时按 4 千米处理。到第二折，缺失值本身进了验证集，用剩下六条的中位数 4.5 填它。第三折填 5。这里把「求中位数」叫拟合，把「用它补空格」叫变换。**同一折中，训练和验证共用训练侧拟合出的规则。**

路线是没有大小顺序的类别。独热编码给 A、B 各留一列，分别写成 $(1,0)$ 和 $(0,1)$。不同路线在这两列上的平方距离为 2。若随手把三种路线设成 1、2、3，第一种就会平白离第三种更远。新路线如何处理也要预先规定，下面的程序对未见过的类型用全零，实际使用要监测这类输入占比。

设训练里程极差为 $r$，把里程减去训练最小值后除以 $r$，避免单位从千米换成米时距离被放大千倍。常数列可丢弃，这里令零极差回退到 1。对已知类别，比较两次行程的平方距离可写成

$$
\begin{aligned}
D^2&=\left(\frac{d_i-d_j}{r}\right)^2\\
&\quad+2\,\mathbf 1[c_i\ne c_j].
\end{aligned}
$$

第一折 $r=7$。第 1 条离第 4 条只有 1 千米，却跨了路线，平方距离是 $1/49+2$。第 7 条相距 2 千米，路线相同，只有 $4/49$。所以选择第 7 条的 10 分钟。代码把所有坐标再同乘 $r$，省掉小数运算，邻居次序不变。**路线在这组数据里很重要**，若它和时间无关，独热编码也可能压倒真正有用的里程。可以把「是否用路线」作为另一个候选，仍只用开发集比较。

<div class="ai-quiz" role="group" aria-label="测试 MAE 比预想的大。看完测试结果又改了 K，接下来怎样评价？">
  <strong>测试 MAE 比预想的大。看完测试结果又改了 K，接下来怎样评价？</strong>
  <button type="button" data-correct="true" data-why="原测试集已经影响了决定。">另找未参与选择的独立样本</button>
  <button type="button" data-why="挑最低分会偏向偶然有利的结果。">重复报告原测试集的最低分</button>
  <button type="button" data-why="最近邻可以找到训练样本本身，误差会偏低。">直接报告训练误差</button>
  <output aria-live="polite"></output>
</div>

## 选定模型后，为什么还要重新拟合？ { #research }

$K$ 是训练之前选择的**超参数**。逐个试完预先列好的取值叫网格搜索。三个验证折一样大，因此下表最后一列也等于所有 9 个折外预测的 MAE。折大小不等时，若要每次行程权重相同，就按样本数加权。

| 候选 | 折 1 | 折 2 | 折 3 | 平均误差（分钟） |
|---|---:|---:|---:|---:|
| 固定中位数 | 6.67 | 6.00 | 4.67 | 5.78 |
| 1 个邻居 | 3.00 | 3.00 | 3.00 | **3.00** |
| 3 个邻居 | 5.33 | 4.00 | 4.67 | 4.67 |
| 5 个邻居 | 7.00 | 5.00 | 4.67 | 5.56 |

选定 $K=1$，用全部 9 条重新计算填补值、极差、类别表并存储邻居。这时里程中位数为 4.5。打开封存的三条记录，它们分别是 (2.5, A, 9)、(6, B, 27)、(缺失, B, 24)。预测为 10、25、25，平均绝对误差为 $4/3$ 分钟。

第二条离 5 和 7 千米一样远，按约定取 5 千米那条。最后一条填成 4.5，离 B 路线的 4 和 5 千米也一样远，仍按原表顺序取 5 千米那条。**换一个并列规则也可能改变结果。**

```python
from math import dist
from statistics import mean, median

# (distance, route, minutes). Each consecutive triple is one fold.
dev = [(1, 'A', 6), (5, 'B', 25), (8, 'A', 19),
       (2, 'B', 19), (None, 'A', 12), (7, 'B', 29),
       (3, 'A', 10), (4, 'B', 22), (9, 'A', 21)]
test = [(2.5, 'A', 9), (6, 'B', 27), (None, 'B', 24)]

def predict(train, rows, k):
    seen = [x for x, _, _ in train if x is not None]
    center, scale = median(seen), max(seen) - min(seen) or 1
    routes = sorted({r for _, r, _ in train})
    def encode(row):
        x, r, _ = row
        return [(center if x is None else x) - min(seen),
                *[scale * int(r == name) for name in routes]]
    if k == 0:
        return [median(y for _, _, y in train)] * len(rows)
    out = []
    for row in rows:
        ranked = sorted(train, key=lambda a: dist(encode(row), encode(a)))
        out.append(median(y for _, _, y in ranked[:k]))
    return out

def mae(train, rows, k):
    return mean(abs(y - p) for (_, _, y), p in zip(rows, predict(train, rows, k)))

scores = {}
for k in (0, 1, 3, 5):
    losses = [mae(dev[:i] + dev[i+3:], dev[i:i+3], k) for i in (0, 3, 6)]
    scores[k] = mean(losses)
    print(k, [round(v, 2) for v in losses], round(scores[k], 2))
best = min(scores, key=scores.get)
print(best, predict(dev, test, best), round(mae(dev, test, best), 2))
```

**怎么解释 1.33 比 3 小？** 两次评估用到的样本和训练规模都变了。三次行程无法说明未来一定更准。看完测试结果再改 $K$，这些行程就参与了选择，要重新找独立数据。数据紧张时，可让外层交叉验证只负责评估，内层单独选参数，这叫嵌套交叉验证。

**换一道题。** 同一司机一天跑十趟，想预测新司机的表现，就按司机分组划分。想预测下周的行程，就按时间向前滚动。分类任务若各行独立、正例很少，可以分层抽样，让各折正例占比接近。分层不能消除同一司机跨集合造成的泄漏。回看[按时间切分](series.md)和[如何检查误判代价](../MACHINE_LEARNING/index.md)。

**继续推理**　[把选择过程也放进交叉验证，最后究竟在评价谁？](../MACHINE_LEARNING/nesting.md)
