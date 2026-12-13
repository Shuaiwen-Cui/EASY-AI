# 两个独立的原因，怎么忽然相关了？

雨和定时喷头都会把地面弄湿。喷头的定时器完全不看天气。看到地湿，你更相信下过雨。再看到喷头刚开过，为什么你又没那么相信下过雨了？

## 沿箭头生成，逆着证据更新 { #intuition }

用 R 表示下雨，S 表示喷水，W 表示地湿。画出 $R\to W\leftarrow S$。本例假定两个原因独立，只要有一个发生，地面必湿，两者都没发生就干。

<div data-ai-demo="evidence" data-autoplay="true"></div>

上排占 20%，代表下雨。右列是喷水，灰色是地干。先把喷水概率停在 0.5，把整张图想成 100 块地。只下雨 10 块，两者都有 10 块，只喷水 40 块，地干 40 块。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>只从湿地中抽一块，下过雨的概率是多少？</strong>
  <button type="button" data-why="还要包括既下雨又喷水的地。">1/6</button>
  <button type="button" data-correct="true" data-why="60 块湿地中 20 块有雨。">1/3</button>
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

设 $P(S)=s$。地湿来自下雨，或没下雨却喷水，两项互斥，故 $P(W)=0.2+0.8s$。雨必使地湿，故 $P(R,W)=0.2$。相除就得到图下方的比例。

固定 $s=0.5$。只看地湿，下雨概率升到 $1/3$。再知喷头开过，下雨概率变成 $10/50=0.2$。如果得知喷头没开，就必然下过雨。同样观察地湿后，知道一个原因会改变对另一个原因的判断。W 是两条箭头相撞的**碰撞点**。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>观察到雨和喷水在湿地中负相关，关掉喷头会增加降雨吗？</strong>
  <button type="button" data-correct="true" data-why="改变喷头不会改动生成天气的机制。">不会</button>
  <button type="button" data-why="只挑湿地已经改变了样本组成。">会</button>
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
