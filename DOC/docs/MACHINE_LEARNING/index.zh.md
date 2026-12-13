# 混淆矩阵与误判代价

在 100 个样本中只有 2 个正例时，全部判负就有 98% 的准确率，召回率却为零。要评价决策，先分开计算漏报和误报。

$$
C=c_{\rm FN}\,\mathrm{FN}+c_{\rm FP}\,\mathrm{FP}
$$

移动阈值，沿分数轴追踪跨过边界的样本。观察混淆矩阵中哪两格交换了计数，以及总成本是否下降。

<div data-ai-demo="classification" data-autoplay="true"></div>

## 阈值与混淆矩阵

按分数从高到低排序，方块表示正类，圆点表示负类。前四个分数为 0.90、0.80、0.60、0.40，其中第一和第四个样本为正。其余 96 个负例的分数均不超过 0.24。规定得分大于等于阈值时判正。

| 阈值 | TP | FP | FN | TN | 准确率 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 0.95 | 0 | 0 | 2 | 98 | 98% |
| 0.85 | 1 | 0 | 1 | 98 | 99% |
| 0.75 | 1 | 1 | 1 | 97 | 98% |
| 0.40 | 2 | 2 | 0 | 96 | 98% |

## 精确率与召回率的归一化方向

$$
\begin{aligned}
\mathrm{Precision}&=\frac{TP}{TP+FP}\\
\mathrm{Recall}&=\frac{TP}{TP+FN}
\end{aligned}
$$

精确率按预测为正的样本归一化，召回率按真实正类归一化。阈值从 0.95 降到 0.40 时，召回率从 0 变为 1。前一个阈值没有判正样本，精确率的分母为零，报告时应说明处理约定。

## 决策的成本函数

若漏报代价为 10，误报代价为 1，阈值 0.95 和 0.40 的总成本分别为 20 和 2。准确率完全相同，成本相差十倍。

<div class="ai-quiz" role="group" aria-label="反过来，漏报成本为 1、误报成本为 10，比较 0.85 与 0.40，哪个阈值成本更低？">
  <strong>反过来，漏报成本为 1、误报成本为 10，比较 0.85 与 0.40，哪个阈值成本更低？</strong>
  <button type="button" data-correct="true" data-why="一次漏报成本为 1，另一个阈值有两次误报。">0.85</button>
  <button type="button" data-why="两次误报的成本为 20。">0.40</button>
  <output aria-live="polite"></output>
</div>

## 带拒绝选项的分类 { #review-cost }

允许模型把样本交给准确的外部复核，单次复核成本为 $c$。令 $p$ 为真实条件正类概率，误报成本 10，漏报成本 15。三个动作的期望成本为

$$
\begin{aligned}
R_+&=10(1-p)\\
R_-&=15p\\
R_{\rm review}&=c.
\end{aligned}
$$

<div data-ai-demo="b10a" data-autoplay="true"></div>

[直接判正](?lab=b10a&x=6&mode=1#figure-b10a) · [允许复核](?lab=b10a&x=6&mode=0#figure-b10a) · [左交点](?lab=b10a&x=2&mode=0#figure-b10a) · [节省最大](?lab=b10a&x=4&mode=0#figure-b10a) · [右交点](?lab=b10a&x=7&mode=0#figure-b10a) · [三者等价](?lab=b10a&x=4&mode=2#figure-b10a)

二分类的最低风险是两条斜线的下包络。交点在 $p=0.4$，风险为 6。加入成本 $c=3$ 的复核后，只有当两条斜线都高于 3，即 $0.2<p<0.7$ 时，复核才严格占优。若预算只够复核一个样本，应最大化 $\min(R_+,R_-)-c$。详见 [Franc 等人的拒绝分类框架](https://jmlr.org/papers/volume24/21-0048/21-0048.pdf#page=4)。

<div class="ai-quiz" role="group" aria-label="复核成本为 3，哪一个样本的预期节省最大？">
  <strong>复核成本为 3，哪一个样本的预期节省最大？</strong>
  <button type="button" data-correct="true" data-why="最低直接风险为 6，节省 3。">40%</button>
  <button type="button" data-why="最低直接风险为 5，节省 2。">50%</button>
  <button type="button" data-why="最低直接风险为 4，节省 1。">60%</button>
  <output aria-live="polite"></output>
</div>

## F1 与真实成本

[F1](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.f1_score.html) 是精确率和召回率的调和平均。阈值 0.85 与 0.40 都得到 $F_1=2/3$，两者的错误构成完全不同。

$$
F_1=\frac{2TP}{2TP+FP+FN}.
$$

## 复算阈值边界

```python
scores = [90, 80, 60, 40] + [s for s in range(24, 0, -1) for _ in range(4)]
actual = {0, 3}
for cutoff in (95, 85, 75, 40):
    picked = {i for i, s in enumerate(scores) if s >= cutoff}
    tp, fp, fn = len(picked & actual), len(picked - actual), len(actual - picked)
    print(cutoff, tp, fp, fn, 100 - fp - fn, fp + 10 * fn)
```

## 类别先验与精确率

若负样本按相同得分分布扩增 10 倍，阈值 0.40 的真正例仍为 2，假正例从 2 增至 20。召回率保持 1，精确率降为 $2/22$。据此可比较 [ROC 与 PR](../BASICS/11.md)。

<div class="ml-next" markdown>

从高到低移动阈值，混淆矩阵里哪两格的计数只会增加或不变？

[评估与泛化](../ROUTES/ml.md#core-4) [ROC、PR 与校准 :material-arrow-right:](../BASICS/11.md)

</div>
