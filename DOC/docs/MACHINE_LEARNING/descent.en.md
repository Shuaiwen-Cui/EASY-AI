# Why can a downhill step make the loss worse?

We found the best-fitting line directly in [linear regression](../EXPERIMENTS/two-lines.md). Can we find the answer by nudging the model a little at a time? Take only the first observation $(1,2)$ from [that lesson](../EXPERIMENTS/two-lines.md) and fit a line through the origin, $\hat y=wx$. There is only one number to adjust.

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

## Why do two pages per minute minimize the overall error? { #reading }

The [five reading sessions from the introduction](../BASICS/first-model.md) have times $x=(1,2,3,4,5)$ in minutes and page counts $y=(2,5,5,7,11)$. The line goes through the origin. Its slope $w$ is the predicted number of pages per minute. Move the slider and watch the orange gaps. Does matching the last observation exactly minimize the overall error?

<div class="atlas-plot" data-reading>
<p>The observations are (1, 2), (2, 5), (3, 5), (4, 7) and (5, 11). At two pages per minute the mean squared error reaches its minimum of 0.8.</p>
</div>

At $w=2$ the predictions minus observations are $0,-1,1,1,-1$. Their squares add up to 4.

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

With the same rate of 0.4 the signed distance multiplier is $1-100\times0.4=-39$. Starting at zero the first update leaps to 8, far past 0.2. Convergence requires $0<\eta<0.02$. This is why feature scales matter.

## Already at the minimum. Why move away? { #sampling }

Two reading cards each cover a single minute. One says 1 page, the other 3. You can only give one prediction $w$. Guessing 2 misses each by one page. **What happens if training starts from that best prediction?**

<div data-ai-demo="b08a" data-autoplay="true"></div>

Choose **2** updates. Switch to **Both** and the orange dot stays at 2. Keep the update count and select **Replace · 0.5**. Draw a card at random and put it back after every step. Each card always has a one-half chance. Using the slope of just the drawn example to estimate the slope of the full loss is a simple form of **stochastic gradient descent** (SGD).

The orange path draws 1 and then 3. With a learning rate of 0.5, each update goes halfway toward the drawn value, giving $2\to1.5\to2.25$. Thin lines above show all possible paths. The lower plot asks another question. **If both cards score every path, how much extra loss do we pay on average relative to the minimum?**

### Work through two updates before taking an average

For one card with label $y$, the derivative of the half squared error is $w-y$. Averaging the losses of the two cards gives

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
  <strong>Switch to Shuffle. Each pair of updates sees both cards once, in random order. What is the mean excess loss after step two?</strong>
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

Now square the update. The cross term averages to zero because wherever we landed, the two possible next cards give opposite contributions with equal probability. In the last term, $\xi_{k+1}^2=1$. Write $M_k=E[e_k^2]$ to get

$$
M_{k+1}=(1-\eta)^2M_k+\eta^2.
$$

With $\eta=0.5$, keep one quarter of the previous value and add one quarter. This gives $M_1=0.25$ and $M_2=0.3125$. The lower plot shows $M_k/2$, matching the table at step two.

For $0<\eta<2$, the multiplier on the old value is below 1. Expand the geometric sum, or set both sides to the same limit, to obtain

$$
\lim_{k\to\infty}\frac{M_k}{2}
=\frac{\eta}{2(2-\eta)}.
$$

Select **6**. With rate 0.5, the 64 equally likely paths average about 0.16663 in excess loss, close to $1/6$. At rate 1 the weight copies the latest label and the mean excess is 0.5. Compare [accumulating gradients before updating](../BASICS/22.md), which lets both cards vote at the same weight.

**Why the formula stops working after shuffling.** If the first card is 1, the second must be 3. The fresh draw reveals something about the previous step, so the cross term can survive. The figure counts updates. Computing both gradients at the same point reads an extra card, so this count alone cannot tell you elapsed time.

[Landscapes and gradient descent](https://d2l.ai/chapter_optimization/gd.html)

<div class="ml-next" markdown>

Changing the numeric codes for cats, dogs and rabbits changes squared error. How can a loss avoid depending on the codes?

[Regression and classification](../ROUTES/ml.md#core-3) [Classification losses :material-arrow-right:](../BASICS/09.md)

</div>
