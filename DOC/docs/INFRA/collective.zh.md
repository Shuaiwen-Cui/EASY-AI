# 四张卡各算一部分，怎样得到同一个梯度？

数据并行让每张卡保留同一个模型的副本，各自对不同样本算梯度。若直接各更新一次，副本就可能走向不同方向。怎样让它们像处理同一大批数据那样共同更新？

## 沿环追踪第一列 A { #intuition }

每行是一张卡，每列是 1 MB 的梯度块。为看清过程，假设同一块里所有元素都相同，只显示一个代表数。每轮同时向下一张卡发送一个块。

<div data-ai-demo="collective" data-autoplay="true"></div>

在 A 列，G0 把 1 发给 G1，G1 把和 3 发给 G2，G2 再把 6 发给 G3，加上 4 得到 10。其他三列从不同位置同时出发。青色代表求和结束，紫色是后续收到的完整副本。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>第 3 轮结束，可以让每张卡直接更新整个副本吗？</strong>
  <button type="button" data-why="全局已有所有结果，但还分散在四处。">可以</button>
  <button type="button" data-correct="true" data-why="每张卡只有一个完整的和。">不行</button>
  <output aria-live="polite"></output>
</div>

## 为什么总发送量小于两份梯度？ { #derive }

**ReduceScatter** 把求和后的向量分散存储。**AllGather** 再用三轮把完整分块传给其他卡，收到的值直接覆盖旧值。这两步合起来就是这里的求和 AllReduce。若每卡样本数相同且传的是局部均值，最后除以 4 得到 2.5。

总梯度 $M$ 字节，$N$ 卡均分，每轮发送 $M/N$。每阶段需要 $N-1$ 轮，每卡两阶段发出的字节总数为

$$
V=2(N-1)M/N.
$$

本例每卡发送 6 MB，也接收 6 MB。假设全双工、链路均衡，每轮启动时间 $\alpha$，带宽 $W$，近似耗时为 $2(N-1)\alpha+V/W$。很多小梯度分开同步会重复支付启动时间，合成桶可以减少启动次数，桶太大又会延迟首批通信。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>两卡分别处理 1、3 个样本，梯度均值为 2、6。全局均值是多少？</strong>
  <button type="button" data-correct="true" data-why="总和是 2 加 18，除以 4。">5</button>
  <button type="button" data-why="直接平均让较小的批次权重过大。">4</button>
  <output aria-live="polite"></output>
</div>

## 卡数增加，为什么每步反而更慢？ { #research }

固定全局批大小时，每卡计算量下降，通信轮数却会上升。检查最慢的卡何时开始同步、多少传输被反向计算遮住。若一张卡因长序列迟到，其他卡在通信调用中等待，增加链路带宽也未必有效。

环形是实现方式之一，集合通信的语义可查 [NCCL 集合操作](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html)。继续看[分片](sharding.md)为什么可以先只保留求和后的部分。

## 最后用 Python 核对

```python
a = [[i + 1] * 4 for i in range(4)]
for t in range(6):
    sent = [(i - t) % 4 for i in range(4)]
    values = [a[i][j] for i, j in enumerate(sent)]
    for i, j in enumerate(sent):
        row = a[(i + 1) % 4]
        row[j] = row[j] + values[i] if t < 3 else values[i]
    if t in (2, 5):
        print(t + 1, a)
```
