# 贝叶斯网络与碰撞点偏差

两个相互独立的原因 $R,S$ 共同影响结果 $W$。只观察结果为真的子集，原本独立的原因可能变得相关。

## 从联合分布到条件分布 { #intuition }

$$
R\longrightarrow W\longleftarrow S
$$

图中 $W$ 是两个二值变量的逻辑或。先固定 $W=1$，再加入 $S=1$，比较 $R$ 的后验概率。

<div data-ai-demo="evidence" data-autoplay="true"></div>

固定 $P(R)=0.2$，拖动 $s=P(S)$。上排面积恒为 0.2，右列面积为 $s$。灰色区域是 $W=0$，其余三块的面积之和为 $P(W)$。令 $s=0.5$，从图中直接读取四块面积。

<div class="ai-quiz" role="group" aria-label="当 P(S) = 0.5 时，P(R = 1 | W = 1) 等于多少？">
  <strong>当 P(S) = 0.5 时，P(R = 1 | W = 1) 等于多少？</strong>
  <button type="button" data-why="分子还应包括 R 与 S 同时为真的区域。">1/6</button>
  <button type="button" data-correct="true" data-why="保留区域面积为 0.6，其中 R 为真的面积是 0.2。">1/3</button>
  <output aria-live="polite"></output>
</div>

## 一张图给出怎样的联合分布？ { #derive }

贝叶斯网络把联合概率拆成每个节点在给定其父节点时的概率之积。本图两个根节点独立，最后一个因子是一张确定的真假表。

$$
\begin{aligned}
&P(r,s,w)\\
&=P(r)P(s)P(w\mid r,s).
\end{aligned}
$$

事件 $W=1$ 可分为两个互斥区域，$R=1$ 和 $R=0,S=1$。由独立性，$P(W)=0.2+0.8s$。又因 $R=1$ 蕴含 $W=1$，分子固定为 0.2。

当 $s=0.5$ 时，$P(R\mid W)=1/3$。再观测到 $S=1$，后验降到 0.2。若 $S=0$，后验则为 1。给定共同结果后，两个独立变量产生了条件依赖。在图 $R\to W\leftarrow S$ 中，$W$ 称为**碰撞点**。

<div class="ai-quiz" role="group" aria-label="在该因果图中，干预 S 的取值会改变 R 的边际概率吗？">
  <strong>在该因果图中，干预 S 的取值会改变 R 的边际概率吗？</strong>
  <button type="button" data-correct="true" data-why="图中没有从 S 到 R 的有向路径。">不会</button>
  <button type="button" data-why="给定 W 引入的条件关联不能推出干预效应。">会</button>
  <output aria-live="polite"></output>
</div>

## 什么时候多控制一个变量反而有害？ { #research }

若技能甲或技能乙突出都能入围，只看入围者会制造两项技能互相替代的印象。比较共同原因 $R\leftarrow U\to S$ 与这里的共同结果。前者在没有别的通路时可通过给定 U 阻断关联，后者给定 W 却会打开通路。继续读[因果推断](../TOPICS/causal.md)。

## 最后用 Python 核对

```python
for s in (0.1, 0.5, 0.9):
    both = 0.2 * s
    only_rain = 0.2 * (1 - s)
    only_spray = 0.8 * s
    wet = both + only_rain + only_spray
    print(s, round((both + only_rain) / wet, 3), round(both / s, 3))
```
