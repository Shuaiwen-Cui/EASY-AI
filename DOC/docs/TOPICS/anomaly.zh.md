# 协方差结构与异常检测

逐维阈值忽略特征间的相关性。马氏距离先按数据的协方差 $\Sigma$ 调整各方向的尺度，再度量样本离中心 $\mu$ 有多远。

## 矩形阈值与椭圆等距线 { #intuition }

$$
d^2=(x-\mu)^\top\Sigma^{-1}(x-\mu)
$$

左图是 150 次正常运行的读数，横轴温度，纵轴电流，相关系数约 0.91。另外加了三个方块：A 温度偏高而电流偏低，B 温度和电流都很高，C 温度偏低而电流偏高。紫色区域内判为正常，橙色表示报警。拖动阈值 $k$，再切换规则。

<div data-ai-demo="b18c" data-autoplay="true"></div>

“每个坐标 ±kσ”的区域是一个方盒。$k=3$ 时，它只抓到 B，A 和 C 的每个读数都只偏离均值 1.5 个标准差以内。“马氏距离”的区域是一个顺着斜线拉长的椭圆。$k=3$ 时三个都抓到，150 个正常点里只有 1 个误报。

右图是同一批数据白化之后的样子：先去掉两个读数的相关性，再把每个方向缩放到标准差为 1。椭圆变成了圆，A 和 C 远远落在圆外。

<div class="ai-quiz" role="group" aria-label="为什么 A 是异常">
  <strong>A 的温度和电流各自只偏离均值约 1.4σ。它为什么还会被马氏距离判为异常？</strong>
  <button type="button" data-correct="true" data-why="两个读数强相关，温度高时电流通常也高。A 温度高而电流低，正好落在数据最窄的方向上，马氏距离约为 6.8。">它违反了两个读数之间的相关关系</button>
  <button type="button" data-why="马氏距离用协方差做了标准化，单位大小不影响结果。">温度的单位比电流大</button>
  <button type="button" data-why="方盒和椭圆用的是同一组均值和协方差。差别在于是否考虑两个读数之间的关系。">估计均值时出了错</button>
  <output aria-live="polite"></output>
</div>

## 马氏距离从哪里来，阈值怎样定？ { #derive }

设正常数据的均值为 $\mu$，协方差矩阵为 $\Sigma$。**马氏距离**定义为

$$
d(x)=\sqrt{(x-\mu)^\top\Sigma^{-1}(x-\mu)}.
$$

把 $\Sigma$ 分解成 $LL^\top$（Cholesky 分解），令 $u=L^{-1}(x-\mu)$，则 $d(x)=\lVert u\rVert$。新坐标 $u$ 的两个分量互不相关、方差都为 1，这就是右图的白化。马氏距离就是白化后到原点的普通距离。

两个读数时，记标准化后的读数为 $z_1,z_2$，相关系数为 $\rho$，上式化为

$$
d^2=\frac{z_1^2-2\rho z_1z_2+z_2^2}{1-\rho^2}.
$$

A 的 $z=(1.40,-1.45)$，$\rho=0.91$。分子中 $-2\rho z_1z_2$ 是正的，约为 3.7，三项合计约 7.8。分母只有 0.17，于是 $d^2\approx45$，$d\approx6.7$。B 的 $z=(3.21,3.02)$ 虽然更大，但两个分量同号，交叉项抵消了大半，$d$ 只有 3.22。

若正常数据服从二维正态分布，使用真实均值与正定协方差衡量一个新样本时，$d^2$ 服从自由度为 2 的卡方分布，其尾部恰好是指数形式：

$$
P(d>k)=e^{-k^2/2}.
$$

$k=3$ 时误报率约为 $e^{-4.5}\approx1.1\%$，150 个点里预期约 1.7 个误报，图中是 1 个。反过来，实际中用有限数据估计参数时，这只是近似值，要用独立正常样本检查。若能接受的误报率为 $\alpha$，就取 $k=\sqrt{-2\ln\alpha}$。维度更高时，改用自由度为 $p$ 的卡方分位数。

$\mu$ 和 $\Sigma$ 要用确认正常的数据来估计。若训练数据里混进了故障，它们会把 $\Sigma$ 撑大，椭圆随之变大，反而把同类故障藏起来。数据不够干净时，可以改用稳健估计，例如最小协方差行列式（MCD）。

<div class="ai-quiz" role="group" aria-label="由误报率定阈值">
  <strong>二维正态数据，想把误报率定为 e⁻⁸ ≈ 0.034%，k 应取多少？</strong>
  <button type="button" data-why="由 e^(−k²/2) = e⁻⁸ 得 k²/2 = 8，不是 k² = 8。">约 2.8</button>
  <button type="button" data-correct="true" data-why="k²/2 = 8，所以 k² = 16，k = 4。">4</button>
  <button type="button" data-why="k = 8 时误报率是 e⁻³²，远小于目标。">8</button>
  <output aria-live="polite"></output>
</div>

### 两个方向都离中心一样远，为什么只报警一次？ { #verify }

最后一行反推理想模型下 1% 误报率所需的阈值。

```python
from math import sqrt, log

for rho in (0, 0.91):
    for a, b in [(1.4, -1.45), (1.4, 1.45)]:
        d = sqrt((a*a - 2*rho*a*b + b*b)/(1-rho*rho))
        print(rho, b, round(d, 3), d > 3)
print(round(sqrt(-2*log(0.01)), 3))
```

## 维度更高、数据随时间变化时 { #research }

**高维数据。** 有 $p$ 个读数时，协方差矩阵有 $p(p+1)/2$ 个参数，样本不够时估不准，求逆也不稳定。常见做法是先做[主成分分析](../BASICS/18.md)，在前几个主成分里算马氏距离，再加上**重构误差**，也就是点到主成分平面的距离。自编码器把这个平面换成可以弯曲的曲面，用重构误差作为异常分数。[孤立森林](https://doi.org/10.1109/ICDM.2008.17)换了一个角度：随机地切分数据，异常点往往只需很少几刀就能被单独切出来。

**时间序列。** 传感器读数前后相关。更好的做法是先预测下一个读数，再看实际值偏离预测多少。[卡尔曼滤波](kalman.md#research)里的新息 $z-\hat x^-$ 就是这样的残差，它在正常时应落在 $\pm2\sqrt{P^-+r}$ 以内。

**漂移和评估。** 传感器会老化，读数可能整体缓慢移动。可以用指数加权平均缓慢更新 $\mu$ 和 $\Sigma$，但在报警期间应暂停更新，免得把真实故障也学成正常。故障标签通常很少，常按报警预算定阈值，例如每台设备每天最多报警一次，再检查排在最前面的报警有多少是真的。更多方法可参考 [scikit-learn 的异常检测指南](https://scikit-learn.org/stable/modules/outlier_detection.html)。

<div class="ai-quiz" role="group" aria-label="传感器漂移">
  <strong>传感器老化，读数整体缓慢上移，μ 和 Σ 却一直用出厂时的估计。会发生什么？</strong>
  <button type="button" data-correct="true" data-why="整团数据离固定的中心越来越远，越来越多正常读数越过阈值。">误报越来越多</button>
  <button type="button" data-why="漂移让数据远离旧中心，先出现的是大量误报。">误报越来越少</button>
  <button type="button" data-why="马氏距离以 μ 为中心。μ 过时了，距离就会系统性偏大。">没有影响</button>
  <output aria-live="polite"></output>
</div>

[主成分分析](../BASICS/18.md) · [卡尔曼滤波](kalman.md) · [模型校准](../BASICS/calibration.md)
