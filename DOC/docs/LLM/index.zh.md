# 一个词元怎样读取前文？

假设模型在第三个位置「追」，正准备预测下一个词元。训练时整句已经在手边，怎样让第三个位置**读不到第四个位置**？观察下面四步，再把掩码从「开」切到「关」。

<div data-ai-demo="attention" data-autoplay="true"></div>

## 点积决定匹配程度

要看清“读取”，先分清三样东西。**查询 Q** 来自正在预测的位置，决定要找什么。每个位置提供一个**键 K** 供匹配，再提供一个**值 V** 作为要取回的内容。键和查询决定读取多少，值决定读到什么。

这是单个注意力头的一行。为了能手算，直接给出投影后的二维查询和键，把值简化成标量。数值是教学用的构造数据，不代表模型对中文词义的判断。

| 位置 | 词元 | 键 $k_i$ | 值 $v_i$ |
| --- | --- | --- | --- |
| 1 | 小猫 | (1, 0) | 2 |
| 2 | 正在 | (−1, 0) | 0 |
| 3 | 追 | (1, 1) | 1 |
| 4 | 球 | (2, 2) | 9 或 −9 |

第三个位置的查询 $q=(1,1)$。把它与每一个键做[点积](../FOUNDATIONS/index.md)，得到 $[1,-1,2,4]$。键维度 $d_k=2$，因此把这些分数除以 $\sqrt{2}$。如果各维乘积近似独立、均值为零且方差为 1，求和的方差会随维度增长，除以 $\sqrt{d_k}$ 能把分数的尺度拉回去。

## 为什么要在 Softmax 前屏蔽？

第四个键的原始分数最高，但它属于未来。把它的分数替换成 $-\infty$，它对分子和分母的贡献都变为零。为了数值稳定，代码还会把所有允许的分数减去同一个最大值。

$$
\begin{aligned}
p_i &= \frac{\exp(s_i)}{\sum_j \exp(s_j)}\\[4pt]
o_3 &= \sum_i p_i v_i
\end{aligned}
$$

开启掩码后，权重约为 $[0.306,0.074,0.620,0]$。先用这组舍入后的数计算。

$$
\begin{aligned}
&0.306\times 2+0.074\times 0\\
&\qquad{}+0.620\times 1+0\times 9\\
&=0.612+0.620=1.232.
\end{aligned}
$$

用未舍入的权重算得 **1.231**。这是上下文表示的一个分量，后面还要经过其他层才能预测词元。

## 权重接近 0.62 的词，贡献也最大吗？

停在第 3 步，四根横条表示概率。走到第 4 步，横条改画每个词的**贡献** $p_iv_i$，中线为零，向右为正，向左为负。每帧的四根条共用同一刻度，读数时留意左右两端的范围。

“追”的值为 1，贡献约为 0.620。“小猫”的权重约为 0.305695，值为 2，先乘再取三位小数得到 **0.611**，几乎一样多。“正在”分到非零权重，值却为 0，贡献条恰好消失。它仍参与权重归一化，删掉它会改变其他词的份额。

## 用反例检查因果性

固定查询和所有键，只改第四个值。掩码开启时，把 9 换成 −9，输出保持 1.231。关闭掩码后再做一次，输出从 6.812 变成 −6.118。第 3 步里“球”仍占约 71.8%，第 4 步里它的贡献却从向右的 6.465 变成向左的 −6.465。**权重决定读多少，值决定读到的内容和符号。**

<div class="frame-picks" markdown>

**画面对照** [遮住未来](?lab=attention&x=3&mode=1#figure-attention) [正贡献](?lab=attention&x=3&mode=2#figure-attention) [负贡献](?lab=attention&x=3&mode=3#figure-attention)

</div>

<div class="ai-quiz" role="group" aria-label="理解自测">
  <strong>先对四个位置做 Softmax，再把第四个权重直接置零，能得到同样结果吗？</strong>
  <button type="button" data-why="第四个分数已经参与分母计算，前三个权重之和小于 1。">可以</button>
  <button type="button" data-why="置零后还要把剩余权重除以它们的总和。提前掩码能直接排除未来项。" data-correct="true">还需要重新归一化</button>
  <output aria-live="polite"></output>
</div>

## 从一行到多头注意力

现在把所有位置排成矩阵，**行表示谁在查询，列表示允许读取谁**。为了手算，令每个位置的查询恰好等于该位置的键，第三行和刚才相同。绿色是当前行，颜色越深权重越大，叉号是被屏蔽的位置。关掉掩码再看右上角。

<div data-ai-demo="b29" data-autoplay="true"></div>

把查询位置移到 4。第二列写着 $<0.01$，表示“正在”分到的权重很小，约为 0.000791，下方保留三位小数显示 0.001。只有叉号表示被掩码挡住。

实际模型用输入矩阵 $X$ 做三次[矩阵乘法](../FOUNDATIONS/index.md)，得到 $Q=XW_Q$、$K=XW_K$、$V=XW_V$。每个头有自己的投影。若有 4 个位置，每头的键有 2 维，那么 $QK^\top$ 是 $4\times4$，每行单独归一化。假如有两个头，每头的值有 3 维，每头会输出 $4\times3$。沿特征轴拼接成 $4\times6$，再乘输出矩阵把信息混合。头的数量不会改变词元数量。

<div class="ai-quiz" role="group" aria-label="屏蔽与微小权重">
  <strong>第 4 行第 2 列显示小于 0.01，实际约为 0.000791。固定所有查询和键，只把第 2 个标量值加 1000。第 4 行的加权和会怎样？</strong>
  <button type="button" data-correct="true" data-why="该位置可见。权重不变，贡献的增量就是 0.000791 × 1000。">增加约 0.791</button>
  <button type="button" data-why="灰叉表示被屏蔽，极小的正数仍能传递信息。把第 4 行和第 1 行对照看看。">完全不动</button>
  <button type="button" data-why="用三位小数显示的 0.001 来乘，舍入误差也会被放大一千倍。这里有更精确的读数。">增加约 1</button>
  <output aria-live="polite"></output>
</div>

[延伸阅读 · 自注意力与多头投影](https://d2l.ai/chapter_attention-mechanisms-and-transformers/multihead-attention.html)

## 写一个未来信息检查

```python
from math import exp, sqrt

def attend(mask, last):
    q, keys = (1, 1), [(1, 0), (-1, 0), (1, 1), (2, 2)]
    s = [sum(a*b for a, b in zip(q, k)) / sqrt(len(q)) for k in keys]
    if mask:
        s[3] = -float("inf")
    e = [exp(v - max(s)) for v in s]
    p = [v / sum(e) for v in e]
    return sum(pi * vi for pi, vi in zip(p, [2, 0, 1, last]))

for mask in [True, False]:
    print(mask, [round(attend(mask, v), 3) for v in (9, -9)])
assert attend(True, 9) == attend(True, -9)
```

再试着把第四个键从 $(2,2)$ 改为 $(5,5)$。掩码开启时，第三个位置的输出仍然不该变。把这个检查应用到整个模型时，要固定前缀并关闭随机性。

## 只改第四个值，能否从两次输出反推出它的注意力权重？

固定掩码、查询和键，其他值保持不变。两次输出相减，前三项抵消，剩下 $o(9)-o(-9)=18p_4$。关闭掩码时可估算 $p_4\approx(6.812+6.118)/18\approx0.718$。打开掩码后差值为 0。如果修改的是键，其他权重也可能变化，这个推法便不再成立。

[原论文第 3.2 节 · Attention Is All You Need](https://arxiv.org/html/1706.03762v7#S3.SS2)

**专题延伸**　[把刚算的那行分块读，怎样得到相同结果？](../TOPICS/attention.md)

**接着想一想**　[两个词一起往后挪，为什么注意力分数没变？](../TOPICS/rope.md)
