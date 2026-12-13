# 注意力的访问范围与权重分配

[循环网络](../BASICS/27.md)把历史压缩到状态中。注意力保留一组键和值，让查询按相关性读取。先用掩码确定哪些位置可见，再对可见位置的分数做 softmax。固定查询，观察移除一个位置如何改变其余权重。

## 固定第二个位置，切换记忆来源 { #intuition }

查询 Q 是检索条件，键 K 用于匹配，值 V 是最终读回的内容。图中把匹配后的分数直接给出。每个分数可看作查询和键的点积除以 $\sqrt{d_k}$，其中 $d_k$ 是键的维度。

<div data-ai-demo="routing" data-autoplay="true"></div>

**双向自注意力**的查询、键、值来自同一序列，第二位可以读第三位。**因果自注意力**仍读同一序列，第二位只能看前两位。**交叉注意力**从解码端提出查询，读另一组编码记录 E。为便于比较，图中交叉注意力沿用同样的分数，换成值 6、8、12。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>哪种模式下把第三个分数调得再大也没有影响？</strong>
  <button type="button" data-correct="true" data-why="对第二个查询而言，第三位尚不可见。">因果自注意力</button>
  <button type="button" data-why="另一组记录也可以被第三个键匹配。">交叉注意力</button>
  <output aria-live="polite"></output>
</div>

## 屏蔽必须改变分母 { #derive }

先让三个分数都为零，指数都是 1。双向输出为 $(2+4+10)/3$。再把末位分数调到 $2\ln 2$，因为 $e^{2\ln 2}=4$，三个权重就变为 $1/6,1/6,4/6$。横条长度表示每一项的权重乘它的值。

$$
o=\frac{2+4+4\times10}{1+1+4}=\frac{46}6.
$$

因果模式在 softmax 前把第三个分数设为负无穷，其指数变成 0，输出 $6/2=3$。若只把第三个值改成 0，分母仍为 6，输出降为 1。未来的分数仍能影响结果，信息已经泄漏。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>交叉模式同样用 1、1、4 作相对权重，读回多少？</strong>
  <button type="button" data-why="这是沿用旧的值向量时的答案。">46/6</button>
  <button type="button" data-correct="true" data-why="6 加 8 加 4 乘 12。">62/6</button>
  <output aria-live="polite"></output>
</div>

## 把记录顺序互换，输出会变吗？ { #research }

固定查询，把可见的键和值成对交换，若没有引入位置信息，求和只改变顺序。若先后顺序决定语义，就需要让模型感知位置。继续读[掩码](../LLM/index.md)，再思考翻译时为什么能看完原文，同时不能偷看后面的译文。

## 最后用 Python 核对

```python
from math import exp, log
for name, values, n in [("self", [2, 4, 10], 3),
                        ("causal", [2, 4, 10], 2),
                        ("cross", [6, 8, 12], 3)]:
    scores = [0, 0, 2 * log(2)]
    weights = [exp(v) for v in scores[:n]]
    out = sum(w * v for w, v in zip(weights, values)) / sum(weights)
    print(name, round(out, 4))
```

<div class="dl-next" markdown>

一个头只给出一种加权读法。让两个头同时看四个图块，怎样把结果写回原位置？

[注意力与 Transformer](../ROUTES/dl.md#attention) [Transformer 模块 :material-arrow-right:](../DEEP_LEARNING/transformer.md)

</div>
