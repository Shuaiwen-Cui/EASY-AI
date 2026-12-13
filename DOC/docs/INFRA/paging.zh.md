# 显存还有空位，为什么接不了新请求？

生成时要为每个活跃序列保存过去的键和值。[KV 缓存](../TOPICS/kvcache.md)解释了为什么能省计算。现在换成服务端的问题，几十条长短不同的序列同时增长、退出，显存应该怎样分配？

## 空位置与可分配的页 { #intuition }

把可供 KV 使用的空间缩小为 24 个词元位置。A、B、C 分别已有 3、5、6 个词元，D 需要 4 个。每个方框是一页，一页只分给一个请求，暂不共享前缀。叉号留给本页主人继续增长，圆点是整页可分配的空间。

<div data-ai-demo="paging" data-autoplay="true"></div>

每页 8 个位置时，三个请求各占一页。实际使用 14 个，剩余 10 个分散在已占用的页里。切到每页 4 个位置，A、B、C 共占 5 页，还剩一页可以给 D。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>每页 4 个位置，现有三个请求的页内浪费是多少？</strong>
  <button type="button" data-why="其中 4 个仍是自由的一页。">10</button>
  <button type="button" data-correct="true" data-why="分别剩下 1、3、2 个。">6</button>
  <output aria-live="polite"></output>
</div>

## 从词元换算到真实字节 { #derive }

页大小为 $B$，长度为 $L_i$ 的请求占 $B\lceil L_i/B\rceil$ 个位置。逐条向上取整再求和。最后一页最多浪费 $B-1$ 个位置。用页表把连续的逻辑位置映射到可分散的物理页，便无需预留整条最长序列。

假设 32 层，每层 8 个 KV 头，每头维度 128，每个标量 2 字节。每词元同时存 K 和 V，字节数为 $2\times32\times8\times128\times2$，即 131072 字节或 128 KiB。图里的 24 个位置合计 3 MiB。实际还要扣除模型权重、临时工作区和页表。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>查询头不变，把 KV 头从 8 减到 4，缓存数据量怎样变化？</strong>
  <button type="button" data-correct="true" data-why="每个位置存储的键和值都减半。">减半</button>
  <button type="button" data-why="缓存里存的是 K 和 V。">不变</button>
  <output aria-live="polite"></output>
</div>

## 为什么不把每页缩到一个词元？ { #research }

越小的页能减少尾部浪费，但映射条目和分配操作会变多。真实系统还得看内核读取效率。共享相同前缀时，多个请求可以引用同一页，写入分叉处时需防止互相覆盖。比较吞吐时要固定长度分布，并同时报告等待时间。

参阅 [PagedAttention](https://arxiv.org/abs/2309.06180)。下一步再问[新请求什么时候进来](prefilling.md)。

## 最后用 Python 核对

```python
from math import ceil
for b in (1, 2, 4, 8):
    reserved = sum(b * ceil(n / b) for n in (3, 5, 6))
    free = 24 - reserved
    print(b, reserved - 14, free, free >= b * ceil(4 / b))
```
