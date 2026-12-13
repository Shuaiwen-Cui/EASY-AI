# Which signals disappear when a model uses only a few bits?

Imagine recording eight gentle taps and one loud drumbeat. If you have just three bits to store each amplitude, would you use them to capture the loudest sound accurately or to keep the quiet sounds distinct?

**Quantization** maps a continuous range of values to a finite set of choices. We can store model weights and intermediate values this way. Sharing a scale across many numbers saves space. There is a catch. **A single large value can crowd many others close to zero.**

## How can one drumbeat silence four taps? { #intuition }

These nine samples run from left to right in time. For easy arithmetic we take just one instantaneous amplitude per strike. Its sign tells us which side of the zero line the sample falls on. A real recording contains many samples per strike.

Violet rings mark original values. Teal squares show the values recovered from integer codes. Horizontal lines mark the available levels. The two dashed horizontal lines bound the range. The connecting lines help you follow the samples.

Select **3 bits** and keep sample 5 at **6**. Track sample 1. Choose **A=1.5** and then **A=6**. The first original value stays at 0.5. Why does the recovered value suddenly turn into zero?

<div data-quantization="signal"></div>

The scale runs from $-A$ to $A$ with three steps on either side of zero. The **step size** $\Delta$ tells us how much amplitude the integer code 1 represents.

- **A=1.5** gives steps of 0.5. Sample 1 is exactly one step from zero and can be recovered perfectly. Set “Track” to 5. The amplitude 6 exceeds the range, so we can only record the largest available level, 1.5. This is **clipping**.
- **A=3** gives steps of 1. Sample 1 is halfway between 0 and 1. We round exact ties away from zero here, so 0.5 becomes 1 and −0.5 becomes −1.
- **A=6** gives steps of 2. The drumbeat is finally exact. But 0.5 now spans only a quarter of a step, so zero is closest. Samples 1, 3, 7 and 9 all become zero.

Change sample 5 from 6 to **1.5** while keeping $A=6$. Do any of the other eight squares move? **The other samples benefit only when we choose a new scale.** Now switch back to $A=1.5$. All nine squares land in the centers of their rings. An outlier can affect other values when they share a scale chosen from those values.

### How can losing four taps reduce average error?

The plot shows two [mean squared errors](../EXPERIMENTS/two-lines.md). Each error is the recovered value minus the original. One measure covers the eight samples excluding sample 5. The other covers all nine. Restore sample 5 to 6.

At $A=1.5$, all eight soft sounds are exact. The drumbeat alone is short by 4.5, so the overall mean squared error is $4.5^2/9=2.25$.

At $A=6$, the drumbeat is exact. Four samples of size $\pm0.5$ are each off by 0.5, two at $\pm1$ are off by 1 and two at $\pm1.5$ are off by 0.5. The squared errors add up to

$$
6(0.5)^2+2(1)^2=3.5.
$$

The mean squared error on the quiet samples rises to $3.5/8=0.4375$, while the overall value falls to $3.5/9\approx0.389$. Which scale would you choose if the next task were to count the quiet taps? The same question arises in a neural network. How will the next layer use these numbers?

### Reading an integer code in the original units

With $b$ bits we can store $2^b$ different patterns. For a symmetric range around zero, we use the integers from $-K$ through $K$, leaving one code unused. Three bits give eight possible patterns. We use seven levels, from −3 through 3.

$$
\begin{aligned}
K&=2^{b-1}-1,\\
\Delta&=A/K.
\end{aligned}
$$

First clamp the value $v$ to the range. Divide by the step size and round to the nearest integer code $q$. Multiply by the same step to recover the value. We use $Q(v)$ for this recovered value.

$$
\begin{aligned}
c&=\min(A,\max(-A,v))\\
q&=\operatorname{round}(c/\Delta)\\
Q(v)&=q\Delta.
\end{aligned}
$$

Inside the range the nearest level is at most half a step away, so $|Q(v)-v|\le\Delta/2$. Outside the range the nearest endpoint is itself a level, giving an absolute error of exactly $|v|-A$. More bits alone cannot change this clipping error.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Sample 5 is 6 and A stays at 1.5. If we move from three bits to four, what amplitude do we recover for the drumbeat?</strong>
  <button type="button" data-why="All the new levels lie inside the old range. We clamp 6 to 1.5 first and it lands exactly at the endpoint.">6 because there are more levels</button>
  <button type="button" data-correct="true" data-why="The highest code rises from 3 to 7. The step falls from 0.5 to 1.5/7. Their product is still 1.5.">Still 1.5</button>
  <output aria-live="polite"></output>
</div>

Try a surprising comparison. Return to $A=1.5$ and switch from three bits to four. The value 0.5 was exact and now becomes $2\times1.5/7\approx0.429$. Finer steps lower the worst-case rounding bound, yet the new levels need not include all the old ones. An individual value can get worse.

Other conventions are possible. [Jacob et al., Section 2.1, Equation (1)](https://arxiv.org/pdf/1712.05877#page=3) recover a value with $r=S(q-Z)$, where the integer $Z$ represents real zero. Here we use $Z=0$ and $S=\Delta$. Think back to [zero padding in Lesson 25](../BASICS/25.md). When $Z$ is nonzero, the code written at the edges to represent real zero should be $Z$.

## Why can better weights give a worse layer output? { #derive }

Take one output of a layer with no bias. It multiplies each of three inputs by a weight and sums the products. This is a [dot product](../FOUNDATIONS/index.md). With a weight row $W=(0.25,1.5,3)$ and an input column $x$, the layer computes

$$
\begin{aligned}
y&=Wx\\
&=0.25x_1+1.5x_2+3x_3.
\end{aligned}
$$

Values passed from the previous layer into this one are often called **activations**. Here they keep their original precision. The three weights share a three-bit scale. Each time we set the limit to the largest absolute weight after scaling.

Select $x=(8,1,1)$ and **s=1**. Each table row represents one input channel. The second column shows the scaled weight before and after quantization. The third shows the matching input. The last compares the original and new products.

<div data-quantization="layer"></div>

The horizontal axis measures **signed output error**. Start at zero. If channel 1 makes the output too small, move left. If channel 2 makes it too large, move right from the last endpoint. A ring indicates zero error from that channel. The final orange arrow runs straight from zero to the total error.

### Could 0.25 be worth protecting more than 3?

At $s=1$, the limit is 3 and the step is 1. The weights go from $(0.25,1.5,3)$ to $(0,2,3)$. The first weight is off by just −0.25, but the input 8 amplifies the error to −2. The second weight has error +0.5, and the output gets the same +0.5. The third is exact.

$$
\begin{aligned}
y&=2+1.5+3=6.5,\\
\hat y&=0+2+3=5,\\
\hat y-y&=-2+0.5=-1.5.
\end{aligned}
$$

Even a small weight can matter a great deal. Can we enlarge it enough to reach the first level? To preserve the original product, **multiply the first weight by $s$ and divide the first input by $s$**. For example, $s=4$ turns $0.25\times8$ into $1\times2$. Both equal 2 before rounding.

<div class="ai-quiz" role="group" aria-label="Change the calibration input">
  <strong>Keep s = 1 and all three quantized weights. Change only the first input from 8 to 2. The other inputs stay at 1. What is the new output error?</strong>
  <button type="button" data-correct="true" data-why="The first channel loses 0.25 × 2 = 0.5. The second gains 0.5. They cancel for this input. Try 8 again and the error returns.">0</button>
  <button type="button" data-why="That was the total error at input 8. The weight error stays fixed but its multiplier changes.">−1.5</button>
  <button type="button" data-why="The first channel does lose 0.5. Include the extra contribution from the second channel.">−0.5</button>
  <output aria-live="polite"></output>
</div>

### What changes as the scale goes from 1 to 24?

Try these settings in sequence, keeping the original first input at 8. Watch when the step size starts to change.

- **s=2**. Channel 1 becomes $0.5\times4$. The weight rounds to 1, so the product becomes 4. Its error flips from −2 to +2. Channel 2 still contributes +0.5. The first attempt makes things worse, giving a total error of +2.5.
- **s=4**. Channel 1 becomes $1\times2$. The integer 1 is exact. The first error vanishes and the total is down to +0.5.
- **s=12**. The first weight catches up with the third at 3. Increase it any further and the first weight sets the step size for the entire group, affecting the other channels as well.
- **s=18**. The scaled weights are $(4.5,1.5,3)$ with a step of 1.5. All are exact multiples of the step. The entire output error vanishes.
- **s=24**. The step grows to 2. Channel 1 is still exact, but the second weight goes from 1.5 to 2 and the third from 3 to 4. Total error climbs back to +1.5.

The three deliberately chosen numbers happen to align at 18. Real layers can have many channels, making exact alignment of every weight much harder.

### Give the same weights another input

Select **(2, 1, 1)**. Compare **s=1** with **s=4**. In the first case the error from channel 1 is $-0.25\times2=-0.5$, which exactly cancels the +0.5 from channel 2. Fixing the first channel alone removes that cancellation. The output goes from exact to 0.5 too high.

Now we can see why squared weight errors alone can be misleading. Let $s_j>0$ denote the scale factor for channel $j$. Only the first factor changes here. Quantize the scaled weight and divide back to its original units to obtain the effective weight error $e_j$.

$$
\begin{aligned}
e_j&=\frac{Q(s_jw_j)}{s_j}-w_j,\\
\hat y-y&=\sum_j e_jx_j.
\end{aligned}
$$

Moving from $s=1$ to $s=4$ changes $e$ from $(-0.25,0.5,0)$ to $(0,0.5,0)$. The sum of squared weight errors drops from 0.3125 to 0.25. Yet the two inputs respond in opposite ways. The output depends on **how much each input multiplies its error and which way each error points**.

Assume no clipping and write $\Delta'$ for the new shared step. The half-step bound gives a bound on each channel's contribution.

$$
|e_jx_j|\le
\frac{\Delta'}{2s_j}|x_j|.
$$

If the step stays fixed, scaling up channel 1 lowers its worst-case bound. Yet **s=2** showed that its actual error can change sign and reinforce the errors from other channels. Once the step increases, we also need to reconsider every other bound.

### Test two predictions with Python

Only the standard library is needed. To match the plot, we work with the magnitude, add half a step before rounding down and restore the sign. Python's built-in `round` takes exact ties to the nearest even integer, so `round(0.5)` is 0.

```python
from math import copysign, floor, isclose

def Q(v, A, bits=3):
    K = 2**(bits-1) - 1
    clipped = min(abs(v), A)
    code = floor(clipped*K/A + 0.5)
    return copysign((code*A)/K, v) if code else 0.0

signal = [.5, -1, .5, -1.5, 6, 1, -.5, 1.5, -.5]
assert Q(-.5, 3) == -1 and Q(.5, 3) == 1
assert Q(6, 1.5) == 1.5 and Q(.5, 6) == 0
for A in (1.5, 3, 6):
    errors = [(Q(v, A)-v)**2 for v in signal]
    quiet = sum(errors[:4] + errors[5:])/8
    total = sum(errors)/9
    print(A, round(quiet, 4), round(total, 4))

def run(s, first):
    weights = [.25*s, 1.5, 3]
    inputs = [first/s, 1, 1]
    A = max(abs(w) for w in weights)
    ref = .25*first + 1.5 + 3
    assert isclose(sum(w*x for w, x in zip(weights, inputs)), ref)
    y = sum(Q(w, A)*x for w, x in zip(weights, inputs))
    return y - ref

for s in (1, 2, 4, 18, 24):
    print(s, run(s, 8), run(s, 2))
assert run(1, 2) == 0 and run(4, 2) == .5
assert run(1, 8) == -1.5 and run(4, 8) == .5
assert all(run(18, x) == 0 for x in (2, 8))
assert run(24, 8) == 1.5
```

The first three lines give the limit and the mean squared errors on eight quiet samples and all nine samples. Each later row shows the scale and the signed output errors for the two inputs. Compare `1 -1.5 0.0` with `4 0.5 0.5`. Which column improves and which gets worse? The figure rounds numbers for display only.

## How can we choose a scale and test it? { #research }

Suppose the only candidates are 1 and 4. A fraction $p$ of the calibration inputs have first coordinate 8. The rest have first coordinate 2. Square each group's output error and average according to those proportions.

$$
\begin{aligned}
L(1)&=2.25p,\\
L(4)&=0.25.
\end{aligned}
$$

At $p>1/9$, choose 4. At $p<1/9$, choose 1. With equal numbers of both inputs in calibration, we would choose 4. If the first group later accounts for just 5%, choosing 1 would give a lower average loss of 0.1125. **This comparison covers only two candidates.** Include 18 and our toy layer has a zero-error solution.

### Is knowing each input's magnitude enough?

Call the error contributions from the first two channels $a=e_1x_1$ and $b=e_2x_2$. When the third channel is exact, the squared output error is

$$
(a+b)^2=a^2+b^2+2ab.
$$

Looking at each magnitude separately misses the final term. At $s=1$ with input $(2,1,1)$ we have $a=-0.5$ and $b=0.5$, giving zero output error. Change the input to $(-2,1,1)$. Every magnitude stays the same, yet $a$ becomes +0.5 and the output error rises to 1. After using input magnitudes to narrow down the scale choices, we still need to check the channels together.

### Two papers share an identity

Put each $s_j$ on the diagonal of $D$. Stack many inputs as columns of $X$ and many output weight vectors as rows of $W$. Without quantization the two channel transformations cancel.

$$
WX=(WD)(D^{-1}X).
$$

- **AWQ focuses on weight quantization.** [Lin et al., Section 3.2, Equations (2)–(5) and Table 2](https://arxiv.org/html/2306.00978v3#S3.SS2) use input activations to protect important weight channels. They estimate the mean absolute activation of each channel on calibration data and raise those means to a shared power to generate candidate scales. They search for a setting that keeps layer outputs close. Table 2 also shows how further scaling can affect other weights in the same group. Our second plot adjusts one channel by hand using this lesson's level and rounding conventions. Its numbers belong to the teaching example.
- **SmoothQuant considers both activations and weights.** [Xiao et al., Section 4, Figures 4–5 and Equations (3)–(4)](https://arxiv.org/pdf/2211.10438#page=4) observe persistent large values in some input channels. They move part of the quantization difficulty to the weights through channel scaling to allow eight-bit quantization on both sides. They write $XW$ because their input examples are rows. The scales use maximum absolute calibration activations and corresponding weight magnitudes, whereas AWQ uses average activation magnitudes.

Return to AWQ Table 2. The authors scale 1% of the channels in OPT-6.7B, chosen for their importance, by a factor of $s$. Going from $s=2$ to $s=4$ raises the mean ratio of new to old step sizes across groups from 1.038 to 1.213. Wiki-2 perplexity rises from 11.92 to 12.36. For a scaled channel, divide the ratio by $s$ to express the step in the original weight units.

<div class="ai-quiz" role="group" aria-label="Step size for important channels and whole-model perplexity">
  <strong>Compare only these two factors. Which one gives the smaller mean step ratio in the original units, and which gives the lower model perplexity?</strong>
  <button type="button" data-why="Comparing 1.038 with 1.213 directly skips the rescaling. For weights multiplied by 4, divide the step by 4 to recover the original units.">2 for both</button>
  <button type="button" data-why="Scaling by 4 gives a finer average step for the important channels, but other weights share the group step. Perplexity is 12.36, higher than 11.92.">4 for both</button>
  <button type="button" data-correct="true" data-why="1.038 ÷ 2 = 0.519 and 1.213 ÷ 4 ≈ 0.303. The important channels get a finer step, yet the whole model has lower perplexity at a scale of 2.">4 for step ratio, 2 for perplexity</button>
  <output aria-live="polite"></output>
</div>

When both sides are quantized, even an exact first weight can multiply a value that has rounded to zero. Take $s=18$ in the second plot. The input $(8,1,1)$ becomes $(4/9,1,1)$. Suppose we also record all inputs using a step of 1. Channel 1 becomes zero and we lose 2 from the output. This constructed comparison shows why changing which quantities we quantize calls for another look at the scale.

### An experiment to take further

Give the second plot another output by adding the weight row $(0.5,-1,2)$. Make both rows share the same input scaling $s$ but choose a step from each row's own maximum magnitude. Record the squared output error for each row and select a scale using their sum. Try 18 first. The second row becomes $(9,-1,2)$. Its step is 3 and the last two weights become 0 and 3. Is the perfect solution for the first row still perfect for the layer?

Separate calibration examples for selecting scales from a test set you will inspect at the end. Compare no scaling, selection by weight error and selection by output error. Keep bit width, groups and rounding rules fixed. Change the mix of the two input types in the test set. If output error falls, ask whether the final predictions improve too.

Finally, distinguish **storage and runtime**. Starting with 128 weights at 16 bits each, suppose we store four bits per weight and one shared 16-bit step. Counting just those data, we go from 2,048 bits to 528 bits, about 26% of the original size. The animations simulate rounding with ordinary numbers. They do no actual bit packing. Measure speed on the intended device, including the costs of packing, decoding and computation.

### Leave the bit width alone and set small weights to 0 { #pruning }

Quantization coarsens every weight, while **pruning** removes some weights outright. Suppose a layer outputs $y=\sum_iw_ix_i$ with independent inputs of variance 1. After removing a set of weights, the expected output error is the $\sum w_i^2$ of the removed weights, so the smallest magnitudes are the cheapest to remove. The figure has 32 weights of varying size, and dashed outlines mark removed ones. Drag the number removed, then compare the two rules.

<div data-ai-demo="b30d" data-autoplay="true"></div>

Removing half by magnitude leaves an output error of only 3.9%. Removing half at random gives 38.8%. This conclusion, though, assumes all inputs share the same scale. As earlier on this page, looking at weights alone can mislead: when input scales differ, rank by $w_i^2\,\mathbb E[x_i^2]$, which is why many pruning methods for large models look at weights and activations together.

Where the zeros fall matters too. Zeros scattered anywhere are **unstructured sparsity**. They save storage, but ordinary matrix multiplication still computes them, and only special sparse kernels run faster. Removing whole rows, channels or attention heads is **structured pruning**: the matrices simply shrink and run faster on any hardware. Some GPUs support 2:4 sparsity, keeping exactly 2 of every 4 weights, as a compromise. Pruning is usually followed by a short round of retraining so the remaining weights can make up for the removed ones.

<div class="ai-quiz" role="group" aria-label="Pruning error">
  <strong>Four weights are 4, 2, 1 and 1, with independent unit-variance inputs. Removing the two smallest leaves what share of the original output energy as error?</strong>
  <button type="button" data-why="Two weights are removed, but the error is measured in w², not in counts.">50%</button>
  <button type="button" data-correct="true" data-why="The removed w² sum to 1 + 1 = 2 out of 16 + 4 + 1 + 1 = 22, and 2/22 ≈ 9%.">About 9%</button>
  <button type="button" data-why="2/8 sums absolute values. The error uses squares.">25%</button>
  <output aria-live="polite"></output>
</div>

### When the weights themselves are noisy, which valley? { #noise }

Rounding error from quantization behaves roughly like noise: with step $\Delta$, the error is uniform within $\pm\Delta/2$ and has variance $\Delta^2/12$. On some newer hardware the noise is more direct. **Analog in-memory computing** stores weights as device conductances and lets currents perform the multiply-adds inside the memory array, avoiding data movement between memory and compute units. The price is that every read of a conductance fluctuates randomly and drifts over time, so at deployment each weight effectively becomes $w+\varepsilon$.

The loss in the figure has two valleys: a deep, sharp one on the left and a shallow, wide one on the right. The dashed line is the noise-free loss. The teal line is the average loss when weights carry noise $\varepsilon\sim\mathcal N(0,\sigma^2)$, and the orange band spans $\pm\sigma$. Drag the noise level, then switch the kind of training.

<div data-ai-demo="b30e" data-autoplay="true"></div>

Standard training sees only the dashed line and always stops in the sharp valley. At $\sigma=0.3$ its clean loss is 0, but its average loss after deployment is 0.55. **Noise-aware training** adds the same noise to the weights during the forward pass, which amounts to minimizing the teal line directly, so it picks the wide valley: clean loss 0.25, average loss only 0.33. Below about 0.14 the blurred sharp valley is still deeper and both kinds of training agree.

A wide valley is insensitive to perturbations, so noise-aware training, quantization-aware training and flat-minimum methods such as SAM share a goal: they all minimize the loss after the weights are perturbed. Real deployments on analog hardware also recalibrate periodically and keep the most noise-sensitive layers, usually the first and last, in digital circuits.

<div class="ai-quiz" role="group" aria-label="Quantization noise">
  <strong>Over the same value range, moving from 8-bit to 4-bit quantization multiplies the standard deviation of the equivalent rounding noise by about how much?</strong>
  <button type="button" data-why="Halving the bits does not merely double the step. The step is inversely proportional to the 2^b levels.">2 times</button>
  <button type="button" data-correct="true" data-why="The levels drop from 256 to 16, so the step Δ grows 16 times. The standard deviation Δ/√12 grows 16 times too.">16 times</button>
  <button type="button" data-why="256 is the ratio of variances. The standard deviation is its square root.">256 times</button>
  <output aria-live="polite"></output>
</div>
