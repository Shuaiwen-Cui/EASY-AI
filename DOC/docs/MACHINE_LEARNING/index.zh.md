# 准确率都是 98%，漏报能差多少？

假设 100 段振动记录里有两段异常。按模型给出的异常分数从高到低排列，**方块代表异常记录，圆点代表正常记录**。先看阈值 **0.95**，再跳到 **0.40**。哪个设置能检出全部异常？

<div data-ai-demo="classification" data-autoplay="true"></div>

## 把一个点从一格移到另一格

规定分数 **大于等于** 阈值就报警。前四段的分数依次为 0.90、0.80、0.60、0.40，第一段和第四段是异常。其余 96 段都是正常，分数最高为 0.24。

| 阈值 | 检出 TP | 误报 FP | 漏报 FN | 准确率 | 召回率 |
| --- | --- | --- | --- | --- | --- |
| 0.95 | 0 | 0 | 2 | 98% | 0% |
| 0.85 | 1 | 0 | 1 | 99% | 50% |
| 0.75 | 1 | 1 | 1 | 98% | 50% |
| 0.40 | 2 | 2 | 0 | 98% | 100% |

从 0.85 降到 0.75 时，新增的报警恰好来自第二段正常记录。它从 TN 移到了 FP，真正例数没有增加。模型的排序没变，变的是报警规则。

## 谁在分母里？

$$
\text{Precision}=\frac{TP}{TP+FP}
\qquad
\text{Recall}=\frac{TP}{TP+FN}
$$

精确率问「报警里有多少是真的」，召回率问「真异常里找到了多少」。在 0.95 处没有报警，精确率分母为 0，图中用横线代替。下方每个青点对应一种报警集合，橙点是当前选择。降低阈值时，召回率不会下降，精确率可能上升也可能下降。

## 错一次的代价

假设一次漏报代价为 10，一次误报代价为 1，总代价为 $10FN+FP$。在本例里，0.95 的代价为 20，0.40 的代价为 2。两者都只错了两次。

<div class="ai-quiz" role="group" aria-label="理解自测">
  <strong>现在反过来，误报代价为 10，漏报代价为 1。0.85 和 0.40 哪个更便宜？</strong>
  <button type="button" data-why="只漏报一次，代价为 1。另一方案有两次误报，代价为 20。" data-correct="true">0.85</button>
  <button type="button" data-why="它虽然没有漏报，却有两次代价很高的误报。">0.40</button>
  <output aria-live="polite"></output>
</div>

## 把两种错误合在一起看

[F1](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.f1_score.html) 是精确率与召回率的调和平均。写成 $F_1=2TP/(2TP+FP+FN)$，漏报和误报都会拉低得分。阈值 0.40 得到 $4/(4+2+0)=2/3$。阈值 0.85 得到 $2/(2+0+1)=2/3$。得分相同，漏报数却差了一次。若漏报损失很大，选择时还需要单独计价。

## 检查阈值边界

代码把分数放大 100 倍，用整数表示。试着把 `>=` 换成 `>`，看看阈值恰好是 40 时第四个样本去了哪一格。

```python
scores = [90, 80, 60, 40] + [s for s in range(24, 0, -1) for _ in range(4)]
actual = {0, 3}
for cutoff in (95, 85, 75, 40):
    alerts = {i for i, s in enumerate(scores) if s >= cutoff}
    tp, fp, fn = len(alerts & actual), len(alerts - actual), len(actual - alerts)
    print(cutoff, tp, fp, fn, 100 - fp - fn, fp + 10 * fn)
```

实际建模时，先按目标确定代价，在验证集上选阈值，再用留出的测试集报告结果。这组人为设定的数据只用来讲清计算。

## 60 秒面试练习

同一套报警规则换了工厂，召回率没变，为什么精确率会下降？

??? question "先口述，再展开核对"
    假设两边都能找到全部异常，每 100 条正常记录中恰有 1 条误报。甲厂有 100 条异常、900 条正常，精确率是 $100/(100+9)$，约 92%。乙厂有 10 条异常、900 条正常，精确率变成 $10/(10+9)$，约 53%。两厂的召回率和误报率都相同，异常的占比变了。

[拓展 · 窗口重叠](../EXPERIMENTS/windows.md) · [精确率与召回率](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_curve.html)
