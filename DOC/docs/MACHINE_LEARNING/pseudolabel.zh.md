# 没有答案的样本会帮忙，还是把错传下去？

把十一个样本按一个测量值排成一行，位置从 0 到 10。你只拿到首尾两条人工标签。位置 0 属于类别 0，位置 10 属于类别 1。中间的九个样本没有答案，它们能不能帮助分类？

## 先让标签每轮走一格 { #intuition }

半监督学习把有标签与无标签数据一起利用。这里采用一个简单的邻域传播规则，展示伪标签怎样进入下一轮。每个未标点只听紧邻的左右两点。只要有已知邻居且意见一致，就接受这个类别。无人发言或意见相反时暂不决定。每轮同时更新，已经填好的标签冻结。

<div data-ai-demo="pseudolabel" data-autoplay="true"></div>

上排是算法能看到的记录。粗框是人工标签，圆点表示待定。下排是仅供核对的真值，位置 0 至 2 为类别 0，其余为 1。算法绝不能读取这一排。停在第 3 轮，找第一处下划线。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>只标两端，位置 3 首次被填成什么？</strong>
  <button type="button" data-correct="true" data-why="位置 2 传来 0，而位置 4 尚未标注。">0</button>
  <button type="button" data-why="这是核对用的真值，尚未传到这里。">1</button>
  <output aria-live="polite"></output>
</div>

## 为什么全票通过也可能全错？ { #derive }

第 3 轮位置 3 得到错误的 0。第 4 轮它又把 0 交给位置 4。第 5 轮中点同时收到 0 和 1，只能保持待定。此时有八个伪标签，其中两个错误。覆盖率按九个原本未标的点计算为 $8/9$，已填伪标签的正确率为 $6/8$。

一票中的一票是 100%，却只有一个来源。相邻两次错误还来自同一条传播链。把自己的推断当成新证据，反过来强化原有错误，这是**确认偏差**的一种表现。

再从头开始，把位置 5 交给人工，得到 1。第一轮位置 4 就能拿到 1，第二轮位置 3 再拿到 1，恰好和左侧的 0 在正确位置相遇。这个效果依赖本例边界。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>若真值改成 0 至 4 属于类别 0，其余为 1，仍标位置 0、5、10，预测会跟着变吗？</strong>
  <button type="button" data-why="算法没看到隐藏真值如何改变。">会</button>
  <button type="button" data-correct="true" data-why="三个已知标签都相同，预测不变，但位置 3 和 4 现在会错。">不会</button>
  <output aria-live="polite"></output>
</div>

## 无标签数据什么时候能提供帮助？ { #research }

必须有额外假设。例如相似样本倾向同类，或者类别分界更可能落在稀疏地带。这里十一个点等距，特征本身没有标出分界。若用图传播，要检查[邻域图](geodesic.md)中是否有跨类捷径。若做自训练，常让当前模型给高置信样本打伪标签，再训练下一轮。两种方法都需要检查错误如何累积。

**验证方案。** 固定一批真实标注的验证样本。比较只用人工标签的基线与加入伪标签的模型，按类别分别报告覆盖和错误。如果在同样标注预算下挑哪些点送给人，问题就走向了[主动学习](../TOPICS/acquire.md)。参看[半监督学习方法](https://scikit-learn.org/stable/modules/semi_supervised.html)。

## 最后用 Python 核对

```python
for seeds in ({0: 0, 10: 1}, {0: 0, 5: 1, 10: 1}):
    labels = dict(seeds)
    for _ in range(5):
        old = dict(labels)
        for i in range(1, 10):
            votes = {old[j] for j in (i-1, i+1) if j in old}
            if i not in old and len(votes) == 1:
                labels[i] = votes.pop()
    errors = [i for i, v in labels.items() if v != int(i >= 3)]
    print(len(seeds), sorted(errors), 11 - len(labels))
```
