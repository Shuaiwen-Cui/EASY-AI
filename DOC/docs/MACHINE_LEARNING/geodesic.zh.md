# 看起来近的两点，沿着数据走有多远？

把一条细线弯成 U 形。两端隔得很近，一只只能沿线爬的蚂蚁却要绕一整圈。现在只给你线上几个点的坐标，收走细线，能恢复蚂蚁眼中的距离吗？

## 先画邻域，再找最短路 { #intuition }

A 到 D 竖直向下，D 到 F 向右，F 到 I 向上，相邻采样点间距为 1。两点直线距离不超过半径时连边，边长取直线距离。青色是从 A 到 I 的最短路径。

<div data-ai-demo="geodesic" data-autoplay="true"></div>

半径为 0.9，没有点能连到邻居。升到 1 时，沿左边走 3、底边走 2、右边走 3，共 8。升到 2 时，A 与 I 直接相连，路径长度骤降到 2。

<div class="ai-quiz" role="group" aria-label="自测 1">
  <strong>原始坐标固定，半径变大后最短路会变长吗？</strong>
  <button type="button" data-why="新增的长边并不要求必须使用。">会</button>
  <button type="button" data-correct="true" data-why="原先的边都还在，新增路径只会提供更多选项。">不会</button>
  <output aria-live="polite"></output>
</div>

## 还没跨过两端，距离已经变短了 { #derive }

停在 $\sqrt 2$。从 C 到 E、从 E 到 G 都能斜穿一个直角。每次用 $\sqrt 2$ 代替 2，合计从 8 缩到 $4+2\sqrt 2\approx6.83$。这条路虽然没有横跨两端，也低估了沿原线走的长度。

把只能沿结构走的最短距离称为**测地距离**。Isomap 先构造邻域图，计算图上任意两点的最短路，再用低维坐标近似这些距离。这里追踪其中一对，帮助判断第一步构图是否合理。

在半径 1 时，把九个点依次摆在数轴 0 到 8 上，所有图距离都能精确保留。半径变大后，旧坐标里 A 与 I 相距 8，新图却要求 2。仅调最后画图的算法无法恢复已经丢失的约束。

<div class="ai-quiz" role="group" aria-label="自测 2">
  <strong>删掉 E 后，还能用同一个半径既接通 D 与 F，又不接通 A 与 I 吗？</strong>
  <button type="button" data-correct="true" data-why="这两对点的直线距离都是 2。">不能</button>
  <button type="button" data-why="D 与 F 中间已经没有点供绕行。">可以，设为 1.5</button>
  <output aria-live="polite"></output>
</div>

## 画出一幅漂亮的图，怎么检查？ { #research }

先说清任务依赖局部邻居、沿结构的距离还是线性重建误差。抽查原空间与投影里的邻居名单，记录有多少人仍在。改变半径和特征尺度，找出跨越空白的边。对比 [PCA 与 t-SNE](../BASICS/18.md#tsne) 的目标，再看[流形学习图解](https://scikit-learn.org/stable/modules/manifold.html)。

## 最后用 Python 核对

```python
from math import dist, inf, sqrt
points = [(0, 3), (0, 2), (0, 1), (0, 0), (1, 0),
          (2, 0), (2, 1), (2, 2), (2, 3)]
for radius in (1, sqrt(2), 2):
    graph = [[dist(a, b) if dist(a, b) <= radius else inf
              for b in points] for a in points]
    for k in range(9):
        for i in range(9):
            for j in range(9):
                graph[i][j] = min(graph[i][j], graph[i][k] + graph[k][j])
    print(round(radius, 3), round(graph[0][8], 3))
```
