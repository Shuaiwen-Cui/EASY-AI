# 抽样分布与均值的不确定性

令 $D$ 为同一观测上的旧模型绝对误差减去新模型绝对误差。若 $D$ 等概率取 $3$ 或 $-1$，总体均值为 1，但单次样本均值可能为负。

## 独立样本量与分布宽度 { #intuition }

$$
\mathrm{Var}(\bar D)=\frac{\mathrm{Var}(D)}{n}
$$

随机抽一位司机，观察前不知道他的差值。这个由随机结果决定的数叫**随机变量**，记作 $D$。它的期望是 $(3-1)/2=1$。现在每次独立抽取一批司机，记下这一批的平均差值。反复换批次，平均数自己也有一个分布，叫**抽样分布**。

<div data-ai-demo="sampling" data-autoplay="true"></div>

横轴表示一整批的平均差值，橙柱表示打平或输。柱高按本帧的最高柱缩放，只在同一帧里比较相对概率。图中枚举了所有可能的胜场数。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>抽 4 人，只有 1 人受益，平均差值是多少？</strong>
  <button type="button" data-why="只数输赢次数会漏掉每次输赢的幅度。">−0.5</button>
  <button type="button" data-correct="true" data-why="3 减去三个 1 恰好抵消。">0</button>
  <output aria-live="polite"></output>
</div>

## 标准差和标准误分别在量什么？ { #derive }

四次抽取有 16 种等可能的先后顺序。全输有 1 种，恰好一胜有 4 种。打平或输的概率是 $5/16$。一般地，若 $n$ 人里 $k$ 人获益，总节省为 $3k-(n-k)$，所以

$$
\bar D=-1+4k/n.
$$

单人的差值离总体均值总是 2 分钟，方差为 4。对独立的差值求和，方差相加得到 $4n$。把总和除以 $n$，方差要除以 $n^2$。所以平均数的方差为 $4/n$，它的标准差叫**标准误**。

$$
\mathrm{SE}(\bar D)=2/\sqrt n.
$$

4 人时标准误为 1 分钟，16 人时只有半分钟。对单个司机的预测仍有原来的波动。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>从 2 人增到 4 人，标准误下降，打平或输的概率一定也下降吗？</strong>
  <button type="button" data-correct="true" data-why="从 25% 变成 31.25%，4 人时恰好打平的组合变多了。">不一定</button>
  <button type="button" data-why="方差缩小没有规定每个离散阈值的尾概率都单调下降。">一定</button>
  <output aria-live="polite"></output>
</div>

## 只拿到一份测试集怎么办？ { #research }

这里能精确计算，是因为事先指定了总体的两种结果和概率。真实评估往往只能看到一份样本。先判断谁与谁独立，再读[配对与分组自助法](pairedboot.md)。若重复记录来自同一司机，独立性假设就需要重新检查。

## 最后用 Python 核对

```python
from math import comb, sqrt
for n in (2, 4, 16, 32):
    ways = sum(comb(n, k) for k in range(n // 4 + 1))
    print(n, round(2 / sqrt(n), 3), round(ways / 2**n, 5))
```
