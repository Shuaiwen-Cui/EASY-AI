# Scaling laws and training budgets

Training compute is roughly proportional to non-embedding parameters times training tokens. A budget that supports 1 billion parameters and 20 billion tokens might support 2 billion parameters and 10 billion tokens. Which allocation gives lower validation loss?

First decide what counts as winning. Scoring the same text, writing a continuation, and serving many readers can favor different choices.

## Same score for ABA. Why do the outputs differ? { #intuition }

Shrink the vocabulary to two letters, A and B. Each is one token. The entire reference is **ABA**. Shift the inputs and targets one position apart.

| Position to predict | Visible input | Target |
| --- | --- | --- |
| 1 | Start signal | A |
| 2 | A | B |
| 3 | AB | A |

A **causal language model** predicts the next token from earlier ones. During training we have the reference in hand. A [causal mask](../BASICS/decoder.md) lets the model work on all three questions in parallel while hiding each answer from its own prediction. Even if it misses the first question, it still gets the reference A for the second. This is **teacher forcing**. When writing freely, the second prediction must follow the letter the model actually wrote.

<div data-scaling="tokens">Model 1 assigns probabilities 0.4, 0.9 and 0.8 along the reference. Model 3 assigns 0.6, 0.6 and 0.8. Both products equal 0.288. Choosing the most likely token each time gives BBA for model 1, BAB for model 2 and ABA for model 3.</div>

Press **Reset** and use **+** to advance. The left side scores the text. The right side continues freely. Look at “Read” on each side before comparing the bars. The left segment represents A, the right segment B. The symbol ∅ means there are no letters yet.

1. **Model 1, Greedy.** At step 1, the reference A gets just 40%, so the right side chooses B. At step 2 the left reads A and the right reads B. Both happen to give B 90% now, but they are answering different questions. The right side finishes with BBA.
2. **Return to step 2 and choose model 2.** It agrees with model 1 on every prefix visited by the reference. Yet after reading B, it gives A 90%. Advance once. After BA it gives B 80%, finishing with BAB. **The reference never asked what follows the one-letter prefix B.**
3. **Stay on step 3 and switch to model 3.** It gives the three reference letters probabilities 0.6, 0.6 and 0.8. Each exceeds one half, so greedy decoding produces ABA.

### What does the mean loss remember?

The less probability assigned to the correct letter, the larger the penalty. Using natural logarithms, probability $p$ incurs a [cross-entropy loss](../BASICS/09.md) of $-\ln p$. Model 1 pays about 0.916 for the first position and only 0.105 for the second. Averaging the three losses gives exactly the same result as multiplying the probabilities first and then taking the negative log divided by three.

$$
\begin{aligned}
P(ABA)&=0.4\times0.9\times0.8\\
&=0.288,\\
L&=-\frac{\ln(0.288)}{3}\\
&\approx0.415.
\end{aligned}
$$

The first two probabilities of model 3 also multiply to 0.36. Its mean loss is identical. If we sample with fresh independent draws, using the distribution for each new prefix, all three models have a **28.8%** chance of writing ABA. Greedy decoding produces three different outputs. Choose **Sample** to replay the same three draws, 0.25, 0.45 and 0.35. One replay cannot establish a success rate.

[Bengio et al. on sequence prediction](https://arxiv.org/pdf/1506.03099#page=1) describe how errors can accumulate when generated prefixes replace true ones. Our example compares three hand-built probability tables. Real training data usually cover many more prefixes. **If you use loss to allocate a budget, test the generation task you care about separately.**

<div class="ai-quiz" role="group" aria-label="Distinguish reference and generated prefixes">
  <strong>With model 2 and greedy decoding, what do the left and right sides read at the start of step 3?</strong>
  <button type="button" data-why="The right side chose B on the first step. Only the left always follows the reference.">AB on both sides</button>
  <button type="button" data-why="That is model 1’s path. Model 2 gives A 90% after B.">AB on the left, BB on the right</button>
  <button type="button" data-correct="true" data-why="The reference starts with AB. Free generation chooses B first and then A given B.">AB on the left, BA on the right</button>
  <output aria-live="polite"></output>
</div>

## More parameters leave less budget for data { #derive }

Set the objective to **minimize mean token loss at fixed training compute**. Let $N$ count parameters and $D$ count tokens processed during training. For a dense Transformer, a common first estimate of the floating-point operations (FLOPs) required is

$$
C\approx6ND.
$$

Why 6? In a large matrix multiplication, one weight contributes a multiply and an add, about 2 operations in the forward pass. Backpropagation needs gradients for both inputs and weights, roughly twice the forward work. [Appendix F of the Chinchilla paper](https://arxiv.org/pdf/2203.15556v1#page=27) also counts work such as attention separately. The approximation helps compare plans. It cannot give elapsed seconds directly.

**In the figures, 1 B means one billion.** Let one compute unit be $10^{18}$ floating-point operations. Both opening plans cost 120 units, from $6\times1\times20$ or $6\times2\times10$. The readings below are predictions from fitted formulas.

<div data-scaling="budget">At a budget of 120 units, the refit predicts loss 2.53005 for 1 B parameters and 20 B tokens. With 2 B parameters and 10 B tokens, loss rises to 2.55619. The minimum is near 0.9371 B parameters and 21.343 B tokens.</div>

**Keep 1× and Refit.** Each horizontal tick doubles model size. The vertical axis shows only the loss above this curve’s minimum. The circle marks the current plan, the triangle the minimum. Step 3 deliberately stops between ticks at that minimum.

- **Go from step 4 to step 5.** Doubling model size reduces the model term X from about 0.3572 to 0.2806. Halving the training tokens raises the data term Y from about 0.3557 to 0.4583. The increase outweighs the saving. Of our two opening choices, **1 billion parameters wins** under this fit.
- **Return to step 2.** With just 0.5 B parameters, the model can read 40 B tokens. The data term falls further, but the model term gets too large. Follow the curve to find the balance.

### Where is the minimum?

[Approach 3 of Hoffmann et al.](https://arxiv.org/pdf/2203.15556v1#page=7) uses an empirical formula to describe many training runs. The constant $E$ is a fitted lower bound on loss. More parameters reduce the model term $X$. More tokens reduce the data term $Y$. The exponents $\alpha$ and $\beta$ set the rates of decline.

$$
\begin{aligned}
X&=A/N^\alpha,\\
Y&=B/D^\beta,\\
\widehat L&=E+X+Y.
\end{aligned}
$$

Here $A,B$ are coefficients. Enter $N,D$ as **raw counts**, so 1 B becomes $10^9$. [Footnote 2 on page 2](https://arxiv.org/pdf/2203.15556v1#page=2) explains why the authors use smoothed training loss to estimate test loss in their data-rich setting. Reading the same article many times changes that assumption. The corpus and vocabulary here also differ from the ABA example, so their loss values cannot be compared directly.

Let $P=C/6$. A fixed budget means $D=P/N$. Multiply model size by $r$ and token count must be divided by $r$. That multiplies $X$ by $r^{-\alpha}$ and $Y$ by $r^\beta$. For a small increase of 1% in parameters, $X$ drops by about $0.01\alpha X$ while $Y$ rises by about $0.01\beta Y$. The two short bars compare these rates.

Use $z=\ln N$ as the horizontal coordinate. Then $N=e^z$ and $D=Pe^{-z}$. After substitution, $X$ contains the factor $e^{-\alpha z}$ and $Y$ contains $e^{\beta z}$. Differentiate to get

$$
\begin{aligned}
\frac{dX}{dz}&=-\alpha X,\\
\frac{dY}{dz}&=\beta Y.
\end{aligned}
$$

Moving right, the decrease in the first term gets smaller while the increase in the second gets larger. They cancel at a unique minimum. Substitute $D=P/N$ and collect the powers of $N$ on one side.

$$
\begin{aligned}
\alpha X&=\beta Y,\\
N_*^{\alpha+\beta}&=\frac{\alpha A}{\beta B}P^\beta,\\
D_*&=P/N_*.
\end{aligned}
$$

**Return to step 3.** $X$ and $Y$ are about 0.3653 and 0.3473. The two rates of change match in magnitude, both about 0.1271.

<div class="ai-quiz" role="group" aria-label="Compare rates of change">
  <strong>Step 2 shows rates 0.1581 and 0.1010. Using those rates, how would a 1% increase in parameters at fixed compute affect loss?</strong>
  <button type="button" data-correct="true" data-why="The model term drops by about 0.001581 and the data term rises by about 0.001010. The net drop is about 0.000571.">About 0.00057 lower</button>
  <button type="button" data-why="The model term falls as parameters increase. Here the fall outweighs the rise.">About 0.00057 higher</button>
  <button type="button" data-why="The difference between bars is a rate with respect to log model size. Multiply it by about 0.01.">About 0.0571 lower</button>
  <output aria-live="polite"></output>
</div>

## Chinchilla used 20 tokens per parameter. When should that change? { #research }

[The actual Chinchilla run](https://arxiv.org/pdf/2203.15556v1#page=9) used 70 B parameters and about 1400 B training tokens. Dividing gives 20. Does a different budget still call for 20?

The minimum formula gives an exponent of $\beta/(\alpha+\beta)$ for how optimal parameter count grows with budget, and $\alpha/(\alpha+\beta)$ for token count. Their ratio stays constant only when the exponents match. [Table 2 of the paper](https://arxiv.org/pdf/2203.15556v1#page=8) reports three estimates of the pair, 0.50 and 0.50, 0.49 and 0.51, and 0.46 and 0.54. The shared finding is **roughly parallel growth**. The ratio 20 describes a particular training choice.

### Compare three sets of coefficients on one budget

Stay at step 3 in figure two with **1×** and change only the fit. The first five rows reproduce coefficients. The final two rows are our calculations. The figure keeps full precision until display.

| Quantity | Print | Extra digits | Refit |
| --- | ---: | ---: | ---: |
| $E$ | 1.69 | 1.6934 | 1.8172 |
| $A$ | 406.4 | 406.4 | 482.01 |
| $B$ | 410.7 | 410.7 | 2085.43 |
| $\alpha$ | 0.34 | 0.3392 | 0.3478 |
| $\beta$ | 0.28 | 0.2849 | 0.3658 |
| N (B) | 0.7002 | 0.8413 | 0.9371 |
| D (B) | 28.563 | 23.773 | 21.343 |

- **Print** comes from [Hoffmann et al., arXiv v1, equation 10](https://arxiv.org/pdf/2203.15556v1#page=25). **Extra digits** comes from [Besiroglu et al., arXiv v2, equation 4](https://arxiv.org/pdf/2404.10102v2#page=2). They found more precise estimates in comments in the original TeX source. With exponents applied to counts in the billions, losing a few digits can move the minimum visibly.
- **Refit** uses [equation 3 in the replication study](https://arxiv.org/pdf/2404.10102v2#page=2). The authors recovered a subset of training points from a plot and fit the formula again. Reading coordinates and colors introduces error. Treat this column as another estimate.

**Watch the decimal places.** On the refitted curve, step 4 is only about 0.00019 above the minimum. The replication reports a precision of about 0.01 when reading loss from colors. These numbers describe different things, but a lower calculated value alone cannot establish a measurable improvement on retraining.

Now check a real comparison. [Table 1 of the original paper](https://arxiv.org/pdf/2203.15556v1#page=3) lists 280 B parameters and 300 B tokens for Gopher. The authors compare Chinchilla and Gopher at the same training compute. [Table 6](https://arxiv.org/pdf/2203.15556v1#page=11) reports average five-shot MMLU accuracy of 67.6% for Chinchilla and 60.0% for Gopher. [Section 4.1](https://arxiv.org/pdf/2203.15556v1#page=9) also lists changes to the optimizer and data mixture. This comparison cannot tell us how much of the 7.6 percentage points came from parameter count alone.

Plugging the headline counts into $6ND$ gives $5.88\times10^{23}$ and $5.04\times10^{23}$, which differ. You have found the limits of using a rough formula with rounded counts. [Appendix F, Table A4](https://arxiv.org/pdf/2203.15556v1#page=28) compares layer-by-layer accounting with this approximation.

### What if the model serves millions of requests?

Reverse the question. **Hold predicted loss fixed and compare total training plus inference work.** [Sardana et al., equation 3](https://arxiv.org/pdf/2401.00448v3#page=3) count inference over a model’s lifetime. A token position requires just a forward pass at inference, roughly $2N$ operations. Let $U$ count all positions processed.

$$
C_{\text{total}}\approx6ND+2NU.
$$

Figure three uses **Refit** and the 1 B parameter, 20 B token plan from step 4 of the second figure at **1×**. Its predicted loss $L_0\approx2.53005$ is our target. Fewer parameters make the model term $X$ larger, leaving less room for the data term. How many tokens must the smaller model read to catch up?

$$
\begin{aligned}
h&=L_0-E-X,\\
D&=(B/h)^{1/\beta}.
\end{aligned}
$$

Use the unrounded target and require $h>0$. We compare only a few candidate sizes. The numbers here are our own worked example.

<div data-scaling="inference">Matching predicted loss requires about 47.947 B training tokens for the 0.5 B model. Training costs an extra 23.84 compute units. With 1000 positions per request, total work becomes lower after about 23.84 million requests. The 0.125 B model cannot reach this target.</div>

Press **Reset**. The solid line shows the 1 B plan and the dashed line the 0.5 B plan. The horizontal axis counts millions of requests, labeled M. Below, the solid portions of each bar show training and the striped portions show inference, all in the same compute units.

1. **Before any requests.** The smaller model needs about 47.947 B tokens. Training costs about 143.84 against just 120 for the larger model. The lines start 23.84 units apart.
2. **Process 1000 positions per request.** Each million requests adds a billion positions. The larger model spends 2 more units while the smaller spends 1. After about 23.84 million requests, inference savings cover the extra training cost. Stop at **24** on the axis. The totals are 168 and 167.84.
3. **Switch to 0.125 B.** The sum $E+X$ alone is about 2.55332, already above the target. No finite token count works under this curve. That limit belongs to this fitted formula.

<div class="ai-quiz" role="group" aria-label="Convert inference volume to request count">
  <strong>Return to 0.5 B. At 2000 positions per request, about how many requests cover the extra training cost?</strong>
  <button type="button" data-correct="true" data-why="Savings per million requests increase from 1 to 2. Dividing 23.84 by 2 gives 11.92 million requests.">About 11.92 million</button>
  <button type="button" data-why="The break-even number of positions stays fixed. More positions per request mean fewer requests.">About 23.84 million</button>
  <button type="button" data-why="Training is already done. Longer requests let the inference savings accumulate faster.">About 47.68 million</button>
  <output aria-live="polite"></output>
</div>

**Will more reading always pay off as predicted?** The 0.5 B plan uses about $47.947/0.5\approx96$ tokens per parameter. In [Sardana et al., Table 4](https://arxiv.org/pdf/2401.00448v3#page=15), the 150 M configuration reached 10000 tokens per parameter, while the 6 B configuration tested only 20. Their [analysis of the fit](https://arxiv.org/pdf/2401.00448v3#page=6) finds continued improvements in very long runs that can fall short of predictions from shorter runs. The longest run for the smallest model does not establish the tested range for every size.

### Check all three figures with the standard library

Here `n`, `d` and `u` are counts in billions. The budget uses units of $10^{18}$ operations. `best` converts the product back to raw counts to solve for the minimum, then checks a 1% change in either direction at fixed compute. The program evaluates formulas without training a model.

```python
from math import isclose, log, prod

fits = [
    ("print", 1.69, 406.4, 410.7, 0.34, 0.28),
    ("digits", 1.6934, 406.4, 410.7, 0.3392, 0.2849),
    ("refit", 1.8172, 482.01, 2085.43, 0.3478, 0.3658),
]

def loss(f, n, d):
    _, e, a, b, x, y = f
    return e + a / (n * 1e9)**x + b / (d * 1e9)**y

def best(f, budget):
    _, e, a, b, x, y = f
    p = budget / 6
    n = (x*a / (y*b) * (p * 1e18)**y)**(1/(x+y)) / 1e9
    d = p / n
    low = loss(f, n, d)
    for factor in (0.99, 1.01):
        assert loss(f, n * factor, d / factor) > low
    return n, d, low

for row in ((0.4, 0.9, 0.8), (0.6, 0.6, 0.8)):
    joint = prod(row)
    assert isclose(sum(-log(p) for p in row), -log(joint))
    print("ABA", round(joint, 3), round(-log(joint)/3, 3))

for f in fits:
    n, d, low = best(f, 120)
    bigger, _, _ = best(f, 480)
    print(f[0], f"{n:.4f} {d:.3f} {low:.5f} {bigger:.4f}")

f = fits[2]
goal = loss(f, 1, 20)
_, e, a, b, x, y = f
for n in (0.75, 0.5, 0.125):
    floor = e + a / (n * 1e9)**x
    if floor >= goal:
        print(n, "unreachable", round(floor, 5))
        continue
    d = (b / (goal - floor))**(1/y) / 1e9
    assert isclose(loss(f, n, d), goal)
    train = 6*n*d
    u = (train - 120) / (2*(1 - n))
    assert isclose(train + 2*n*u, 120 + 2*u)
    print(n, f"{d:.3f} {train:.2f} {u:.2f}")
```

The first two lines check ABA. Each middle line gives the optimal parameter count, training tokens and minimum predicted loss for a budget of 120, then the optimal parameter count at 480. Return to step 3 in figure two, choose **4×** and verify 1.9072 for `refit`. The last three lines show the smaller model size, required tokens, training cost and break-even positions, or indicate an unreachable target.

**Make one more choice.** In figure three, return to 1000 positions per request and stop at 24. Compare 0.75 B and 0.5 B. Both beat 1 B. Which costs less? Look for 158.13 and 167.84. The smallest candidate need not be the cheapest.

For a real selection, try several nearby sizes around the predicted minimum. Evaluate loss with the same data processing, then separately test free generation. Use realistic prompt and output lengths to measure how [caching](kvcache.md) and [batching and waiting](../BASICS/35.md) affect latency. Compute, elapsed time and user experience each need their own checks.

[Review token generation](../BASICS/30.md) · [Explore speculative decoding](speculative.md)

**AI Infra**　[Why might equal compute budgets take different wall times?](../INFRA/profile.md)
