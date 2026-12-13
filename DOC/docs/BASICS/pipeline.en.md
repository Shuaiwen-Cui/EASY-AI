# From a table with gaps to an independent test

Before departure we know a route type and sometimes the distance. How many minutes will the ride take? How much can a model improve on a single constant guess?

Combine [splitting](03.md), [absolute error](../EXPERIMENTS/two-lines.md) and [nearest neighbors](13.md). Assume independent trips from a stable environment. Repeated runs of the same service deserve a different split.

## Why set aside three of twelve trips? { #intuition }

Seal the final three trips as a **test set** for the result of model selection. The other nine form the development set. A and B denote route types. A question mark marks a missing distance. Minutes are the target, so exclude them from the distance calculation.

| Group | IDs | Distance (km) | Route | Minutes |
|---|---|---|---|---|
| 1 | 1, 2, 3 | 1, 5, 8 | A, B, A | 6, 25, 19 |
| 2 | 4, 5, 6 | 2, ?, 7 | B, A, B | 19, 12, 29 |
| 3 | 7, 8, 9 | 3, 4, 9 | A, B, A | 10, 22, 21 |

**Set the rules first.** Every minute of error costs the same, so use mean absolute error (MAE). The baseline predicts the training median time. Three alternatives predict the median time of the nearest $K=1,3,5$ training trips. Break distance ties in original row order.

<div data-ai-demo="pipeline" data-autoplay="true"></div>

Reset. Fold one holds out the first three trips. Solid dots are observations, rings are predictions and orange lengths are absolute errors. Predictions of 10, 22 and 21 minutes give $(4+3+2)/3=3$.

Switch to the median baseline. Three predictions of 20 give $(14+5+1)/3\approx6.67$. **Refit the baseline too.** In fold three its answer becomes 19.

<div class="ai-quiz" role="group" aria-label="Which distances may fill trip 5 in fold one?">
  <strong>Which distances may fill trip 5 in fold one?</strong>
  <button type="button" data-why="Group one would influence the imputer.">All known development distances</button>
  <button type="button" data-correct="true" data-why="These are the training rows. Their median is 4.">Known distances in groups two and three</button>
  <button type="button" data-why="Even without times the preprocessing has seen test inputs.">All rows including test</button>
  <output aria-live="polite"></output>
</div>

## How do we measure distance with missing and categorical data? { #derive }

Fold one's observed training distances are 2, 7, 3, 4 and 9. Their median is 4, so trip 5 gets 4 km. In fold two the gap itself is held out. The remaining six trips give a median of 4.5. Fold three gives 5. Finding a median is fitting. Filling a gap is transformation. **Fit on training rows and reuse that rule for both sides of the fold.**

One-hot encoding maps A and B to $(1,0)$ and $(0,1)$. Different known routes add 2 to squared distance. Numbering three unordered categories 1, 2 and 3 would arbitrarily push the endpoints farther apart. The program encodes unseen categories as zeros. Monitor how often that fallback is needed.

Let $r$ be the range of observed training distances. Subtract the training minimum and divide by $r$ so switching from kilometers to meters does not multiply one coordinate by a thousand. A constant column can be dropped. Here a zero range falls back to 1. For known categories,

$$
\begin{aligned}
D^2&=\left(\frac{d_i-d_j}{r}\right)^2\\
&\quad+2\,\mathbf 1[c_i\ne c_j].
\end{aligned}
$$

In fold one $r=7$. Trips 1 and 4 differ by just 1 km but have different routes, giving $1/49+2$. Trip 7 is 2 km away on the same route, giving $4/49$. We borrow its 10 minutes. The code scales all coordinates by the same $r$ to avoid fractions without changing the ordering. If route is irrelevant it may dominate useful distance information. Compare including and dropping it on development data.

<div class="ai-quiz" role="group" aria-label="After seeing a large test MAE you change K. How should you evaluate now?">
  <strong>After seeing a large test MAE you change K. How should you evaluate now?</strong>
  <button type="button" data-correct="true" data-why="The old test result influenced selection.">Use fresh independent cases</button>
  <button type="button" data-why="Selecting the minimum favors chance improvements.">Report the lowest score on the same test</button>
  <button type="button" data-why="The nearest training example can be the query itself.">Use training error</button>
  <output aria-live="polite"></output>
</div>

## Why refit the winner? { #research }

$K$ is a **hyperparameter** set before fitting. Trying each listed option is grid search. Equal fold sizes make the mean below equal to MAE over all nine out-of-fold predictions. For unequal folds, weight by size if every trip should count equally.

| Candidate | Fold 1 | Fold 2 | Fold 3 | MAE (min) |
|---|---:|---:|---:|---:|
| Constant median | 6.67 | 6.00 | 4.67 | 5.78 |
| 1 neighbor | 3.00 | 3.00 | 3.00 | **3.00** |
| 3 neighbors | 5.33 | 4.00 | 4.67 | 4.67 |
| 5 neighbors | 7.00 | 5.00 | 4.67 | 5.56 |

Fix $K=1$. Refit the imputer, range, vocabulary and neighbor list on all nine trips. The median distance is now 4.5. Open the test set of (2.5, A, 9), (6, B, 27) and (missing, B, 24). Predictions of 10, 25 and 25 give an MAE of $4/3$ minutes.

The second trip ties at 5 and 7 km. Original order favors 5. The last trip becomes 4.5 km and ties at 4 and 5 on route B. Again the 5 km trip comes first. **Tie handling can change results.**

```python
from math import dist
from statistics import mean, median

# (distance, route, minutes). Each consecutive triple is one fold.
dev = [(1, 'A', 6), (5, 'B', 25), (8, 'A', 19),
       (2, 'B', 19), (None, 'A', 12), (7, 'B', 29),
       (3, 'A', 10), (4, 'B', 22), (9, 'A', 21)]
test = [(2.5, 'A', 9), (6, 'B', 27), (None, 'B', 24)]

def predict(train, rows, k):
    seen = [x for x, _, _ in train if x is not None]
    center, scale = median(seen), max(seen) - min(seen) or 1
    routes = sorted({r for _, r, _ in train})
    def encode(row):
        x, r, _ = row
        return [(center if x is None else x) - min(seen),
                *[scale * int(r == name) for name in routes]]
    if k == 0:
        return [median(y for _, _, y in train)] * len(rows)
    out = []
    for row in rows:
        ranked = sorted(train, key=lambda a: dist(encode(row), encode(a)))
        out.append(median(y for _, _, y in ranked[:k]))
    return out

def mae(train, rows, k):
    return mean(abs(y - p) for (_, _, y), p in zip(rows, predict(train, rows, k)))

scores = {}
for k in (0, 1, 3, 5):
    losses = [mae(dev[:i] + dev[i+3:], dev[i:i+3], k) for i in (0, 3, 6)]
    scores[k] = mean(losses)
    print(k, [round(v, 2) for v in losses], round(scores[k], 2))
best = min(scores, key=scores.get)
print(best, predict(dev, test, best), round(mae(dev, test, best), 2))
```

**Why is 1.33 below 3?** Both training size and evaluation cases changed. Three trips cannot establish future performance. If you tune on the test results, get a new independent evaluation. With scarce data, nested cross-validation reserves outer folds for evaluation and uses inner folds for selection.

**Change the question.** To predict for unseen drivers, group trips by driver. To predict next week, validate forward in time. In classification with independent rows and rare positives, stratification keeps class proportions similar across folds. It cannot prevent driver overlap. Revisit [time splits](series.md) and [error costs](../MACHINE_LEARNING/index.md).

**Follow-up**　[What exactly does cross-validation evaluate when selection is inside it?](../MACHINE_LEARNING/nesting.md)
