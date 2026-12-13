# 连续四次正面，下次概率就是 1 吗？

你拿到一枚偏向未知的硬币，连续四次都是正面。两个人分别报出 1 和 0.75。先别争论谁算错了，问清他们在估计什么。

## 把数据钉住，横轴才是要猜的量 { #intuition }

设每次正面概率都是 $p$，给定 $p$ 后各次独立。若已知 $p=0.5$，看到这串结果的概率是 $1/16$。反过来，固定这串结果，让 $p$ 变化，得到**似然** $L(p)=p^4$。它比较不同参数对同一观测的支持程度。

<div data-ai-demo="likelihood" data-autoplay="true"></div>

紫色画似然，青色画加入先验后的后验密度。两条线各自除以自己的最大值，只比较位置和形状。横轴是参数，拖动控制的是四次中有几次正面。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>紫线在 1 处达到 1，能说参数必为 1 吗？</strong>
  <button type="button" data-why="即使硬币公平，四次正面也有 1/16 的概率。">能</button>
  <button type="button" data-correct="true" data-why="似然没有给参数分配概率，且图按峰高缩放。">不能</button>
  <output aria-live="polite"></output>
</div>

## 同一批数据，三个答案 { #derive }

**最大似然。** 记正面数为 $k$。指定顺序的似然是 $p^k(1-p)^{4-k}$。只记录次数会多一个组合数，与 $p$ 无关。把这串有序观测的似然取负对数，再除以 4 就是[平均二元交叉熵](../BASICS/09.md)。内部极值满足 $k/p=(4-k)/(1-p)$，所以估计为 $k/4$。全正或全反时直接看单调性，峰在边界。

**最大后验。** 先验选 Beta(2,2)，密度 $6p(1-p)$，表示更偏好中间的参数。由[贝叶斯公式](../BASICS/05.md)，后验正比于似然乘先验。两个指数各加 1，同样的求导得到峰值位置 $(k+1)/6$。四次正面时为 $5/6$。

**预测下一次。** 每个可能的 $p$ 都投一票，票重由后验给出。四次正面时后验正比于 $p^5(1-p)$。上面多乘一个 $p$，下面把总权重归一化。

$$
\frac{1/7-1/8}{1/6-1/7}=\frac34.
$$

这里用到 $\int_0^1 p^j\,dp=1/(j+1)$。一般地，对 Beta 分布取均值得到 $(k+2)/8$。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>四次正面后，用哪个数做贝叶斯预测？</strong>
  <button type="button" data-correct="true" data-why="这是对参数不确定性取平均的结果。">3/4</button>
  <button type="button" data-why="这是密度最高的位置，偏斜分布的均值可以在别处。">5/6</button>
  <output aria-live="polite"></output>
</div>

## 如果四次其实是同一次录像？ { #research }

复制一条记录三次没有增加独立证据。只看到一次正面时，后验为 Beta(3,2)，预测是 $3/5$。把同一来源的近重复样本分到训练集和测试集会制造类似错觉。回看[数据划分](../BASICS/03.md)，想想独立单位是什么。

## 最后用 Python 核对

```python
for n, k in [(4, 2), (4, 4), (40, 40)]:
    mle = k / n
    mode = (k + 1) / (n + 2)
    predictive = (k + 2) / (n + 4)
    print(n, k, round(mle, 4), round(mode, 4), round(predictive, 4))
```
