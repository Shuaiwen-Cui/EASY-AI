# Attention masks and weight allocation

A [recurrent network](../BASICS/27.md) compresses history into a state. Attention keeps keys and values available for retrieval. A mask determines which positions are visible. Softmax then normalizes the visible scores. Hold the query fixed and observe how removing a position redistributes weight.

## Keep the second query and switch memory sources { #intuition }

A query Q requests information. Keys K determine matches. Values V carry the retrieved content. The figure supplies scores directly. Think of each as a query–key dot product scaled by $1/\sqrt{d_k}$, where $d_k$ is key dimension.

<div data-ai-demo="routing" data-autoplay="true"></div>

**Bidirectional self-attention** takes queries, keys and values from the same sequence. Position two can see position three. **Causal self-attention** restricts that same sequence to the first two positions here. **Cross-attention** takes a decoder query and reads separate encoder records E. For comparison we reuse the scores but change the values to 6, 8 and 12.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>Which mode ignores any increase in the third score?</strong>
  <button type="button" data-correct="true" data-why="Position three is hidden from query two.">Causal self-attention</button>
  <button type="button" data-why="The third encoder key is still accessible here.">Cross-attention</button>
  <output aria-live="polite"></output>
</div>

## The mask must affect normalization { #derive }

Start with three zero scores. Each exponential is 1, so the bidirectional output is $(2+4+10)/3$. Set the last score to $2\ln 2$. Since $e^{2\ln 2}=4$, the weights become $1/6,1/6,4/6$. Each bar measures a weight times its value.

$$
o=\frac{2+4+4\times10}{1+1+4}=\frac{46}6.
$$

Causal masking sets the third score to negative infinity before softmax. Its exponential is zero, giving $6/2=3$. Zeroing only the third value leaves the denominator at 6, giving 1. The future score can still affect the result, leaking information.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>With relative weights 1, 1, 4 in cross mode, what comes back?</strong>
  <button type="button" data-why="That result reuses the previous values.">46/6</button>
  <button type="button" data-correct="true" data-why="Add 6, 8 and 4 times 12.">62/6</button>
  <output aria-live="polite"></output>
</div>

## Does permuting records change the result? { #research }

Fix the query and swap visible key–value pairs together. Without position information this merely reorders a sum. Tasks where order matters need positional cues. Continue to [masks](../LLM/index.md). Why can translation read all of the source yet hide future target words?

## Check the arithmetic in Python

```python
from math import exp, log
for name, values, n in [("self", [2, 4, 10], 3),
                        ("causal", [2, 4, 10], 2),
                        ("cross", [6, 8, 12], 3)]:
    scores = [0, 0, 2 * log(2)]
    weights = [exp(v) for v in scores[:n]]
    out = sum(w * v for w, v in zip(weights, values)) / sum(weights)
    print(name, round(out, 4))
```

<div class="dl-next" markdown>

One head gives one weighted reading. How can two readings of four patches update the original position?

[Attention and Transformers](../ROUTES/dl.md#attention) [Transformer blocks :material-arrow-right:](../DEEP_LEARNING/transformer.md)

</div>
