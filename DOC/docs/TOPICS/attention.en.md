# Does attention need to store the whole table?

In “Cat / is / chasing / ball”, imagine you are at “chasing” and have room for just two scores. As soon as you finish “Cat” and “is”, you must erase both scores to make room for the next pair. **How much weight should you keep for “Cat” if a higher score could still turn up?**

## What to keep before erasing the scores { #intuition }

[Causal attention](../LLM/index.md) used the whole row at once and got an output of about **1.2314**. We'll use the same row and causal mask. Can three numbers carry everything we need into the next step?

Each token has a score $s$ and a value $v$. Thin bars show weights $w$ on a scale from 0 to 1. In the last step they switch to final probabilities $p=w/\ell$. The diagram keeps the old scores visible so you can check the math. The algorithm needs only the sums and the current maximum.

**Pause on step 2.** The purple block A and the teal block B each have a weight of 1. Press Next and watch which one shrinks. The top bars show the denominator $\ell$ and the lower bars show the numerator $u$. Each row has its own scale. Dashed outlines mark the lengths before rescaling.

<div data-streaming="row"></div>

### From scores to a weighted average

Here $s$ is a matching score and $v$ is a value to read. The **exponential weight** $w$ has yet to be divided by the sum of weights. Multiplying every $w$ by the same positive number leaves this average unchanged.

$$
o=\frac{w_1v_1+w_2v_2+w_3v_3}{w_1+w_2+w_3}
$$

That gives us a choice of scale. Follow the [stable softmax](../BASICS/09.md) and use the highest score $m$ as the reference. Set $w_i=e^{s_i-m}$. The highest score gets weight 1, and no other weight exceeds 1. Keep **the reference $m$, the sum of weights $\ell$, and the sum of weighted values $u$**. The output is $o=u/\ell$.

### Work through the row on paper

The dot products of $q=(1,1)$ with the four keys are $[1,-1,2,4]$. Each key has two coordinates, so divide by $\sqrt 2$. The fourth token is in the future. The mask sets its score to $-\infty$. The table rounds numbers for display while the calculations keep full precision.

| Block | Token | Score $s$ | Value $v$ | Local $w$ | Local $wv$ |
| --- | --- | ---: | ---: | ---: | ---: |
| A | Cat | 0.7071 | 2 | 1 | 2 |
| A | is | −0.7071 | 0 | 0.2431 | 0 |
| B | chasing | 1.4142 | 1 | 1 | 1 |
| B | ball | $-\infty$ | 9 | 0 | 0 |

**Step 1. Read A.** The score of “is” falls below that of “Cat” by $\sqrt{2}$, so its exponential weight is $e^{-\sqrt{2}}\approx 0.2431$. Even a token with value zero takes some weight. Save $(m_A,\ell_A,u_A)\approx(0.7071,1.2431,2)$ and erase A's scores.

**Step 2. Read B.** Only “chasing” is visible. It wins this block, giving $(m_B,\ell_B,u_B)\approx(1.4142,1,1)$. Two tokens have now received a weight of 1, even though “chasing” scored higher. Just adding the two numerators and the two denominators gives $3/2.2431\approx 1.3374$. That gives “Cat” too much influence.

**Step 3. Pick a common reference.** Relative to a weight of 1 for “chasing”, “Cat” gets only $e^{0.7071-1.4142}\approx 0.4931$. Every weight in A shrinks by the same factor, so both sums shrink with it.

$$
\begin{aligned}
\ell_A' &= (1+e^{-\sqrt 2})e^{-1/\sqrt 2}\\
&\approx 0.6129\\[4pt]
u_A' &= 2e^{-1/\sqrt 2}\\
&\approx 0.9861
\end{aligned}
$$

**Steps 4 and 5. Add, then divide once.** B already uses the global maximum. Adding across each row of bars gives $\ell\approx 1.6129$ and $u\approx 1.9861$. Dividing before rounding gives $o\approx 1.2314$. We can even recover the final probability of “Cat”, about $0.4931/1.6129\approx 0.306$, as in [causal attention](../LLM/index.md).

Pause at the end and set **Score shift** to **+1000**. The maximum now exceeds 1001. Exponentiating it directly would overflow a standard double. Check the scale factor and output. Then turn off the causal mask. “Ball” enters with value 9, taking the output to about **6.8118**. Which change altered the relative weights?

Check the thin bars. After the shift “Cat” still holds about 30.6% of the probability. Turning off the mask changes which tokens participate. “Ball” takes over 70% and “Cat” drops to about 8.6%.

## Why can we leave the old scores behind? { #derive }

### Expand one weight and sum over the block

Look at a single token. Its old reference was $m_A$. Now it needs the new maximum $m$. Split the subtraction into two parts.

$$
\begin{aligned}
e^{s_i-m}
&= e^{(s_i-m_A)+(m_A-m)}\\
&= \underbrace{e^{s_i-m_A}}_{\text{old weight}}\,
   \underbrace{e^{m_A-m}}_{\text{shared factor}}
\end{aligned}
$$

There is no $i$ in the second factor. It multiplies every weight equally, whatever the token's value, so we can move it outside the sum.

$$
\begin{aligned}
&\sum_{i\in A} e^{s_i-m}v_i\\
&= e^{m_A-m}\sum_{i\in A}e^{s_i-m_A}v_i\\
&= e^{m_A-m}u_A
\end{aligned}
$$

Set every $v_i$ to 1 to get the denominator update. Even if A represents thousands of previous tokens, we need to adjust just two sums. B might hold the lower maximum next time, so give both blocks a factor.

$$
\begin{aligned}
m &= \max(m_A,m_B)\\
a &= e^{m_A-m}\\
b &= e^{m_B-m}\\
\ell &= a\ell_A+b\ell_B\\
u &= au_A+bu_B
\end{aligned}
$$

Treat this result as the new A and read the next block. After every merge the three quantities describe all visible tokens so far. **Online** means updating as data arrives. For a $d$-dimensional value $v_i$, the numerator $u$ has $d$ components sharing the same two scalars $m,\ell$.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Reverse the order. First read B with maximum 1.4142, then A with maximum 0.7071. Which block needs the factor of about 0.4931?</strong>
  <button type="button" data-why="B already uses the global maximum, so its factor is exp(0) = 1.">B, the first block</button>
  <button type="button" data-why="A has the lower maximum. Its difference from the global maximum is about −0.7071, whichever block we read first." data-correct="true">A, the second block</button>
  <button type="button" data-why="A common factor preserves the ratio of the blocks. The two local winners would still have equal weights.">Both blocks</button>
  <output aria-live="polite"></output>
</div>

### Three cases to handle carefully

- **Very large scores.** A common shift $c$ cancels in $(s_i+c)-(m+c)=s_i-m$. The rescaling factors also have nonpositive exponents. With finite precision, very small weights may still underflow to zero.
- **A fully masked block.** Skip it to avoid $-\infty-(-\infty)$. A fully masked row has no valid denominator. Our experiment raises an error. An implementation must define how it handles this case.
- **A request for the probability map.** Three quantities are enough for the weighted result. To display every probability, keep or recompute individual scores. The average alone cannot reconstruct its inputs.

[Algorithm 3 by Milakov and Gimelshein](https://arxiv.org/pdf/1805.02867#page=3) updates the maximum and denominator online. For attention, carrying the weighted numerator $u$ alongside them lets us return the result after a final division.

## From one row to FlashAttention { #research }

### How much arithmetic, storage and data movement?

Zoom out to all $N$ rows of one attention head. Each query, key and value has $d$ components. To show the cost of the full table, the next diagram uses **dense attention without a mask**. A square covers $B$ query rows and $B$ key columns, giving $B^2$ scores. Both sides scan in the same order. We count only scores and assume 2 bytes each.

<div data-streaming="tiles"></div>

Hold the tile side at $B=64$ and change the sequence length $N$ from 256 to 512. Peak storage on the left rises from 128 KiB to 512 KiB. The single tile on the right stays at 8 KiB. Then increase $B$ to 128. One tile now takes 32 KiB. Fewer tiles remain to process. Has the **total number of scores** changed?

| Question | Full table | Tiled computation |
| --- | --- | --- |
| How much arithmetic? | Match each pair of tokens and multiply weights by values | Still $N^2$ pairs, with leading cost $O(N^2d)$ |
| How many scores at once? | $N^2$ entries for one score table | $B^2$ entries in the diagram, overwritten after use |
| What else takes space? | Inputs, outputs and possibly a complete probability table | Inputs, outputs, on-chip working space and per-row statistics |
| What moves between memories? | Entire score and probability tables may be written to GPU memory and read back | Work on one tile in fast on-chip memory. Inputs and results still move, and some inputs may be read repeatedly |

<div class="ai-quiz" role="group" aria-label="Total work versus storage per tile">
  <strong>Without masking, keep 64 × 64 tiles and the same bytes per entry. The sequence grows from 512 to 1024 tokens. What happens to tile count and bytes per tile?</strong>
  <button type="button" data-why="The row count grows from 8 tiles to 16. The column count doubles too.">Twice as many tiles, same bytes each</button>
  <button type="button" data-why="That would double the tile edge. Here it stays fixed.">Same count, four times the bytes each</button>
  <button type="button" data-correct="true" data-why="The grid grows from 8 × 8 = 64 to 16 × 16 = 256. Each tile still holds 4096 entries, and the space can be reused.">Four times as many tiles, same bytes each</button>
  <output aria-live="polite"></output>
</div>

At $N=4096$, just one table at 2 bytes per entry takes **32 MiB**. The 8 KiB in the diagram counts one illustrative score tile. A GPU may work on many tiles in parallel and use higher precision for accumulators.

**Peak space and total traffic answer different questions.** Moving data between a GPU's large high-bandwidth memory (HBM) and smaller on-chip memory (SRAM) takes time. A buffer can be reused repeatedly, with every read and write adding to traffic. FlashAttention tiles and fuses operations to avoid writing and rereading entire intermediate tables. In the paper's two-level model, SRAM holds $M$ numbers with $d\le M\le Nd$. Standard and tiled attention make $\Theta(Nd+N^2)$ and $\Theta(N^2d^2/M)$ HBM accesses respectively in the forward pass. With $M$ sufficiently large compared with $d^2$, rereading some inputs can still reduce total traffic. [Dao et al., FlashAttention, Theorem 2](https://arxiv.org/pdf/2205.14135#page=6)

In [Figure 2, left panel](https://arxiv.org/pdf/2205.14135#page=6), the authors timed the forward and backward passes of attention on an A100 at sequence length 1024. Switching from standard attention to FlashAttention cut HBM traffic from 40.3 GB to 4.4 GB and combined runtime from 41.7 ms to 7.3 ms.

<div class="ai-quiz" role="group" aria-label="From attention timing to a full training step">
  <strong>Suppose the rest of a training step takes a fixed 30 ms, with no overlap with the attention work in the figure. What is the approximate speedup for the whole step?</strong>
  <button type="button" data-correct="true" data-why="The step shrinks from 41.7 + 30 = 71.7 ms to 7.3 + 30 = 37.3 ms. Dividing the old time by the new one gives about 1.92.">1.9×</button>
  <button type="button" data-why="41.7 ÷ 7.3 compares attention alone. Adding the unchanged 30 ms to both times reduces the speedup for the full step.">5.7×</button>
  <button type="button" data-why="40.3 ÷ 4.4 compares HBM traffic. Even the runtime of attention alone fell by a different factor in this figure.">9.2×</button>
  <output aria-live="polite"></output>
</div>

### Test a claim from the paper in plain Python

[FlashAttention, Theorem 1](https://arxiv.org/pdf/2205.14135#page=5) states that the tiled algorithm returns the full softmax attention result with $O(N^2d)$ arithmetic and $O(N)$ extra memory beyond its inputs and output. We'll check only the equality of results for one row of scaled and masked scores. The original Algorithm 1 updates a normalized output in each iteration. Our experiment keeps the numerator until the end, as in [the forward pass of FlashAttention-2, Algorithm 1](https://arxiv.org/pdf/2307.08691#page=6).

Copy the whole example into Python 3. `full` sees all scores at once. `stream` sees `width` at a time. Predict whether changing the block size or reading order still changes the result after proper rescaling.

```python
from math import exp, fsum, inf, isclose, sqrt

def full(scores, values):
    m = max(scores)
    if m == -inf:
        raise ValueError("No visible keys")
    w = [exp(s - m) for s in scores]
    return fsum(x * v for x, v in zip(w, values)) / fsum(w)

def stream(scores, values, width, repair=True):
    m, ell, u = -inf, 0.0, 0.0
    for start in range(0, len(scores), width):
        s = scores[start:start + width]
        v = values[start:start + width]
        b = max(s)
        if b == -inf:
            continue
        w = [exp(x - b) for x in s]
        new_m = max(m, b)
        left, right = exp(m - new_m), exp(b - new_m)
        if not repair:
            left = right = 1.0
        ell = left * ell + right * sum(w)
        u = left * u + right * sum(x * y for x, y in zip(w, v))
        m = new_m
    if ell == 0:
        raise ValueError("No visible keys")
    return u / ell

s = [x / sqrt(2) for x in (1, -1, 2)] + [-inf]
v = [2, 0, 1, 9]
target = full(s, v)
wrong = stream(s, v, 2, repair=False)
print(round(target, 6), round(wrong, 6))
assert abs(target - wrong) > 0.1

for shift in (0, 1000):
    shifted = [x + shift for x in s]
    for width in (1, 2, 3, 4):
        for direction in (1, -1):
            got = stream(shifted[::direction], v[::direction], width)
            assert isclose(got, target, rel_tol=1e-12)
assert stream(s, [2, 0, 1, -9], 2) == stream(s, v, 2)

equal_scores = [0, 0, 0]
a = stream(equal_scores, [1e16, 1, -1e16], 1)
b = stream(equal_scores, [1e16, -1e16, 1], 1)
print(a, b)
assert a == 0 and b == 1 / 3
```

The first line prints `1.231376 1.337425`. The first number comes from the full row. The second deliberately skips rescaling. The next 16 cases cover two shifts, four block sizes and two reading orders, including a block containing only a masked token. Changing the value of “ball” leaves the answer unchanged.

The second line prints `0.0 0.3333333333333333`. All three scores are equal, so the exact average is $1/3$ in both orders. Near $10^{16}$, double precision cannot distinguish every adjacent integer. Adding 1 before subtracting $10^{16}$ loses that 1. Cancel the large terms first and it survives. **Mathematically equivalent sums can still differ in floating-point arithmetic.**

### A research question about tile size

The experiment starts with scores already computed and checks one row update. It implements no GPU matrix multiplication, backward pass or memory traffic counters. It cannot predict a hardware speedup.

**For a fixed on-chip capacity, when could a larger tile slow the computation down?** Keep hardware, $N,d$, data type and mask fixed. Vary only the kernel's query and key tile sizes. First compare maximum absolute errors against a high-precision reference. After warming up, synchronize timing and record the median runtime across repetitions, bytes read and written to HBM, and how many thread blocks can reside on each processor at once. If traffic falls while runtime rises, investigate whether a larger working set limits parallelism. [FlashAttention-2 discusses this parallel work allocation](https://arxiv.org/pdf/2307.08691#page=8).

**AI Infra**　[When does avoiding memory traffic beat reducing arithmetic?](../INFRA/roofline.md)
