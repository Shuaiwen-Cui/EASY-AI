# 注意力一定要存下整张表吗？

「小猫 / 正在 / 追 / 球」里，假如你站在「追」这个位置，一次只能看两个词。你刚算完「小猫、正在」，就得擦掉这两个分数，给下一块腾地方。可你还不知道后面会出现多高的分数，**怎么知道该给「小猫」留多少权重？**

## 先看看，擦掉之前该记下什么 { #intuition }

[注意力与因果掩码](../LLM/index.md)把整行分数摆在一起算，得到的输出约为 **1.2314**。这次仍然用同一行、同一个因果掩码。试着只留下三个数，看看能不能找回原来的结果。

图中每个词都有分数 $s$ 和值 $v$。细条表示权重 $w$，满格为 1。最后一步，细条换成最终概率 $p=w/\ell$。图里把原始分数留在上方方便核对，算法只需保留下面的总和和当前最高分。

**先看第 2 步，再走一步。** 紫色的 A 块和青色的 B 块都出现了一个 1。按「下一步」，看哪个 1 会变小。上排横柱是分母 $\ell$，下排是分子 $u$。两排各有自己的刻度，虚线保留换算前的长度。

<div data-streaming="row"></div>

### 从分数到一份加权平均

这里 $s$ 是匹配分数，$v$ 是取回的值。$w$ 是还没除以总和的**指数权重**。只要把所有 $w$ 乘同一个正数，这份平均值就不会变。

$$
o=\frac{w_1v_1+w_2v_2+w_3v_3}{w_1+w_2+w_3}
$$

这就给了我们选择刻度的自由。照着[稳定 softmax](../BASICS/09.md)，用最高分 $m$ 当基准，写成 $w_i=e^{s_i-m}$。最高分恰好得到 1，其他项都不超过 1。知道了**基准 $m$、权重之和 $\ell$、权重乘值之和 $u$**，就能算 $o=u/\ell$。

### 在纸上跟着算一遍

查询 $q=(1,1)$ 和四个键的点积是 $[1,-1,2,4]$。键有两维，所以先除以 $\sqrt 2$。第四个词在未来，掩码把它的分数设为 $-\infty$。表中数字经过四舍五入，计算时保留完整精度。

| 块 | 词元 | 分数 $s$ | 值 $v$ | 块内 $w$ | 块内 $wv$ |
| --- | --- | ---: | ---: | ---: | ---: |
| A | 小猫 | 0.7071 | 2 | 1 | 2 |
| A | 正在 | −0.7071 | 0 | 0.2431 | 0 |
| B | 追 | 1.4142 | 1 | 1 | 1 |
| B | 球 | $-\infty$ | 9 | 0 | 0 |

**第 1 步，先看 A。** 「正在」比「小猫」低了 $\sqrt{2}$，它的指数权重是 $e^{-\sqrt{2}}\approx 0.2431$。值为 0 的词仍然占去一部分权重。记下 $(m_A,\ell_A,u_A)\approx(0.7071,1.2431,2)$，就可以擦掉 A 的分数。

**第 2 步，算 B。** 只有「追」可见。它是这一块的最高分，于是 $(m_B,\ell_B,u_B)\approx(1.4142,1,1)$。现在两个词都拿过 1，但「追」的原始分数更高。若把两块的分子、分母直接相加，得到 $3/2.2431\approx 1.3374$。这会高估「小猫」的份量。

**第 3 步，换成同一个基准。** 以「追」为 1，「小猫」只剩 $e^{0.7071-1.4142}\approx 0.4931$。A 里的所有词都要按这个比例缩小，连同两笔总和一起换算。

$$
\begin{aligned}
\ell_A' &= (1+e^{-\sqrt 2})e^{-1/\sqrt 2}\\
&\approx 0.6129\\[4pt]
u_A' &= 2e^{-1/\sqrt 2}\\
&\approx 0.9861
\end{aligned}
$$

**第 4、5 步，先相加，再除一次。** B 已经用全局最高分当基准。把两行的横柱分别相加，得到 $\ell\approx 1.6129$，$u\approx 1.9861$。用未取整的数计算，$o\approx 1.2314$。还可以反查「小猫」的最终概率，约为 $0.4931/1.6129\approx 0.306$，与[因果注意力](../LLM/index.md)中的结果一致。

停在最后一步，把「分数平移」换成 **+1000**。最高分跑到了 1001 以上，直接求指数会超出常见双精度浮点数的范围。观察换算因子和输出。再关掉掩码，球拿着值 9 参与计算，输出跳到约 **6.8118**。哪一次改变了词与词之间的相对权重？

核对一下，平移后「小猫」仍拿到约 30.6% 的概率。关掉掩码才会改变参与分配的词。此时「球」的概率超过 70%，「小猫」降到了约 8.6%。

## 为什么已经擦掉的分数不用再读？ { #derive }

### 展开一个词，再把所有词加起来

先抓住一个词。A 原来减去 $m_A$，现在要减去新的最高分 $m$。把一次减法拆成两步就能看到关键。

$$
\begin{aligned}
e^{s_i-m}
&= e^{(s_i-m_A)+(m_A-m)}\\
&= \underbrace{e^{s_i-m_A}}_{\text{原来的权重}}\,
   \underbrace{e^{m_A-m}}_{\text{整块共用}}
\end{aligned}
$$

第二项里没有 $i$。无论这个词的值是多少，权重都乘同一个因子。于是它可以从求和号里提出来。

$$
\begin{aligned}
&\sum_{i\in A} e^{s_i-m}v_i\\
&= e^{m_A-m}\sum_{i\in A}e^{s_i-m_A}v_i\\
&= e^{m_A-m}u_A
\end{aligned}
$$

令每个 $v_i=1$，同一行推导就给出分母的更新。这样，哪怕 A 代表已经读完的上千个词，也只需换算两笔总和。B 的最高分也可能更低，所以两块都要写出因子。

$$
\begin{aligned}
m &= \max(m_A,m_B)\\
a &= e^{m_A-m}\\
b &= e^{m_B-m}\\
\ell &= a\ell_A+b\ell_B\\
u &= au_A+bu_B
\end{aligned}
$$

把结果当成新的 A，继续读下一块。每次合并后，三项恰好描述了目前见过的全部可见词。**在线**指数据分批到来，算法随到随更新。若每个 $v_i$ 是 $d$ 维向量，$u$ 就有 $d$ 个分量，仍共用两个标量 $m,\ell$。

<div class="ai-quiz" role="group" aria-label="理解自测">
  <strong>把顺序倒过来，先读最高分为 1.4142 的 B，再读最高分为 0.7071 的 A。哪一块要乘约 0.4931？</strong>
  <button type="button" data-why="B 用的基准已经是全局最高分。它的因子是 exp(0) = 1。">先读到的 B</button>
  <button type="button" data-why="A 的局部最高分较小，差值约为 −0.7071。换算取决于最高分，与读取顺序无关。" data-correct="true">后读到的 A</button>
  <button type="button" data-why="两块都乘同一个数会保持原来的相对比例，无法纠正两个局部最高分权重相等的错误。">两块都乘</button>
  <output aria-live="polite"></output>
</div>

### 三个边界，决定代码能不能用

- **分数非常大。** 统一平移 $c$ 时，$(s_i+c)-(m+c)=s_i-m$。换算因子的指数也总是非正数。有限精度下，极小权重仍可能下溢为零。
- **一整块都被屏蔽。** 跳过这一块，避免计算 $-\infty-(-\infty)$。如果整行都被屏蔽，就没有可以归一化的分母。下面的实验明确报错，实际接口需要约定这种情况的行为。
- **读者想看每个词的概率。** 只求加权结果时，这三个量已经足够。要展示整张概率图，还得保存或重新计算各个分数。只看平均值无法还原每一项。

把最大值和分母一起在线更新，可以对照 [Milakov 与 Gimelshein 的算法 3](https://arxiv.org/pdf/1805.02867#page=3)。注意力还需要带着加权分子 $u$ 一起走，才能在最后一次除法后直接交出结果。

## 从一行手算到 FlashAttention { #research }

### 算多少、存多少、搬多少？

现在把问题放大到一个注意力头的全部 $N$ 行，每个查询、键、值都有 $d$ 个分量。为了看清整张表的成本，下图用**没有掩码的稠密注意力**。每个小格代表 $B$ 行查询和 $B$ 列键的交叉区域，包含 $B^2$ 个分数。两边按同样顺序扫描，图中只统计分数，每个分数按 2 字节估算。

<div data-streaming="tiles"></div>

先固定块边长 $B=64$，把序列长度 $N$ 从 256 改成 512。左图峰值从 128 KiB 增至 512 KiB，右图单块仍是 8 KiB。再把 $B$ 增大到 128，右图单块变为 32 KiB。此时块数变少了，**分数总数**会变吗？

| 要问的问题 | 按整表计算 | 分块计算 |
| --- | --- | --- |
| 做多少算术？ | 每对词都要算匹配，再用权重乘值 | 仍有 $N^2$ 对，主要计算量仍为 $O(N^2d)$ |
| 同时留多少分数？ | 一张分数表有 $N^2$ 项 | 图中一次留 $B^2$ 项，用完就覆盖 |
| 还要留什么？ | 输入、输出，可能还有整张概率表 | 输入、输出，片上工作区，以及每行的统计量 |
| 什么需要来回搬？ | 可将整张分数表、概率表写回显存，再读给下一步 | 在快速片上存储里完成一个块的计算，仍要读输入、更新结果，部分数据可能重读 |

<div class="ai-quiz" role="group" aria-label="总计算量与单块空间">
  <strong>不加掩码，每项仍占 2 字节，每块仍是 64 × 64。序列从 512 个词元增到 1024 个。这张分数表要处理的块数和每块所占字节分别怎么变？</strong>
  <button type="button" data-why="行方向从 8 块变 16 块，列方向也一样。还要再乘一个 2。">块数翻倍，每块不变</button>
  <button type="button" data-why="这相当于把块边长也翻了倍。题目固定了块边长与每项字节数。">块数不变，每块四倍</button>
  <button type="button" data-correct="true" data-why="原来是 8 × 8 = 64 块，现在是 16 × 16 = 256 块。每块仍有 4096 项，可以重复用同一块空间。">块数四倍，每块不变</button>
  <output aria-live="polite"></output>
</div>

例如 $N=4096$ 时，仅一张每项 2 字节的表就要 **32 MiB**。图里右侧的 8 KiB 只是一个示意分数块，不能当作 GPU 的总内存用量。多块可能并行计算，累加器还可能采用更高精度。

**搬运量和峰值空间是两个问题。** GPU 的大容量显存 HBM 与容量较小的片上存储 SRAM 之间传输数据需要时间。同一块空间能重复使用很多次，每次读写都算搬运。FlashAttention 通过分块和融合运算，避免把中间整表反复写回、读出。在原论文的两级存储模型里，若 SRAM 能放 $M$ 个数，$d\le M\le Nd$，标准前向实现和分块前向实现的 HBM 访问量分别是 $\Theta(Nd+N^2)$ 和 $\Theta(N^2d^2/M)$。当 $M$ 相比 $d^2$ 足够大时，重读部分输入能换来更少的总搬运。[Dao 等，FlashAttention 定理 2](https://arxiv.org/pdf/2205.14135#page=6)

看[原论文图 2 左图](https://arxiv.org/pdf/2205.14135#page=6)。作者在 A100 上测了序列长度为 1024 时注意力的前向和反向计算。把标准实现换成 FlashAttention，HBM 读写总量从 40.3 GB 降到 4.4 GB，合计耗时从 41.7 ms 降到 7.3 ms。

<div class="ai-quiz" role="group" aria-label="从注意力计时推算整步加速比">
  <strong>假设一次训练更新里，除了图中测的注意力计算，其他操作还要固定花 30 ms，各段耗时不重叠。整步的加速比约是多少？</strong>
  <button type="button" data-correct="true" data-why="整步从 41.7 + 30 = 71.7 ms 缩短到 7.3 + 30 = 37.3 ms。用原耗时除以新耗时，得到约 1.92。">1.9 倍</button>
  <button type="button" data-why="41.7 ÷ 7.3 只比较了注意力这部分。两边都加上没有变快的 30 ms，整步的加速比会更小。">5.7 倍</button>
  <button type="button" data-why="40.3 ÷ 4.4 比较的是显存读写量。图里连注意力本身的耗时也没有按同一比例缩短。">9.2 倍</button>
  <output aria-live="polite"></output>
</div>

### 用纯 Python 检验一个论文命题

[FlashAttention 定理 1](https://arxiv.org/pdf/2205.14135#page=5)说明分块算法可得到完整的 softmax 注意力结果，主要计算量为 $O(N^2d)$，输入和输出之外的额外显存为 $O(N)$。下面只检验结果等价这一点，取一行已缩放并施加掩码的分数。原论文算法 1 在每轮更新已归一化的输出。本实验把分子留到最后再除，这种写法可以对照 [FlashAttention-2 的前向算法 1](https://arxiv.org/pdf/2307.08691#page=6)。

把代码整段复制到 Python 3 中。`full` 一次看完整行。`stream` 一次只看 `width` 个分数。先猜一猜，正确换算后，改变块大小或读取顺序还会改变输出吗？

```python
from math import exp, fsum, inf, isclose, sqrt

def full(scores, values):
    m = max(scores)
    if m == -inf:
        raise ValueError("No visible keys")
    w = [exp(s - m) for s in scores]
    return fsum(x * v for x, v in zip(w, values)) / fsum(w)

def stream(scores, values, width, repair=True):
    m, ell, u = -inf, 0.0, 0.0
    for start in range(0, len(scores), width):
        s = scores[start:start + width]
        v = values[start:start + width]
        b = max(s)
        if b == -inf:
            continue
        w = [exp(x - b) for x in s]
        new_m = max(m, b)
        left, right = exp(m - new_m), exp(b - new_m)
        if not repair:
            left = right = 1.0
        ell = left * ell + right * sum(w)
        u = left * u + right * sum(x * y for x, y in zip(w, v))
        m = new_m
    if ell == 0:
        raise ValueError("No visible keys")
    return u / ell

s = [x / sqrt(2) for x in (1, -1, 2)] + [-inf]
v = [2, 0, 1, 9]
target = full(s, v)
wrong = stream(s, v, 2, repair=False)
print(round(target, 6), round(wrong, 6))
assert abs(target - wrong) > 0.1

for shift in (0, 1000):
    shifted = [x + shift for x in s]
    for width in (1, 2, 3, 4):
        for direction in (1, -1):
            got = stream(shifted[::direction], v[::direction], width)
            assert isclose(got, target, rel_tol=1e-12)
assert stream(s, [2, 0, 1, -9], 2) == stream(s, v, 2)

equal_scores = [0, 0, 0]
a = stream(equal_scores, [1e16, 1, -1e16], 1)
b = stream(equal_scores, [1e16, -1e16, 1], 1)
print(a, b)
assert a == 0 and b == 1 / 3
```

第一行输出 `1.231376 1.337425`。前者是整行答案，后者故意取消换算。接下来的 16 个组合覆盖两种平移、四种块宽和正反两种顺序，包含只有被屏蔽的词的块。换掉「球」的值也不改变结果。

第二行输出 `0.0 0.3333333333333333`。三个分数相等，精确平均值都应为 $1/3$。双精度浮点数在 $10^{16}$ 附近分不清相邻的每一个整数，先加 1 再减去 $10^{16}$，中间那份 1 会丢掉。先让两个大数抵消，1 才能留下来。**数学上等价，浮点结果仍可能随求和顺序变化。**

### 进一步研究，怎样挑块大小？

实验把分数列表提前算好，只检查一行的更新公式。它没有实现 GPU 分块矩阵乘法、反向传播或显存访存计数，也无法据此推断真实加速倍数。

可以继续追问，**相同的片上容量下，把块做得更大，什么时候反而会变慢？** 固定硬件、$N,d$、数据类型和掩码，只改变内核的查询块与键块尺寸。先与高精度结果比较最大绝对误差，再预热并同步计时，记录多次运行的中位耗时、HBM 读写字节数和每个计算单元能同时驻留的线程块数。若搬运量下降而耗时上升，就能进一步检查较大的工作区是否限制了并行度。[FlashAttention-2 对并行划分的讨论](https://arxiv.org/pdf/2307.08691#page=8)提供了继续读下去的线索。

**AI Infra**　[减少一次显存读写，什么时候比少做几次乘法更有用？](../INFRA/roofline.md)
