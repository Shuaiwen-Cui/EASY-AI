# 多答对六题，证据有多强？

在同样的 100 道题上，A 答对 80 道，B 答对 86 道。假如 B 只修好了 A 的六个错误，再没犯新错，和它修好了十三个却新错了七个，哪一种更能说服你？

## 给每道题记一次输赢 { #intuition }

先搁置两者都答对和都答错的题，它们对净胜场都贡献 0。表格右上角是只有 A 对的题数 $t$，左下角是只有 B 对的题数 $t+6$。图下的每根柱代表假定双方胜算相同时，A 独赢相应题数的概率。

<div data-ai-demo="compare" data-autoplay="true"></div>

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>只有 A 对 7 题时，有多少题分出胜负？</strong>
  <button type="button" data-correct="true" data-why="7 加 13 是分歧数，13 减 7 是净胜数。">20</button>
  <button type="button" data-why="把反向的输赢相消会丢失波动的信息。">6</button>
  <output aria-live="polite"></output>
</div>

## 在没有优势的假设下，结果有多极端？ { #derive }

假定题目独立同分布、两模型事先固定，且在总体中“A 独对”和“B 独对”等可能。给定分歧数 $m=2t+6$，每次分歧就像抛一枚公平硬币。A 独对的总数服从二项分布。

当 $t=0$，六次全归一方的概率是 $2/2^6=0.03125$。乘 2 是因为事前约定看双向差异。当 $t=7$，20 次里 A 至多赢 7 次或至少赢 13 次都一样极端。数出每种赢法的排列，得到精确 McNemar 检验的双侧概率。

$$
p=2\sum_{j=0}^{t}\binom mj 2^{-m}.
$$

第二种结果约为 0.263。橙色两端的总概率变大了。直觉上，每一次分歧贡献 +1 或 −1，零假设下总和的标准差是 $\sqrt m$。同样的 6 相对于 $\sqrt{20}$ 更普通。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>0.03125 是哪件事的概率？</strong>
  <button type="button" data-why="反推假设的概率还需要额外的模型与先验。">两模型一样好的概率</button>
  <button type="button" data-correct="true" data-why="先假定胜算相同，再数两端。">给定零假设和分歧数，出现至少如此极端结果的概率</button>
  <output aria-live="polite"></output>
</div>

## 如果每道题有十个改写版本呢？ { #research }

同一原题上的错误可能成串出现。应保留同题配对，再以原题为单位重采样，观察分差的区间。若上百次调参都看了这份测试集，必须另留独立评测。汇报时同时给出 6 个百分点、分歧表、样本来源和实际代价。参看[模型选择](../BASICS/pipeline.md)。

**试了十个特征才找到一个显著的，还能相信吗？** 在[多重检验](../MACHINE_LEARNING/multitest.md)中比较至少误报一次的风险与误报比例的期望。

## 最后用 Python 核对

```python
from math import comb
for t in (0, 7, 14):
    m = 2 * t + 6
    p = 2 * sum(comb(m, j) for j in range(t + 1)) / 2**m
    print(t, t + 6, m, round(p, 5))
```

**继续推理**　[如果记录的是错了几分钟，该按行还是按司机重抽？](../MACHINE_LEARNING/pairedboot.md)
