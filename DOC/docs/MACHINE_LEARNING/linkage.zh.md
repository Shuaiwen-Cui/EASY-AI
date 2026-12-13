# 最近的两群，究竟量哪两个点？

沿一条直路摆四个点，坐标依次是 A = 0、B = 2、C = 5、D = 9。要求合成两群。有人把前三个放一起，有人左右各放两个。他们都说自己每次都合并最近的两群。

## 先读树枝的高度，再数有几棵树 { #intuition }

**凝聚层次聚类**从每点一簇开始，重复合并距离最小的两簇。树状图的叶子标出原始坐标，为方便阅读等距排开。纵轴是合并时的簇间距离。橙线及以下的合并都算数，青色树枝相连的点归为一组。

<div data-ai-demo="linkage" data-autoplay="true"></div>

第一次都合并 A 和 B，高度是 2。此后 AB 已经占据两个位置。把 AB 和 C 的距离定义为最近点对的距离，就是**单链接**。改用最远点对，就是**全链接**。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>AB 与 C 的两种距离分别是多少？</strong>
  <button type="button" data-correct="true" data-why="最近的是 B 到 C，最远的是 A 到 C。">3 和 5</button>
  <button type="button" data-why="4 是两段距离的平均值。">都是 4</button>
  <output aria-live="polite"></output>
</div>

## 切成两簇，为什么答案依然不同？ { #derive }

单链接比较 AB 到 C 的 3 和 C 到 D 的 4，先合成 ABC，再经由 C 到 D 的 4 把所有点连起来。合并高度依次为 2、3、4。要两簇时得到 ABC 与 D。

全链接下 AB 到 C 的距离为 5，大于 C 到 D 的 4。于是先出现 AB 与 CD，最后一刀要看 A 到 D 的距离 9。高度依次是 2、4、9。

若要的是紧凑分组，可以再算一次到各自均值的平方偏差总和。ABC 与 D 得 $38/3$，AB 与 CD 得 $2+8=10$。两种链接准则在合并时都没有直接最小化这项总和。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>单链接高度 4 合并了全部点，任意两点都至多相距 4 吗？</strong>
  <button type="button" data-why="这里限制的是相邻跳的长度。">是</button>
  <button type="button" data-correct="true" data-why="A 到 D 距离为 9，中间可以逐跳连接。">不是</button>
  <output aria-live="polite"></output>
</div>

## 细桥是有用的形状，还是噪声？ { #research }

若任务是判断能否沿路逐站补给，单链接的连通性很合适。若同组任意两点都必须足够近，全链接给出直径限制。若桥上只有几个异常点，试着删去它们或调整密度要求，比较[DBSCAN 与 K-means](../BASICS/16.md#density)。还可以观察同样的桥如何让[邻域图](geodesic.md)里的最短路突然缩短。

## 最后用 Python 核对

```python
from itertools import combinations
for link in (min, max):
    groups = [(x,) for x in (0, 2, 5, 9)]
    heights = []
    while len(groups) > 1:
        d, a, b = min((link(abs(x-y) for x in u for y in v), u, v)
                      for u, v in combinations(groups, 2))
        heights.append(d)
        groups.remove(a)
        groups.remove(b)
        groups.append(a + b)
    print(link.__name__, heights)
```
