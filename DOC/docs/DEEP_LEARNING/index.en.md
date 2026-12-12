# How do activations change gradients?

Does zero output imply zero gradient? Stop at **0** and compare Tanh, ReLU and SiLU. The height of the purple point gives the output. The slope of the orange tangent tells you how sensitive that output is to the input.

<div data-ai-demo="activation" data-autoplay="true"></div>

## 1. Separate height from slope

Choose **0**. All three functions output zero. A small increase in the input produces almost the same increase in Tanh, but only half as much in SiLU. ReLU behaves differently on either side of the point.

| Function | Output $f(x)$ | Local derivative $f'(x)$ | Slope at 0 |
| --- | --- | --- | --- |
| Sigmoid | $s=1/(1+e^{-x})$ | $s(1-s)$ | $1/4$ |
| Tanh | $t=\tanh x$ | $1-t^2$ | $1$ |
| ReLU | $\max(0,x)$ | 0 to the left, 1 to the right | Undefined |
| SiLU | $x\,s$ | $s+x\,s(1-s)$ | $1/2$ |

Move from 0 to 0.01. Multiply the slope by 0.01 to estimate the **change** in output. Sigmoid has slope 0.25 at zero, so its output should rise from 0.5 to about 0.5025. Tanh should change by about 0.01. Move to 4 and examine the nearly flat parts of the curves. The same small input change has much less effect there.

Why add a nonlinearity? Expand two affine layers and look for the coefficient of $x$ and the constant term.

$$
\begin{aligned}
y&=W_2(W_1x+b_1)+b_2\\
 &=(W_2W_1)x+W_2b_1+b_2.
\end{aligned}
$$

The two layers still collapse into one. Inserting ReLU between them allows different inputs to activate different units, so the slope can change across input regions.

## 2. How can the gradient change sign?

Let $a=f(x)$ and let $L$ be the loss. The upstream gradient $g=\partial L/\partial a$ tells us how sensitive the loss is to the output. A change to the input first changes the output, which changes the loss. Multiply the two rates of change.

$$
\begin{aligned}
\Delta a &\approx f'(x)\Delta x,\\
\Delta L &\approx g\,\Delta a,\\
\frac{\partial L}{\partial x}&=g\, f'(x).
\end{aligned}
$$

Choose **−2** and set the upstream gradient to **−2**. Now $s\approx0.1192$. The product rule for SiLU gives one term from changing $x$ and another from changing $s$.

$$
\begin{aligned}
f'(-2)&=s-2s(1-s)\\
      &=s(2s-1)\\
      &\approx 0.1192(-0.7616)\\
      &\approx -0.0908.
\end{aligned}
$$

Increasing the input slightly reduces the SiLU output here. With a negative upstream gradient, that reduction raises the loss. The input gradient is positive, about **+0.1816**. ReLU is flat at the same input, so this path passes back zero.

At −2, switch $g$ to zero. Points and tangents stay put while all four input gradients become zero. Each slope depends on the activation and input. The later calculation determines how sensitive the loss is to that output.

Set $g$ back to −2 and move to $x=-1.28$. Use the arrow keys for fine adjustments. The SiLU tangent looks almost horizontal, yet its slope is about −0.000334 and the input gradient is about +0.000668. Move one step right to −1.27. The slope turns positive and the input gradient turns negative. Rounding the first slope to three decimal places would disguise it as zero.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Try a new point. What does SiLU pass back at x = 0 with g = −2?</strong>
  <button type="button" data-why="That is the output. Multiply by the local slope instead.">0</button>
  <button type="button" data-why="The slope is 1/2, so the product is −1." data-correct="true">−1</button>
  <button type="button" data-why="At zero the slope is positive, preserving the negative sign of g.">+1</button>
  <output aria-live="polite"></output>
</div>

At zero, $s=1/2$. The second product-rule term vanishes because it contains $x$, leaving the first term at $1/2$. The input gradient is $(-2)\times(1/2)=-1$. Reading the point's height alone would miss it.

## 3. What happens to a batch?

All four functions see **the same 256 inputs**. Predict what happens to the number of exact zeros in ReLU as the mean moves from 0 to −2.

<div data-ai-demo="distribution" data-autoplay="true"></div>

Follow the orange group. In the input bar it marks nonpositive inputs. ReLU maps that entire group to zero, so the orange part of its histogram counts the same samples. At mean 0 the bin $[0,0.125)$ contains 141 outputs. The 128 exact zeros are orange and the remaining 13 small positive outputs are purple.

The horizontal axis shows output values. Each vertical scale runs from zero to the peak count labeled on that row. Read the counts when comparing rows. **Zeros** counts exact zeros. **Flat** counts points with $|f'(x)|<0.05$, a cutoff chosen for this experiment.

We pair 128 fixed normal draws with their negatives, rescale to a population standard deviation of one and then shift the mean. At mean 0, ReLU gives exactly 128 zeros. At −2, that count grows to 248. Sigmoid still gives no exact zeros, yet 52 points have a small slope.

!!! question "Does one zero ReLU output imply a dead neuron?"
    A negative input gives zero even if other examples activate the unit. Track the same neuron across batches and training steps, checking both activations and parameter gradients. These histograms cover only one batch.

<div class="ai-quiz" role="group" aria-label="Read a histogram bin">
  <strong>At mean zero the ReLU bin containing zero holds 141 outputs. Narrow that bin while keeping zero inside it. Which count must stay the same?</strong>
  <button type="button" data-why="It includes 13 small positive outputs. Narrowing the bin can move some of them into a neighboring bar.">The bar still holds 141</button>
  <button type="button" data-correct="true" data-why="Bins only group the values. The inputs and the function are unchanged, so the 128 values clipped to zero remain.">Exactly 128 outputs still equal zero</button>
  <button type="button" data-why="Move the upper edge below the smallest positive output. Only exact zeros will remain in that bin.">All 13 positive outputs stay in the first bin</button>
  <output aria-live="polite"></output>
</div>

**Compare side by side**　[Send the same 256 inputs through eight activations](../TOPICS/activations.md) and check what ReLU², GELU and SwiGLU do to the outputs.

## 4. Check the arithmetic independently

Move the input by $h$ on either side and divide the output difference by $2h$. This central difference should approximate the tangent slope at this smooth point.

```python
import numpy as np

def silu(x):
    return x / (1 + np.exp(-x))

x, h, g = -2.0, 1e-5, -2.0
p = 1 / (1 + np.exp(-x))
slope = p * (1 + x * (1 - p))
numeric = (silu(x + h) - silu(x - h)) / (2 * h)
assert np.isclose(numeric, slope)
print(round(slope, 4), round(g * slope, 4))
```

Expect `-0.0908 0.1816`. Try smaller values of `h` and watch for cancellation. Check the same result with automatic differentiation in PyTorch.

```python
import torch

x = torch.tensor(-2.0, requires_grad=True)
y = torch.nn.functional.silu(x)
y.backward(torch.tensor(-2.0))
print(round(x.grad.item(), 4))
```

!!! warning "Central differences give 0.5 at the ReLU corner. Is that the derivative?"
    The symmetric difference averages the left and right behavior. The two one-sided limits are 0 and 1, so there is no unique derivative.

## Do two sigmoid layers always shrink a gradient to at most 1/16?

Each sigmoid slope is bounded by $1/4$ because $s(1-s)=1/4-(s-1/2)^2$. For two sigmoids connected directly, their product really is bounded by $1/16$.

Include a trainable weight in between. With $a=\sigma(x)$ and $y=\sigma(wa+b)$,

$$
\begin{aligned}
\frac{dy}{dx}&=y(1-y)\,w\,a(1-a),\\
\left|\frac{dy}{dx}\right|&\le\frac{|w|}{16}.
\end{aligned}
$$

Take $x=0,w=16,b=-8$. The first output is 0.5. The second input is $16\times0.5-8=0$. Both slopes are at their maximum and the derivative of the full path equals 1.

[Next lesson · How does a weight get its gradient? →](backprop.md)

For more detail see [Dive into Deep Learning on activations](https://d2l.ai/chapter_multilayer-perceptrons/mlp.html) and the [SiLU paper](https://arxiv.org/abs/1702.03118).
