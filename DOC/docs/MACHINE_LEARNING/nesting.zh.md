# 选模型用过的分数，还能用来评价它吗？

[行程预测](../BASICS/pipeline.md)里先封存测试集，再从几个邻居数中选一个。如果数据少到不愿永久封存一份，能否让每组都当一次考官，还能保证它没有参与自己这一轮的选拔？

## 遮住一行再选，揭开一行再评分 { #intuition }

先把训练的复杂性拿掉。A、B 是两条提前写好的固定规则，三组独立、大小相等的行程分别测出平均绝对误差，单位是分钟。数字越小越好。下表把一轮里负责评价的橙色行标出来，选择时只能看青色行。

<div data-ai-demo="nesting" data-autoplay="true"></div>

留出第一组时，A 在其余两组平均误差为 $(1+7)/2=4$，B 为 $(4+2)/2=3$，所以选 B。回到第一组，记下 B 的 4，即使此时发现 A 在这一组更好，也不能临时换人。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>留出第三组，外层该记几分钟？</strong>
  <button type="button" data-correct="true" data-why="前两组都支持 A，第三组必须评价 A。">7</button>
  <button type="button" data-why="这等于偷看外层答案后才选 B。">2</button>
  <output aria-live="polite"></output>
</div>

## 为什么一个答案是 3，另一个是 5？ { #derive }

看完全部行再选，A 的均值为 3，B 为 $10/3$，赢家是 A。若把赢家的这份成绩当作独立评测，选拔和打分就复用了证据。轮流遮住一行时，选择依次为 B、B、A。评价程序的外层均值为 $(4+4+7)/3=5$。

这两个数对应不同问题。5 估计用两组数据挑规则后在新组上的表现。用全部三组重新选择并交付的固定规则 A，其未来误差仍然未知。两者相差的 2 分钟不能当成一个通用的偏差修正量。

**真正需要训练时，再嵌入一层。** 每轮保留一个外层测试折。把余下的数据再切成内部训练和验证折，逐候选从头拟合填补值、标准化和模型。按内部验证均值选配置，在全部外层训练数据上重拟合一次，最后才交给外层测试折评分。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>外层测试集没动过，能在内部切分前先用所有外层训练行填补缺失吗？</strong>
  <button type="button" data-why="内部选拔也要模拟只用过去信息的过程。">可以，外层安全就足够</button>
  <button type="button" data-correct="true" data-why="验证折的信息参与了训练折的特征变换。">内部评估仍会泄漏</button>
  <output aria-live="polite"></output>
</div>

## 拿到外层分数后，又换了一批模型呢？ { #research }

反复看外层结果再改候选，相当于又用外层做了一次选择。保留独立的最终评测，或者预先固定整个流程。外层训练集互相重叠，不能把折数直接当作独立重复次数。回看[验证冠军](../BASICS/12.md#selection)与[嵌套交叉验证示例](https://scikit-learn.org/stable/auto_examples/model_selection/plot_nested_cross_validation_iris.html)。

## 最后用 Python 核对

```python
from statistics import mean
rows = [(1, 4), (1, 4), (7, 2)]
outer = []
for i, held in enumerate(rows):
    rest = rows[:i] + rows[i+1:]
    scores = list(map(mean, zip(*rest)))
    choice = scores.index(min(scores))
    outer.append(held[choice])
    print(i+1, "AB"[choice], held[choice])
print(min(map(mean, zip(*rows))), mean(outer))
```
