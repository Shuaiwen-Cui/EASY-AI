# 熵、交叉熵与 KL 散度

对真实分布 $P$ 与预测分布 $Q$，平均对数损失由两部分组成。熵取决于数据本身，额外损失来自分布失配。

## 从单事件的信息量到期望损失 { #intuition }

$$
H(P,Q)=H(P)+D_{\rm KL}(P\Vert Q)
$$

取 $P=(1/2,1/4,1/4)$，以下用 2 为底。图中紫色面积表示分配给已观测事件的概率 $q$。每减半一次，$-\log_2 q$ 增加 1 比特。

<div data-information="surprise"></div>

从 64 格缩到 8 格，先剩一半，再剩一半，再剩一半。我们把每次减半记作 1 比特（bit），总共 3 比特。反过来看，$1/8=2^{-3}$，所以要求减半次数，只要取以 2 为底的负对数。

$$
\ell(q)=-\log_2 q.
$$

- 按 **1/8** 再按 **1/64**。从 8 格到 1 格又减半三次，代价从 3 变成 6。
- 按 **0**。这是把最后一格也拿走的单独情形。任何有限次减半都到不了零，所以真发生了一个被预测为不可能的结果，代价是 $+\infty$。
- 回到 **1/8**，切到 **nat**。改用自然对数，$3\ln 2\approx2.079$。数值都乘以同一个正数，概率和预测优劣的顺序不变。

为什么这样的计分适合序列预测？按[条件概率](05.md)，连续两个词出现的联合概率等于第一个词的概率 $a$ 乘以已知第一个词时第二个词的条件概率 $b$。取对数便能把乘法拆成加法。

$$
\ell(ab)=\ell(a)+\ell(b).
$$

因此逐词记下代价再求和，就等于给整句话打一次分。一般的 $q$ 也可以得到 0.415 这样的代价。比特在这里衡量信息量，单个词的实际二进制编码仍得用整数位。

### 用面积分解交叉熵

固定 $P=(1/2,1/4,1/4)$。三个事件依次记为 A、B、C。改变 $Q$ 给 A 的概率 $q$，将剩余质量均分给 B 和 C。比较 $q=0.5$ 与 $q=0.75$。

<div data-information="cost"></div>

第 $i$ 列宽度为 $p_i$，高度为 $-\log_2q_i$，面积为该事件对平均损失的贡献。虚线表示 $Q=P$ 时的高度。拖动 $q$，观察每列增加或减少的面积。

1. **$q=0.5$。** 三列高度依次为 1、2、2 比特。总面积为熵。

    $$
    \begin{aligned}
    H(P)&=\tfrac12\cdot 1+\tfrac14\cdot 2\\
        &\quad+\tfrac14\cdot 2=1.5.
    \end{aligned}
    $$

    这个分布恰好允许用前缀码实现该平均码长。令 A、B、C 的码字依次为 0、10、11。每个码字都能唯一解码，平均长度为 1.5 比特。

2. **$q=0.75$。** 预测分布为 $(3/4,1/8,1/8)$。A 的高度降到约 0.415，B、C 的高度都升到 3。按 $P$ 加权得到交叉熵。

    $$
    \begin{aligned}
    H(P,Q)&=-\tfrac12\log_2\tfrac34\\
           &\quad+\tfrac14\cdot3+\tfrac14\cdot3\\
           &\approx1.70752.
    \end{aligned}
    $$

3. **面积差。** A 减少 0.29248，B 和 C 各增加 0.25。净增加约 0.20752 比特，等于 **KL 散度** $D(P\Vert Q)$。

两个模型的最大概率类别都是 A，期望分类准确率均为 50%。交叉熵还区分了它们对其余事件分配的概率。

<div class="ai-quiz" role="group" aria-label="理解自测">
  <strong>固定真实分布，把 A 的概率从 75% 改成 100%。平均交叉熵会怎样？</strong>
  <button type="button" data-why="预测 A时确实不花代价，但仍有一半机会会抽到B 或 C。">降到 0</button>
  <button type="button" data-why="1.5 是按真实概率预测的平均代价。把全部概率压给 A，已经偏离了真实分布。">回到 1.5 比特</button>
  <button type="button" data-correct="true" data-why="B 和 C仍会出现，预测却为零。正的出现概率乘上无穷大，足以让平均代价发散。">变成正无穷</button>
  <output aria-live="polite"></output>
</div>

## 每一列都可能省钱，为什么总和省不了？ { #derive }

先看图中这个特例。把两个小列合并，仍用比特，假设 $0<q<1$。交叉熵可写成

$$
\begin{aligned}
&H(P,Q)\\
&=-\tfrac12\log_2 q\\
       &\quad-\tfrac12\log_2\tfrac{1-q}{2}\\
       &=\tfrac12-\tfrac12\log_2[q(1-q)].
\end{aligned}
$$

要让这个数变小，就要让 $q(1-q)$ 变大。配方得到

$$
q(1-q)=\tfrac14-(q-\tfrac12)^2.
$$

只有 $q=1/2$ 时乘积最大。再试 **25%** 和 **75%**。两次的乘积相等，总代价相同，图上省钱与多付的词却正好互换了。

### 推广到任意有限个候选词

记 $p_i$ 为第 $i$ 个词的真实概率，$q_i$ 为预测概率。把所有 $p_i>0$ 的下标收在集合 $S$ 里，这叫 $P$ 的**支持集**。从 $P$ 抽词时，没有机会出现的项直接跳过，包括 $p_i=q_i=0$。

$$
\begin{aligned}
H(P)&=-\sum_{i\in S}p_i\log p_i,\\
H(P,Q)&=-\sum_{i\in S}p_i\log q_i.
\end{aligned}
$$

两行用同一底数。逐项相减，再把对数之差写成比值的对数。

$$
\begin{aligned}
D(P\Vert Q)&=H(P,Q)-H(P)\\
            &=\sum_{i\in S}p_i\log\tfrac{p_i}{q_i}.
\end{aligned}
$$

如果 $S$ 中有词被分到零概率，散度直接是正无穷。其余情况可用自然对数证明下界。曲线 $-\ln x$ 在 $x=1$ 的切线为 $1-x$，曲线向上弯，因此 $-\ln x\ge 1-x$，且只有 $x=1$ 时取等。代入 $x=q_i/p_i$ 得

$$
\begin{aligned}
D(P\Vert Q)
&=\sum_{i\in S}p_i(-\ln\tfrac{q_i}{p_i})\\
&\ge\sum_{i\in S}(p_i-q_i)\\
&=1-\sum_{i\in S}q_i\ge 0.
\end{aligned}
$$

要取等，所有会出现的词都必须满足 $q_i=p_i$，也就没有多余的概率留给别的词了。换回比特只需除以 $\ln 2$。熵的由来可读 [Shannon 1948 年论文第 6 节定理 2](https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf#page=11)，散度证明可对照 [Stanford Math 233 讲义第 5.1 节](https://theory.stanford.edu/~jvondrak/MATH233-2018/Math233-notes.pdf#page=11)。

### 把两个字母调个位置，会算出同一个数吗？

读 $D(P\Vert Q)$ 时，先说“按 $P$ 抽词”，再说“按 $Q$ 计价，比按 $P$ 多付多少”。交换次序，连抽词的人也换了。图上方两条色带分别给出 $P$ 和 $Q$。下方横轴是 $Q$ 给 A的概率，纵轴是两种方向的散度。

<div data-information="direction"></div>

- 保持 **B 和 C平分**，选 **75%**。紫色实线约为 0.208 比特，青色虚线约为 0.189 比特。KL 散度没有对称性。
- 选 **100%**。按 $P$ 抽可能采到 C，按 $Q$ 计价会遇到正无穷。反过来按 $Q$ 抽永远只能采到 A，$P$ 对 A收 1 比特，$Q$ 自己收 0，比起来只多付 1 比特。
- 改成 **不给 C **。现在 $Q$ 把余下的概率全给 B 。紫色方向处处无穷大，青色虚线却在 **2/3** 处最低。为什么最低点从 50% 挪开了？

令 $S=\{A,B\}$，有 $P(S)=3/4$。将 $P$ 限制在 $S$ 上并重新归一化得到 $P_S=(2/3,1/3,0)$。在 $Q$ 的支持集上有 $p_i=P(S)(P_S)_i$，因此

$$
\begin{aligned}
D(Q\Vert P)
&=D(Q\Vert P_S)\\
&\quad-\log_2 P(S).
\end{aligned}
$$

第一项最小是零，在 $Q=P_S$ 时达到。第二项固定约为 0.415 比特。这说明即使模型永远抽不到 C ，少掉的那份概率仍会通过归一化改变最优预测。

### 训练时只看到一个答案，真实分布 P 从哪里来？

[单样本交叉熵](09.md)使用独热标签，该标签分布的熵为零，损失为 $-\ln q_{\text{correct}}$。总体条件分布仍可有正熵。对独立同分布样本取平均可以估计期望对数损失。

语言模型的平均损失还要对语境求平均。比较时应统一评估文本、分词和对数底。模型自身的熵 $H(Q)$ 不能代替交叉熵。确定性预测 $Q=(1,0,0)$ 自身熵为零，对上面的真实分布却有无穷大的交叉熵。

### 屏幕上显示 0，就要付无穷大吗？

有限分数经过 Softmax，在数学上总会产生正概率。但计算机可能把极小的数舍成 0。比如两个分数是 0 和 −1000，第二个词是答案。先计算 $e^{-1000}$，常见浮点数会下溢为 0。换个次序，直接从分数算自然对数损失，就得到

$$
\begin{aligned}
\ell&=\ln(1+e^{-1000})\\
    &\quad-(-1000)\approx1000.
\end{aligned}
$$

此时即使指数项舍成 0，也能得到正确量级。真正把一个词从可选集合里删掉，才像图中的“不给 C ”，它在该预测下确实不可能出现。

## 学生能从老师的第二选择里学到什么？ { #research }

知识蒸馏让学生模型模仿教师模型给出的整份概率，也叫**软标签**。这一次 $P$ 代表教师的意见，未必等于真实世界的概率。以下是自设的三词例子，用来复算 [Hinton、Vinyals 和 Dean 论文第 2 节的式 (2)](https://arxiv.org/pdf/1503.02531#page=3)。

按A、B、C的顺序，给教师和学生两组进入 Softmax 前的分数。它们只交换了后两个位置。

$$
\begin{aligned}
v&=(\ln4,\ln2,0),\\
z&=(\ln4,0,\ln2).
\end{aligned}
$$

按 **1** 选温度 $T=1$。紫条是教师，青条是学生。横轴为概率，下面的代价统一用 nat。

<div data-information="teacher"></div>

分数取指数再除以总和，教师给出 $(4,2,1)/7$，学生给出 $(4,1,2)/7$。如果只说正确答案是 A ，两者的单样本损失都是 $\ln(7/4)$，这个数看不出谁更看好 B 。用教师的分布计分， A 的贡献为零，另两项合起来有

$$
\begin{aligned}
D(P\Vert Q)
&=\tfrac27\ln2+\tfrac17\ln\tfrac12\\
&=\tfrac17\ln2\approx0.0990.
\end{aligned}
$$

切到 **完全匹配**，把温度从 **1** 提到 **8**。两种颜色始终一样长，KL 为 0，软交叉熵却上升了。原因是教师本身变得更不确定。**固定教师的目标分布时，交叉熵和 KL 的差是常数。** 如果连教师的温度也改了，比较交叉熵就得考虑教师熵的变化。

<div class="ai-quiz" role="group" aria-label="教师改变后如何比较">
  <strong>第一次教师和学生都给出 (0.9, 0.1)，第二次都给出 (0.5, 0.5)。用各自教师的分布计分。哪项保持不变？</strong>
  <button type="button" data-correct="true" data-why="每次学生都与自己的教师完全匹配。每个概率之比都是 1，对数为 0。">KL 散度</button>
  <button type="button" data-why="完全匹配时，交叉熵等于教师的熵。第二位教师更难预料，平均代价更高。">软交叉熵</button>
  <button type="button" data-why="第二次两个结果等可能。第一次可以把更多概率押在第一个结果上，平均信息量更低。">教师的熵</button>
  <output aria-live="polite"></output>
</div>

### 怎样推动学生提高 B 的分数？

切回 **交换B 和 C**。教师与学生先把各自的分数除以同一个正温度 $T$，再做 Softmax，得到 $P_T,Q_T$。记它们的分量为 $p_i,q_i$。对学生有

$$
\begin{aligned}
Z&=\sum_j e^{z_j/T},\\
\ln q_i&=z_i/T-\ln Z.
\end{aligned}
$$

教师固定，$\sum_i p_i=1$。把第二行代回自然对数交叉熵 $C$，再对学生的第 $k$ 个分数求导。

$$
\begin{aligned}
C&=\ln Z-\tfrac1T\sum_i p_i z_i,\\
\frac{\partial C}{\partial z_k}
&=\frac{e^{z_k/T}}{TZ}-\frac{p_k}{T}\\
&=\frac{q_k-p_k}{T}.
\end{aligned}
$$

温度为 1 时， B 的梯度是 $-1/7$。如果直接优化分数，梯度下降会减去这个负数与学习率的乘积，正好抬高 B 的分数。温度很高时两组概率会靠拢，公式又多除了一次 $T$，所以梯度容易变小。

为什么图里还显示了乘 $T^2$ 后的梯度？给两组分数分别减去各自的平均值，记为 $\tilde v,\tilde z$，概率不会变。温度远大于分数幅度时，$e^x\approx1+x$。三个中心化分数的和为零，分母的一阶近似就是 3。所以

$$
\begin{aligned}
q_k&\approx\tfrac13+\tfrac{\tilde z_k}{3T},\\
T^2\frac{\partial C}{\partial z_k}
&\approx\tfrac{\tilde z_k-\tilde v_k}{3}.
\end{aligned}
$$

这解释了论文式 (4) 附近的做法。混合硬标签和软标签时，把软损失乘以 $T^2$，可大致维持两项的相对影响。 B 这一项的放大值会趋近 $-\ln2/3\approx-0.2310$，在 $T=1$ 时却只有约 −0.1429。缩放是近似补偿。

[原论文第 3 节的 MNIST 手写数字实验](https://arxiv.org/pdf/1503.02531#page=4)中，学生有两个各 800 个单元的隐藏层。无正则化时测试错 146 个，加入匹配教师软标签的任务作为唯一正则化、设 $T=20$ 时错 74 个。作者还报告，每层缩到 30 个单元后，温度 2.5 到 4 比更高或更低的温度效果好。用多高的温度要看学生学得下多少，也要在数据上验证。

### 用 Python 检查账单与梯度

第一行依次输出熵、交叉熵和两个方向的散度。后面三行依次输出温度、 B 的梯度和放大后的梯度。程序把 B 的分数向上和向下各推一点，用两次损失之差检查解析导数。

```python
from math import exp, inf, isclose, log, log2

def ce(p, q, logarithm=log2):
    total = 0.0
    for a, b in zip(p, q):
        if a == 0:
            continue
        if b == 0:
            return inf
        total -= a * logarithm(b)
    return total

def kl(p, q):
    return ce(p, q) - ce(p, p)

p = [0.5, 0.25, 0.25]
q = [0.75, 0.125, 0.125]
print("bits", round(ce(p, p), 5), round(ce(p, q), 5),
      round(kl(p, q), 5), round(kl(q, p), 5))
r = [2/3, 1/3, 0]
assert kl(p, r) == inf
assert isclose(kl(r, p), -log2(0.75))
assert kl([1, 0, 0], p) == 1

def probs(scores, T):
    weights = [exp((s - max(scores)) / T) for s in scores]
    return [w / sum(weights) for w in weights]

h = 1e-5
for T in [1, 2, 8]:
    teacher = probs([log(4), log(2), 0], T)
    def loss(fish):
        student = probs([log(4), fish, log(2)], T)
        return ce(teacher, student, log)

    student = probs([log(4), 0, log(2)], T)
    g = (student[1] - teacher[1]) / T
    check = (loss(h) - loss(-h)) / (2*h)
    assert isclose(g, check, abs_tol=1e-9)
    print(T, round(g, 5), round(T*T*g, 5))
```

再把代码中的 `[log(4), fish, log(2)]` 换成 `[log(4), log(2) + fish, 0]`，把 `[log(4), 0, log(2)]` 换成 `[log(4), log(2), 0]`。再运行时，三个温度下的梯度都应该为零。更简单的验证方法是在图中选 **完全匹配**，观察交叉熵与梯度哪个还会动。

**接着想一想**　[只准测一次，应该挑最拿不准的那一档吗？](../TOPICS/acquire.md)
