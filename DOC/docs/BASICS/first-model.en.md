# Empirical risk and generalization

Training constrains errors at observed inputs. Beyond them, predictions depend on the **class of functions** we allow. For the linear model $\hat y=wx$, vertical distances to the line give absolute errors.

## A fitted line and its loss curve { #intuition }

$$
\widehat R(w)=\frac1n\sum_i(wx_i-y_i)^2
$$

Vary the slope $w$. The line rotates about the origin while the point traces the loss curve. The residuals on the left determine a single height on the right.

<div data-forecast="slope">As the slope rises from 1.5 to 2, MSE falls from 3.55 to 0.8 and the gradient rises from −11 to 0.</div>

The five inputs are $1,2,3,4,5$ with responses $2,5,5,7,11$. Expanding the squares gives $\sum x_i^2=55$, $\sum x_i y_i=110$ and $\sum y_i^2=224$. Hence

$$
\begin{aligned}
\widehat R(w)&=11w^2-44w+44.8\\
&=11(w-2)^2+0.8,\\
\widehat R'(w)&=22(w-2).
\end{aligned}
$$

**Height measures loss. The tangent tells us which way to move.** At $w=1.5$ and $2.5$, MSE is 3.55 but the gradients are $-11$ and $11$. At $w=2$, four residuals remain nonzero. Their contributions to the gradient cancel.

### Can training error determine extrapolation?

The fitted line has training MSE 0.8. Piecewise interpolation passes through every observation, giving MSE 0. At $x=6$ the predictions are 12 and 15, the latter assuming the final segment keeps its slope.

<div data-forecast="cases">The interpolator predicts 15 and the line predicts 12.</div>

Switch only the test label between 12 and 15. The error ranking reverses. Any slope beyond the final observed point preserves zero interpolation error. The choice of extension reflects **inductive bias**.

<div class="ai-quiz" role="group" aria-label="Can a test set evaluate a rule chosen after inspecting those test results independently?">
  <strong>Can a test set evaluate a rule chosen after inspecting those test results independently?</strong>
  <button type="button" data-why="Model selection also uses information.">Yes, fitted weights stayed fixed</button>
  <button type="button" data-correct="true" data-why="Independent evaluation requires data withheld from both training and selection.">No, the choice used the test labels</button>
  <output aria-live="polite"></output>
</div>

## Expected risk and optimal prediction { #derive }

At $x=6$, assume $Y$ equals 15 with probability $p$ and 12 otherwise. For a prediction $a$, weight the two losses by their probabilities to obtain the conditional risk.

<div data-forecast="risk">At equal probabilities the optimum is 13.5 and the minimum risk is 2.25.</div>

Set $d=a-12$. Completing the square gives

$$
\begin{aligned}
R(a)&=(1-p)d^2+p(d-3)^2\\
&=(d-3p)^2+9p(1-p).
\end{aligned}
$$

The first term vanishes at the conditional mean. The second is the conditional variance given the available information. Move $p$ to see both coordinates of the minimum change.

- **Squared loss** selects the conditional mean $12+3p$. For $p=0.5$, the optimum of 13.5 is never observed.
- **Absolute loss** selects a conditional median. With equal probabilities any value in $[12,15]$ achieves risk 1.5.

<div class="ai-quiz" role="group" aria-label="With P(Y=15)=0.25, what minimizes squared risk?">
  <strong>With P(Y=15)=0.25, what minimizes squared risk?</strong>
  <button type="button" data-why="This is the mode. Magnitudes of deviations matter too.">12</button>
  <button type="button" data-why="This assumes equal probabilities.">13.5</button>
  <button type="button" data-correct="true" data-why="The conditional mean is 12 + 3 × 0.25.">12.75</button>
  <output aria-live="polite"></output>
</div>

## Testing a generalization claim { #research }

Change only the test distribution. Compare both rules with an oracle that knows the conditional mean.

```python
from statistics import mean

history = [2, 5, 5, 7, 11]
minutes = range(1, 6)
speed = sum(x*y for x, y in zip(minutes, history)) / sum(x*x for x in minutes)
line = 6 * speed
bend = history[-1] + (history[-1] - history[-2])
assert (line, bend) == (12, 15)

for n in (0, 25, 50, 75, 100):
    outcomes = [12] * (100-n) + [15] * n
    best = mean(outcomes)
    def risk(a):
        return mean((a-y)**2 for y in outcomes)
    assert risk(best) <= min(risk(line), risk(bend))
    print(n, risk(line), risk(bend), risk(best))
```

Changing $p$ from 0.25 to 0.75 reverses the risks from $(2.25,6.75)$ to $(6.75,2.25)$ without changing training data. Specify the target distribution before evaluating a model.

[Recht et al.](https://proceedings.mlr.press/v97/recht19a.html) reevaluated classifiers on new test images. Distinguish an absolute accuracy change from a change in relative ranking. [WILDS](https://proceedings.mlr.press/v139/koh21a/koh21a.pdf#page=4) illustrates why evaluating unseen locations calls for holding out entire locations.

See [data splits](03.md#windows), [bias and variance](12.md) and [stratified comparisons](36.md).

<div class="ml-next" markdown>

How do the objective and decision change if we threshold the same observations?

[Data and tasks](../ROUTES/ml.md#core-1) [Problem definition :material-arrow-right:](01.md)

</div>
