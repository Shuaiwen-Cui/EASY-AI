# Floating-point range and mixed-precision training

When training large models, switching from 32-bit floats (FP32) to 16 bits halves memory and bandwidth and makes matrix multiplication much faster. But 16 bits can only represent a finite set of numbers in a limited range. Gradients that are too small become 0, activations that are too large become ∞, and updates that are too fine get rounded away.

First we see how large and how fine a number each of three formats can hold, then derive where the range comes from and why loss scaling rescues small gradients, and finally look at how a complete mixed-precision training recipe fits together.

## Range or precision: 16 bits must choose { #intuition }

The three bands show the representable range of each format on a log scale. The dark part is the normal range, the light part the subnormal range, and bands with an arrow continue to about $10^{38}$. The orange line is the number to store, and the bottom row shows the bits the chosen format actually keeps. Drag the value, then switch formats.

<div data-ai-demo="b24d" data-autoplay="true"></div>

FP16 and BF16 both use 16 bits but split them differently. FP16 has 5 exponent bits and 10 mantissa bits. It stores $\sqrt{10}\approx3.162$ with a relative error of only $5\times10^{-5}$, but anything above 65504 overflows to ∞ and anything below about $3\times10^{-8}$ becomes 0. BF16 has 8 exponent bits and 7 mantissa bits. Its range is as wide as FP32, but the same number has a relative error of $1.9\times10^{-3}$.

<div class="ai-quiz" role="group" aria-label="BF16 versus FP16">
  <strong>BF16 and FP16 both use 16 bits. Which part gets more bits in BF16?</strong>
  <button type="button" data-correct="true" data-why="BF16 has 8 exponent bits, the same as FP32, so its range is just as wide. The price is a 7-bit mantissa.">The exponent: wider range, less precision</button>
  <button type="button" data-why="FP16 has the larger mantissa (10 bits versus 7). FP16 is more precise but has a far narrower range.">The mantissa: more precision</button>
  <button type="button" data-why="Both have a single sign bit. They differ in how the remaining 15 bits are split between exponent and mantissa.">The sign bit</button>
  <output aria-live="polite"></output>
</div>

## Where does the range come from, and what does loss scaling move? { #derive }

A normal floating-point number consists of a sign bit $s$, an exponent field $E$ and a mantissa field $M$. With $e$ exponent bits, $m$ mantissa bits and bias $b=2^{e-1}-1$,

$$
x=(-1)^s\cdot2^{E-b}\cdot\Bigl(1+\frac{M}{2^m}\Bigr).
$$

FP16 has $e=5$, $m=10$ and $b=15$. An exponent field of all ones is reserved for ∞ and NaN, so the largest finite value is $(2-2^{-10})\cdot2^{15}=65504$. The smallest normal number is $2^{1-15}=2^{-14}\approx6.1\times10^{-5}$. Below that, the exponent field is 0 and the implicit leading 1 is dropped, giving subnormal numbers. The smallest is $2^{-14}\cdot2^{-10}=2^{-24}\approx6.0\times10^{-8}$. Neighboring numbers differ by a relative spacing of about $2^{-m}$, and rounding error is at most half of that.

Gradients from backpropagation are often around $10^{-6}$. Multiply the loss by $S$ and, by the chain rule, every intermediate gradient is multiplied by $S$ as well. The figure assumes gradient magnitudes are normally distributed on a log scale, centered at $10^{-6}$. Drag $S$ and watch the whole cloud of gradients shift right.

<div data-ai-demo="b24e" data-autoplay="true"></div>

At $S=1$, about 10.2% of gradients become exactly 0, and another 83.0% are squeezed into the subnormal range with few significant bits. At $S=2^{16}$, almost every gradient lands in the normal range. Divide by $S$ in FP32 before updating the parameters and the values are restored. Too large an $S$ fails too: at $2^{24}$, the largest 0.1% or so of gradients overflow to ∞. In practice **dynamic loss scaling** is common: whenever inf or NaN appears, skip the step and halve $S$, and after a run of good steps (say 2000) double $S$. Switch to BF16 and this whole axis lies within its normal range, so no loss scaling is needed.

<div class="ai-quiz" role="group" aria-label="Small gradient underflow">
  <strong>A gradient equals 2×10⁻⁸. What happens if it is stored directly as FP16?</strong>
  <button type="button" data-why="The smallest FP16 subnormal is about 6.0×10⁻⁸, and 2×10⁻⁸ is less than half of it, so no nearby value can be stored.">It is stored as something close to 2×10⁻⁸</button>
  <button type="button" data-correct="true" data-why="It is below half of the smallest subnormal (about 3.0×10⁻⁸) and rounds to 0. Multiplied by S = 2¹⁰ first, it becomes about 2.0×10⁻⁵ and survives.">It becomes 0</button>
  <button type="button" data-why="∞ appears only when a number is too large. The problem here is a number that is too small.">It becomes ∞</button>
  <output aria-live="polite"></output>
</div>

## A complete mixed-precision recipe { #research }

[The 2018 recipe of Micikevicius and colleagues](https://arxiv.org/abs/1710.03740) has three parts. **First, keep an FP32 master copy of the weights.** The forward and backward passes use an FP16 copy, and updates are added to the FP32 master weights. The quiz below shows why: FP16 values near 1 are spaced $2^{-10}\approx0.001$ apart, so any update smaller than half of that is rounded away. **Second, accumulate matrix products in FP32.** When thousands of products are summed, rounding to 16 bits at every step lets the error keep growing. **Third, loss scaling**, as in the previous section.

**BF16** has the same range as FP32, so it needs no loss scaling, which is why many large models train directly in BF16. But its spacing near 1 is $2^{-7}\approx0.008$, so master weights are still kept in FP32.

**FP8** has only 8 bits, and [its two common formats](https://arxiv.org/abs/2209.05433) make the same range-versus-precision trade. E4M3 (4 exponent bits, 3 mantissa bits, maximum 448) is used for weights and activations, and E5M2 (maximum 57344) for gradients. Eight bits give too narrow a range, so every tensor gets its own scaling factor, which amounts to loss scaling applied tensor by tensor. Integer quantization for inference follows a similar idea; see [low-bit quantization](quantization.md).

**In-memory computing** goes further by storing weights directly as device conductances and performing multiply-accumulate inside the memory cells. The values read out are noisy and drift over time. A common remedy is to inject noise of the same size into the weights during training so the model adapts in advance, as in [the phase-change memory experiments of Joshi and colleagues](https://doi.org/10.1038/s41467-020-16108-9).

<div class="ai-quiz" role="group" aria-label="Why master weights are FP32">
  <strong>A weight equals 1 and this step’s update is 10⁻⁴. If the weight itself is stored in FP16, what is it after the update?</strong>
  <button type="button" data-why="1.0001 cannot be stored in FP16. Neighboring FP16 values near 1 differ by 2⁻¹⁰ ≈ 0.00098.">1.0001</button>
  <button type="button" data-correct="true" data-why="10⁻⁴ is less than half the spacing (about 0.00049), so 1.0001 rounds back to 1 and the step is wasted. FP32 master weights let such updates accumulate.">Still 1</button>
  <button type="button" data-why="The update adds a positive amount. Rounding only returns to the nearest representable value, 1, and never goes past it.">0.9999</button>
  <output aria-live="polite"></output>
</div>

[Review gradient clipping](../BASICS/24.md#clipping) · [Learning-rate schedules](../BASICS/23.md#schedule) · [Low-bit quantization](quantization.md)

**AI Infra**　[How much does a smaller weight format reduce training peak memory?](../INFRA/sharding.md)
