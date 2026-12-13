# 经验风险与泛化

训练只约束观测点上的误差。在观测区间之外，预测还取决于**模型允许哪些函数**。先看最简单的线性模型 $\hat y=wx$，每个点到直线的竖直距离就是绝对误差。

## 拟合直线与损失曲线 { #intuition }

$$
\widehat R(w)=\frac1n\sum_i(wx_i-y_i)^2
$$

拖动斜率 $w$。左图的直线绕原点转动，右图的点沿损失曲线移动。同一组误差在左图表现为线段，在右图汇总为一个高度。

<div data-forecast="slope">当斜率从 1.5 增至 2，均方误差从 3.55 降到 0.8，梯度从 −11 升到 0。</div>

这五个点的横坐标为 $1,2,3,4,5$，观测值为 $2,5,5,7,11$。将平方展开，代入 $\sum x_i^2=55$、$\sum x_i y_i=110$ 和 $\sum y_i^2=224$，得到

$$
\begin{aligned}
\widehat R(w)&=11w^2-44w+44.8\\
&=11(w-2)^2+0.8,\\
\widehat R'(w)&=22(w-2).
\end{aligned}
$$

**高度决定误差大小，切线斜率决定下降方向。** $w=1.5$ 和 $w=2.5$ 的损失都是 3.55，但梯度分别为 $-11$ 与 $11$。在最低点 $w=2$，梯度为零，仍有四个非零残差。此时相互抵消的是各样本对梯度的贡献。

### 训练误差能否决定外推结果？

直线的训练均方误差为 0.8。分段线性插值可以穿过所有训练点，使训练误差降到 0。两者在 $x=6$ 处分别预测 12 和 15，后者额外假设最后一段的斜率保持不变。

<div data-forecast="cases">训练误差为 0 的折线预测 15，线性模型预测 12。</div>

固定模型，只在 12 和 15 之间切换测试标签。误差排序翻转，暴露了训练数据没有约束的部分。即使固定插值曲线，也可以从最后一个点按任意斜率延伸，训练损失始终为零。选择哪种延伸方式，体现了模型的**归纳偏置**。

<div class="ai-quiz" role="group" aria-label="观察测试结果后才选择拟合函数，这个测试集还能独立评价选出的函数吗？">
  <strong>观察测试结果后才选择拟合函数，这个测试集还能独立评价选出的函数吗？</strong>
  <button type="button" data-why="模型选择本身也使用了测试标签。">能，拟合参数没变</button>
  <button type="button" data-correct="true" data-why="独立评价需要未参与拟合和选择的数据。">不能，选择过程依赖测试集</button>
  <output aria-live="polite"></output>
</div>

## 期望风险与最优预测 { #derive }

固定 $x=6$。设真实响应 $Y$ 以概率 $p$ 取 15，否则取 12。对候选预测值 $a$，把每种可能的损失按概率加权，得到**条件风险**。

<div data-forecast="risk">当两种结果等可能时，最优预测为 13.5，最低风险为 2.25。</div>

令 $d=a-12$。展开再配方，

$$
\begin{aligned}
R(a)&=(1-p)d^2+p(d-3)^2\\
&=(d-3p)^2+9p(1-p).
\end{aligned}
$$

右侧第一项是预测值偏离条件均值的平方，调节 $a$ 可以把它降到零。第二项是给定信息下的条件方差。移动 $p$，最低点的位置和高度都会改变。

- **平方损失**的最优预测是条件均值 $12+3p$。当 $p=0.5$ 时，最优值 13.5 本身从未出现。
- **绝对损失**的最优预测是条件中位数。当两种结果等可能时，区间 $[12,15]$ 内的任意预测都有相同的最低风险 1.5。

<div class="ai-quiz" role="group" aria-label="当 P(Y=15)=0.25 时，平方损失下的最优预测是多少？">
  <strong>当 P(Y=15)=0.25 时，平方损失下的最优预测是多少？</strong>
  <button type="button" data-why="这是众数。平方损失的最优解还要考虑偏离的幅度。">12</button>
  <button type="button" data-why="这是两种结果等可能时的均值。">13.5</button>
  <button type="button" data-correct="true" data-why="条件均值为 12 + 3 × 0.25 = 12.75。">12.75</button>
  <output aria-live="polite"></output>
</div>

## 检验泛化结论 { #research }

只改变测试分布，比较直线、折线和已知条件均值时的风险。最后一项提供理论下界，训练时一般无法直接获得。

```python
from statistics import mean

history = [2, 5, 5, 7, 11]
minutes = range(1, 6)
speed = sum(x*y for x, y in zip(minutes, history)) / sum(x*x for x in minutes)
line = 6 * speed
bend = history[-1] + (history[-1] - history[-2])
assert (line, bend) == (12, 15)

for n in (0, 25, 50, 75, 100):
    outcomes = [12] * (100-n) + [15] * n
    best = mean(outcomes)
    def risk(a):
        return mean((a-y)**2 for y in outcomes)
    assert risk(best) <= min(risk(line), risk(bend))
    print(n, risk(line), risk(bend), risk(best))
```

当 $p$ 从 0.25 变到 0.75，两条规则的风险从 $(2.25,6.75)$ 变成 $(6.75,2.25)$。训练集没有变化。评价模型前必须明确**未来数据来自哪个分布**。

[Recht 等人](https://proceedings.mlr.press/v97/recht19a.html)在新采集的图像上重新评估分类器。比较结果时要区分绝对准确率变化和模型相对排序变化。[WILDS 的跨地点评估](https://proceedings.mlr.press/v139/koh21a/koh21a.pdf#page=4)则说明，若目标是泛化到未见地点，划分数据时需要把地点作为整体留出。

继续阅读[数据划分](03.md#windows)、[偏差与方差](12.md)和[分层评估](36.md)。

<div class="ml-next" markdown>

同一组连续观测改成阈值标签后，目标函数和最优决策怎样变化？

[数据与任务](../ROUTES/ml.md#core-1) [任务定义 :material-arrow-right:](01.md)

</div>
