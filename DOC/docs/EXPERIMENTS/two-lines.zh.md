# 比较两条直线

两条直线和其余五个点保持不动，只移动橙色的第五个点。**哪一个位置会让两种误差指标选出不同的赢家？** 实线预测 10，虚线预测 7，短竖线标出两者与观测值的距离。

<div data-ai-demo="lines" data-autoplay="true"></div>

## 同一个误差，付多少代价？

在 **11** 处暂停。第五个点到实线和虚线的距离分别为 1 和 4。按绝对值算，第二次错误是第一次的 4 倍。平方以后，代价就变成了 16 倍。把所有点的代价相加再除以样本数，就得到两种平均误差。

$$
\mathrm{MAE}=\frac1n\sum_i |y_i-\hat y_i|,\qquad
\mathrm{MSE}=\frac1n\sum_i (y_i-\hat y_i)^2
$$

## 找到判断翻转的瞬间

先把第五个点移到 **7**。虚线准确穿过这个点，但另五个点的平方误差之和，实线只有 4，虚线却有 20。设第五个点的高度为 $t$，只需要比较下面两个总和。

$$
6(\mathrm{MSE}_{实}-\mathrm{MSE}_{虚})=4+(t-10)^2-20-(t-7)^2=35-6t
$$

当 $t$ 低于 $35/6\approx5.83$，虚线的 MSE 更低。点击 **5** 验证，此时虚线的 MSE 为 4，实线约为 4.83。MAE 却仍然偏爱实线，分别是 1.67 和 1.50。比较两条线时，请在同一种指标内比较。

<div class="ai-quiz" role="group" aria-label="理解自测">
  <strong>把第五个点继续降到 0，虚线能赢得 MAE 吗？</strong>
  <button type="button" data-why="先看另外五个点，虚线的绝对误差总和已经落后 4。">能</button>
  <button type="button" data-why="两个预测相差 3，第五个点最多为虚线追回 3，补不上其余五个点落后的 4。" data-correct="true">不能</button>
  <output aria-live="polite"></output>
</div>

## 让模型自己找一条线

上一张图只能二选一。现在保持相同的六个观测值，允许调整斜率 $w$ 和截距 $b$。青色虚线固定为 $2x$，紫线每帧重新求解。把第五个点从 11 移到 5，留意其他五条橙色误差线也在变。

<div data-ai-demo="b07" data-autoplay="true"></div>

想让平方误差总和最小，先固定斜率，把线向上或向下移，直到正负残差之和为零。这给出 $b=\bar y-w\bar x$，所以拟合线穿过样本中心。再绕中心转动直线，把 $b$ 代回平方和，对 $w$ 求导并令它为零，得到

$$
w=\frac{\sum_i (x_i-\bar x)(y_i-\bar y)}{\sum_i (x_i-\bar x)^2}.
$$

横坐标在这里始终为 1 到 6，分母为 17.5。第五个点的高度每降低 1，分子就减少 $5-3.5=1.5$，斜率减少 $1.5/17.5$。若所有横坐标都一样，分母为零，无法唯一确定斜率。

[最小二乘与线性回归](https://d2l.ai/chapter_linear-regression/linear-regression.html)

## 运行实验

```python
x = [1, 2, 3, 4, 5, 6]
for fifth in [11, 7, 5]:
    y = [2, 5, 5, 9, fifth, 11]
    for slope, intercept in [(2, 0), (1, 2)]:
        predictions = [slope * value + intercept for value in x]
        d = [p - t for p, t in zip(predictions, y)]
        mse = sum(e**2 for e in d) / len(d)
        mae = sum(abs(e) for e in d) / len(d)
        print(f"y5={fifth}, slope={slope}, MSE = {mse:.2f}, MAE = {mae:.2f}")
```

`y5=11` 时两条线的 MSE 分别为 0.83 和 6.00。这里比较的是两条固定的候选线。如果允许重新拟合，异常点还会改变斜率和截距。

用同一批数据核对第二张图。把 `fifth` 从 11 改为 5，检查斜率变化是否等于上面的推导。

```python
from statistics import mean

x = [1, 2, 3, 4, 5, 6]
fifth = 11
y = [2, 5, 5, 9, fifth, 11]
dx = [v - mean(x) for v in x]
w = sum(d*(v - mean(y)) for d, v in zip(dx, y)) / sum(d*d for d in dx)
b = mean(y) - w*mean(x)
print(round(w, 3), round(b, 3))
```

## 60 秒面试练习

如果现在可以调模型，但只能输出一个常数，MSE 和 MAE 会选同一个数吗？

??? question "先口述，再展开核对"
    把标签简化成 0、0、9。平方误差总和是 $2c^2+(9-c)^2$，导数为 $6c-18$，所以最小值在均值 3。绝对误差总和在 $0\le c\le 9$ 时为 $9+c$，向右走会增加，在 0 左边往左走也会增加。因此 MAE 选择中位数 0。把 9 改成 90 再算一次，观察哪个最优点移动。

[下一实验 · 学习率如何改变拟合过程 →](../MACHINE_LEARNING/descent.md) · [回归指标](https://scikit-learn.org/stable/modules/model_evaluation.html)
