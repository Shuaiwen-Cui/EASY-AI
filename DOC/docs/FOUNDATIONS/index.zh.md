# 点积、投影与余弦相似度

把向量间的匹配分解为两个因素，**长度和夹角**。当 $u$ 是单位向量时，点积就是 $v$ 沿 $u$ 的有符号投影长度。

$$
u^\top v=\Vert u\Vert \,\Vert v\Vert \cos\theta
$$

先固定夹角，改变 $v$ 的长度，再固定长度旋转 $v$。观察水平投影和余弦值在哪次操作中分离。

<div data-ai-demo="projection" data-autoplay="true"></div>

## 读懂投影的符号

先停在 **60°**，长度设为 3。橙色虚线把向量端点投到水平轴上。它的横坐标是 $3\cos 60^\circ=1.5$。转到 **120°**，影子一样长，方向反过来，点积变成 −1.5。在 **90°**，向量有长度，水平分量却正好为零。

对任意两个非零向量，让其中一个方向成为横轴。另一个向量沿这个方向的有符号长度，再乘上第一个向量的长度，就是点积。

取输入 $x=(1,2)$ 与响应 $y=(2,5)$，点积 $x^\top y=1\times2+2\times5=12$。上标 $\top$ 将列向量转为行向量。把 $x$ 分解为平行和垂直于 $y$ 的两部分，只有平行分量对点积有贡献。

$$
u^\top v=\sum_i u_i v_i=\lVert u\rVert\lVert v\rVert\cos\theta
$$

## 去掉什么信息？

例如 $u=(1,0)$，$v=(3,4)$，点积为 $1\times3+0\times4=3$。向量 $v$ 的长度是 $\sqrt{3^2+4^2}=5$。把点积除以两根箭头的长度，得到余弦相似度 $3/(1\times5)=0.6$。

回到 **60°**，把长度从 3 改成 1。点积缩小到 0.5，余弦相似度始终是 0.5，因为分母也缩小了三倍。把两边都归一化，相当于主动忽略幅值。

想象两份歌单，分别有 3 首流行、4 首摇滚，以及 6 首流行、8 首摇滚。两个向量同向，余弦相似度为 1。如果你关心曲风比例，这很合理。如果你想找一份足够长的歌单，还需要保留歌曲数量。

<div class="ai-quiz" role="group" aria-label="理解自测">
  <strong>把 v 换成 −2v，原来的余弦相似度为 0.5。新的值是多少？</strong>
  <button type="button" data-why="分子乘了 −2，分母乘了 2。">1</button>
  <button type="button" data-why="负号让方向反转了。">0.5</button>
  <button type="button" data-why="长度比例抵消，方向反转的负号保留下来。" data-correct="true">−0.5</button>
  <output aria-live="polite"></output>
</div>

## 矩阵乘法就是反复取一行和一列

把样本排成矩阵 $X$ 的两行，把模板放进 $W$ 的两列。停在第 2 格，左侧紫色第一行 $(2,1)$ 和中间橙色第二列 $(2,0)$ 做点积，右侧青格得到 $2\times2+1\times0=4$。

<div data-ai-demo="b04" data-autoplay="true"></div>

有 $n$ 个样本，每个样本 $d$ 个特征，要同时打 $k$ 个分。$X$ 是 $n\times d$，$W$ 是 $d\times k$。中间的 $d$ 是每次做点积时的配对个数，必须一致。结果形状是 $n\times k$。

## 复算三个位置

```python
from math import cos, radians

for angle in (60, 90, 120):
    c = cos(radians(angle))
    print(angle, round(3*c, 2), round(c, 2))
```

零向量没有方向，代入余弦公式会除以零。空歌单就属于这种情况，不能根据曲风比例给它排序。

## 同一个问题，点积和余弦会选出不同的第一名吗？

取单位向量 $u=(1,0)$，候选 $a=(2,2)$ 和 $b=(1,0)$。点积分别为 2 和 1，前者更大。余弦分别为 $2/\sqrt{8}\approx0.707$ 和 1，后者更大。把 $a$ 画成长而倾斜的箭头，$b$ 画成短而同向的箭头，前者水平投影更长，后者夹角更小。

如果把每个非零候选都缩放到单位长度，再用固定的非零向量比较，两种排名便会一致。因为余弦公式里，所有候选的分母都相同。

<div class="ai-quiz" role="group" aria-label="方向相同也会改变排名吗">
  <strong>查询仍是 (1, 0)。把两个候选都缩到单位长度。现在 a = (2, 2) 和 b = (1, 0) 中，谁的点积更大？</strong>
  <button type="button" data-correct="true" data-why="缩放后，a 在水平方向只剩约 0.707，b 仍是 1。去掉长度优势后，排名和余弦一致。">b</button>
  <button type="button" data-why="2 是缩放前的水平分量。a 的原长度是 √8，两个分量都要除以它。">a</button>
  <button type="button" data-why="两个箭头总长相同，向右伸出的距离却不同。把倾斜的箭头投到横轴上试试。">打平</button>
  <output aria-live="polite"></output>
</div>

[把点积用到注意力中 →](../LLM/index.md) · [比较两条直线](../EXPERIMENTS/two-lines.md) · [线性代数图解](https://d2l.ai/chapter_preliminaries/linear-algebra.html)

**专题延伸**　[两个向量做点积时，哪一项的舍入误差影响最大？](../TOPICS/quantization.md)

<div class="ml-next" markdown>

检出率为 90% 时，模型判正的样本中也有 90% 是正例吗？

[数学工具](../ROUTES/ml.md#core-2) [概率与贝叶斯 :material-arrow-right:](../BASICS/05.md)

</div>
