# 置换重要性与特征冗余

置换重要性衡量固定模型对某一列的依赖。若 $X_1=X_2$ 而预测函数只读取 $X_1$，置换第二列不会改变预测，重新训练时它却能完全替代第一列。

## 区分置换、删除和重新拟合 { #intuition }

下表是四条留出样本，恰好两列信号都与标签一致。把一列末行挪到开头，其余顺移。列里的 0 和 1 一样多，它与每行标签的对应关系变了。最后一帧才允许重新训练。

<div data-ai-demo="reliance" data-autoplay="true"></div>

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>把第二列全部移位，为什么一题都没错？</strong>
  <button type="button" data-why="原表里第二列可以单独预测全部四行。">第二列和标签无关</button>
  <button type="button" data-correct="true" data-why="第一列始终没动。">旧模型根本没有读它</button>
  <output aria-live="polite"></output>
</div>

## 三个操作分别在回答什么？ { #derive }

**置换一列。** 用原始准确率减去打乱后的准确率。移动第一列后预测变成 1、0、0、1，错两行，下降 0.5。真实评估要重复随机置换，报告平均下降和波动。本例完全随机置换时，每行有一半机会匹配，所以期望下降也为 0.5，但单次可以从 0 到 1。

**成组置换。** 单独打乱会制造两传感器互相矛盾的记录，模型可能从未见过。给两列用同一套新行号，保留它们之间的关系，同时切断整组与原标签的对应。这里下降仍为 0.5，含义变成模型对整组的依赖。

**删列重训。** 假设训练数据里也有同样的复制关系，去掉第一列再学，模型可改读第二列，四行又全对。第一列对当前模型很重要，却可以被替换。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>各删一列重训都不掉分，可以同时删掉吗？</strong>
  <button type="button" data-correct="true" data-why="两列都去掉后，只能看常数的规则在平衡表上最多对一半。">不能这样推出</button>
  <button type="button" data-why="单列实验每次都保留了另一列。">可以</button>
  <output aria-live="polite"></output>
</div>

## 如何设计一次可信的特征选择？ { #research }

先按实际使用的时间或对象划分。每一折只用训练部分选列和拟合，再用验证部分衡量损失与采集代价。选定流程后再看独立测试集。反复按测试重要性删列会泄漏测试信息。若问“改变传感器读数是否会改变真实结果”，还需要[因果假设](../TOPICS/causal.md)。

## 最后用 Python 核对

```python
from itertools import permutations
y = (0, 0, 1, 1)
def accuracy(pred):
    return sum(a == b for a, b in zip(pred, y)) / len(y)
for j in (0, 1):
    drops = []
    for order in permutations(range(4)):
        cols = [y, y]
        cols[j] = [y[i] for i in order]
        drops.append(1 - accuracy(cols[0]))
    print(j + 1, min(drops), sum(drops) / len(drops), max(drops))
```
