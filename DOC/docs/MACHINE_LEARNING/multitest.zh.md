# 同时做十次检验，还能按一次的标准判断吗？

假设十个新特征其实都没有用。你分别做检验，只要有一项的 p 值不超过 0.05 就宣布找到了改进。若检验彼此独立、零假设下 p 值连续且均匀，一次误报的概率是 5%。十次中至少出现一次误报的概率呢？

## 从一次检验走到一组检验 { #intuition }

用反面事件更容易算。全部十次都没误报的概率是 $0.95^{10}$，因此至少一次误报的概率约为 40.1%。这是重复执行整套流程时的长期比例。若多个特征用的是同一批验证数据，独立性通常需要另行论证。

现在换一组观测。下面十个 p 值已从小到大排列，哪些零假设为真未知。

| 名次 | p | 名次 | p |
|---:|---:|---:|---:|
| 1 | .003 | 6 | .090 |
| 2 | .011 | 7 | .180 |
| 3 | .014 | 8 | .320 |
| 4 | .030 | 9 | .540 |
| 5 | .048 | 10 | .900 |

<div data-ai-demo="multitest" data-autoplay="true"></div>

横轴是名次，纵轴是 p 值。只画前六项以看清低值，分母仍是十项。灰虚线是逐项阈值，橙线是 Bonferroni 阈值，紫色斜线是 BH 的逐名次界线。青点是 BH 最终选中的项。图下专门放大第 2、3 名的比较，左边是 p 值，右边是该名次的界线。把水平停在 5%，看看哪一项高过了自己的界线却仍能入选。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>开头十次独立检验的 40.1% 指什么？</strong>
  <button type="button" data-correct="true" data-why="它针对一整组检验。">至少有一次误报的概率</button>
  <button type="button" data-why="这不是从检验结果推回假设真假的概率。">每项发现为假的概率</button>
  <output aria-live="polite"></output>
</div>

## 两种校正保护的是什么？ { #derive }

令 $R$ 为拒绝的零假设数，$V$ 为其中错拒的数。**族错误率 FWER** 是 $P(V\ge 1)$。若一次错误就很昂贵，可以给每项分配 $q/m$ 的上限。因为并集概率不超过各项概率之和，即使相互依赖，只要每个真零假设下的 p 值有效，Bonferroni 也能把族错误率控制在 $q$ 以内。

**错误发现率 FDR** 考虑入选项中误报比例的期望。当没有入选项时，把这一比例记作零。

$$
\mathrm{FDR}=E\!\left[\frac{V}{\max(R,1)}\right].
$$

Benjamini–Hochberg（BH）先排序，再找满足 $p_{(i)}\le iq/m$ 的**最大名次**。若不存在就不选。存在就把它与所有更小的 p 值一并选中。在独立检验或满足特定正依赖条件时，BH 控制 FDR。

取 $q=0.05$。前三条界线是 .005、.010、.015。第二个 p 值 .011 高于自己的界线，第三个 .014 却低于 .015，之后再无合格项。因此 BH 取前三项，Bonferroni 只取第一项。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>在第二项不合格时立刻停止，会怎样？</strong>
  <button type="button" data-why="必须先检查后续名次。">正好得到 BH 的结果</button>
  <button type="button" data-correct="true" data-why="BH 的最后合格名次是 3。">漏掉名次 2 和 3</button>
  <output aria-live="polite"></output>
</div>

## 检验之前已经看过几十张图呢？ { #research }

先看结果再挑十项上报，校正这十项无法自动消除前面的筛选。要列出实际尝试过的假设，保留独立确认数据，并报告改进幅度和不确定性。若主张“某次选出的三项里必然最多一项错”，FDR 不能给出这样的逐次承诺。

对比[配对比较](../PRINCIPLES/compare.md)和[嵌套交叉验证](nesting.md)。前者检查给定模型的差异，后者评估选择过程。更多依赖条件见 [SciPy 的错误发现率说明](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.false_discovery_control.html)。

## 最后用 Python 核对

```python
p = [.003, .011, .014, .030, .048, .090, .180, .320, .540, .900]
m = len(p)
for q in (.01, .05, .10):
    raw = sum(v <= q for v in p)
    bonf = sum(v <= q/m for v in p)
    last = max((i for i, v in enumerate(sorted(p), 1) if v <= i*q/m),
               default=0)
    print(q, raw, bonf, last)
```
