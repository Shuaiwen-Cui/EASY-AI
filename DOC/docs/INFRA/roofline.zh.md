# 如何判断 GPU 在等数据还是做计算？

同一层网络，处理一个输入要从显存读入一大块权重。一次处理多个输入时，如果同一块权重可以在片上重复用，数据搬运量就不必跟着输入数成倍增长。

## 把每秒能算多少和每秒能搬多少分开 { #intuition }

假想 GPU 的峰值是每秒 40 万亿次浮点运算，显存带宽 1 TB/s。每个输入要做 8 GFLOP。一个批次读取 4 GB 权重，另有每个输入 0.1 GB 的读写。全篇使用十进制单位。

<div data-ai-demo="roofline" data-autoplay="true"></div>

图中横轴是**算术强度**，即每搬运一字节做多少次浮点运算。橙点表示可达到的理论上界。青线随复用上升，紫线被设备算力封顶。下方两个耗时取较大值，才是这两条约束共同允许的最短时间。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>批大小 8，至少要多少时间？</strong>
  <button type="button" data-why="只计算了算术部分。">1.6 ms</button>
  <button type="button" data-correct="true" data-why="搬 4.8 GB 至少 4.8 ms，计算只需至少 1.6 ms。">4.8 ms</button>
  <output aria-live="polite"></output>
</div>

## 为什么两条线在 40 相交？ { #derive }

设运算量为 $F$，流量为 $Q$，峰值算力为 $P$，带宽为 $W$。执行时间至少为 $\max(F/P,Q/W)$。用运算量除以时间，得到 Roofline 性能界。

$$
F/t\le\min(P,W F/Q).
$$

交点强度为 $P/W=40$ FLOP/B。代入批大小 $b$，计算下界为 $0.2b$ 毫秒，搬运下界为 $4+0.1b$ 毫秒。令二者相等得到 $b=40$。本例两个 40 的单位不同，换一层网络，交点对应的批大小也会变。

**算子融合为什么有用？** 分两步算 $u=x+b$、$y=\max(u,0)$。若中间向量有一百万个 FP32 数，写回再读出共 8 MB。融合进一个内核并让中间值留在寄存器，就可能省掉这笔流量。运算次数几乎没动。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>已经达到算力上界，再翻倍带宽会提高这个上界吗？</strong>
  <button type="button" data-correct="true" data-why="两条约束中仍然是算力更紧。">不会</button>
  <button type="button" data-why="这只可能发生在带宽继续主导时。">会翻倍</button>
  <output aria-live="polite"></output>
</div>

## 为什么实测点会落在屋顶下方？ { #research }

CUDA 内核把并行工作分给线程块。片上寄存器、共享内存可以复用数据，但占用过多会限制同时驻留的线程块。访存不连续可能产生更多内存事务，小矩阵也可能没有足够并行工作。先测实际字节数和执行时间，再回看[分块注意力](../TOPICS/attention.md)如何减少中间读写。

延伸阅读 [NVIDIA 的 GPU 性能指南](https://docs.nvidia.com/deeplearning/performance/dl-performance-gpu-background/index.html)。

## 最后用 Python 核对

```python
for b in (8, 40, 64):
    work, traffic = 8 * b, 4 + 0.1 * b
    compute_ms, memory_ms = work / 40, traffic
    print(b, round(work / traffic, 2), compute_ms, memory_ms)
```
