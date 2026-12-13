# 训练已经全对，逻辑回归为什么还在增大权重？

训练集中只有两点。$x=-1$ 对应标签 0，$x=1$ 对应标签 1。模型没有截距，分数是 $wx$。只要 $w>0$，用 0.5 作阈值就能全对。既然答案已经正确，训练还在优化什么？

## 从概率读出几率 { #intuition }

把分数送进 [Sigmoid](../BASICS/09.md)，得到 $p=1/(1+e^{-wx})$。正类概率为 0.8 时，正与负的比值为 $0.8/0.2=4$，这叫**几率**。移项可得几率等于 $e^{wx}$，再取自然对数。

$$
\log\frac{p}{1-p}=wx.
$$

所以 $x$ 增加 1，几率乘上 $e^w$。例如 $w=\ln 2$，几率从 1 变成 2，概率就从 $1/2$ 变成 $2/3$。

<div data-ai-demo="logodds" data-autoplay="true"></div>

滑块只展示整数权重，曲线按连续权重计算。$w=0$ 时两点都得到 0.5，约定平局都判正。比较 1 和 8 的正确数与交叉熵。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>原概率 0.8，几率翻倍后概率是多少？</strong>
  <button type="button" data-correct="true" data-why="几率从 4 比 1 变成 8 比 1。">8/9</button>
  <button type="button" data-why="有限倍数放大有限几率，仍有负类的可能。">1</button>
  <output aria-live="polite"></output>
</div>

## 完全分离时，最低点在哪里？ { #derive }

两个点分给正确类别的概率都为 $\sigma(w)$，平均交叉熵就是它的负对数。导数始终为负。

$$
\begin{aligned}
L(w)&=\log(1+e^{-w}),\\
L'(w)&=-1/(1+e^w).
\end{aligned}
$$

当 $w$ 趋向正无穷，损失趋近于零。任何有限的 $w$ 都还能再多走一点。这就是严格线性可分时，无惩罚逻辑回归的最大似然估计可能没有有限解的原因。

给平均损失加 $0.05w^2$，导数增加 $0.1w$。在 1 处总导数为负，在 2 处为正。青色曲线的谷底在两者之间，约为 1.63。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>再加入一条 x = 1、标签为 0 的记录，继续无限增大权重还有利吗？</strong>
  <button type="button" data-why="多数票不能抵消一项无限增大的损失。">有</button>
  <button type="button" data-correct="true" data-why="新记录分到的正确概率趋向零，损失发散。">没有</button>
  <output aria-live="polite"></output>
</div>

## 看到系数很大，先检查什么？ { #research }

先检查单位，再看是否有某列直接泄漏标签、少数类别被某个取值完全分开，或多列[近似共线](ridgepath.md)。用独立数据检查[校准](../BASICS/calibration.md)。训练集上的确定语气不等同于新样本的可信程度。

## 最后用 Python 核对

```python
from math import exp, log1p
for w in (0, 1, 2, 8):
    loss = log1p(exp(-w))
    print(w, round(loss, 5), round(loss + 0.05*w*w, 5))
```
