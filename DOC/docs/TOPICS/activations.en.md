---
hide:
  - toc
---

# Response curves and output distributions of eight activations

Compare both pointwise responses and batch distributions on 256 fixed inputs. Inspect the negative side, the origin and the positive tail. ReLU and squared ReLU both send half the samples to zero. Why do their output variances still differ?

## Follow one point, then the whole batch { #intuition }

Press **−2**. Start at the gray bars along the bottom, follow the dotted line up to the orange dot, then go right to read the output. Bottom bars count inputs in each interval. Bars on the right count outputs. The dashed orange line is the tangent. Its slope tells you which way the output moves when the input increases a little.

<div data-gallery="flow"></div>

In **Scan x**, you move a probe while the sample stays fixed. Switch to **Add samples** and press play. The orange dot follows the latest arrival. Press **2** to see the first pair, about $+1.424$ and $-1.424$. Then press **256**. How many dots landed at exactly the same height?

Three details make the plots easier to read.

- **Check what each bar counts.** Each histogram scales to its own tallest bar in the full batch. Compare counts using the numbers, since bar lengths across charts can differ in scale. A single output bin can contain both zeros and tiny values. “Zeros” counts only exact zeros.
- **Check the vertical scale.** ReLU² needs room for outputs above 9. Sigmoid outputs lie between 0 and 1. Use the slope readouts when comparing across charts.
- **The last panel has a second input.** Hold the other branch $b$ at 1 and SwiGLU matches SiLU. Select −1 and the curve flips. Select 0 to send the whole batch to zero.

### Two pauses, two kinds of zero

**Stop at 0.** ReLU and ReLU² both have height 0. Move right to 0.05 and the first rises to 0.05, the second to just 0.0025. Move left from zero and both stay flat. The left and right slopes of ReLU are 0 and 1. Its derivative does not exist there, shown as DNE. The right difference quotient for ReLU² is $h^2/h=h$. Both limits are zero, so **ReLU² is differentiable at zero with derivative zero**.

**Stop at −2.** ReLU is flat. Leaky ReLU has output −0.2 and slope +0.1. SiLU has output about −0.238 and slope about −0.091. Nudge the probe to the right. Its output gets more negative. Return to [activations](../DEEP_LEARNING/index.md) to change the upstream gradient and see what gets passed back.

<div class="ai-quiz" role="group" aria-label="Check the plots">
  <strong>None of the 256 inputs is zero. ReLU and ReLU² both produce 128 zeros. What else must match?</strong>
  <button type="button" data-why="Squaring shrinks positive values below 1 and grows values above 1. Here the means are about 0.396 and 0.500.">Mean output</button>
  <button type="button" data-correct="true" data-why="Both give a positive output exactly when the input is positive. Squaring preserves those locations.">Locations of positive outputs</button>
  <button type="button" data-why="At x=2, ReLU has slope 1 and ReLU² has slope 4.">Slope at each input</button>
  <output aria-live="polite"></output>
</div>

## From a gate's shape to distributions and gradients { #derive }

### Which inputs land together?

Give each input one vote. Move that vote to the output location and total the votes in each interval to get the histogram on the right. ReLU sends all nonpositive inputs to exactly 0. Sigmoid maps distinct real inputs to distinct mathematical outputs, yet many large positive inputs crowd into a small interval near 1. **A tall bar alone cannot establish that many outputs are identical.**

We take 128 normal draws, pair them with their negatives and divide by the population standard deviation. Pairing gives a mean of zero. After rescaling, the mean square is 1. Exactly one number in each pair is positive, so

$$
\begin{aligned}
&\frac{1}{256}\sum_i\max(0,x_i)^2\\
&=\frac{1}{512}\sum_i x_i^2=\frac12.
\end{aligned}
$$

That explains the **0.500** on the ReLU² panel. Double all the inputs and the number of zeros stays fixed. The mean of ReLU doubles, while the mean of ReLU² becomes 2. An unpaired batch of 256 random values would rarely give exactly 0.500.

### Why do the two smooth gates differ?

Write $s=\sigma(x)$ for Sigmoid. $\Phi(x)$ is the probability that a standard normal draw is at most $x$, and $\phi(x)$ is its density. Multiplying the input by an input-dependent weight yields two terms in the product rule.

| Function | Output | Input derivative |
| --- | --- | --- |
| Sigmoid | $s$ | $s(1-s)$ |
| Tanh | $t=\tanh(x)$ | $1-t^2$ |
| ReLU | $\max(0,x)$ | 0 on the left, 1 on the right |
| Leaky ReLU | $\max(0.1x,x)$ | 0.1 on the left, 1 on the right |
| [GELU](https://arxiv.org/pdf/1606.08415#page=2) | $x\Phi(x)$ | $\Phi(x)+x\phi(x)$ |
| [SiLU](https://arxiv.org/pdf/1702.03118#page=4) | $xs$ | $s+xs(1-s)$ |
| [ReLU²](https://arxiv.org/pdf/2109.08668#page=5) | $\max(0,x)^2$ | $2\max(0,x)$ |
| [One channel of SwiGLU](https://arxiv.org/pdf/2002.05202#page=2) | $b\,xs$ | $b[s+xs(1-s)]$ at fixed $b$ |

At 0, GELU and SiLU both output 0 with slope 0.5. At −2, $\Phi(-2)\approx0.0228$ while $\sigma(-2)\approx0.1192$. Multiply by −2 to get about −0.046 for GELU and −0.238 for SiLU. The chart evaluates the normal cumulative distribution function numerically for GELU.

### Can a closed gate still learn?

SwiGLU projects the same input vector twice. For one channel call the two results $a,b$. The variable $x$ in the chart plays the role of $a$. With $y=\mathrm{SiLU}(a)b$ we get

$$
\begin{aligned}
\frac{\partial y}{\partial a}&=b\,\mathrm{SiLU}'(a),\\[4pt]
\frac{\partial y}{\partial b}&=\mathrm{SiLU}(a).
\end{aligned}
$$

Set $b=0$ and $a=2$. Both the output and its partial derivative with respect to $a$ vanish. The partial derivative with respect to $b$ is still about **1.762**. A nonzero upstream gradient can reach the second branch. If both paths depend on a single variable, for example $a=b=x$, add their contributions to get $x\,\mathrm{SiLU}'(x)+\mathrm{SiLU}(x)$.

## Which kind of sparsity does the paper measure? { #research }

Reproduce the same batch with the code below. Count small outputs using $|y|<0.05$ and small slopes using $|f'(x)|<0.05$. The threshold is illustrative. Set $b=1$.

| Function | Exact zeros | Small outputs including zeros | Small slopes |
| --- | ---: | ---: | ---: |
| ReLU | 128 | 133 | 128 |
| ReLU² | 128 | 153 | 132 |
| Leaky ReLU | 0 | 59 | 0 |
| GELU | 0 | 31 | 18 |
| SiLU | 0 | 23 | 16 |

Why does ReLU² have 20 more small outputs than ReLU? On the positive side, ReLU² needs only $x<\sqrt{0.05}\approx0.224$, while ReLU requires $x<0.05$. Even the choice of output threshold can change our view of sparsity.

### Can we safely discard a value of 0.01?

The three hidden values are $1,1,0.01$. The next layer multiplies them by $1,c,w$ and adds them. The orange bar marks the last contribution, which we are about to remove. Bars extend left or right from zero at the center. Pick $w=1$ and switch the second contribution from $+1$ to $-0.99$.

<div data-gallery="trim"></div>

We remove 0.01 in both cases. When the first two terms sum to 2, the full output is 2.01 and the relative error is about 0.50%. When they almost cancel, the full output is only 0.02 and the relative error rises to **50%**. Leave the second term at −0.99 and set $w=-1$. The full output is exactly zero, so report absolute error instead.

[Zhang et al., equation (3) and figure 3](https://arxiv.org/pdf/2402.03804#page=4) threshold each neuron's contribution to a feed-forward layer and compare the norm of the sum of discarded contributions with the norm of the layer output. Here we always drop the third term to isolate the numerator and denominator. In most of their controlled comparisons, ReLU² allowed higher sparsity at the same cumulative truncation error. The 128 exact zeros in our example cannot establish that result or predict hardware speedups.

<div class="ai-quiz" role="group" aria-label="Pruning a small activation">
  <strong>Keep hidden values 1, 1 and 0.01. Set the second coefficient to −0.98 and the last to −1. What relative output error does deleting the final term cause?</strong>
  <button type="button" data-why="The absolute change is 0.01. Divide it by the magnitude of the full output to get the relative error.">1%</button>
  <button type="button" data-correct="true" data-why="The full result is 1 − 0.98 − 0.01 = 0.01. Removing the last term gives 0.02. The change equals the original output.">100%</button>
  <button type="button" data-why="Dividing by the pruned result 0.02 gives one half. The reference is the full result 0.01.">50%</button>
  <output aria-live="polite"></output>
</div>

### How do we compare two models fairly?

A standard feed-forward layer has two weight matrices. Ignoring biases, input and output width $d$ and hidden width $h$ give $2dh$ parameters. Gating introduces another projection, for $3dh'$ parameters. Set $h'=2h/3$ to match the counts.

[Shazeer's table 1](https://arxiv.org/pdf/2002.05202#page=2) reduces hidden width from 3072 to 2048. After 524,288 training steps on a C4 span-filling task, held-out log-perplexities were 1.677 for ReLU and 1.636 for SwiGLU. Lower is better. The shorter runs have parenthesized estimates of variation. The long-run column lacks this information. This comparison concerns quality under a specific training recipe. To study speed, measure latency on the same device with the same batch size.

In the same 524,288-step column of Table 1, the ordinary feed-forward layer with Swish scores 1.683. [Equation 3](https://arxiv.org/pdf/2002.05202#page=1) sets the Swish coefficient to 1, giving the SiLU used here.

<div class="ai-quiz" role="group" aria-label="Separate changing the activation from adding a gate">
  <strong>Keep the feed-forward layer at two weight matrices and a hidden width of 3072. Replace ReLU with SiLU. How much does held-out log-perplexity change? Subtract the old value from the new one.</strong>
  <button type="button" data-correct="true" data-why="1.683 − 1.677 = +0.006. The reported value is slightly higher. The SwiGLU row adds a second input projection and narrows the hidden layer.">+0.006</button>
  <button type="button" data-why="1.636 − 1.677 compares SwiGLU with ReLU. SwiGLU also multiplies by a second projection. The 0.041 gap cannot isolate the effect of SiLU.">−0.041</button>
  <button type="button" data-why="1.636 − 1.683 compares SwiGLU with Swish. The starting value here is 1.677 in the ReLU row.">−0.047</button>
  <output aria-live="polite"></output>
</div>

### Reproduce the numbers and change one assumption

Python's complementary error function evaluates the normal CDF below. Central differences independently check the small-slope count. Each row gives name, mean, population standard deviation, exact zeros, small outputs and small slopes. The seed and order match the animation.

```python
from math import cos, erfc, exp, log, pi, sqrt, tanh
from statistics import fmean, pstdev

seed = 173
def uniform():
    global seed
    seed = (1664525 * seed + 1013904223) % (2**32)
    return (seed + 0.5) / 2**32

samples = []
for _ in range(128):
    v = sqrt(-2 * log(uniform())) * cos(2 * pi * uniform())
    samples.extend([v, -v])

scale = pstdev(samples)
xs = [v / scale for v in samples]
def sigmoid(x):
    return 1 / (1 + exp(-x))

def silu(x):
    return x * sigmoid(x)

b = 1
functions = {
    "Sigmoid": sigmoid,
    "Tanh": tanh,
    "ReLU": lambda x: max(0, x),
    "Leaky": lambda x: max(0.1*x, x),
    "GELU": lambda x: x * erfc(-x / sqrt(2)) / 2,
    "SiLU": silu,
    "ReLU²": lambda x: max(0, x)**2,
    "SwiGLU": lambda x: silu(x)*b,
}
h = 1e-5
for name, f in functions.items():
    ys = [f(x) for x in xs]
    slopes = [(f(x+h)-f(x-h))/(2*h) for x in xs]
    print(name, round(fmean(ys), 4), round(pstdev(ys), 4),
          ys.count(0), sum(abs(y) < .05 for y in ys),
          sum(abs(d) < .05 for d in slopes))

assert min(abs(x) for x in xs) > h
assert abs(fmean(max(0, x)**2 for x in xs) - .5) < 1e-12
```

Change `b` to −1. The SwiGLU mean flips from about +0.2055 to −0.2055. The standard deviation and all three counts stay unchanged. Set it to 0 and all three counts become 256. Check your predictions in the charts.

<div class="dl-next" markdown>

The curve supplies a local slope. How does a loss reach an earlier weight through those slopes?

[Features and gradients](../ROUTES/dl.md#features) [Backpropagation :material-arrow-right:](../DEEP_LEARNING/backprop.md)

</div>
