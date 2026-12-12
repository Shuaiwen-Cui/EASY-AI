# How does a token read its context?

At position three, “chasing”, the model is about to predict the next token. During training we have the entire sentence. How do we keep **position four** out of the computation? Follow the four steps and turn the causal mask off.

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

The third query is $q=(1,1)$. Its [dot products](../FOUNDATIONS/index.md) with the four keys are $[1,-1,2,4]$. Divide each by $\sqrt{2}$ since $d_k=2$. If the coordinate products are independent with zero mean and unit variance, the variance of their sum grows with dimension. Dividing by $\sqrt{d_k}$ controls the scale.

## Why mask before softmax?

The fourth key scores highest, but belongs to the future. Replace its score with $-\infty$ to remove its contribution to both numerator and denominator. The code subtracts the same maximum from the allowed scores for numerical stability.

$$
\begin{aligned}
p_i &= \frac{\exp(s_i)}{\sum_j \exp(s_j)}\\[4pt]
o_3 &= \sum_i p_i v_i
\end{aligned}
$$

The masked weights round to $[0.306,0.074,0.620,0]$. First multiply the rounded numbers.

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

Set the query to position 4. The second column shows $<0.01$ because “is” has a tiny positive weight, about 0.000791. The row below rounds it to 0.001. Only a cross denotes a masked position.

Actual heads use three learned [matrix products](../FOUNDATIONS/index.md), $Q=XW_Q$, $K=XW_K$, $V=XW_V$. With four positions and two key coordinates per head, $QK^\top$ has shape $4\times4$. Normalize each row independently. Two heads with three value coordinates each produce two $4\times3$ outputs. Concatenate features into $4\times6$ and mix them with an output projection. The token count stays four.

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

Now change the fourth key to $(5,5)$. With the mask on, the third output should remain fixed. For an end-to-end model test, keep the prefix fixed and disable stochastic behavior.

## Can two outputs reveal the weight on the fourth value?

Hold the query, keys, mask and other values fixed. Subtract the outputs to cancel the first three contributions, giving $o(9)-o(-9)=18p_4$. With the mask off, $p_4\approx(6.812+6.118)/18\approx0.718$. With the mask on the difference is zero. Changing a key could also change every other weight and break the argument.

[Attention Is All You Need, section 3.2](https://arxiv.org/html/1706.03762v7#S3.SS2)

**Deep dive**　[How can we get the same result one block at a time?](../TOPICS/attention.md)

**Another question**　[Why can two tokens move together without changing their attention score?](../TOPICS/rope.md)
