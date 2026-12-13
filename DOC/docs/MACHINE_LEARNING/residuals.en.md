# Two identical scores. Which regression needs a curve?

Two six-point datasets use the same line $\hat y=4+2x$. Their MAE, MSE and coefficient of determination all match. You may bend just one of the lines. Which one?

## Subtract the fitted value and inspect what remains { #intuition }

| Input | Line | A observations | B observations |
|---:|---:|---:|---:|
| 1 | 6 | 7, 7 | 7, 5 |
| 2 | 8 | 6, 6 | 10, 6 |
| 3 | 10 | 11, 11 | 11, 9 |

A residual is observed minus predicted. Above zero the model underestimates, below zero it overestimates. The two observations at a common input are offset slightly so both remain visible. Set curvature to zero and switch datasets.

<div data-ai-demo="residuals" data-autoplay="true"></div>

A underestimates both ends and overestimates the middle. B has equal and opposite residuals at every input. Aggregate scores merge these two stories.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>Which dataset suggests trying a curved conditional mean?</strong>
  <button type="button" data-correct="true" data-why="Both observations at each input miss in the same direction.">A</button>
  <button type="button" data-why="B has larger errors in the middle, yet their mean is zero.">B</button>
  <output aria-live="polite"></output>
</div>

## How can both lines be least-squares fits? { #derive }

A’s residuals sum to $2-4+2=0$ and their products with inputs sum to $2-8+6=0$. In B both sums vanish within each group. Adjusting slope or intercept cannot reduce squared error. Both have residual sum of squares 12 and total sum of squares 28, hence $R^2=1-12/28=4/7$.

Try a new direction. Raise the ends by $t$ and lower the middle by $2t$, adding $t[3(x-2)^2-2]$. All residuals in A shrink by a factor $1-t$. In B a pair $a,-a$ becomes $a-c,-a-c$, increasing the squared sum by $2c^2$.

$$
\begin{aligned}
\mathrm{MSE}_A&=2(1-t)^2,\\
\mathrm{MSE}_B&=2+2t^2.
\end{aligned}
$$

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>What minimizes squared error for the middle group in B?</strong>
  <button type="button" data-why="Hitting one leaves an error of 4 on the other.">6</button>
  <button type="button" data-correct="true" data-why="The mean of 10 and 6 is 8.">8</button>
  <output aria-live="polite"></output>
</div>

## How do we test a pattern we noticed? { #research }

A perfect fit describes these six observations. Propose curvature on training data, then compare errors on fresh data. In B the larger middle spread motivates more repeats to investigate changing variance. Two observations per input cannot establish that pattern or rule out useful missing features.

Return to [regression losses](../EXPERIMENTS/two-lines.md) to explain why the line passes through the sample center. Then see why [multiple features](ridgepath.md) can make predictions stable and coefficients fragile.

## Check the arithmetic in Python

```python
from statistics import mean
a = [7, 7, 6, 6, 11, 11]
b = [7, 5, 10, 6, 11, 9]
for t in (0, 1):
    pred = [4 + 2*x + t*(3*(x-2)**2-2) for x in (1, 1, 2, 2, 3, 3)]
    print(t, [mean((y-p)**2 for y, p in zip(data, pred)) for data in (a, b)])
```
