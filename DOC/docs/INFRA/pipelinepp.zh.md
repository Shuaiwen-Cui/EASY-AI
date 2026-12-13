# 四张卡排成流水线，为什么会有空泡？

把一张网络按层顺序切成四段，每段放一张卡。第一张卡刚拿到样本时，第四张卡还没有输入。等第一批样本走到第四张卡，第一张卡有没有下一批可做？

## 沿着相同编号斜着读 { #intuition }

只画前向，每阶段处理一个微批用一拍，传输暂不计。每行是一张卡，同一列代表同一时刻。斜纹是空泡。调大微批数量，留意两端的空白三角形。

<div data-ai-demo="pipelinepp" data-autoplay="true"></div>

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>四个微批何时全部完成？</strong>
  <button type="button" data-why="此时第四个微批才刚完成第一段。">第 4 拍</button>
  <button type="button" data-correct="true" data-why="第 4 拍完成首批，后面再用 3 拍。">第 7 拍</button>
  <output aria-live="polite"></output>
</div>

## 把三种切法放到同一个乘法里 { #derive }

**数据并行 DP** 沿样本切。每组拿不同的输入行，计算后同步梯度。**张量并行 TP** 沿矩阵维度切。以 $Y=XW$ 为例，沿输出列拆 $W$，各卡算出 $Y$ 的不同列；沿内积维拆，则每卡只有部分和，需要把它们相加。

**流水线并行 PP** 沿层切，跨阶段传递激活，反向传递激活的梯度。若有 $p$ 段、$m$ 个微批，首批用 $p$ 拍，其余每拍完成一个。共 $p(m+p-1)$ 个设备时间格，忙碌格有 $pm$ 个。

$$
U=\frac{m}{m+p-1}.
$$

这是一条理想的前向流水线。训练还要安排反向传播，先做完全部前向再反向和交错执行会有不同的激活驻留量。固定总批大小时，切得过细还会让矩阵乘太小，实际每拍耗时也变了。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>16 卡分成 TP=2、PP=4，其余用于 DP。每个数据副本一次处理 8 条，全局有几条？</strong>
  <button type="button" data-correct="true" data-why="每个副本需要 8 张卡，所以只有 2 个副本。">16</button>
  <button type="button" data-why="TP 和 PP 合作处理同一批输入。">128</button>
  <output aria-live="polite"></output>
</div>

## 一层比其他层慢两倍怎么办？ { #research }

若四段耗时为 1、1、2、1 ms，第一批用 5 ms，稳定后每 2 ms 才能完成一批。四批共 11 ms。先考虑按实测时间重新分层，再看跨卡传输量。只让其他三段更快，最慢一段仍会限制长期吞吐。

继续读 [GPipe](https://arxiv.org/abs/1811.06965) 与 [Megatron-LM](https://arxiv.org/abs/2104.04473)，找出它们分别怎样安排微批与设备分组。

## 最后用 Python 核对

```python
for m in (1, 4, 8):
    stages = 4
    ticks = m + stages - 1
    busy = stages * m
    print(m, ticks, busy, round(busy / (ticks * stages), 3))
```
