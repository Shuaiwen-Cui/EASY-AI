# 长提示词进来，正在生成的回答为什么卡住？

A 正在逐词输出，B 刚提交一段长提示。服务端要决定先读完 B 的输入，还是中途让 A 继续写。两位用户对“快”的感受并不相同。

## 两只时钟从同一刻开始 { #intuition }

**预填充（prefill）**处理提示词，建立 KV 缓存并得到首个输出的分布。**解码（decode）**用已有缓存继续生成。用 TTFT 表示从请求到达到首词返回的时间，用 ITL 表示相邻输出词元的到达间隔。

假设 A 刚输出，B 此时到达。B 有 8 个输入词元，每个花 1 ms，每块另花 1 ms 启动。每读完一块就让 A 解码一次，耗时 1 ms。最后一块结束即返回 B 的首词，忽略网络与采样开销。

<div data-ai-demo="prefilling" data-autoplay="true"></div>

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>整段处理时，B 和 A 谁先拿到下一个词元？</strong>
  <button type="button" data-why="A 必须等这一整块结束才开始计算。">A</button>
  <button type="button" data-correct="true" data-why="B 在 9 ms，A 在 10 ms。">B</button>
  <output aria-live="polite"></output>
</div>

## 分块换来的连续感，代价是多少？ { #derive }

每块 $k$ 个词元，块数 $n=8/k$。A 的每次间隔包含 B 工作的 $k+1$ 毫秒和自己的 1 毫秒。B 首词时间包含 8 毫秒有效工作、$n$ 次启动和中途插入的 $n-1$ 次 A 解码。

$$
\begin{aligned}
\mathrm{ITL}_A&=k+2,\\
\mathrm{TTFT}_B&=7+2n.
\end{aligned}
$$

若每块为 2，A 的最长间隔从 10 降至 4 ms。B 却要等 15 ms，比整段慢 6 ms。其中 3 ms 来自额外启动，3 ms 来自穿插的 A 解码。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>要求 A 间隔不超过 6 ms，B 首词不超过 12 ms，选哪种？</strong>
  <button type="button" data-correct="true" data-why="A 间隔 6 ms，B 首词 11 ms。">4</button>
  <button type="button" data-why="虽然 A 更流畅，B 首词却要等 15 ms。">2</button>
  <output aria-live="polite"></output>
</div>

## 真实系统也会一块接一块串行执行吗？ { #research }

[连续批处理](../BASICS/35.md)允许在不同迭代调整活跃请求。实际系统能把部分预填充与其他请求的解码放进同一批。预填充往往可同时处理较多位置，解码在小批时更容易受权重与缓存搬运限制。是否能互补取决于[算术强度](roofline.md)、批量和缓存空间。

图中故意分开运行以隔离等待原因。对照 [Sarathi-Serve](https://www.usenix.org/conference/osdi24/presentation/agrawal) 的调度方法。压测时另记排队时间、TTFT 和逐词间隔的分布，整段平均每词时间会掩盖一次长停顿。

## 最后用 Python 核对

```python
for k in (8, 2, 4, 1):
    now = 0
    emitted = [0]
    for _ in range(8 // k):
        now += k + 1
        first_b = now
        now += 1
        emitted.append(now)
    print(k, first_b, max(b - a for a, b in zip(emitted, emitted[1:])))
```
