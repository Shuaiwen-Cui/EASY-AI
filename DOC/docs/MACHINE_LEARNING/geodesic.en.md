# Neighborhood graphs and geodesic distance

Two points may be close in the ambient space yet far apart along a curved manifold. A neighborhood graph chains local segments into paths and approximates intrinsic distance by the shortest path length.

## Neighborhood size, disconnection and shortcuts { #intuition }

A through D descend, D through F go right, and F through I ascend. Consecutive samples are one unit apart. Join pairs within the selected radius, weighting edges by Euclidean distance. Teal shows a shortest path from A to I.

<div data-ai-demo="geodesic" data-autoplay="true"></div>

At 0.9 no point can reach its neighbor. At 1 the path goes 3 down, 2 across and 3 up, totaling 8. At 2 a direct edge between A and I cuts it to 2.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>Can a larger radius lengthen the shortest path with fixed samples?</strong>
  <button type="button" data-why="A new long edge need not be used.">Yes</button>
  <button type="button" data-correct="true" data-why="Old edges remain and new ones add options.">No</button>
  <output aria-live="polite"></output>
</div>

## Distances shrink even before the tips touch { #derive }

Pause at $\sqrt 2$. C to E and E to G each cut a right angle. Replacing two steps by $\sqrt 2$ twice reduces 8 to $4+2\sqrt 2\approx6.83$. The path underestimates travel along the original string without jumping between the tips.

The shortest distance constrained to a structure is a **geodesic distance**. Isomap builds a neighborhood graph, computes shortest paths between pairs, then seeks a low-dimensional representation of those distances. This figure tracks one pair to audit the graph construction.

At radius 1, lay the nine points on a line at 0 through 8. This preserves every graph distance exactly. After adding the shortcut, those coordinates separate A and I by 8 while the new graph asks for 2. Tuning only the final layout cannot recover the original constraint.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>After removing E can one radius connect D and F without connecting A and I?</strong>
  <button type="button" data-correct="true" data-why="Both pairs are distance 2 apart.">No</button>
  <button type="button" data-why="There is no intermediate bottom point left.">Yes, use 1.5</button>
  <output aria-live="polite"></output>
</div>

## How would you check an attractive map? { #research }

Decide whether the task needs local neighbors, distances along a structure or linear reconstruction. Compare neighbor lists before and after embedding. Vary radius and feature units and inspect edges across gaps. Contrast [PCA and t-SNE](../BASICS/18.md#tsne) with the [manifold learning guide](https://scikit-learn.org/stable/modules/manifold.html).

## Check the arithmetic in Python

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
