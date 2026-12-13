# Collinearity and ridge regression

With nearly collinear features, large coefficient changes in certain directions barely affect predictions. Ridge regularization limits sensitivity by penalizing coefficient length.

## Bringing two columns together { #intuition }

$$
\min_w\left(\Vert Xw-y\Vert ^2+\lambda\Vert w\Vert ^2\right)
$$

Use four records and two orthogonal directions of variation. Each column is centered so the intercept can be omitted.

| Row | $x$ | $z$ | Target $2x+0.1z$ |
|---|---:|---:|---:|
| 1 | 1 | 1 | 2.1 |
| 2 | 1 | −1 | 1.9 |
| 3 | −1 | 1 | −1.9 |
| 4 | −1 | −1 | −2.1 |

The model sees $x_1=x$ and $x_2=x+\delta z$ but never sees $z$ alone. Reduce $\delta$ to make the columns closer while holding targets fixed. Inspect the purple bars at 0.50, 0.05 and 0.02.

<div data-ai-demo="ridgepath" data-autoplay="true"></div>

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>At δ = 0.05 how can the second input predict exactly on its own?</strong>
  <button type="button" data-correct="true" data-why="Twice the second input is exactly 2x plus 0.1z.">Multiply by 2</button>
  <button type="button" data-why="The second input already scales z down.">Multiply by 0.1</button>
  <output aria-live="polite"></output>
</div>

## Solve two numbers before the normal equations { #derive }

Expand the predictor. Fitting all rows requires matching both coefficients.

$$
\begin{aligned}
\hat y&=(w_1+w_2)x+\delta w_2z,\\
w_1+w_2&=2,\\
\delta w_2&=0.1.
\end{aligned}
$$

For $\delta>0$, $w_2=0.1/\delta$. At 0.02 the weights are $(-3,5)$. They cancel on the shared direction but amplify the tiny difference fivefold. A new input $(1,0)$ breaks that correlation and gets prediction $-3$.

**How does ridge stabilize the solution?** Add $\lambda(w_1^2+w_2^2)$ to mean squared error. Setting the derivatives to zero gives $(G+\lambda I)w=h$, where $G=X^\top X/4$ and $h=X^\top y/4$. Set $a=1+\lambda$ and $b=a+\delta^2$. Substitution gives

$$
\begin{aligned}
a w_1+w_2&=2,\\
w_1+b w_2&=2+0.1\delta.
\end{aligned}
$$

Without a penalty the determinant is $\delta^2$. The equations approach the same constraint. A positive penalty makes the determinant $\delta^2+\lambda(2+\delta^2+\lambda)$. The weights stay bounded at the price of accepting training error.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Why are both least-squares weights 1 at δ = 0?</strong>
  <button type="button" data-why="Weights 2 and 0 make identical training predictions.">Data uniquely determine both weights</button>
  <button type="button" data-correct="true" data-why="With sum 2 the squared length is smallest at equality.">It shows the shortest optimal vector</button>
  <output aria-live="polite"></output>
</div>

## Does a negative weight imply a causal decrease? { #research }

A coefficient describes a fitted change with other inputs fixed. If hardly any observations support that variation, beware extrapolation. Scale features within training folds, validate the penalty and compare coefficient stability with prediction stability across splits. Causal claims need [additional assumptions](../TOPICS/causal.md).

## Check the arithmetic in Python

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
