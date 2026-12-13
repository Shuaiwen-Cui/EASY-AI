# 先验漂移与决策阈值

固定真正率 0.8 和假正率 0.1，让正类比例 $\pi$ 变化。模型阈值不动，判正样本的后验概率依然会变化。

## 判正集合的构成 { #intuition }

$$
P(Y{=}1\mid +)=\frac{8\pi}{1+7\pi}
$$

固定阈值和两类各自的报警概率。每批 1000 人，横着读表看两种错误，竖着只看报警一列。横条把这列重新分成两份。

<div data-ai-demo="shift" data-autoplay="true"></div>

当正例占 10%，100 个正例贡献 80 次真报警，900 个负例贡献 90 次误报。查准率 $80/170$ 约为 47.1%。正例占 1% 时，分子骤降到 8，误报却增至 99。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>基率 1% 时，报警为真的比例约多少？</strong>
  <button type="button" data-correct="true" data-why="8 除以 107。">7.5%</button>
  <button type="button" data-why="这是从正例出发看报警，方向反了。">80%</button>
  <output aria-live="polite"></output>
</div>

## 分开估计概率和选择行动 { #derive }

写 $\pi$ 为基率，分子是真报警占全体的比例，分母加上误报占全体的比例。

$$
\mathrm{PPV}=\frac{0.8\pi}{0.8\pi+0.1(1-\pi)}.
$$

如果目标人群中某人的**已校准概率**为 $p$，误报损失 1，漏报损失 4，正确决策无损失。报警的期望损失是 $1-p$，静默是 $4p$。比较两者，得到 $p>0.2$ 时报警。同分可以任选。这里的 $p$ 可以因人而异，整列平均值不能替代个体信息。

**训练时多抽正例会怎样？** 若只改变类别比例，给定类别的特征分布保持不变，由贝叶斯公式，后验赔率等于似然比乘先验赔率。训练样本正负各半，目标基率 1%，就要把训练后验赔率乘 $1/99$。训练概率 0.8 的赔率为 4，校正后概率是 $4/103$。若采样还偏向更容易的正例，这种校正就没有保证。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>目标概率 0.3 时该怎么选？</strong>
  <button type="button" data-why="0.5 阈值隐含了对两种错误代价的假设。">静默</button>
  <button type="button" data-correct="true" data-why="0.7 小于 1.2。">报警</button>
  <output aria-live="polite"></output>
</div>

## 两组错误率相同，待遇就一样吗？ { #research }

把两帧当作两个群体。类内错误率相同，报警后的可信度和误报负担仍可能相差很大。要说明谁承担错判、两组标签是否一样可靠、复核资源如何分配。仅靠一个指标无法回答这些价值判断。再看[概率校准](../BASICS/calibration.md)与[阈值](../BASICS/11.md)。

## 最后用 Python 核对

```python
for positives in (100, 10):
    tp = positives * 8 // 10
    fp = (1000 - positives) // 10
    print(tp, fp, round(tp / (tp + fp), 4))
```
