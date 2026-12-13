# Why can changing the next frame change the first output?

Feed two short clips, A and B, into a network. Each has just two frames. Each frame gives us two numbers, features C1 and C2. Frame A1 gives $(1,3)$. Now edit a single number in the next frame, A2. **Change 3 to −9.**

A1 is untouched. Yet after normalization its first output jumps from about −1.34 to zero. If the model is trying to predict the next frame from the first, information from the future may already have slipped in. Which path did it take?

## Find the entries that share a calculation { #intuition }

In [Training stability](24.md#figure-b24a) each example had just one row. Now we have a time axis too. Let $N$ count clips, $T$ count frames per clip and $C$ count features per frame. All three axes happen to have length 2. Swap two axes and the input shape can still look perfectly right.

<div data-norms="axes">Select C1 of A1 and switch from batch U to V. Training BN by feature changes the output from about −1.3416 to 0. Per-frame LN and RMSNorm stay near −1 and 0.4472 respectively.</div>

**Read the cube.** Each block holds one number. Clips A and B run from top to bottom, features C1 and C2 from left to right. Join the frames and separate them again. Frame one is in front, frame two behind. Purple marks the target, teal marks its partners and an orange dot marks the only edit. Select a block or use the arrow keys to change the target.

**Make a prediction.** Reset and watch A1 C1. With BN the colored blocks form a slice. Does it contain the orange dot? Select LN and check the shorter row. Switch between **U · 3** and **V · −9**. The five dots use the same scale. A longer line means a larger change in the target output.

**Why do some dots stay put?** At this target, LN and RMSNorm both use just the first frame. Neither sees the edit, yet one gives a negative output and the other a positive one. Look at the subtraction below to see why.

### One calculation, three readings

Leave out learned scales and shifts for now. Call the selected group $x_1,\ldots,x_n$. First decide how much to subtract from each entry. Call this amount $m$. Square the differences and average them to get $q$. Use the same divisor for every entry in the group.

$$
\begin{aligned}
u_i&=x_i-m,\\
q&=\frac{1}{n}\sum_i u_i^2,\\
z_i&=\frac{u_i}{\sqrt{q+\epsilon}}.
\end{aligned}
$$

The default here is $\epsilon=10^{-5}$. The display rows give the input $x_i$, offset $u_i$ and square $u_i^2$. Return to batch U and track the same input, 1.

**BN (BatchNorm).** During training we collect one feature across both clips and both times. C1 gives $(1,3,5,7)$. Subtract the mean, 4, to get $(-3,-1,1,3)$. The squares are 9, 1, 1 and 9.

$$
\begin{aligned}
q&=20/4=5,\\
z&=-3/\sqrt{5+\epsilon}\\
&\approx-1.3416.
\end{aligned}
$$

Switch to V. The four numbers become $(1,-9,5,7)$ and their mean falls to 1. The sum of squares about the mean becomes $0+100+16+36=152$. Even as $q$ rises from 5 to 38, the target numerator is now $1-1=0$. **The next frame influenced the first through their shared mean and divisor.**

**LN (LayerNorm).** Read just the two features $(1,3)$ inside A1. Subtract their mean, 2, to get $(-1,1)$. Their mean square is 1, so the first output is about −1. U and V both read the same two entries here.

**RMSNorm (root mean square normalization).** Stay with $(1,3)$ but set $m=0$, squaring the original entries directly. Now $q=(1+9)/2=5$. The first output is close to $1/\sqrt{5}\approx0.4472$. It happens to share its divisor with BN in U, but even the signs of their numerators differ.

The mean square $q$ equals the variance with divisor $n$ when we subtract the group mean. RMSNorm uses the raw mean square, which also includes a contribution from the mean itself.

### Eight entries, one swapped axis

Keep U fixed. Switch between **BN** and **BN(T)**. The first output changes from about −1.3416 to −0.4472. The latter treats the frame number as the channel. It groups all features from A1 and B1, getting $(1,3,5,-1)$ and subtracting 2.

Given a tensor arranged as `(N, T, C)`, [PyTorch BatchNorm1d](https://docs.pytorch.org/docs/stable/generated/torch.nn.BatchNorm1d.html) interprets the second dimension as channels. To pool clips and time for each feature, use `x.transpose(1, 2)` to get `(N, C, T)`, apply BN and transpose back. Both axes have size 2 in our example. A shape check alone misses the error.

Now select **LN(T,C)**. It groups the four entries from both frames of A. Editing A2 changes the first output of A1 from about −0.3015 to +0.5488. The [normalized shape in LayerNorm](https://docs.pytorch.org/docs/stable/generated/torch.nn.LayerNorm.html) specifies which trailing axes to include. `LayerNorm(C)` works frame by frame. `LayerNorm((T, C))` pools the whole clip.

Reading both frames may be exactly what you want for clip classification. When predicting one frame at a time, check every place that combines entries, along with the [causal mask](../LLM/index.md). Blocking the next frame inside attention still leaves this route through shared statistics.

<div class="ai-quiz" role="group" aria-label="Check the source of the statistics">
  <strong>Now change only C2 in frame B1. Keep inspecting C1 in A1. Which rule includes the edited cell in its calculation?</strong>
  <button type="button" data-why="BN across time still fixes the feature index. We are reading C1 while the edit affects C2.">Training BN by feature</button>
  <button type="button" data-correct="true" data-why="Treating frame number as channel fixes the time at frame 1. Both features of A1 and B1 enter the calculation.">BN(T) in the figure</button>
  <button type="button" data-why="Pooling a whole clip keeps A and B separate. A1 can see A2 but cannot see B1.">LN(T,C) in the figure</button>
  <output aria-live="polite"></output>
</div>

## Can we still detect a common increase in brightness? { #derive }

Go back to $(1,3)$ in one frame. Add 4 to both entries to get $(5,7)$. Their difference stays the same. This time we plot the two **outputs** as a single point. The first entry is horizontal and the second vertical. Each tick lies one unit from the origin.

<div data-norms="geometry">LN gives about (−1, 1) for both (1, 3) and (5, 7). The first RMSNorm entry changes from about 0.4472 to 0.8220. A common shift changes the raw vector’s direction.</div>

Press **Reset** and then **+4**. The purple ring represents LN and the teal diamond represents RMSNorm. The dotted outlines stay at the outputs for the original pair $(1,3)$. See which point moves away. Choose **Original** and drag **Common shift** to add the same number t to both entries. Stop at −2 to see where the outputs coincide. Choosing another input pair resets the slider to zero.

### Where does the shift disappear?

The LN mean rises from 2 to 6. The extra 4 in each input cancels the extra 4 subtracted, always leaving $(-1,1)$. The two entries sum to zero. Dividing both by the same number preserves that sum, so the ring stays on the dashed diagonal.

RMSNorm rescales along the original vector’s direction. Its mean square rises from 5 to $(25+49)/2=37$. The first entry becomes $5/\sqrt{37+\epsilon}$. The change in direction survives. Write the mean as $\mu$ and variance as $v$. Expanding the square makes the difference visible.

$$
\begin{aligned}
v&=\frac1n\sum_i(x_i-\mu)^2\\
&=\frac1n\sum_i x_i^2-\mu^2,\\
q_{\rm RMS}&=v+\mu^2.
\end{aligned}
$$

Choose **Zero mean** to use $(-1,1)$. Now even the numerators agree. Choose **Equal** for $(2,2)$. LN sends both entries to 0 while RMSNorm gives about $(1,1)$. With **Zeros** both methods reach the origin. Both denominators equal $\sqrt\epsilon$.

### Why draw a circle of radius √2?

For two entries, $u_1^2+u_2^2=2q$. The squared distance of the output point from the origin is therefore

$$
z_1^2+z_2^2=\frac{2q}{q+\epsilon}.
$$

When $q$ is much larger than $\epsilon$, both points lie near the gray circle of radius $\sqrt2$. Choose **×2**. The input and the amount subtracted both double, so $q$ quadruples. Ignoring $\epsilon$, the denominator doubles too and the output stays fixed. With **Negate**, the denominator stays fixed while both outputs cross to the opposite side of the origin.

Now set $\epsilon$ to **1**. Switch between **Original** and **×2**. Directions stay fixed, but lengths change. Restore the default and select **Tiny**. For $(0.001,0.003)$, LN has $q=10^{-6}$ and RMSNorm has $q=5\times10^{-6}$. Both points move well inside the circle.

The gray circle bounds the normalized lengths and the diagonal shows the LN direction. A learned scale and shift on each feature can move the final numbers away from these positions. Also match the small constant explicitly in comparisons. [PyTorch RMSNorm](https://docs.pytorch.org/docs/stable/generated/torch.nn.RMSNorm.html) chooses its default from the computation type.

### Does the difference reach the gradient?

Add a small $t$ to both entries. LN’s output stays fixed, so its rate of change in this common direction is exactly zero. Return to $(1,3)$ and examine the first RMSNorm output. Its numerator and the group mean square both depend on $t$.

$$
\begin{aligned}
q(t)&=5+4t+t^2,\\
z_1(t)&=\frac{1+t}{\sqrt{q(t)+\epsilon}},\\
z'_1(0)&=\frac{3+\epsilon}{(5+\epsilon)^{3/2}}\\
&\approx0.2683.
\end{aligned}
$$

The increasing numerator contributes a positive term, partially offset by the growing denominator. Adding 0.001 to both entries raises the first RMSNorm output by about 0.000268 here. A zero rate along this shared direction for LN tells us little about the effect of changing just one input.

## Which numbers does BN read during evaluation? { #research }

During training BN produces outputs using the current batch and separately saves estimates for evaluation. Those two operations use different variance calculations. This figure tracks C1 alone. After two training steps, evaluate on U and V separately while watching C1 of A1.

<div data-norms="running">With a 0.5 weight on new data, training on U then V saves a mean of 1.5 and variance of 27.25. A1 C1 gives about −0.0958 in both evaluation batches. Reversing training order gives about −0.3101.</div>

Press **Reset**. A check marks the source for the current output. During training the right box shows the saved statistics just after this update. The table below separates the old values and the new estimates. The bottom strip shows the shares assigned to the initial values, U and V.

### Why are there three variances on the first step?

Look at **Train 1**. The four squared deviations in U sum to 20. Compare [Algorithm 1 in the BatchNorm paper](https://proceedings.mlr.press/v37/ioffe15.pdf#page=4) with [PyTorch’s convention](https://docs.pytorch.org/docs/stable/generated/torch.nn.BatchNorm1d.html).

- The current training output uses $20/4=5$.
- The variance estimate sent to the cache uses $20/3$. This sample variance correction changes the divisor to $n-1$.
- The initial saved variance is 1. Giving the new estimate half of the weight leaves $(1+20/3)/2=23/6$.

Let $\alpha$ be the share assigned to a fresh estimate. Use $M,R$ for the saved mean and variance, and $v$ for the batch variance with divisor $n$. Each training group needs at least two entries.

$$
\begin{aligned}
M'&=(1-\alpha)M+\alpha\mu,\\
s^2&=nv/(n-1),\\
R'&=(1-\alpha)R+\alpha s^2.
\end{aligned}
$$

Here $\alpha$ is PyTorch BN’s `momentum`, which defaults to 0.1. It weights new data and plays a different role from [optimizer momentum](23.md). We start at 0.5 for easier arithmetic. Choose **Train 2**. Batch V has mean 1 and variance 38.

$$
\begin{aligned}
M'&=(2+1)/2=1.5,\\
R'&=(23/6+152/3)/2\\
&=27.25.
\end{aligned}
$$

Switch between **Eval U** and **Eval V**. Both now use $(1-1.5)/\sqrt{27.25+\epsilon}$, about −0.0958. Select **No cache**. The two evaluations return to about −1.3416 and 0. Per-frame LN and RMSNorm use the current frame directly in both training and evaluation.

### Why not put all eight numbers in one batch?

Stay on **Eval U** and restore $\alpha=0.5$. Watch the bottom strip. After training in order **U → V**, the initial estimates and U each carry 1/4 of the weight and V carries 1/2. Switch to **V → U**, making U the latest batch. The saved mean becomes 2.25 and variance 16.25. The output is about −0.3101.

Combine the batches into one and order no longer matters. The eight numbers have mean 2.5. Within their original batches the variances average 21.5. We also need to account for the distances of the batch means from 2.5.

$$
\begin{aligned}
v_{\rm all}&=(5+38)/2+1.5^2\\
&=23.75.
\end{aligned}
$$

Simply averaging the two batch variances misses that last term. The evaluation cache also depends on initialization, order, update weights and the sample variance correction.

<div class="ai-quiz" role="group" aria-label="Distinguish training and evaluation variance">
  <strong>Choose V → U and α = 1. The final training step and the following evaluation both receive U. Both means are 4. Does A1 C1 give the same output?</strong>
  <button type="button" data-why="With α = 1 the new estimates do replace the old ones entirely. But the update uses the corrected variance.">Yes, because no old data remain</button>
  <button type="button" data-why="The evaluation denominator is larger. Dividing the same negative numerator by a larger positive number reduces its magnitude.">It is more negative in evaluation</button>
  <button type="button" data-correct="true" data-why="Training uses 5 while evaluation uses 20/3. With the same numerator of −3, the output goes from about −1.3416 to −1.1619.">It is closer to zero in evaluation</button>
  <output aria-live="polite"></output>
</div>

### Take two questions back to the papers

[Equation 3 in Ba et al.](https://arxiv.org/pdf/1607.06450#page=2) uses hidden units within an example to compute the mean and standard deviation. [Equation 4 in Zhang and Sennrich](https://arxiv.org/pdf/1910.07467#page=3) drops centering and uses the root mean square. When reading the scaling properties in [Table 1](https://arxiv.org/pdf/1910.07467#page=4), first ask whether the formula keeps $\epsilon$. The tiny inputs above show why this condition matters.

Then ask **how much training time can skipping a mean save?** Check the WMT14 English–German Transformer in [Table 4 of the same paper](https://arxiv.org/pdf/1910.07467#page=7). On a Tesla V100, LayerNorm and RMSNorm took about 248 and 231 seconds per thousand steps. That is a time reduction of $17/248\approx6.9\%$. Their SacreBLEU scores were 26.6 and 26.8 on Test14, both 27.7 on Test17. These timings cover a particular implementation per thousand steps. Hardware, implementation and steps to a target quality all affect total training time.

### Check the numbers with the standard library

The first two lines print U and V in the order of the five buttons in the first figure. Each of the next four lines gives both LN entries followed by both RMSNorm entries. A separate line checks the common-shift slope using a [central difference](autodiff.md#figure-autodiff-check). The last lines compare three caches and the combined batch.

```python
from math import isclose, sqrt

eps = 1e-5
U = [(1, 3), (3, -1), (5, -1), (7, 1)]
V = [U[0], (-9, -1), U[2], U[3]]


def mean(xs):
    return sum(xs) / len(xs)


def stats(xs, center=True):
    m = mean(xs) if center else 0
    q = mean([(x - m)**2 for x in xs])
    return m, q


def norm(xs, center=True):
    m, q = stats(xs, center)
    return [(x - m) / sqrt(q + eps) for x in xs]


def channel(batch):
    return [row[0] for row in batch]


def show(values):
    print(*(round(x, 4) for x in values))


for batch in (U, V):
    frame = batch[0]
    clip = batch[0] + batch[1]
    swapped = batch[0] + batch[2]
    show([norm(channel(batch))[0], norm(frame)[0],
          norm(frame, False)[0], norm(clip)[0], norm(swapped)[0]])

for pair in [(1, 3), (5, 7), (2, 2), (0.001, 0.003)]:
    show(norm(pair) + norm(pair, False))
assert norm((1, 3)) == norm((5, 7))


def shifted(t):
    return norm((1 + t, 3 + t), False)[0]


h = 1e-5
slope = (shifted(h) - shifted(-h)) / (2*h)
show([slope])
assert isclose(slope, (3 + eps)/(5 + eps)**1.5, abs_tol=1e-9)


def replay(order, a):
    m, v = 0, 1
    for batch in order:
        xs = channel(batch)
        mu, q = stats(xs)
        n = len(xs)
        m = (1 - a)*m + a*mu
        v = (1 - a)*v + a*q*n/(n - 1)
    return m, v, (1 - m) / sqrt(v + eps)


for order in [(U, V), (V, U)]:
    show(replay(order, 0.5))
show(replay((V, U), 1))
pooled = stats(channel(U) + channel(V))
show(pooled)
assert isclose(pooled[1], (5 + 38)/2 + 1.5**2)
```

The final line should be `2.5 23.75`. Change `replay(order, 0.5)` to `replay(order, 0.1)`. First predict whether the evaluation output will change sign. The initial mean of zero still carries 81% of the weight. Both orders leave the saved mean below 1, so both outputs turn positive.

[Review signals and gradients](24.md) · [Find a tensor axis](02.md) · [Locate normalization in a decoder](30.md)

<div class="dl-next" markdown>

With stable signals, which cues does the network rely on? Change the background behind the arrow.

[Training and diagnosis](../ROUTES/dl.md#training) [Network diagnostics :material-arrow-right:](fitnet.md)

</div>
