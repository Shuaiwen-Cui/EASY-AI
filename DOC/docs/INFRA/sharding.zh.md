# 训练显存与状态分片

十亿参数的模型，每个参数存两字节，权重只占 2 GB。为什么一张 12 GB 的卡还可能无法训练它？沿一次更新逐项盘点，先分清训练中需要保留的数和某一刻临时出现的数。

## 一份参数背后还有什么？ { #intuition }

采用一种具体的混合精度 Adam 方案。每个参数需要低精度权重 2 字节、梯度 2 字节、FP32 主权重 4 字节、一阶矩和二阶矩各 4 字节。后三项归入优化器组，共 12 字节。[Adam](../BASICS/23.md)用两个矩记录梯度的历史。

<div data-ai-demo="sharding" data-autoplay="true"></div>

设有四张卡。先只分优化器组，再分梯度，最后分工作权重。图里另计每卡激活 3 GB、工作区 1 GB，最后一档再预留 0.5 GB 层参数聚合缓冲区。条形图上方是状态，下方是同一时刻的估算总量。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>只分优化器组，每卡状态占多少？</strong>
  <button type="button" data-why="这要求所有状态都分片。">4 GB</button>
  <button type="button" data-correct="true" data-why="权重 2、梯度 2、优化器组 3。">7 GB</button>
  <output aria-live="polite"></output>
</div>

## 为什么分完还要再聚合？ { #derive }

设卡数为 $D$。本例中按每参数字节数算，普通数据并行为 16，ZeRO-1 为 $4+12/D$，ZeRO-2 为 $2+14/D$，ZeRO-3 为 $16/D$。对十亿个参数，数值直接对应十进制 GB。

如果每卡只保留四分之一的权重，却需要用完整的一层处理自己的样本，就在使用前通过 [AllGather](collective.md) 临时拼出这一层。算完后可以释放。反向时梯度经 ReduceScatter 交给负责相应分片的卡更新。完全分片的数据并行（FSDP）也要解决类似的聚合与释放时机问题。

若上一层还没释放就预取下一层，通信可能隐藏得更好，峰值也可能上升。本图假设所有列出的开销同时存在，忽略碎片、框架和通信库保留量。实际精度、主副本和优化器实现不同，16 字节会变。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>常驻状态从 16 降到 4 GB，峰值也一定降四倍吗？</strong>
  <button type="button" data-correct="true" data-why="这里还有激活、工作区与临时聚合，峰值为 8.5 GB。">不一定</button>
  <button type="button" data-why="状态只是峰值的一部分。">一定</button>
  <output aria-live="polite"></output>
</div>

### 分片之后的激活峰值 { #replaymemintro }

状态分片后，反向传播仍需要各层的前向信息。考虑 $N$ 层等宽链，每层反传只依赖本层输入和上游梯度。每 $d$ 层分一段，正向只保留各段入口。反向先从入口重算这一段其余输入，再逐层反传并释放。

<div data-ai-demo="replaymem" data-autoplay="true"></div>

每格是一份层输入，按行排列。紫格是保存的入口，橙格是最后一段刚重建的输入。此刻所有入口都还在，后续段的入口会依次释放，因此此时达到峰值。下图把两项堆叠起来。

$$
\begin{aligned}
M(d)&=N/d+(d-1),\\
F_{\mathrm{extra}}&=(N/d)(d-1).
\end{aligned}
$$

$M$ 只数同时保存的输入，$F_{\mathrm{extra}}$ 数整次反传额外执行的前向层数。取 $N=16,\ d=4$，保留 4 份、临时恢复 3 份，峰值 7 份，累计重算 12 层。若只留最初的入口，就会一次恢复其余 15 份。

连续近似下，$M'(d)=1-N/d^2$，最低点在 $\sqrt N$。再比较附近可整除的段长。这个结论依赖逐段完整重建的策略，未计梯度、工作区和额外分支。真实网络应根据每层激活字节数与重算耗时选择切分位置。

## 序列加长才出现 OOM，先查什么？ { #research }

固定参数量，对照不同序列长度和微批大小的峰值。若激活占主导，可以用**激活重计算**，前向只存部分边界，反向再算内部结果。也可减小微批再用[梯度累积](../BASICS/22.md)维持有效批大小。两者都可能增加耗时，均不能消除完整参数本身的占用。

对照 [ZeRO 原论文](https://arxiv.org/abs/1910.02054)与[混合精度](../TOPICS/precision.md)，再解释下一篇[张量并行](pipelinepp.md)为什么能让一层的计算本身也拆开。

## 最后用 Python 核对

```python
for stage in range(4):
    weights = 2 / (4 if stage >= 3 else 1)
    gradients = 2 / (4 if stage >= 2 else 1)
    optimizer = 12 / (4 if stage >= 1 else 1)
    state = weights + gradients + optimizer
    peak = state + 4 + (0.5 if stage == 3 else 0)
    print(stage, state, peak)
```
