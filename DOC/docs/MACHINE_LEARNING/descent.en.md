# Why can a downhill step make the loss worse?

Lesson 07 found a best-fit line directly. Can we find the answer by nudging the model a little at a time? Take only the first observation $(1,2)$ from [that lesson](../EXPERIMENTS/two-lines.md) and fit a line through the origin, $\hat y=wx$. There is only one number to adjust.

Start at $w=0$. Change the learning rate from **1.6** to **2.1**. Both cross the minimum. Which one moves farther away at every step?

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

## Compare two ways to cross the minimum

At rate 1.6 the distance shrinks by a factor of 0.6 and loss by a factor of 0.36 each step. At 2.1 the distance grows by a factor of 1.1 and loss by 1.21. At exactly 2 the weight cycles between 0 and 4. Pause at step 6 and compare with the code.

```python
for rate in (0.4, 1, 1.6, 2, 2.1):
    w = 0.0
    for _ in range(6):
        w -= rate * (w - 2)
    print(rate, round(w, 4), round((w - 2)**2 / 2, 4))
```

For $L(w)=c(w-2)^2/2$ with $c>0$, the multiplier becomes $1-\eta c$. Convergence from a nonoptimal start requires $0<\eta<2/c$. A rate of 1 solves the original example in one step, but diverges when $c=4$. Always check the scale of the loss.

## Why does the line on the home page settle at two? { #reading }

The [five reading sessions](../index.md) have times $x=(1,2,3,4,5)$ in minutes and page counts $y=(2,5,5,7,11)$. Keep the line through zero. At $w=2$ the predictions minus observations are $0,-1,1,1,-1$. Their squares add up to 4.

Change the slope to $2+d$. The one-minute prediction increases by $d$ pages and the five-minute prediction by $5d$. Squaring each gap shows why a longer session can pull harder on the line.

$$
\begin{aligned}
&5L(2+d)\\
&=d^2+(2d-1)^2+(3d+1)^2\\
&\quad{}+(4d+1)^2+(5d-1)^2\\
&=4+55d^2.
\end{aligned}
$$

The linear terms cancel. Divide by 5 to get the mean squared error $L(w)=0.8+11(w-2)^2$. Any nonzero $d$ makes the loss larger than 0.8. **Even the best line makes mistakes** because one constant reading speed cannot fit all five observations exactly.

The animation subtracts $1/44$ of the slope $22(w-2)$ at each step, halving the distance to 2. Try starting at 1 and 3. How do the losses compare? This five-point mean square has a different curvature from the half squared error of a single point in the earlier animation.

## Can we use the same rate after multiplying the input by ten?

Change the input from 1 to 10 and keep the target at 2. The loss becomes $L=(10w-2)^2/2$. Now 0.2 predicts the target exactly. Factoring out 10 gives $100(w-0.2)^2/2$. The minimum moved and the curvature grew by a factor of 100.

With the same rate of 0.4 the signed distance multiplier is $1-100\times0.4=-39$. Starting at zero the first update leaps to 8, far past 0.2. Convergence requires $0<\eta<0.02$. This is one reason lesson 03 paid attention to feature scales.

[Landscapes and gradient descent](https://d2l.ai/chapter_optimization/gd.html)
