# 一个词元怎样读取前文？

假设模型在第三个位置「追」，正准备预测下一个词元。训练时整句已经在手边，怎样让第三个位置**读不到第四个位置**？观察下面四步，再把掩码从「开」切到「关」。

<div data-ai-demo="attention" data-autoplay="true"></div>

## 一、点积决定匹配程度

这是单个注意力头的一行。为了能手算，直接给出投影后的二维查询和键，把值简化成标量。数值是教学用的构造数据，不代表模型对中文词义的判断。

| 位置 | 词元 | 键 $k_i$ | 值 $v_i$ |
| --- | --- | --- | --- |
| 1 | 小猫 | (1, 0) | 2 |
| 2 | 正在 | (−1, 0) | 0 |
| 3 | 追 | (1, 1) | 1 |
| 4 | 球 | (2, 2) | 9 或 −9 |

第三个位置的查询 $q=(1,1)$。把它与每一个键做[点积](../FOUNDATIONS/index.md)，得到 $[1,-1,2,4]$。键维度 $d_k=2$，因此把这些分数除以 $\sqrt{2}$。如果各维乘积近似独立、均值为零且方差为 1，求和的方差会随维度增长，除以 $\sqrt{d_k}$ 能把分数的尺度拉回去。

## 二、为什么要在 Softmax 前屏蔽？

第四个键的原始分数最高，但它属于未来。把它的分数替换成 $-\infty$，它对分子和分母的贡献都变为零。为了数值稳定，代码还会把所有允许的分数减去同一个最大值。

$$
p_i = \frac{\exp(s_i)}{\sum_j \exp(s_j)},\qquad
o_3=\sum_i p_i v_i
$$

开启掩码后，权重约为 $[0.306,0.074,0.620,0]$，输出约为 $0.306\times2+0.074\times0+0.620\times1=1.232$。用未舍入的权重算得 **1.231**。这是上下文表示的一个分量，后面还要经过其他层才能预测词元。

## 三、用反例检查因果性

固定查询和所有键，只改第四个值。掩码开启时，把 9 换成 −9，输出保持 1.231。关闭掩码后再做一次，输出从 6.812 变成 −6.118。两次权重相同，变的是被加权的内容。

<div class="ai-quiz" role="group" aria-label="理解自测">
  <strong>先对四个位置做 Softmax，再把第四个权重直接置零，能得到同样结果吗？</strong>
  <button type="button" data-why="第四个分数已经参与分母计算，前三个权重之和小于 1。">可以</button>
  <button type="button" data-why="置零后还要把剩余权重除以它们的总和。提前掩码能直接排除未来项。" data-correct="true">还需要重新归一化</button>
  <output aria-live="polite"></output>
</div>

## 四、从一行到多头注意力

现在把所有位置排成矩阵，**行表示谁在查询，列表示允许读取谁**。为了手算，令每个位置的查询恰好等于该位置的键，第三行和刚才相同。绿色是当前行，颜色越深权重越大，叉号是被屏蔽的位置。关掉掩码再看右上角。

<div data-ai-demo="b29" data-autoplay="true"></div>

实际模型用输入矩阵 $X$ 做三次[矩阵乘法](../FOUNDATIONS/index.md)，得到 $Q=XW_Q$、$K=XW_K$、$V=XW_V$。每个头有自己的投影。若有 4 个位置，每头的键有 2 维，那么 $QK^\top$ 是 $4\times4$，每行单独归一化。假如有两个头，每头的值有 3 维，每头会输出 $4\times3$。沿特征轴拼接成 $4\times6$，再乘输出矩阵把信息混合。头的数量不会改变词元数量。

[延伸阅读 · 自注意力与多头投影](https://d2l.ai/chapter_attention-mechanisms-and-transformers/multihead-attention.html)

## 五、写一个未来信息检查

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

## 60 秒面试练习

只改第四个值，能否从两次输出反推出它的注意力权重？

??? question "先口述，再展开核对"
    固定掩码、查询和键，其他值保持不变。两次输出相减，前三项抵消，剩下 $o(9)-o(-9)=18p_4$。关闭掩码时可估算 $p_4\approx(6.812+6.118)/18\approx0.718$。打开掩码后差值为 0。如果修改的是键，其他权重也可能变化，这个推法便不再成立。

[原论文第 3.2 节 · Attention Is All You Need](https://arxiv.org/html/1706.03762v7#S3.SS2)
