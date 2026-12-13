# Causal attention and visibility

Recall [backpropagation through a Transformer](../DEEP_LEARNING/transformer.md#blockpass). During autoregressive training, position $i$ predicts token $i+1$. Future positions must be excluded before softmax. Hold the third query fixed and compare denominators and outputs.

<div data-ai-demo="attention" data-autoplay="true"></div>

## Compare the query to each key

A **query Q** describes what the current position seeks. Each position offers a **key K** for matching and a **value V** containing what can be retrieved. Queries and keys set the shares, while values supply the content.

We follow one row of a single attention head. The projected queries and keys have two coordinates. Each value is a scalar. The numbers were chosen for hand calculations.

| Position | Token | Key $k_i$ | Value $v_i$ |
| --- | --- | --- | --- |
| 1 | Cat | (1, 0) | 2 |
| 2 | is | (−1, 0) | 0 |
| 3 | chasing | (1, 1) | 1 |
| 4 | ball | (2, 2) | 9 or −9 |

The third query is $q=(1,1)$. Its [dot products](../FOUNDATIONS/index.md) with the four keys are $[1,-1,2,4]$. The keys have $d_k=2$ coordinates, so the Score column in step 1 already divides by $\sqrt{2}$. For “ball”, each coordinate contributes 2 and the figure shows $4/\sqrt{2}\approx2.83$.

**Why divide?** Suppose the coordinate products are independent with zero mean and unit variance. Their sum has variance $d_k$ and standard deviation $\sqrt{d_k}$. Dividing by this standard deviation brings it back to 1. Otherwise, more dimensions can give larger score differences, and exponentiation can let a single key take almost all the weight.

## Why mask before softmax?

The fourth key scores highest, but belongs to the future. Step 2 replaces its score with $-\infty$, whose exponential is zero. Write $s_i$ for the scores after masking. Step 3 computes the weights $p_i$. Step 4 computes the readout $o_3$ at position three.

$$
\begin{aligned}
p_i &= \frac{\exp(s_i)}{\sum_j \exp(s_j)}\\[4pt]
o_3 &= \sum_i p_i v_i
\end{aligned}
$$

**Where does 0.620 in step 3 come from?** To keep exponentials small, subtract the highest visible score $m=\sqrt{2}$ from every score. This multiplies numerator and denominator by the same $e^{-m}$, preserving the ratio. For “Cat” the exponential becomes $e^{-1/\sqrt{2}}\approx0.4931$. The four terms are about 0.4931, 0.1199, 1 and 0. They sum to about 1.613, so “chasing” gets $1/1.613\approx0.620$.

The four weights round to $[0.306,0.074,0.620,0]$. First multiply the rounded numbers.

$$
\begin{aligned}
&0.306\times 2+0.074\times 0\\
&\qquad{}+0.620\times 1+0\times 9\\
&=0.612+0.620=1.232.
\end{aligned}
$$

Full precision gives **1.231** to three decimals. This is a component of a contextual representation. Further layers produce token predictions.

## Does the token with 62% of the weight supply most of the output?

Pause at step 3. The four bars show probabilities. At step 4 they switch to each token's **contribution** $p_iv_i$. Zero is in the middle. Positive terms extend right and negative terms extend left. All four bars share a scale in each frame. Check its endpoints when you change the mask.

“Chasing” has value 1 and contributes about 0.620. “Cat” has weight 0.305695 and value 2, giving **0.611** when we multiply before rounding to three decimals. The two contributions are almost equal. “Is” gets some weight but has value zero, so its contribution bar disappears. It still participates in normalization. Removing it changes the other shares.

## Test the causal boundary

Keep the query and keys fixed. With masking on, changing the fourth value from 9 to −9 leaves the output at 1.231. Turn masking off and repeat. The output moves from 6.812 to −6.118. “Ball” still has about 71.8% of the weight at step 3, yet at step 4 its contribution flips from 6.465 on the right to −6.465 on the left. **The weight controls the share. The value supplies the content and its sign.**

<div class="frame-picks" markdown>

**Compare frames** [Masked](?lab=attention&x=3&mode=1#figure-attention) [Positive contribution](?lab=attention&x=3&mode=2#figure-attention) [Negative contribution](?lab=attention&x=3&mode=3#figure-attention)

</div>

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>If we first apply softmax to all four scores, can we just set weight four to zero?</strong>
  <button type="button" data-why="The fourth score already entered the denominator. The remaining weights sum to less than one.">Yes</button>
  <button type="button" data-why="Divide each remaining weight by their sum. Masking before softmax excludes the future term directly." data-correct="true">We must renormalize</button>
  <output aria-live="polite"></output>
</div>

## From a row to multiple heads

Each **row asks a question**. Each column is a key it might read. Set each query equal to the corresponding key for this example, preserving row three above. Teal highlights the active row. Darker cells carry more weight and crosses mark blocked positions. Watch the upper right as you turn masking off.

<div data-ai-demo="b29" data-autoplay="true"></div>

Why is the diagonal visible? Row $i$ has read token $i$ and predicts the **next** token. It may read all positions $j\le i$. Row one can only read itself, with weight 1. Blocking the diagonal too would leave that row with no visible keys and a zero softmax denominator.

Set the query to position 4. The second column shows $<0.01$ because “is” has a tiny positive weight, about 0.000791. The row below rounds it to 0.001. Only a cross denotes a masked position.

Stack the input vectors in a matrix $X$, one row per position. In standard multi-head self-attention, each head uses its own learned projections in three [matrix products](../FOUNDATIONS/index.md), $Q=XW_Q$, $K=XW_K$, $V=XW_V$. With four positions and two coordinates per query and key, $QK^\top$ has shape $4\times4$. Scale the scores, apply the mask and normalize each row to get the weight table $P$ in the figure.

With three coordinates per value, $PV$ repeats the weighted sum for each coordinate, giving a $4\times3$ output per head. Concatenate two heads along the feature axis to get $4\times6$, then mix the features with an output projection. The token count stays four.

<div class="ai-quiz" role="group" aria-label="Small weight or masked key">
  <strong>Row 4, column 2 shows less than 0.01, about 0.000791. Fix every query and key, then add 1000 only to the second scalar value. How does the weighted sum in row 4 change?</strong>
  <button type="button" data-correct="true" data-why="This position is visible. With weights fixed, the contribution changes by 0.000791 × 1000.">Up by about 0.791</button>
  <button type="button" data-why="A cross marks a masked position. A small positive weight still passes information. Compare rows 4 and 1.">No change</button>
  <button type="button" data-why="Multiplying the rounded display of 0.001 also magnifies its rounding error a thousandfold. Use the more precise reading.">Up by about 1</button>
  <output aria-live="polite"></output>
</div>

[Further reading · Self-attention and multiple heads](https://d2l.ai/chapter_attention-mechanisms-and-transformers/multihead-attention.html)

## Write a test for future information

```python
from math import exp, sqrt

def attend(mask, last):
    q, keys = (1, 1), [(1, 0), (-1, 0), (1, 1), (2, 2)]
    s = [sum(a*b for a, b in zip(q, k)) / sqrt(len(q)) for k in keys]
    if mask:
        s[3] = -float("inf")
    e = [exp(v - max(s)) for v in s]
    p = [v / sum(e) for v in e]
    return sum(pi * vi for pi, vi in zip(p, [2, 0, 1, last]))

for mask in [True, False]:
    print(mask, [round(attend(mask, v), 3) for v in (9, -9)])
assert attend(True, 9) == attend(True, -9)
```

**A broken mask can pass a value-only test.** Suppose we run softmax over four scores and zero the fourth weight without renormalizing. Setting the fourth value to either 9 or −9 gives the same result. The first three weights keep their relative proportions, but their sum is only $1-0.718322=0.281678$. The faulty readout is just

$$
0.281678\times1.2314\approx0.347.
$$

Now change the fourth key from $(2,2)$ to $(5,5)$. Its weight before zeroing rises to about 0.9944, shrinking the faulty output to about 0.0069. **The future value is gone, yet its key still influences the denominator.** Correct masking gives 1.231 in both cases.

For an end-to-end test, fix the parameters and prefix, disable randomness, change later tokens and compare predictions at every prefix position. Every layer must respect this boundary. If a previous layer has already written future information into “chasing”, even a final layer reading only “chasing” can leak it.

## Can two outputs reveal the weight on the fourth value?

Hold the query, keys, mask and other values fixed. Subtract the outputs to cancel the first three contributions, giving $o(9)-o(-9)=18p_4$. With the mask off, the difference is about 12.930, so $p_4\approx12.930/18\approx0.718$. With the mask on the difference is zero. Changing a key could also change every other weight and break the argument.

[Attention Is All You Need, section 3.2](https://arxiv.org/html/1706.03762v7#S3.SS2)

**Deep dive**　[How can we get the same result one block at a time?](../TOPICS/attention.md)

**Another question**　[Why can two tokens move together without changing their attention score?](../TOPICS/rope.md)

**Change one assumption**　[Who reads what in bidirectional and cross-attention?](../PRINCIPLES/routing.md)
