# Gradient descent and step size

The gradient gives the local uphill direction and $\eta$ sets the step taken downhill. For $L(w)=(w-2)^2/2$, each step multiplies the parameter error by the same factor.

$$
w_{t+1}-2=(1-\eta)(w_t-2)
$$

The axes show the parameter and loss. Increase the learning rate to distinguish monotone approach, oscillatory convergence and divergence.

<div data-ai-demo="descent" data-autoplay="true"></div>

## The geometry of one update

Divide squared error by two to simplify the derivative. For this single sample with $x=1$, the loss is $L(w)=(w-2)^2/2$. The slope is the signed distance $w-2$ from the optimum. Dashed lines connect successive updates. Read the actual loss from the purple curve.

The horizontal axis is the adjustable weight $w$ and the vertical axis is loss $L$. Each orange point represents one model. The label $k$ counts updates. At step zero the weight and prediction are both zero, the loss is 2 and the slope is −2. A small move to the right decreases loss.

**Gradient descent** moves against the slope. Multiply the slope by the learning rate $\eta$ and subtract that amount from the current weight. At $\eta=0.4$ the first update gives $0-0.4\times(-2)=0.8$. Loss drops to $(0.8-2)^2/2=0.72$. Recalculate the slope at that new position. It is now −1.2.

$$
\begin{aligned}
w_{k+1}&=w_k-\eta(w_k-2),\\
w_{k+1}-2&=(1-\eta)(w_k-2).
\end{aligned}
$$

Every step multiplies the distance by $1-\eta$. The **sign** determines whether the update crosses the minimum. The **magnitude** determines whether the distance shrinks.

| Rate | Multiplier | First three weights including the start |
| --- | --- | --- |
| 0.4 | 0.6 | 0 → 0.8 → 1.28 |
| 1 | 0 | 0 → 2 → 2 |
| 1.6 | −0.6 | 0 → 3.2 → 1.28 |
| 2 | −1 | 0 → 4 → 0 |
| 2.1 | −1.1 | 0 → 4.2 → −0.42 |

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Starting together and taking equally many steps, which rate gives lower loss?</strong>
  <button type="button" data-why="Staying on one side does not guarantee a smaller distance.">0.4</button>
  <button type="button" data-why="Both shrink the absolute distance by 0.6 and loss by 0.36 each step." data-correct="true">Equal</button>
  <button type="button" data-why="The paths differ in direction but match in absolute distance.">1.6</button>
  <output aria-live="polite"></output>
</div>

## Convergence and divergence after overshoot

At rate 1.6 the distance shrinks by a factor of 0.6 and loss by a factor of 0.36 each step. At 2.1 the distance grows by a factor of 1.1 and loss by 1.21. At exactly 2 the weight cycles between 0 and 4. Pause at step 6 and compare with the code.

```python
for rate in (0.4, 1, 1.6, 2, 2.1):
    w = 0.0
    for _ in range(6):
        w -= rate * (w - 2)
    print(rate, round(w, 4), round((w - 2)**2 / 2, 4))
```

For $L(w)=c(w-2)^2/2$ with $c>0$, the multiplier becomes $1-\eta c$. Convergence from a nonoptimal start requires $0<\eta<2/c$. A rate of 1 solves the original example in one step, but diverges when $c=4$. Always check the scale of the loss.

## Least-squares curvature and convergence { #reading }

Fit a line through the origin to the [opening data](../BASICS/first-model.md). Fix $x=(1,2,3,4,5)$ and $y=(2,5,5,7,11)$. Vary $w$ and track the residuals at different input magnitudes.

<div class="atlas-plot" data-reading>
<p>At slope 2 the MSE reaches its minimum of 0.8.</p>
</div>

At $w=2$ the predictions minus observations are $0,-1,1,1,-1$. Their squares add up to 4.

At slope $2+d$, prediction $i$ changes by $x_i d$. The coefficient of the quadratic term at $x_i=5$ is 25 times that at $x_i=1$. Expanding the sum of squared errors gives

$$
\begin{aligned}
&5L(2+d)\\
&=d^2+(2d-1)^2+(3d+1)^2\\
&\quad{}+(4d+1)^2+(5d-1)^2\\
&=4+55d^2.
\end{aligned}
$$

The linear term vanishes because $x^\top(2x-y)=0$. Dividing by 5 gives $L(w)=0.8+11(w-2)^2$. The curvature is 22, with a residual error of 0.8 at the minimum.

The update gives $w_{k+1}-2=(1-22\eta)(w_k-2)$. At $\eta=1/44$ the parameter error halves and the excess loss falls by a factor of four per step. Compare the trajectories from 1 and 3.

### From scalar curvature to principal axes { #spectrum }

Fix $\eta=0.2$ and start at $(1.4,0.75)$. Extend the parabola to $L=(x^2+\kappa y^2)/2$. Each ellipse is a level set. Changing $\kappa$ changes only vertical curvature. Watch the orange iterate cross the horizontal axis.

<div data-ai-demo="eigendrift" data-autoplay="true"></div>

The gradient is $(x,\kappa y)$. Each step multiplies the horizontal coordinate by $0.8$ and the vertical one by $1-0.2\kappa$. At $\kappa=9$ the vertical coordinate alternates in sign while shrinking in magnitude. **Oscillation can coexist with convergence.**

Let $e$ be the parameter error relative to a minimizer and $H$ the Hessian of second derivatives. For a quadratic with $Hv_i=\lambda_i v_i$, the error along eigenvector $v_i$ obeys

$$
v_i^\top e_{t+1}=(1-\eta\lambda_i)v_i^\top e_t.
$$

A real symmetric $H$ admits an orthonormal eigenbasis. Positive eigenvalues make it positive definite and the quadratic strictly convex with a unique minimum. Contraction in every direction requires $0<\eta<2/\lambda_{\max}$. With a large condition number $\lambda_{\max}/\lambda_{\min}$, the steepest direction caps the step while the flattest converges slowly. Zero eigenvalues leave directions with no restoring force. For a nonquadratic loss this analysis is local.

## Can we use the same rate after multiplying the input by ten?

Change the input from 1 to 10 and keep the target at 2. The loss becomes $L=(10w-2)^2/2$. Now 0.2 predicts the target exactly. Factoring out 10 gives $100(w-0.2)^2/2$. The minimum moved and the curvature grew by a factor of 100.

With the same rate of 0.4 the signed distance multiplier is $1-100\times0.4=-39$. Starting at zero the first update leaps to 8, far past 0.2. Convergence requires $0<\eta<0.02$. This is why feature scales matter.

## Already at the minimum. Why move away? { #sampling }

Fit a constant to labels 1 and 3. The squared-loss optimum is 2. Here the full gradient vanishes while individual half-squared-loss gradients are $+1,-1$.

<div data-ai-demo="b08a" data-autoplay="true"></div>

Hold the update count fixed. Compare full batches with sampling one observation with replacement. Even at the optimum a single-sample update moves the parameter.

The orange trajectory samples 1 then 3. With learning rate 0.5 the parameter follows $2\to1.5\to2.25$. The top panel shows possible paths. The bottom averages their excess full-data losses.

### Work through two updates before taking an average

The derivative of the half-squared loss on one observation is $w-y$. Averaging over both observations gives

$$
\begin{aligned}
L(w)&=\frac{(w-1)^2+(w-3)^2}{4}\\
    &=\frac12+\frac{(w-2)^2}{2}.
\end{aligned}
$$

Even the best prediction pays the constant $1/2$. The lower plot tracks only the excess $(w-2)^2/2$.

| First → second | $w$ after two steps | Excess loss |
| --- | ---: | ---: |
| 1 → 1 | 1.25 | 0.28125 |
| 1 → 3 | 2.25 | 0.03125 |
| 3 → 1 | 1.75 | 0.03125 |
| 3 → 3 | 2.75 | 0.28125 |

All four paths are equally likely. Their weights average to exactly 2, yet no path ends at 2. The last column averages to **0.15625**. Averaging weights first lets opposite errors cancel. Computing losses first squares each error before it enters the average.

<div class="ai-quiz" role="group" aria-label="Two draws">
  <strong>Switch to Shuffle. Each pair of updates sees both samples once, in random order. What is the mean excess loss after step two?</strong>
  <button type="button" data-why="The first update changes the weight. The second gradient uses this new weight, so the two gradients need not cancel.">0</button>
  <button type="button" data-correct="true" data-why="Only the middle two rows remain. Both weights end up 0.25 away from 2. Squaring 0.25 and dividing by 2 gives 0.03125.">0.03125</button>
  <button type="button" data-why="This includes drawing the same card twice. Shuffling makes those two rows impossible.">0.15625</button>
  <output aria-live="polite"></output>
</div>

### Why can extra steps leave a lasting error?

Return to **Replace**. Write $e_k=w_k-2$ for the displacement of the weight. The offset of card $k+1$ is $\xi_{k+1}=y_{k+1}-2$, either $-1$ or $1$. Substitute $2+e$ for $w$ to get

$$
e_{k+1}=(1-\eta)e_k+\eta\xi_{k+1}.
$$

A fresh card is independent of the past and has mean offset zero. At a fixed $w$ the two possible gradients average to $w-2$, exactly the full gradient. Starting at $e_0=0$, the mean displacement stays zero on every step.

Now square the update. The cross term averages to zero because wherever we landed, the two possible next samples give opposite contributions with equal probability. In the last term, $\xi_{k+1}^2=1$. Write $M_k=E[e_k^2]$ to get

$$
M_{k+1}=(1-\eta)^2M_k+\eta^2.
$$

With $\eta=0.5$, keep one quarter of the previous value and add one quarter. This gives $M_1=0.25$ and $M_2=0.3125$. The lower plot shows $M_k/2$, matching the table at step two.

For $0<\eta<2$, the multiplier on the old value is below 1. Expand the geometric sum, or set both sides to the same limit, to obtain

$$
\lim_{k\to\infty}\frac{M_k}{2}
=\frac{\eta}{2(2-\eta)}.
$$

Select **6**. With rate 0.5, the 64 equally likely paths average about 0.16663 in excess loss, close to $1/6$. At rate 1 the weight copies the latest label and the mean excess is 0.5. Compare [accumulating gradients before updating](../BASICS/22.md), which lets both samples vote at the same weight.

**Without replacement** the first draw determines the second. A first draw of 1 forces 3 next. Correlation means the expected cross term need not vanish. The plot fixes the number of updates. Full batches process more samples per update, so update count alone cannot measure runtime.

[Landscapes and gradient descent](https://d2l.ai/chapter_optimization/gd.html)

<div class="ml-next" markdown>

Squared error depends on the numeric codes assigned to categories. Which loss is invariant to reindexing?

[Regression and classification](../ROUTES/ml.md#core-3) [Classification losses :material-arrow-right:](../BASICS/09.md)

</div>
