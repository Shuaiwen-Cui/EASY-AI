# Weight initialization

Before the first update, a network already transforms inputs into representations and sends an output signal back through the layers. **Initialization sets the scale of both journeys.**

## Six starting points, one batch { #intuition }

Start with **Xavier and He** under ReLU. Compare the teal readings at layer 20, then the purple readings at layer 0. The two weight matrices differ by a factor of $\sqrt{2}$ per layer. How can both endpoints differ by a factor of 1024?

<div data-ai-demo="initatlas" data-autoplay="true"></div>

**Reading the plots.** Follow activations in teal from left to right and gradients in purple from right to left. The vertical axis is the base-10 logarithm of root mean square (RMS). A height of 0 means RMS 1. A separate row of dots below the scale marks exact zeros. Orange marks the current layer. For Linear and ReLU the last three panels share a magnified scale (−4 to 4). Compare the actual RMS values beside the arrows across groups.

The histogram divides activations by their own RMS before binning. Values outside $\pm3$ join the edge bins. All-zero inputs occupy the center. Heights scale relative to the most populated bin in each panel. The numbers below give raw activation mean, standard deviation and fraction of zeros. **Compare magnitude on the left and shape on the right.** Recall $\mathrm{RMS}^2=\mathrm{SD}^2+\mu^2$.

### Experimental controls

Pass 32 standard Gaussian input vectors of dimension 64 through 20 equally wide dense layers without biases, skips or normalization. A fixed standard Gaussian probe $u$ defines the scalar objective $\langle u,h_{20}\rangle$. Its output gradient is $u$, keeping the starting point of backpropagation fixed across activations.

| Initialization | Weights per layer | What to inspect |
| --- | --- | --- |
| Zero | $W=0$ | Does the output depend on the input? |
| Small random | $0.01G$ | Contraction with depth |
| Large random | $G$ | Amplification or saturation |
| Xavier | $G/\sqrt{64}$ | Balance in a linear layer |
| He | $\sqrt{2/64}\,G$ | Compensation for ReLU gating |
| Orthogonal | $Q^\top Q=I$ | Length before and after activation |

Each layer gets its own standard Gaussian matrix $G$. Four random settings scale the same $G$ at that layer. Orthonormalizing its rows gives the orthogonal case. This is one finite-width realization with a fixed seed. Here $v$ denotes weight variance and $\sigma$ denotes weight standard deviation.

- **Linear → ReLU.** Orthogonal weights preserve length at every linear step. ReLU discards negative components and the teal curve descends.
- **Sigmoid.** Zero weights output a constant 0.5 from layer one. Standard deviation and input gradients vanish. A nonzero RMS can come entirely from the mean.
- **Tanh and GELU.** Large weights push many Tanh derivatives near zero. GELU has slope about 0.5 near zero and approaches a linear function at large positive inputs. Its effective gain depends on scale. The plot uses the tanh approximation of GELU with its matching derivative.

[Training XOR](../BASICS/xor.md) shows another constraint. Units with identical incoming weights, biases and corresponding outgoing weights keep receiving identical gradients under deterministic, symmetric updates. All-zero initialization is an extreme case. With randomized weight directions, biases can usually start at zero.

<div class="ai-quiz" role="group" aria-label="Activation statistics">
  <strong>Zero weights with Sigmoid give RMS 0.5. Can the representation distinguish two inputs?</strong>
  <button data-why="A constant vector can have nonzero RMS because the mean contributes.">Yes, the signal survived</button>
  <button data-correct="true" data-why="All inputs map to the same vector. Every pair of samples has distance zero.">No, the representation is independent of the input</button>
  <output aria-live="polite"></output>
</div>

## Deriving a scale from second moments { #derive }

Write one layer as $z=Wh,\ h'=\phi(z)$. Matrix $W$ has $m$ rows and $n$ columns. Each neuron receives $n$ inputs and each input connects to $m$ outputs. These counts are **fan-in** and **fan-out**. Let $q=\mathbb E\|h\|^2/n$ be the average input second moment.

Assume independent weights with zero mean and variance $v$, independent of the input. Fix $h$ and expand the square. Cross terms from different columns vanish by independence and zero mean.

$$
\begin{aligned}
z_i&=\sum_j W_{ij}h_j,\\
\mathbb E_W[z_i^2\mid h]&=v\sum_j h_j^2,\\
\mathbb E[z_i^2]&=nvq.
\end{aligned}
$$

This allows a nonzero mean in the previous activation. In particular, ReLU generally produces a positive mean, which explains why the second moment matters here.

### Why does Xavier use both widths?

For a linear layer the forward second moment per coordinate gains a factor $nv$. Backpropagation through $W^\top$ sums $m$ terms per input gradient. Under the approximation that upstream gradients are independent of the weights, the backward gain is $mv$. Training can create correlations.

<div data-ai-demo="fangain" data-autoplay="true"></div>

The top teal bars show forward gain and the lower purple bars show backward gain. Orange marks 1 on a multiplicative axis. In a $64\to256$ linear layer forward preservation calls for $v=1/64$ and backward preservation for $v=1/256$. No single variance satisfies both.

**LeCun** chooses $v=1/n$ to preserve the forward scale. **Xavier (Glorot)** sets the arithmetic mean of the two linear gains to 1.

$$
\begin{aligned}
\frac{nv+mv}{2}&=1,\\
v&=\frac{2}{n+m}.
\end{aligned}
$$

The gains are 0.4 and 1.6 here. At equal widths Xavier and LeCun target the same variance. A uniform distribution $U[-a,a]$ has variance $a^2/3$, so choose $a=\sqrt{3v}$. For normal sampling the standard deviation is $\sqrt v$.

### Where does the factor of 2 in He initialization come from?

For $z$ symmetric about zero, positive and negative sides contribute equally to the second moment. ReLU keeps the positive side. The forward equality holds even with probability mass at zero.

$$
\begin{aligned}
\mathbb E[\mathrm{ReLU}(z)^2]
&=\tfrac12\mathbb E[z^2],\\
q'&=\tfrac12 nvq.
\end{aligned}
$$

Setting $q'=q$ gives **He (Kaiming)** fan-in variance $v=2/n$. If half the gates open and gating is approximately independent of upstream gradients and squared weights, backward gain is $mv/2$. This gives fan-out variance $v=2/m$. Switch to ReLU to compare. For Leaky ReLU with negative slope $a$, the forward fraction becomes $(1+a^2)/2$.

**Back to the factor of 1024.** He and Xavier share weight directions in the first plot, with equal widths and zero bias. Because $\mathrm{ReLU}(cx)=c\,\mathrm{ReLU}(x)$ for $c>0$, rescaling each layer preserves every gate. Both final activations and input gradients acquire 20 factors of $\sqrt 2$, giving exactly $2^{10}$. This is a relative comparison. The final He RMS is about 1.59 here. Preserving an expected second moment does not guarantee an RMS of 1 in a particular realization.

<div class="ai-quiz" role="group" aria-label="Unequal layer widths">
  <strong>For 64 inputs and 256 outputs with ReLU and He fan-in, what is the approximate backward second-moment gain?</strong>
  <button data-why="Fan-in preserves the forward moment. More terms contribute on the backward pass.">1</button>
  <button data-correct="true" data-why="Multiply 256 terms by variance 2/64 and the gate fraction 1/2 to get 4.">4</button>
  <button data-why="8 is the linear gain before ReLU gating.">8</button>
  <output aria-live="polite"></output>
</div>

## Which directions can vanish at a stable average scale? { #research }

Let $J$ be the local input-output Jacobian. Rotate a unit direction $u$ and track $\|Ju\|$. The plot uses singular-vector coordinates. Teal marks the input, orange marks its output and purple traces the image of the unit circle.

<div data-ai-demo="initaxes" data-autoplay="true"></div>

All three maps have mean squared gain 1. An orthogonal map has two unit singular values. The anisotropic map has singular values 1.4 and 0.2, giving a sevenfold difference between principal directions. Select the ReLU gate with local matrix $\sqrt2\,\mathrm{diag}(1,0)$. The vertical perturbation vanishes. Rescaling orthogonal weights cannot recover a direction removed by a gate.

For an isotropic random unit vector in $d$ dimensions, $\mathbb E[uu^\top]=I/d$, so

$$
\mathbb E\|Ju\|^2
=\frac{1}{d}\sum_i \sigma_i^2.
$$

This constrains only the average. [Singular value decomposition](../BASICS/svd.md) identifies directions that expand or contract. **Dynamical isometry** asks whether the singular values of the full input-output Jacobian concentrate near 1.

### Starting a residual network or Transformer

For a residual branch $y=x+\alpha F(x;\theta)$ the Jacobian is $J=I+\alpha J_F$. Even well-scaled layers can accumulate variance through addition. If the $L$ branch increments are mutually uncorrelated, uncorrelated with the input and of equal variance, the extra variance scales as $L\alpha^2$. This motivates testing a scale of $1/\sqrt L$ under those assumptions. Correlations across attention and feedforward branches and the placement of normalization can change the estimate.

[ReZero](https://arxiv.org/abs/2003.04887) uses a trainable gate initialized at zero in residual networks and Transformers. The main path starts as the identity. Branch parameters initially receive zero gradient, but the gate gradient is $\langle g,F(x;\theta)\rangle$ for upstream gradient $g$. Random branch weights give the gate a chance to move first. Trace both paths in [Transformer backpropagation](transformer.md#figure-adjointblock).

<div class="ai-quiz" role="group" aria-label="Average gain and singular values">
  <strong>If the mean squared singular value is 1, can the smallest singular value be zero?</strong>
  <button data-correct="true" data-why="Squared singular values 2 and 0 average to 1 even though the matrix has lost rank.">Yes, a direction can be lost entirely</button>
  <button data-why="Spectra with the same mean can have different spreads.">No, every direction preserves length</button>
  <output aria-live="polite"></output>
</div>

### Reproduce the ratios in two dimensions

Replace random weights with a fixed rotation and keep zero biases and ReLU. This short program isolates the layerwise scaling ratio, then compares mean squares and minima for the three singular-value pairs.

```python
from math import sqrt

# Equal-width layers, one orthogonal rotation per layer.
def propagate(gain):
    x, y = 1.0, 2.0
    for _ in range(20):
        u = 0.8 * x - 0.6 * y
        v = 0.6 * x + 0.8 * y
        x = max(0.0, gain * u)
        y = max(0.0, gain * v)
    return x, y

a = propagate(1.0)
b = propagate(sqrt(2))
print(round(b[1] / a[1], 5))
assert a[0] == b[0] == 0
assert abs(b[1] / a[1] - 1024) < 1e-8
for x, y in [(1, 1), (1.4, 0.2), (sqrt(2), 0)]:
    print(round((x*x + y*y) / 2, 5), y)
```

Read [Glorot and Bengio on initialization](https://proceedings.mlr.press/v9/glorot10a.html), [He et al. on rectifiers](https://arxiv.org/abs/1502.01852) and [Pennington et al. on Jacobian spectra](https://arxiv.org/abs/1711.04735). Check the sampling distributions and scales in the [initializer reference](https://keras.io/api/layers/initializers/).

<div class="dl-next" markdown>

Initialization shapes the first gradients. From the same starting point, how do optimizers change the subsequent path?

[Training and diagnosis](../ROUTES/dl.md#training) [Optimizers :material-arrow-right:](../BASICS/23.md)

</div>
