# Why can a downhill step make the loss worse?

Use only the first observation $(1,2)$ from [the two lines](../EXPERIMENTS/two-lines.md) and fit $\hat y=wx$. The orange dot starts at $w=0$. Change the learning rate from **1.6** to **2.1**. Both cross the minimum, but which one moves farther away on each step?

<div data-ai-demo="descent" data-autoplay="true"></div>

## The geometry of one update

Divide squared error by two to simplify the derivative. For this single sample with $x=1$, the loss is $L(w)=(w-2)^2/2$. The slope is the signed distance $w-2$ from the optimum. Dashed lines connect successive updates. Read the actual loss from the purple curve.

$$
w_{k+1}=w_k-\eta(w_k-2)
\qquad\Longrightarrow\qquad
w_{k+1}-2=(1-\eta)(w_k-2)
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

## Change the curvature

```python
for rate in (0.4, 1, 1.6, 2, 2.1):
    w = 0.0
    for _ in range(6):
        w -= rate * (w - 2)
    print(rate, round(w, 4), round((w - 2)**2 / 2, 4))
```

For $L(w)=c(w-2)^2/2$ with $c>0$, the multiplier becomes $1-\eta c$. Convergence from a nonoptimal start requires $0<\eta<2/c$. A rate of 1 solves the original example in one step, but diverges when $c=4$. Always check the scale of the loss.

## One-minute interview practice

Multiply the input by ten and keep the target at two. Is 0.4 still a good rate?

??? question "Explain it first, then check"
    Now $L=(10w-2)^2/2$ and the optimum is 0.2. Each step multiplies the signed distance by $1-100\eta$. With a rate of 0.4 the multiplier is −39. The first update jumps from 0 to 8. Convergence from this starting point requires $0<\eta<0.02$.

[Next experiment · Activations and gradients →](../DEEP_LEARNING/index.md) · [Landscapes and gradient descent](https://d2l.ai/chapter_optimization/gd.html)
