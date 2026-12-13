# Log-odds and separation in logistic regression

For $(-1,0)$ and $(1,1)$, logistic regression without an intercept classifies both correctly at threshold 0.5 for any $w>0$. As $w$ increases, cross-entropy keeps falling at zero classification error.

## Weight scale and probability slope { #intuition }

Pass the score through the [sigmoid](../BASICS/09.md), giving $p=1/(1+e^{-wx})$. A probability of 0.8 means odds of $0.8/0.2=4$ in favor. Rearranging gives odds $e^{wx}$. Take natural logs.

$$
\log\frac{p}{1-p}=wx.
$$

A unit increase in $x$ multiplies odds by $e^w$. At $w=\ln 2$, odds rising from 1 to 2 move probability from $1/2$ to $2/3$.

<div data-ai-demo="logodds" data-autoplay="true"></div>

The slider samples integer weights while the curves use continuous weights. At $w=0$ both predictions are 0.5 and ties go to the positive class. Compare accuracy and loss at 1 and 8.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>Starting at probability 0.8, what if the odds double?</strong>
  <button type="button" data-correct="true" data-why="Odds of 4 to 1 become 8 to 1.">8/9</button>
  <button type="button" data-why="Finite odds after scaling still allow the negative class.">1</button>
  <output aria-live="polite"></output>
</div>

## Where is the minimum under complete separation? { #derive }

Both correct classes receive probability $\sigma(w)$. The average cross-entropy is its negative log. Its derivative stays negative.

$$
\begin{aligned}
L(w)&=\log(1+e^{-w}),\\
L'(w)&=-1/(1+e^w).
\end{aligned}
$$

As $w$ tends to positive infinity, loss approaches zero. Every finite choice can be improved. This explains why unpenalized logistic maximum likelihood can lack a finite solution under strict linear separation.

Add $0.05w^2$ to mean loss. Its derivative adds $0.1w$. The total derivative is negative at 1 and positive at 2. The teal curve bottoms out between them near 1.63.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Add a record at x = 1 labeled 0. Does sending the weight to infinity still help?</strong>
  <button type="button" data-why="A majority vote cannot cancel a diverging loss.">Yes</button>
  <button type="button" data-correct="true" data-why="Its correct probability tends to zero and its loss diverges.">No</button>
  <output aria-live="polite"></output>
</div>

## What would you inspect when a coefficient is large? { #research }

Check units, label leakage, perfect separation of rare categories and [near-collinearity](ridgepath.md). Evaluate [calibration](../BASICS/calibration.md) on independent data. Confidence on the training set alone cannot establish reliability on new cases.

## Check the arithmetic in Python

```python
from math import exp, log1p
for w in (0, 1, 2, 8):
    loss = log1p(exp(-w))
    print(w, round(loss, 5), round(loss + 0.05*w*w, 5))
```
