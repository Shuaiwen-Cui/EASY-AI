# 把同一行复制八次，为什么区间会变窄？

接着[抽样分布](sampling.md)的行程问题。这次不知道总体的胜率。独立测试只收集到四位司机的记录。新模型的平均绝对误差少了 1 分钟。把表格复制八次，能更有把握地报告这个改进吗？

## 先配对，再确定重抽谁 { #intuition }

| 司机 | 旧误差 | 新误差 | 旧减新 |
|---|---:|---:|---:|
| A | 4 | 1 | +3 |
| B | 4 | 1 | +3 |
| C | 4 | 5 | −1 |
| D | 4 | 5 | −1 |

同一趟行程的两种误差必须一起移动。先在每行求差，再取均值，等价于配对重抽。**自助法**把这四行当作一个临时总体，每次有放回抽四次。比如抽到 A、A、C、D，均值仍为 1。抽到 C、D、C、D，均值为 −1。

<div data-ai-demo="pairedboot" data-autoplay="true"></div>

滑块只复制已有记录。上图把每一行都当独立来源，下图按司机抽取，同时保留该司机的全部行，司机被抽中两次时整组也出现两次。横轴都是平均节省分钟数，各图按自己的峰高缩放，横线连接两个分位点。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>表中有 32 行，实际有几个独立来源？</strong>
  <button type="button" data-why="只有来源独立，才能按独立样本计数。">32</button>
  <button type="button" data-correct="true" data-why="相同记录的副本完全相关。">4</button>
  <output aria-live="polite"></output>
</div>

## 为什么一条区间跨零，另一条没有？ { #derive }

在这份表的经验分布中，抽到 +3 和 −1 各占一半。重抽 $n$ 次后，只要知道 +3 出现了 $k$ 次，就知道平均值是 $-1+4k/n$。它出现的概率是 $\binom nk/2^n$。因此能直接枚举，无需等待随机模拟稳定。

按从小到大累加概率，第一次达到 2.5% 和 97.5% 的位置分别作为百分位区间的端点。按司机抽取时，四次全负和全正各占 $1/16$，区间是 $[-1,3]$。若误把副本当 32 个独立观察，区间变成 $[0.25,1.75]$，会产生错误的确定感。

**95% 描述的是构造方法的目标覆盖率。** 只有四个独立单位，经验分布可能根本看不到罕见情况。此百分位法的真实覆盖率未必接近 95%。图中 SE 是重抽均值的标准差，依赖于这份样本。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>司机行程数不同，“每位司机先取平均”与“所有行程一起平均”一定相同吗？</strong>
  <button type="button" data-correct="true" data-why="逐趟平均给出车更多的司机更大权重。">不一定</button>
  <button type="button" data-why="分组解决相关性，估计目标仍要单独指定。">一定</button>
  <output aria-live="polite"></output>
</div>

## 能用同一张表反复调参再重抽吗？ { #research }

如果先按测试集挑出赢家，再固定赢家重抽这张表，选择偏差已经进入数据。要评价整个调参程序，请看[嵌套交叉验证](nesting.md)。若目标是下一趟行程本身的范围，另见[预测区间](../TOPICS/conformal.md)。

复算采用离散分位数定义，不做线性插值。可对照 [SciPy 的 bootstrap 说明](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.bootstrap.html)比较不同区间构造法。

## 最后用 Python 核对

```python
from math import comb
def interval(n):
    def quantile(q):
        count = 0
        for k in range(n + 1):
            count += comb(n, k)
            if count >= q * 2**n:
                return -1 + 4 * k / n
    return quantile(0.025), quantile(0.975)
for repeats in (1, 8):
    print(repeats, interval(4 * repeats), interval(4))
```
