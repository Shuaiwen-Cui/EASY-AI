# 残差结构与模型设定

两组数据都以 $\hat y=4+2x$ 拟合，MAE、MSE 和 $R^2$ 都相同。这些汇总值无法说明残差是否随输入系统性变化。

## 条件均值与条件波动 { #intuition }

$$
e_i=y_i-\hat y_i
$$

| 输入 | 直线预测 | 甲的两次观测 | 乙的两次观测 |
|---:|---:|---:|---:|
| 1 | 6 | 7, 7 | 7, 5 |
| 2 | 8 | 6, 6 | 10, 6 |
| 3 | 10 | 11, 11 | 11, 9 |

残差取实际值减预测值。它在零线上方表示模型低估，在下方表示高估。图中同一位置的两次观测左右略微错开，便于看清。先把弯曲比例停在 0，切换甲乙。

<div data-ai-demo="residuals" data-autoplay="true"></div>

甲的两端全部低估，中间全部高估。乙在每个位置都有正负相反、绝对值相等的残差。只报总分会把这两种情形混在一起。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>若只关心条件均值，在哪组数据上有理由先试弯曲？</strong>
  <button type="button" data-correct="true" data-why="同一个输入重测两次，都朝相同方向偏。">甲</button>
  <button type="button" data-why="乙中间的误差幅度更大，但它们的平均值为零。">乙</button>
  <output aria-live="polite"></output>
</div>

## 为什么两条都是最小二乘直线？ { #derive }

甲的残差和为 $2-4+2=0$，输入乘残差再求和也是 $2-8+6=0$。乙的两项求和在每组内已抵消。因此移动截距或斜率都无法进一步降低平方和。两份数据的残差平方和均为 12，总离差平方和均为 28，所以 $R^2=1-12/28=4/7$。

换一个方向。把两端预测各提高 $t$，中间降低 $2t$，相当于加上 $t[3(x-2)^2-2]$。甲的残差全部缩成原来的 $1-t$ 倍。乙的每对误差从 $a,-a$ 变为 $a-c,-a-c$，平方和增加 $2c^2$。

$$
\begin{aligned}
\mathrm{MSE}_A&=2(1-t)^2,\\
\mathrm{MSE}_B&=2+2t^2.
\end{aligned}
$$

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>在乙的中间组，怎样预测能让两次观测的平方和最小？</strong>
  <button type="button" data-why="拟合一个点的同时，另一个点会错 4。">6</button>
  <button type="button" data-correct="true" data-why="10 和 6 的平均值是 8。">8</button>
  <output aria-live="polite"></output>
</div>

## 观察到结构以后，怎样防止自己看走眼？ { #research }

甲能拟合到零，只说明这六个点吻合。先在训练数据里提出弯曲假设，再用没参与挑选的数据比较误差。乙的中间两点分散更大，值得追加重复测量，检查误差方差是否随输入而变。两次重复不足以认定这个规律，更不能断言剩余波动都不可预测。

回到[回归损失](../EXPERIMENTS/two-lines.md)试着解释为什么拟合线通过样本中心。再看[多列特征](ridgepath.md)怎样让相同的预测对应不同系数。

## 最后用 Python 核对

```python
from statistics import mean
a = [7, 7, 6, 6, 11, 11]
b = [7, 5, 10, 6, 11, 9]
for t in (0, 1):
    pred = [4 + 2*x + t*(3*(x-2)**2-2) for x in (1, 1, 2, 2, 3, 3)]
    print(t, [mean((y-p)**2 for y, p in zip(data, pred)) for data in (a, b)])
```
