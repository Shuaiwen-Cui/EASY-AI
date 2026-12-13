# 吞吐更高，按时完成的请求反而更少？

两个版本各占用相同的设备时间。一个每秒完成 10 个请求，另一个能完成 12 个。若用户只接受 100 ms 内返回的结果，应该上线哪个？

## 把成功条件放回分母 { #intuition }

以下为四组假设的稳态观测窗口，每组 10 秒。假定请求同质、全部完成且输出正确，窗口边界没有净积压。每档只有两种延迟。紫色按时，青色超时。改变档位代表换一组观测，不能据此推出加并发就一定变慢。

<div data-ai-demo="goodput" data-autoplay="true"></div>

总吞吐用全部完成数除以窗口时间。**有效吞吐（goodput）**在这里只算按时且正确的请求。100 个里 99 个按时，有效吞吐是 9.9 次每秒。120 个里只有 84 个按时，反而降到 8.4。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>同样花费，哪个窗口的单次达标成本更低？</strong>
  <button type="button" data-correct="true" data-why="同样花费分摊到 99 次达标结果。">100 个完成的窗口</button>
  <button type="button" data-why="多出的完成数并未提高有效吞吐。">120 个完成的窗口</button>
  <output aria-live="polite"></output>
</div>

## 为什么 P99 为 80 ms 仍然有人等了 140 ms？ { #derive }

把请求延迟从小到大排好。本例使用最近秩法，从 1 开始取第 $\lceil0.99N\rceil$ 个。100 个请求里前 99 个为 80 ms，最后一个为 140 ms，P99 仍为 80 ms。120 个请求里第 119 个落在慢组，P99 为 180 ms。

**SLI 是测量量，SLO 是目标。** 若可靠性指标为 100 ms 内正确返回的请求比例，目标为至少 99%，100 个请求中有一个超时刚好达标。若另有 10 个请求被拒绝，就要按约定把符合条件的失败请求也计入分母，实际达标率变成 $99/110=90\%$。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>能把各副本的 P99 求平均当作全站 P99 吗？</strong>
  <button type="button" data-why="分位数只保留一个位置，其他请求怎样分布已经丢失。">可以</button>
  <button type="button" data-correct="true" data-why="要合并原始观测或可合并的分桶计数，再求分位。">不能</button>
  <output aria-live="polite"></output>
</div>

## 模型上线后，怎样发现它正在变差？ { #research }

把[特征可用时间](../BASICS/34.md)、模型与数据版本、请求长度一起记录。分组观察排队、错误、超时和显存。若总延迟升高，先比较同长度、同版本的请求，区分流量变化和模型退化。若服务很快但效果下降，还要等标签回流，核对[线上评估](../BASICS/36.md)。

**口头设计题。** 新版本吞吐增加 20%，能否扩大流量？先确认负载、硬件与正确率可比，再报告有效吞吐、尾部延迟和单位成本。预先规定小流量验证与恢复旧版本的条件。参阅 [Google SRE 的服务目标](https://sre.google/sre-book/service-level-objectives/)。

## 最后用 Python 核对

```python
from math import ceil
for n, timely, fast, slow in [(60, 60, 45, 150), (100, 99, 80, 140),
                              (120, 84, 90, 180), (140, 70, 95, 300)]:
    samples = [fast] * timely + [slow] * (n - timely)
    p99 = samples[ceil(0.99 * n) - 1]
    print(n / 10, sum(t <= 100 for t in samples) / 10, p99)
```
