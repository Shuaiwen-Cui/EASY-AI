# Why would a boosted tree put the last seed in a leaf of its own?

Line up six seeds by size. The first three sprout. The last three do not. With one cut to make, you would probably separate the first three seeds from the last three. A boosted tree can look at the same labels and decide to isolate **seed 6**.

An earlier model has already assigned a probability to each seed. The next tree gets to correct those predictions. How far it moves depends in part on how confident the model was when it made a mistake.

## Separate two opposing requests { #intuition }

Seed 1 sprouted despite an estimate of 0.2. Its score needs to go up. Seed 6 failed to sprout despite an estimate of 0.9. Its score needs to go down. If both have to receive the same correction, these two requests pull in opposite directions.

<div data-boost="rows">After a cut at position 3, the left and right slope sums are −1.4 and 1.4. The corresponding curvature sums are 0.56 and 0.42.</div>

**Choose “Current model” and stop at $k=3$.** Each column is a seed. The first $k$ go left. Row three gives the predicted probability $p$. Subtract the observed outcome $y$ to get the slope $g=p-y$ in row four. A negative slope calls for a higher score, a positive one for a lower score.

The three slopes on the left are $-0.8,-0.2,-0.4$, giving $G_L=-1.4$. The other three add up to $G_R=1.4$. For all six together, $G=0$. A shared shift of every score cannot improve this loss. Once we split, the two leaves can move in opposite directions.

Move to $k=5$. With only seed 6 on the right, the slope sum on that side drops from 1.4 to 0.9. Would you rule out this cut yet?

<div class="ai-quiz" role="group" aria-label="Check the slope sums">
  <strong>Go back to k = 3, then move one notch to the right. Which contribution moves left with seed 4?</strong>
  <button type="button" data-why="Zero is the label. The slope also depends on the current probability.">0, so G on the left stays the same</button>
  <button type="button" data-correct="true" data-why="Seed 4 contributes p − y = 0.1 − 0. The two sums become −1.3 and 1.3. They still add to zero.">+0.1, giving −1.3 on the left</button>
  <button type="button" data-why="−0.1 is the target minus the prediction. We record the slope here and reverse its sign when making the correction.">−0.1, giving −1.5 on the left</button>
  <output aria-live="polite"></output>
</div>

## Why compute a fifth row? { #derive }

Each tree adds to the **score** $z$ behind the probability. The [sigmoid](../TOPICS/activations.md) maps the sum of scores to a number between 0 and 1. For one seed, binary cross-entropy in natural log units gives

$$
\begin{aligned}
p&=\frac{1}{1+e^{-z}},\\
\ell(z)&=\ln(1+e^z)-yz,\\
g=\ell'(z)&=p-y,\\
h=\ell''(z)&=p(1-p).
\end{aligned}
$$

To get the second line, start from $-\ln p$ for a sprout and $-\ln(1-p)$ otherwise. Substitute the first line and the two expressions differ by exactly $z$. Differentiating $\ln(1+e^z)$ gives $e^z/(1+e^z)=p$. One more derivative gives the **curvature** $h$ in row five. It measures how quickly the slope changes with a small move in score.

At $p=0.5$, curvature is 0.25. At $p=0.9$ it is just 0.09. Near the second point the loss looks straighter, so a tiny move changes the slope less. Keep an eye on what happens when we try a much longer move.

### How much should one leaf add?

Let a leaf add the same $w$ to the score of each seed in it. Replace each loss curve near its current score with a parabola that matches its value, slope and curvature. This is a second-order Taylor approximation. Write down the **change** in one loss, then sum over the whole leaf.

$$
\begin{aligned}
\Delta\ell_i &\approx g_i w+\tfrac12 h_i w^2,\\
G&=\sum_i g_i,\quad H=\sum_i h_i,\\
Q(w)&=Gw+\tfrac12(H+\lambda)w^2.
\end{aligned}
$$

We included a penalty of $\lambda w^2/2$ to make large changes more expensive. When $H+\lambda>0$ the parabola opens upward. Its slope vanishes at the minimum.

$$
\begin{aligned}
0&=G+(H+\lambda)w^*,\\
w^*&=-\frac{G}{H+\lambda},\\
S&=\frac{G^2}{2(H+\lambda)}.
\end{aligned}
$$

Substitute $w^*$ to find $S=-Q(w^*)$, the estimated saving from moving. The parent leaf could already make one shared correction. Deduct that saving when comparing two children with the parent. If each leaf also costs $\gamma$, going from one to two adds just one such charge.

$$
\text{Gain}=S_L+S_R-S_P-\gamma.
$$

This uses the score in [Section 2.2 of Chen and Guestrin’s XGBoost paper](https://arxiv.org/pdf/1603.02754#page=2). We sum losses, use unit sample weights, omit L1 regularization and try all five cuts. The next figure sets $\gamma=0$ and allows arbitrarily small child curvature sums.

### Which of the five cuts wins?

<div data-boost="gain">Fitting residuals selects the cut after seed 3. A second-order tree picks 5 when λ is zero and returns to 3 when λ is one.</div>

The star marks the best cut. The outline marks your selection. Below are the two leaf updates before multiplying by the learning rate. Bars rescale separately for each rule. **Compare ranks within a rule.**

1. **Choose “Residual”.** As in [lesson 15](15.md), fit a least-squares tree to the residuals $y-p$. Each leaf predicts the mean residual. Replacing $H$ with the number of examples and setting $\lambda=0$ gives the improvement in half the residual sum of squares. Cut 3 wins with 0.6533.
2. **Choose “Newton · λ = 0”.** At cut 3 the left leaf scores $1.4^2/1.12=1.75$ and the right scores $1.4^2/0.84$. Together they earn $1.75+2.3333\approx4.0833$. For cut 5, the last seed alone earns $0.9^2/0.18=4.5$ and the left side adds about 0.4551. With so little curvature on the right, the proposed update subtracts **10 score units** at once.
3. **Choose “Newton · λ = 1”.** The proposed move for the last seed shrinks to $-0.9/1.09\approx-0.826$. Isolating it now earns 0.5858, less than the 1.3183 for cut 3. Regularizing the size of the updates can change the tree structure itself.

**Check another starting point.** Choose “All at 0.5” in the first figure. Every $h$ is 0.25, so $H$ is one quarter of the count. With $\lambda=\gamma=0$ every second-order gain is four times the corresponding residual gain. Rankings agree. The second figure always uses the original six predictions.

<div class="ai-quiz" role="group" aria-label="Distinguish the two penalties">
  <strong>Keep λ = 1 and charge γ = 1.4 per additional leaf. Which split is worth making under this gain formula?</strong>
  <button type="button" data-why="Cut 3 still ranks highest among cuts, but 1.3183 minus 1.4 is negative. Keeping the parent does better.">After seed 3</button>
  <button type="button" data-why="This was the best cut when λ was zero. Charging every cut the same fee leaves their ranking unchanged.">After seed 5</button>
  <button type="button" data-correct="true" data-why="All five cuts cost an extra 1.4. Even the largest net gain is negative, so keep the parent.">Keep one leaf</button>
  <output aria-live="polite"></output>
</div>

## Can one seed really save 4.5? { #research }

Seed 6 has label zero. Its original loss is only $-\ln(1-0.9)\approx2.303$. Cross-entropy cannot fall below zero. How could we possibly save 4.5? That single number is a warning about **using a local parabola far from its starting point**.

Switch to two seeds that share a leaf. One sprouts, the other does not. Both start at 0.95. The best shared probability must be lower. To find it, add the two slopes and solve $2p-1=0$. The result is $p=0.5$, or $z=0$.

<div data-boost="step">With an initial probability of 0.95 the two losses sum to 3.047. At 30% of the step they total 1.3889. At the full step the loss rises to 6.5322.</div>

The horizontal axis is the fraction $\eta$ of the proposed step. The vertical axis is the sum of both losses. The solid teal curve recalculates the loss at the new score. The dashed orange one keeps the initial slope and curvature in the approximation. Changing the starting probability rescales the vertical axis.

- **Stop at 0.** The curves touch at $z=\ln19\approx2.944$. Here $G=0.9$ and $H=0.095$. With no penalty the suggested step is $w^*\approx-9.474$.
- **Stop at 0.30.** The new score $z+0.3w^*$ is close to zero, giving a probability near 0.526. The true minimum occurs at $-z/w^*\approx0.311$.
- **Stop at 1.** The approximation reports a negative loss while the actual loss more than doubles. Try starting at 0.6. The curves now track each other more closely. How much to shrink a step depends on where it starts.

[Section 2.3 of the paper](https://arxiv.org/pdf/1603.02754#page=3) describes multiplying a new tree by a small factor as shrinkage. This scales the leaf outputs after choosing the tree. The next round recomputes slopes and curvatures at the new scores, which can affect future splits. No one fixed positive learning rate guarantees descent for every such starting point.

### Check both calculations in Python

The first part ranks the five cuts. The second part uses only the two seeds in a shared leaf. It prints the fraction of the step, the quadratic estimate and the actual loss.

```python
from math import exp, log

p = [0.2, 0.8, 0.6, 0.1, 0.4, 0.9]
y = [1, 1, 1, 0, 0, 0]
g = [a-b for a, b in zip(p, y)]
h = [a*(1-a) for a in p]

def gain(k, curvature, lam):
    def credit(lo, hi):
        G = sum(g[lo:hi])
        H = sum(curvature[lo:hi])
        return G**2 / (2*(H + lam))
    return credit(0, k) + credit(k, 6) - credit(0, 6)

for weights, lam in [([1]*6, 0), (h, 0), (h, 1)]:
    scores = [gain(k, weights, lam) for k in range(1, 6)]
    print(1 + scores.index(max(scores)), round(max(scores), 4))

def loss(z):
    return log(1+exp(-z)) + log(1+exp(z))

z = log(19)
w = -0.9/0.095
for eta in (0, 0.3, 1):
    d = eta*w
    q = loss(z) + 0.9*d + 0.095*d*d/2
    print(eta, round(q, 4), round(loss(z + d), 4))
```

**One setting that can prevent replication.** The six seeds together have $H=0.98$. The [XGBoost parameters](https://xgboost.readthedocs.io/en/stable/parameter.html#parameters-for-tree-booster) give a default `min_child_weight` of 1. Here each child would need a curvature sum of at least 1, ruling out every cut. To reproduce these rankings, allow small leaves by setting this to 0 and supply the six initial scores as $\ln(p/(1-p))$. [Download the XGBoost check](../assets/examples/boost_seeds.py) to verify the thresholds, leaf values and gains.

With XGBoost 3.1.3, exact splits, learning rate 1 and $\gamma=0$, changing $\lambda$ from 0 to 1 moved the threshold from 5.5 to 3.5. The first tree reported a `gain` of about 9.9101, twice the 4.9551 calculated here. The conventions differ in the factor $1/2$ in the quadratic score. All five gains share the same positive multiplier here, so this leaves their order intact.

[Start again with mean residuals](15.md) · [Revisit cross-entropy](09.md) · [Check probability calibration](calibration.md)
