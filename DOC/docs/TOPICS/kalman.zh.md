# 状态估计与卡尔曼滤波

状态估计的误差有两个来源。运动模型每步预测位移为 1，实际位移有随机偏差，连续积分会积累误差。传感器直接观测位置，但读数含噪声。怎样分配预测与观测的权重，才能让估计误差的方差最小？

**卡尔曼滤波**按两者各自的可信程度加权，每一步先预测、再纠正。这一篇先看它怎样跟踪小车，再推导权重从哪里来，最后看它怎样推广到真正的机器人。

## 预测一步，再用读数纠正一步 { #intuition }

下图的纵轴是小车偏离计划的距离。紫色虚线是计划，始终为 0。黑线是真实位置，橙点是传感器读数，青线是卡尔曼滤波的估计。拖动步数，再切换传感器的噪声。

<div data-ai-demo="b33c" data-autoplay="true"></div>

只按计划走，每步打滑的误差会累加起来。打滑相互独立时，方差每步加 $q$，走 $t$ 步后标准差为 $\sqrt{tq}$，所以灰色带像喇叭一样张开。卡尔曼估计的青色带只在开头几步变宽，之后宽度保持不变：每一步打滑带来的新不确定性，都被一次读数抵消掉一部分。

切到“很吵”，增益 $K$ 从 0.39 降到 0.22，估计更平滑，也更迟钝。切到“很准”，$K$ 升到 0.62，估计几乎贴着橙点走。第 10 步时，中等噪声下估计误差为 0.39，只信传感器为 1.26，只信计划为 3.08。

<div class="ai-quiz" role="group" aria-label="增益怎样变化">
  <strong>传感器从 σ = 1 换成 σ = 2，卡尔曼增益会怎样？</strong>
  <button type="button" data-why="读数更不可信，新读数在估计里的权重就该更小。图中 K 从 0.39 降到 0.22。" data-correct="true">变小</button>
  <button type="button" data-why="增益是读数所占的权重。读数越吵，越不该相信它。">变大</button>
  <button type="button" data-why="K = P⁻/(P⁻ + r) 里含有传感器方差 r，r 变了，K 也会变。">不变</button>
  <output aria-live="polite"></output>
</div>

## 为什么权重是 P⁻/(P⁻ + r)？ { #derive }

把模型写清楚。每步计划前进 $u$，打滑 $w_t\sim\mathcal N(0,q)$。传感器读数 $z_t$ 等于真实位置加噪声 $v_t\sim\mathcal N(0,r)$。

$$
\begin{aligned}
x_t&=x_{t-1}+u+w_t,\\
z_t&=x_t+v_t.
\end{aligned}
$$

**预测**：$\hat x^-=\hat x+u$，不确定性变大，$P^-=P+q$。**更新**：

$$
\begin{aligned}
K&=\frac{P^-}{P^-+r},\\
\hat x&=\hat x^-+K\,(z-\hat x^-),\\
P&=(1-K)\,P^-.
\end{aligned}
$$

这三行来自一个简单事实：预测给出 $\mathcal N(\hat x^-,P^-)$，读数给出 $\mathcal N(z,r)$，两个正态密度相乘后仍是正态分布。新的均值是两者按方差的倒数加权的平均，新的方差满足 $1/P=1/P^-+1/r$。下图固定预测为 $\mathcal N(0,1)$，拖动传感器的标准差。

<div data-ai-demo="b33d" data-autoplay="true"></div>

融合结果总落在预测和读数之间，而且比两者都窄。两份独立的信息合在一起，总比只用其中一份更确定。

回到上一节的小车。$q=0.25$，$r=1$，起点已知，$P=0$。第 1 步 $P^-=0.25$，$K=0.25/1.25=0.2$，$P=0.2$。之后 $K$ 逐步增大，最终停在满足 $P^-=P^-r/(P^-+r)+q$ 的稳态，解得 $P^-\approx0.64$、$K\approx0.39$，正是图中的读数。

<div class="ai-quiz" role="group" aria-label="融合两个正态分布">
  <strong>预测为 N(0, 1)，读数 z = 2，传感器方差也是 1。融合后的均值和方差是多少？</strong>
  <button type="button" data-why="均值算对了。方差满足 1/P = 1/1 + 1/1，所以 P = 0.5，比两者都小。">均值 1，方差 1</button>
  <button type="button" data-why="两边一样可信，K = 0.5，均值取中点 1。1/P = 1 + 1，P = 0.5。" data-correct="true">均值 1，方差 0.5</button>
  <button type="button" data-why="只有完全相信读数（K = 1）时均值才是 2。这里两边一样可信。">均值 2，方差 0.5</button>
  <output aria-live="polite"></output>
</div>

### 相关观测与有效信息量 { #corrstateintro }

同一时刻对同一标量状态读取 $n$ 次，先验方差取 1。把测量误差分解成共享的 $b$ 和各自独立的 $e_i$。它们与先验误差相互独立，均为零均值高斯变量，方差分别为 $\rho$ 和 $1-\rho$。每次读数的误差方差都等于 1，任意两次的相关系数为 $\rho$。

$$
\begin{aligned}
\bar y &= x+b+\frac{1}{n}\sum_i e_i,\\
R_n &= \rho+\frac{1-\rho}{n},\\
P^+ &= \frac{R_n}{1+R_n}.
\end{aligned}
$$

<div data-ai-demo="corrstate" data-autoplay="true"></div>

紫线用均值的实际噪声方差 $R_n$ 更新。橙线始终假设独立。令 $1/n_{\mathrm{eff}}=R_n$，就能把当前精度换算为独立观测次数。$\rho=0.5$ 时，即使观测无限多，也只能逼近两次独立观测，后验方差趋于 $1/3$。切到 $\rho=1$，所有读数都复制了同一个误差，第二次起不再增加信息。

这里假设状态在测量期间固定。若系统在运动，下一次更新前还要传播状态和过程噪声。

## 从一条轨道到真正的机器人 { #research }

**多维状态。** 真实小车还要估计速度。把状态写成向量 $\mathbf x=(\text{位置},\text{速度})$，用矩阵 $F$ 描述运动，用 $H$ 描述传感器测的是哪些量。$P$ 变成协方差矩阵，增益变成 $K=P^-H^\top(HP^-H^\top+R)^{-1}$。即使传感器只测位置，速度也能从相邻几次读数的变化里估出来。

**非线性。** 机器人会转弯，GPS 测的是距离和角度，这些关系都不是线性的。扩展卡尔曼滤波（EKF）在当前估计处用[雅可比矩阵](../BASICS/autodiff.md)做线性近似。若位置可能同时落在两条走廊里，单个正态分布表达不了，就改用粒子滤波，用一群带权重的样本来表示分布。

**模型设错的代价。** 卡尔曼滤波假设噪声独立且服从正态分布，而且 $q$ 和 $r$ 设得准确。若把打滑噪声 $q$ 设得远小于实际值，滤波器会过分相信自己的预测，$K$ 越来越小，读数几乎不起作用，误差会越积越大。调参时常检查**新息** $z-\hat x^-$：若它的波动明显超出 $P^-+r$ 预测的范围，说明模型过于自信。

<div class="ai-quiz" role="group" aria-label="过程噪声设得太小">
  <strong>把打滑噪声 q 设得远小于实际值，会发生什么？</strong>
  <button type="button" data-why="q 越小，P⁻ 越小，K 越接近 0。滤波器几乎不看读数，真实打滑却在不断累积。" data-correct="true">增益过小，估计不理会读数，误差越积越多</button>
  <button type="button" data-why="增益变大是 q 设得过大时的现象：估计会跟着每个读数抖动。">增益变大，估计跟着读数抖动</button>
  <button type="button" data-why="增益的公式里含有 q，设错 q 会直接改变 K。">没有影响</button>
  <output aria-live="polite"></output>
</div>

[Kalman 1960 原文](https://doi.org/10.1115/1.3662552) · [回看具身智能导读](../ROUTES/embodied.md) · [价值与回报](../BASICS/32.md)
