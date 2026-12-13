# Which points determine the distance between clusters?

Put four points along a line at A = 0, B = 2, C = 5 and D = 9. One person groups the first three together. Another splits them into pairs. Both claim to have merged the closest groups at each step.

## Read merge heights before counting groups { #intuition }

**Agglomerative clustering** starts with singleton clusters and repeatedly joins the closest pair. Dendrogram leaves are evenly spaced and labeled with original coordinates. Height records the distance at a merge. Include merges at or below the orange line. Connected teal branches form one cluster.

<div data-ai-demo="linkage" data-autoplay="true"></div>

Both merge A and B at height 2. AB now spans two locations. **Single linkage** uses the closest pair across AB and C. **Complete linkage** uses the farthest pair.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>What are the single and complete distances from AB to C?</strong>
  <button type="button" data-correct="true" data-why="B to C is closest and A to C farthest.">3 and 5</button>
  <button type="button" data-why="4 averages the two distances.">Both are 4</button>
  <output aria-live="polite"></output>
</div>

## Why does asking for two clusters still leave two answers? { #derive }

Single linkage compares 3 between AB and C with 4 between C and D. It forms ABC first, then joins D through C at 4. The heights are 2, 3 and 4. The two-cluster solution is ABC and D.

Under complete linkage the AB to C distance is 5, exceeding the 4 from C to D. The two clusters become AB and CD. Their final merge requires the A to D distance of 9. Heights are 2, 4 and 9.

For compactness, compute within-cluster squared deviations about each mean. ABC and D give $38/3$. AB and CD give $2+8=10$. Neither linkage explicitly minimized that sum at each merge.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>At single-linkage height 4 all points merge. Is every pair within 4?</strong>
  <button type="button" data-why="The bound concerns each hop of a connecting path.">Yes</button>
  <button type="button" data-correct="true" data-why="A to D is 9 with a chain in between.">No</button>
  <output aria-live="polite"></output>
</div>

## Is a thin bridge signal or noise? { #research }

For travel with refueling stops, single-link connectivity may suit the task. If all members must lie within a diameter limit, complete linkage provides it. For bridges formed by unusual observations, inspect sensitivity to removal or density requirements in [DBSCAN and K-means](../BASICS/16.md#density). Watch a bridge shorten paths on a [neighborhood graph](geodesic.md).

## Check the arithmetic in Python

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
