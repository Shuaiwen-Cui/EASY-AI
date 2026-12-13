# 多重共线性与岭回归

特征近似共线时，系数沿某些方向大幅变化，预测却几乎不变。岭惩罚通过限制系数长度来降低这种敏感性。

## 缩小两个特征之间的差异 { #intuition }

$$
\min_w\left(\Vert Xw-y\Vert ^2+\lambda\Vert w\Vert ^2\right)
$$

四条记录中有两种独立变化的方向。先把它们写成两列。所有列都已经减去均值，因此这里不需要截距。

| 行 | $x$ | $z$ | 目标 $2x+0.1z$ |
|---|---:|---:|---:|
| 1 | 1 | 1 | 2.1 |
| 2 | 1 | −1 | 1.9 |
| 3 | −1 | 1 | −1.9 |
| 4 | −1 | −1 | −2.1 |

模型看见 $x_1=x$ 和 $x_2=x+\delta z$，看不见单独的 $z$。调小 $\delta$，第二列越像第一列，目标保持不变。把图停在 0.50、0.05 和 0.02，先看紫条的方向。

<div data-ai-demo="ridgepath" data-autoplay="true"></div>

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>当 δ = 0.05，怎样只用第二列就精确预测？</strong>
  <button type="button" data-correct="true" data-why="两倍的第二列恰好是 2x 加 0.1z。">乘 2</button>
  <button type="button" data-why="第二列中 z 的系数已经缩小了。">乘 0.1</button>
  <output aria-live="polite"></output>
</div>

## 先解两个数，再看正规方程 { #derive }

把预测式展开。要在四行上全部拟合，就要同时匹配 $x$ 与 $z$ 的系数。

$$
\begin{aligned}
\hat y&=(w_1+w_2)x+\delta w_2z,\\
w_1+w_2&=2,\\
\delta w_2&=0.1.
\end{aligned}
$$

只要 $\delta>0$，就有 $w_2=0.1/\delta$。当 $\delta=0.02$，解为 $(-3,5)$。两权重在共同方向上相互抵消，却把第二列中极小的差异放大了 5 倍。若新输入 $(1,0)$ 打破这种相关关系，预测就只剩 $-3$。

**岭回归怎样稳定解？** 用均方误差加 $\lambda(w_1^2+w_2^2)$。对每个系数求导并令导数为零。记 $G=X^\top X/4$、$h=X^\top y/4$，得到 $(G+\lambda I)w=h$。令 $a=1+\lambda$、$b=a+\delta^2$，代入上表。

$$
\begin{aligned}
a w_1+w_2&=2,\\
w_1+b w_2&=2+0.1\delta.
\end{aligned}
$$

不加惩罚时系数矩阵的行列式为 $\delta^2$，两式越来越像同一个条件。加上正的 $\lambda$ 后，行列式变成 $\delta^2+\lambda(2+\delta^2+\lambda)$。微小差异不再迫使系数无限增大，代价是容许训练误差。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>δ = 0 时，为什么图中两个最小二乘系数都显示 1？</strong>
  <button type="button" data-why="权重 2 和 0 给出相同训练预测。">从数据能唯一确定两者都是 1</button>
  <button type="button" data-correct="true" data-why="和为 2 时，两项平方和在相等时最小。">在所有最优解中选了长度最小的一个</button>
  <output aria-live="polite"></output>
</div>

## 系数为负，说明增加它会使目标下降吗？ { #research }

线性系数描述其余输入不动时拟合值怎样变化。若数据里几乎看不到这种独立变化，就要小心外推。先在训练折内统一尺度，按验证表现选正则化强度，还可以比较不同切分下系数与预测各自的稳定性。因果解释还需要[额外假设](../TOPICS/causal.md)。

## 最后用 Python 核对

```python
for d in (0.50, 0.05, 0.02, 0):
    fits = []
    for penalty in (0, 0.01):
        a, b = 1 + penalty, 1 + d*d + penalty
        det = a*b - 1
        w2 = (a*(2 + 0.1*d) - 2) / det if det else 1
        w1 = (2 - w2) / a
        fits.append((round(w1, 3), round(w2, 3)))
    print(d, fits)
```
