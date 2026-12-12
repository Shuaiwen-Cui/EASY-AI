# 向量变长，方向就更相似吗？

一段信号的振幅变成三倍，波形没变。比较它和一个模板时，应该得到更大的相似度吗？先把模板简化成水平向右的单位向量 $u=(1,0)$，旋转紫色向量 $v$。青色线段显示它在水平轴上的投影。

<div data-ai-demo="projection" data-autoplay="true"></div>

## 读懂投影的符号

先停在 **60°**，长度设为 3。橙色虚线把向量端点投到水平轴上。它的横坐标是 $3\cos 60^\circ=1.5$。转到 **120°**，影子一样长，方向反过来，点积变成 −1.5。在 **90°**，向量有长度，水平分量却正好为零。

对任意两个非零向量，让其中一个方向成为横轴。另一个向量沿这个方向的有符号长度，再乘上第一个向量的长度，就是点积。

$$
u^\top v=\sum_i u_i v_i=\lVert u\rVert\lVert v\rVert\cos\theta
$$

## 去掉什么信息？

回到 **60°**，把长度从 3 改成 1。点积缩小到 0.5，余弦相似度始终是 0.5，因为分母也缩小了三倍。把两边都归一化，相当于主动忽略幅值。

- 找波形相似的振动片段时，这个选择可能有用。
- 如果关注振动强度是否异常，单看余弦会丢掉强度信息。可以另外保留均方根特征。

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

零向量没有方向，代入余弦公式会除以零。上线前需要为全零输入单独定义处理方式。

## 60 秒面试练习

同一个查询，用点积和余弦给候选排序，会选到不同的第一名吗？

??? question "先口述，再展开核对"
    取单位查询 $u=(1,0)$，候选 $a=(2,2)$ 和 $b=(1,0)$。点积为 2 和 1，选 $a$。余弦约为 0.707 和 1，选 $b$。在图上分别设想一个长而倾斜的向量和一个短而同向的向量，前者投影更长，后者夹角更小。把所有非零候选都缩放到单位长度后，固定非零查询的两种排名一致。

[把点积用到注意力中 →](../LLM/index.md) · [动手计算均方误差](../EXPERIMENTS/two-lines.md) · [线性代数图解](https://d2l.ai/chapter_preliminaries/linear-algebra.html)
