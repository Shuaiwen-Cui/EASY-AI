# 线性回归与损失函数

同一组残差 $r_i=y_i-\hat y_i$ 可以产生不同的模型排名。绝对损失随距离线性增长，平方损失放大大残差的影响。

$$
\ell_1(r)=\lvert r\rvert,\quad\ell_2(r)=r^2
$$

图中两条直线为 $\hat y=2x$ 和 $\hat y=x+2$。只移动第五个观测，比较两种损失下的排序变化。

<div data-ai-demo="lines" data-autoplay="true"></div>

## 从残差到损失

在 **11** 处暂停。第五个点到实线和虚线的距离分别为 1 和 4。按绝对值算，第二次错误是第一次的 4 倍。平方以后，代价就变成了 16 倍。把所有点的代价相加再除以样本数，就得到两种平均误差。

$$
\begin{aligned}
\mathrm{MAE}&=\frac1n\sum_i |y_i-\hat y_i|,\\[3pt]
\mathrm{MSE}&=\frac1n\sum_i (y_i-\hat y_i)^2.
\end{aligned}
$$

$y_i$ 是第 $i$ 次实测时间，$\hat y_i$ 是预测时间。若一次高估 2 分钟，另一次低估 2 分钟，直接相加就抵消了。取绝对值让两次各算 2 分钟误差，平方则让它们各算 4 平方分钟。前一种叫平均绝对误差，后一种叫均方误差。

## 模型排名的反转条件

先把第五个点移到 **7**。虚线准确穿过这个点，但另五个点的平方误差之和，实线只有 4，虚线却有 20。设第五个点的高度为 $t$，只需要比较下面两个总和。

$$
\begin{aligned}
6\,\mathrm{MSE}_{实}&=4+(t-10)^2,\\
6\,\mathrm{MSE}_{虚}&=20+(t-7)^2.
\end{aligned}
$$

把实线的总和减去虚线的总和。两边都有一项 $t^2$，相减时正好消掉。

$$
\begin{aligned}
&6(\mathrm{MSE}_{实}-\mathrm{MSE}_{虚})\\
&=4-20+(100-49)\\
&\quad{}+(-20+14)t\\
&=35-6t.
\end{aligned}
$$

当 $t$ 低于 $35/6\approx5.83$，虚线的 MSE 更低。点击 **5** 验证，此时虚线的 MSE 为 4，实线约为 4.83。MAE 却仍然偏爱实线，分别是 1.67 和 1.50。比较两条线时，请在同一种指标内比较。

<div class="ai-quiz" role="group" aria-label="理解自测">
  <strong>把第五个点继续降到 0，虚线能赢得 MAE 吗？</strong>
  <button type="button" data-why="先看另外五个点，虚线的绝对误差总和已经落后 4。">能</button>
  <button type="button" data-why="两个预测相差 3，第五个点最多为虚线追回 3，补不上其余五个点落后的 4。" data-correct="true">不能</button>
  <output aria-live="polite"></output>
</div>

## 最小二乘拟合

上一张图只能二选一。现在保持相同的六个观测值，允许调整斜率 $w$ 和截距 $b$。青色虚线固定为 $2x$，紫线每帧重新求解。把第五个点从 11 移到 5，留意其他五条橙色误差线也在变。

<div data-ai-demo="b07" data-autoplay="true"></div>

青点是六个观测的平均位置，横坐标固定为 3.5。记残差为 $r_i=y_i-wx_i-b$。把截距增加一点，所有残差都减少同样的量，所以平方和对截距的导数是 $-2\sum_i r_i$。

固定斜率，把线向上或向下移，直到正负残差之和为零。这给出 $b=\bar y-w\bar x$，所以拟合线穿过样本中心。再绕中心转动直线，把 $b$ 代回平方和，令 $u_i=x_i-\bar x$、$v_i=y_i-\bar y$。这时残差变成 $v_i-wu_i$。平方和对 $w$ 的导数为 $-2\sum_i u_i(v_i-wu_i)$。令它为零，整理得到

$$
w=\frac{\sum_i (x_i-\bar x)(y_i-\bar y)}{\sum_i (x_i-\bar x)^2}.
$$

横坐标在这里始终为 1 到 6，分母为 17.5。第五个点的高度每降低 1，分子就减少 $5-3.5=1.5$，斜率减少 $1.5/17.5$。若所有横坐标都一样，分母为零，无法唯一确定斜率。

<div class="ai-quiz" role="group" aria-label="直线怎样整体移动">
  <strong>把六个观测值全部加 3，再用带截距的最小二乘拟合同一批横坐标。新直线会怎么变？</strong>
  <button type="button" data-why="斜率比较不同位置的高度差。所有点一起升高，任意两点之间的高度差没有改变。">斜率加 3</button>
  <button type="button" data-why="原直线会让每个残差都多 3，正负残差之和就不再是 0 了。">斜率和截距都不变</button>
  <button type="button" data-correct="true" data-why="每个观测和平均高度都加 3，中心化后的值不变。把直线抬高 3，六条误差线就全回到原长度。">斜率不变，截距加 3</button>
  <output aria-live="polite"></output>
</div>

[最小二乘与线性回归](https://d2l.ai/chapter_linear-regression/linear-regression.html)

## 沿梯度迭代更新 { #algorithm-07 }

把第五个观测固定在 11 分钟。这次从水平线出发。左边看哪几段橙线缩短，右边看同一次调整让整体误差下降多少。先停在第 1 步，再跳到第 6 步。

<div data-ai-demo="b07b" data-autoplay="true"></div>

始终让线穿过中心 $(3.5,43/6)$。这样只需调斜率 $w$，截距自动变成 $43/6-3.5w$。水平线对短路程估得太高，对长路程估得太低，所以转陡一点会同时帮到两端。

右边每个位置代表一条线。横坐标是斜率，纵坐标是六个残差平方的平均值。每次取当前位置的导数，乘 0.1 后从斜率里减掉。第一步从 0 走到约 1.117，最后两步的点几乎挨在一起。**步幅缩小，是因为曲线变平了。** [下一讲推导这个更新规则](../MACHINE_LEARNING/descent.md)。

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

`y5=11` 时两条线的 MSE 分别为 0.83 和 6.00。这里比较的是两条固定的候选线。如果允许重新拟合，移动一个点还会改变斜率和截距。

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

## 常数预测下的均值与中位数

取三个目标值 0、0、9。若固定预测为 $c$，平方误差总和为 $2c^2+(9-c)^2$，导数为 $6c-18$。在均值 3 处，导数由负转正，总和最小。

绝对误差总和在 $0\le c\le9$ 时是 $9+c$。从 0 向右，每走一步，离两个 0 都更远，只离一个 9 更近。往左走则三个距离都增加。因此 MAE 选择中位数 0。把 9 改成 90，均值移到 30，中位数仍为 0。

### 从噪声分布到稳健估计 { #robust }

继续用 $0,0,9$。紫线是三个样本的损失之和，青点标出极小值。橙点是当前预测 $\mu$。下方三条横柱表示各样本对 $\mu$ 的导数，向左为负，向右为正。

<div data-ai-demo="influence" data-autoplay="true"></div>

固定 $\mu=0.5$。记 $r=\mu-y$，这里残差取预测减观测，便于直接对 $\mu$ 求导。平方损失 $r^2/2$ 的三项导数为 $0.5,0.5,-8.5$，总和为负，梯度下降会增大预测。Huber 损失在 $|r|\le1$ 时保留二次曲线，外侧沿切线线性延伸。

$$
\begin{aligned}
\ell'(r)&=\max(-1,\min(1,r))\\
L'(0.5)&=0.5+0.5-1=0
\end{aligned}
$$

三个估计分别是均值 3、中位数 0 和 Huber 解 0.5。在绝对值的折点，图中取次梯度 0。判定最小值要检查总次梯度集合是否包含 0，单看所选的一个数可能误判。

**为何损失与概率有关？** 假设观测独立且共享位置参数，把噪声密度写成 $p(r)\propto e^{-\ell(r)}$。尺度固定时，最小化损失和就等于最大化[似然](../PRINCIPLES/likelihood.md)。平方项对应高斯噪声，绝对值对应拉普拉斯噪声。Huber 模型中央像高斯，尾部按指数衰减。斜率封顶限制了异常响应的影响，极端输入仍可能通过特征乘子放大权重梯度。

[学习率如何改变拟合过程 →](../MACHINE_LEARNING/descent.md) · [回归指标](https://scikit-learn.org/stable/modules/model_evaluation.html)

**专题延伸**　[把一条线固定下来，怎样用新误差给下次预测画个范围？](../TOPICS/conformal.md)

## 平均差不到一分钟，算做得好吗？ { #r2 }

[回到第一幅图](#figure-lines)，把第五个点设为 11。实线 $2x$ 的六个误差有五个大小为 1，另一个为 0。平方误差和为 5，均方根误差 $\mathrm{RMSE}=\sqrt{5/6}\approx0.913$ 分钟。开平方让单位回到分钟。若原来的时间几乎没有波动，错这么多也可能很糟。

**决定系数** $R^2$ 用同一批观测的平均值作参照。这里均值为 $43/6$，总离差平方和为 $377-43^2/6=413/6$。

$$
\begin{aligned}
R^2&=1-\frac{\sum_i(y_i-\hat y_i)^2}{\sum_i(y_i-\bar y)^2}\\
&=1-\frac{5}{413/6}\approx0.927.
\end{aligned}
$$

它表示相对这个常数参照，平方误差减少了约 92.7%。测试时如果比这个参照更差，$R^2$ 可以为负。所有真实值相同时分母为零。计算指标时可用测试标签的均值做参照，但若想部署一个固定预测器，它只能用训练数据拟合。

**多一列输入会怎样？** 若同时使用街区数和路口数，把每条记录写成一行 $(1,x_1,x_2)$，堆成矩阵 $X$。常数列负责截距。沿每列分别求导并令导数为零，得到正规方程 $X^\top Xw=X^\top y$。若路口数恰好总是街区数的两倍，把第一项斜率加 2、第二项减 1，预测完全不变。这叫完全共线性。此时最小二乘解不唯一，可以用[奇异值分解](../BASICS/svd.md)理解缺失的方向，或看[岭回归](../BASICS/12.md)怎样约束权重。

**进阶选读**　[误差分数相同，把线弯一下为什么会有相反结果？](../MACHINE_LEARNING/residuals.md)

<div class="ml-next" markdown>

只知道当前的损失和斜率，怎样逐步接近最优解？

[回归与分类](../ROUTES/ml.md#core-3) [梯度下降 :material-arrow-right:](../MACHINE_LEARNING/descent.md)

</div>
