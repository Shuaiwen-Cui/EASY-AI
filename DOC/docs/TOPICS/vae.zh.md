# 变分自编码器的重构与先验约束

普通自编码器只约束样本编码处的重构质量。生成时若从指定先验采样，解码器可能遇到训练中很少访问的区域。关键在于编码分布与采样分布如何衔接。

**变分自编码器**（VAE）做了两处改动：编码器输出的是一个分布，并且用 KL 散度把这些分布拉向一个统一的先验，比如 $\mathcal N(0,1)$。这样做是为了让先验采样更有机会落入解码器学过的区域，但并不保证处处都能生成好样本。这一篇用一个能精确求解的线性 VAE，看拉向先验的力度 $\beta$ 怎样在重构和生成之间取舍。

## 拉向先验的力度从小到大 { #intuition }

四个训练样本位于 $-3,-1,1,3$。编码器把样本 $x$ 编成 $\mathcal N(ax,s^2)$，解码器把编码 $z$ 还原成 $bz$。上图是潜空间：紫色短线是四个编码的中心，青色是四个编码分布合起来的样子，虚线是先验。下图是每个样本被重构到哪里。拖动 $\beta$。

<div data-ai-demo="b19c" data-autoplay="true"></div>

$\beta=0.01$ 时，每个编码几乎是一个点，重构误差只有 0.01，但四个尖峰之间是空隙，从先验里取的编码大多落在空隙里。$\beta=1$ 时，编码彼此重叠，合起来已经很像先验，重构误差升到 1，样本被拉向 0。$\beta$ 到 5，编码器干脆不再看输入，所有样本都编成 $\mathcal N(0,1)$，全部重构成 0，这叫**后验坍缩**。

<div class="ai-quiz" role="group" aria-label="后验坍缩">
  <strong>β 增大到 5 以后，KL 和重构误差各是多少？</strong>
  <button type="button" data-correct="true" data-why="编码器对每个样本都输出 N(0, 1)，与先验完全相同，KL 为 0。解码器只能输出平均值 0，重构误差等于数据方差 5。">KL 为 0，重构误差为 5</button>
  <button type="button" data-why="β 越大，KL 被压得越小，不会变大。">KL 最大，重构误差为 0</button>
  <button type="button" data-why="编码与输入无关时，解码器得不到任何信息，重构误差是数据的全部方差。">两者都为 0</button>
  <output aria-live="polite"></output>
</div>

## 损失由哪两部分组成？ { #derive }

对每个样本，VAE 最小化

$$
\begin{aligned}
R&=\frac{\mathbb E_{q(z\mid x)}\|x-\hat x(z)\|^2}{2\sigma^2},\\
K&=D_{\mathrm{KL}}(q(z\mid x)\Vert p(z)),\\
L&=R+\beta K.
\end{aligned}
$$

这里 $R$ 衡量重构误差，$K$ 衡量编码分布与先验 $p(z)=\mathcal N(0,1)$ 的差异。

$\beta=1$ 时，固定解码器方差并略去常数后，上式等于负的证据下界（ELBO）。把抽到的值当作固定输入，会丢掉样本对分布参数的依赖。**重参数化**把它改写成 $z=\mu(x)+s(x)\,\varepsilon$，$\varepsilon\sim\mathcal N(0,1)$。随机性全部放进 $\varepsilon$，梯度就能穿过 $\mu$ 和 $s$ 传回编码器。

在这个线性模型里，$q(z\mid x)=\mathcal N(ax,s^2)$，$\hat x=bz$。记数据方差为 $v$（这里 $v=5$），解码器噪声 $\sigma^2=1$。对 $a,b,s$ 求导并令其为 0，可以解出

$$
\begin{aligned}
b^2&=v-\beta\sigma^2,\\
a&=b/v,\\
s^2&=\beta\sigma^2/v.
\end{aligned}
$$

代回去，重构误差恰好是 $\beta\sigma^2$，KL 是 $\tfrac12\ln\bigl(v/(\beta\sigma^2)\bigr)$。$\beta=1$ 时 KL 为 $\tfrac12\ln5\approx0.80$。$\beta\sigma^2$ 一旦达到 $v$，$b^2$ 无法为正，最优解就变成 $a=b=0$，即后验坍缩。这两个量还满足

$$
\text{重构误差}=v\,e^{-2\,\mathrm{KL}}.
$$

这里的平均 KL 是编码与输入之间互信息的**上界**。把所有样本的编码混合成 $q(z)$，在对数比中插入 $q(z)$，再分别求期望即可得到

$$
\begin{aligned}
\mathbb E_x K
&=I(X;Z)\\
&\quad+D_{\mathrm{KL}}(q(z)\Vert p(z)).
\end{aligned}
$$

第二项表示混合分布与先验的差距。两者方差相同也可能形状不同。四个等概率输入最多提供 $\ln 4\approx1.386$ nat 信息，但 $\beta=0.01$ 时平均 KL 达到 3.107 nat，超出的部分不可能是输入信息。在本例的最优解曲线上，平均 KL 每增加 0.5 nat，重构误差降为原来的 $1/e$。此外，编码分布合起来的方差 $a^2v+s^2$ 恒等于 1，和先验一致。$\beta$ 改变的只是它的形状：从四个尖峰逐渐变得平滑。

<div class="ai-quiz" role="group" aria-label="重参数化">
  <strong>为什么要把采样写成 z = μ + s·ε？</strong>
  <button type="button" data-why="生成的 z 分布完全相同，改写不会让采样更快。">这样采样更快</button>
  <button type="button" data-correct="true" data-why="随机性只在 ε 里，z 对 μ 和 s 可导，重构损失的梯度能传回编码器。">让梯度能穿过采样传回编码器</button>
  <button type="button" data-why="KL 项对正态分布本来就有解析式，不需要这个改写。">让 KL 项可以算出来</button>
  <output aria-live="polite"></output>
</div>

### 一次潜变量采样能传回什么梯度？ { #pathwise }

固定上式中的 $\beta=1$。取 $b=2$、$\mu=0.4x$、$s=\sqrt{0.2}$。沿横轴扫描噪声 $\varepsilon$，而非随机抽样。每个位置都用同一个 $\varepsilon$ 计算潜变量 $z=\mu+s\varepsilon$ 与单次重构损失 $R_\varepsilon=(bz-x)^2/2$。

<div data-ai-demo="vaepath" data-autoplay="true"></div>

紫线给出单次损失，横柱给出对均值和标准差的偏导。求导时固定噪声，令 $g=b(bz-x)$，两个梯度分别为 $g$ 与 $g\varepsilon$。在零噪声处，尺度梯度为零，均值梯度仍可能非零。

若真正从标准正态采样，利用 $\mathbb E[\varepsilon]=0$ 与 $\mathbb E[\varepsilon^2]=1$，重构项对 $s$ 的期望梯度为 $b^2s$。加上 KL 项的 $s-1/s$，得到 $5s-1/s=0$。这解释了为何已经到达期望目标的驻点，单个样本的梯度仍在变化。均匀扫描滑块不能代替按高斯密度求期望。

### 用另一种算法核实重构误差 { #verify }

从误差 $(1-ab)x-bs\varepsilon$ 展开平方。噪声独立且均值为零，交叉项消失。固定解码器噪声方差为 1，看看增大到 $\beta=8$ 后公式应走哪一支。

```python
from math import sqrt, log

v = 5
for beta in (0.01, 1, 5, 8):
    b = sqrt(max(0, v-beta))
    a, s2 = b/v, min(beta/v, 1)
    mse = (1-a*b)**2 * v + b*b*s2
    kl = (a*a*v + s2 - 1 - log(s2))/2
    print(beta, round(mse, 4), round(kl, 4), round(a*a*v + s2, 4))
```

## VAE 在今天的生成模型里做什么？ { #research }

**和 GAN、扩散模型比。** [VAE](https://arxiv.org/abs/1312.6114) 训练稳定，有明确的似然下界，但重构用平方误差时，生成的图像偏模糊，原因就是上一节看到的向平均收缩。GAN 让生成器和判别器对抗，图像更锐利，但训练不稳定，还可能只生成少数几类样本，即**模式坍缩**。[扩散模型](diffusion.md)一步步去噪，质量高但采样慢。

**作为压缩器。** 许多图像生成系统先用 VAE 把图像压成更小的潜变量，再在潜空间里训练扩散模型，最后由 VAE 的解码器还原成图像。这样扩散模型处理的数据量小得多。把连续编码换成从码本里选最近的向量，就得到 VQ-VAE，它能把图像变成一串离散的标记，交给语言模型式的生成器。

**避免后验坍缩。** 解码器很强时（例如自回归的文本解码器），不看编码也能把样本重构得不错，KL 项就会把编码压成先验。常见对策是在训练初期把 $\beta$ 从 0 慢慢升到 1（KL 退火），或给每个维度留出一点免费的 KL 额度。

<div class="ai-quiz" role="group" aria-label="潜空间扩散">
  <strong>在潜空间里训练扩散模型时，VAE 负责什么？</strong>
  <button type="button" data-correct="true" data-why="编码器把图像压成小得多的潜变量，扩散模型在这里学习去噪，解码器再把结果还原成图像。">把图像压成潜变量，生成后再解码回图像</button>
  <button type="button" data-why="去噪由扩散模型完成，VAE 只负责进出潜空间。">逐步去掉图像里的噪声</button>
  <button type="button" data-why="判断真假是 GAN 里判别器的工作。">判断生成的图像是否真实</button>
  <output aria-live="polite"></output>
</div>

[Kingma 与 Welling 原文](https://arxiv.org/abs/1312.6114) · [扩散模型](diffusion.md) · [熵与 KL 散度](../BASICS/information.md)

<div class="dl-next" markdown>

VAE 用重构误差训练解码器。如果换成一个学习区分真假的网络，它能指出生成器漏掉了什么吗？

[生成模型](../ROUTES/dl.md#generation) [生成对抗网络 :material-arrow-right:](../PRINCIPLES/adversary.md)

</div>
