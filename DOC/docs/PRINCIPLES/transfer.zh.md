# 迁移学习与冻结表示的信息上限

设冻结的编码器把两种输入映射为同一个 $z$，新任务却要求不同的标签。任何只依赖 $z$ 的确定性分类头都会给出相同结果。先检查信息是否保留，再判断保留的特征是否线性可分。

## 把四个输入挤到一条线上 { #intuition }

用 $x=\pm1$ 表示颜色，$y=\pm1$ 表示形状。表示层把两个数压成一个 $z$，分类头只读 $z$，非负就判为正。先设 $t=0$ 冻结旧表示，再增加 $t$，模拟允许表示向新任务偏移。

<div data-ai-demo="transfer" data-autoplay="true"></div>

四行共用一条横轴。纵向错开只为看清输入，竖直对齐就表示分类头收到完全相同的数。点内正负号是新任务的答案。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>在 t = 0 时，复杂分类头能超过 50% 吗？</strong>
  <button type="button" data-why="同一个输入经过确定函数仍只有一个输出。">可以，增加非线性</button>
  <button type="button" data-correct="true" data-why="每个表示值都对应等量的两类。">不能</button>
  <output aria-live="polite"></output>
</div>

## 信息已经丢了，还是读法不合适？ { #derive }

这与[同一张池化图对应两种前景](../DEEP_LEARNING/readout.md#derive)是同一个限制。可以先拿两张新任务标签不同的图，比较冻结网络在各层的输出。如果差异在池化后才消失，就可以试着从池化前接出预测头。若两份特征仍不同，才值得继续检查分类头的能力。

按图中行序，四个表示值是 $-1,1-2t,2t-1,1$。当 $t=0$ 时，按 $z$ 分组，每组都有一个正例、一个负例。任何只读取 $z$ 的确定分类器都最多答对两题。这给出了冻结表示的上界。

当 $t=0.2$，按横坐标从小到大读，新标签是负、正、负、正。四点已经互异，查表可以全对，单阈值却无法分开交替的标签。图中的零阈值仍只对两题。**线性探针表现差，不能单凭这一点断定信息已丢失。**

当 $t=0.5$，中间两点重合于零，同分判正，所以答对三题。超过 0.5 后新任务全对，原先靠符号解决的旧任务却退步了。这条手工选定的路径展示了遗忘的一种机制，真实微调的更新由梯度决定。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>哪个位置能靠更灵活的头把四个样本全部分开？</strong>
  <button type="button" data-correct="true" data-why="四个数互不相同。">t = 0.2</button>
  <button type="button" data-why="不同答案已经压成同一个数。">t = 0</button>
  <output aria-live="polite"></output>
</div>

## 新任务只有少量标签，先改哪一层？ { #research }

先冻结比较简单头和较灵活的头，再在相同划分上逐步解冻，监测新旧任务的验证误差。若训练全对而验证差，查表的成功并不能保证泛化。还要检查[数据增强](../TOPICS/augmentation.md)有没有抹掉目标所需的差异。

## 最后用 Python 核对

```python
from itertools import product
for t in (0, 0.5, 1):
    old = new = 0
    for x, y in product((-1, 1), repeat=2):
        z = (1 - t) * x + t * y
        pred = 1 if z >= 0 else -1
        old += pred == x
        new += pred == y
    print(t, old, new)
```

<div class="dl-next" markdown>

旧表示限制了新任务。若训练时直接用一句描述来约束图像特征，会保留哪些差异？

[学习信号与迁移](../ROUTES/dl.md#supervision) [图文对比学习与 CLIP :material-arrow-right:](../TOPICS/clip.md)

</div>
