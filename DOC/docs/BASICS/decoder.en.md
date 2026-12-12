# What do cats chase? From a token to a weight update

Cover the last word of “Cats / chase / **balls**” with a slip of paper. Someone secretly changes **balls** to **bugs**. Should your prediction of the next word change?

You have seen exactly the same prefix. Your guess should stay the same. Lift the paper, though, and that same guess might earn a different score. In a language model, **the answer must be available for grading while remaining hidden during prediction**.

## Predict the third word from two { #intuition }

Choose **Reset**, then **Predict**. Of the five words available, “balls” gets about 57.3% probability. Try three interventions, one change at a time.

<div data-decoder="trace">With the mask on, balls and bugs get about 57.3% and 12.8%.</div>

1. **Keep the mask and switch the target** from “balls” to “bugs”. All five bars stay put. The orange highlight moves. The loss jumps from 0.556 to 2.056 because a different bar is being graded.
2. **Keep “bugs” and choose Peek.** Suddenly “bugs” is the top choice. Choose **Mix**. Compare the left and right paths. The right one carries the answer back to “chase” and outweighs the subject.
3. **Reset, then choose Update.** The word “balls” would move $w$ from 1 to about 1.416. Choose **Apply** to make that update. Switch only the target to “bugs”. Did the update help this example or hurt it?

Each update trains on the current sentence alone. Switching words keeps your weight. You can apply up to five updates before resetting to $w=1$. Play cycles through all five calculations. Only the Apply button changes the weight.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Keep the third token masked and the weights fixed. What must stay unchanged when the third token changes?</strong>
  <button type="button" data-why="The loss looks up the probability of the correct word. Changing the answer may pick a different bar.">The loss for this sentence</button>
  <button type="button" data-why="Position two can only see the first two tokens. The five logits and their normalizer are unchanged." data-correct="true">The five probabilities at position two</button>
  <button type="button" data-why="The gradient depends on which word the model was supposed to favor.">The gradient for this sentence</button>
  <output aria-live="polite"></output>
</div>

## From a lookup table to a gradient { #derive }

Our miniature decoder has one attention head and numbers chosen for hand calculation. It uses the lookup operation from [lesson 28](28.md) with a new five-word vocabulary. Each word has two coordinates $(a,b)$.

| ID | Token | $a$ | $b$ |
| --- | --- | ---: | ---: |
| 0 | Cats | 1 | 0 |
| 1 | Frogs | −1 | 0 |
| 2 | chase | 0 | 1 |
| 3 | balls | 2 | 0 |
| 4 | bugs | −2 | 0 |

**Which position do we grade?** During training, the first position would predict “chase” and the second would predict “balls”. We train only on that second prediction, with the first two words given. The third token can be in the training array, but we need to block it in the second attention row. At generation time the third token does not exist yet.

### 1　Separate matching from reading

Apply three fixed linear projections to each embedding to get a query, key and value. Set $\kappa=\ln 3$.

$$
Q=b,\quad K=-\kappa b,\quad V=a.
$$

The query from “chase” is 1. Its products with the three keys are $0,-\ln 3,0$. The keys have just one dimension, so the scale factor from [lesson 29](../LLM/index.md) is $\sqrt{1}=1$.

Mask the third token by setting the last score to $-\infty$. Exponentiating gives $(1,1/3,0)$ with sum $4/3$. Divide by that sum for the attention weights $(3/4,1/4,0)$. How much do Cats, chase and balls contribute?

$$
c=\tfrac34(1)+\tfrac14(0)+0(2)=0.75.
$$

Project the readout to $(c,0)$ and add it back to the original vector $(0,1)$ for “chase”. This addition that preserves the input is a **residual connection**. The result $h=(0.75,1)$ carries information about the subject as well as a marker for the current word.

### 2　Turn two coordinates into five scores

With $h=(u,v)$, the readout layer returns five scores, or logits, in vocabulary order.

$$
z=(-v,-v,-v,wu,-wu).
$$

Here $u=c,\ v=1$ and $w$ starts at 1. Why isn't the probability of “balls” the 75% we saw in attention? Attention allocates weight over **input positions**. Next-token prediction distributes probability over the **output vocabulary**.

$$
\begin{aligned}
Z&=3e^{-1}+e^{0.75}+e^{-0.75},\\
p_3&=e^{0.75}/Z\approx0.5732,\\
p_4&=e^{-0.75}/Z\approx0.1279.
\end{aligned}
$$

Each of the three remaining words gets about 0.0996. Normalizing over just “balls” and “bugs” would answer a different question. Our model keeps all five possible outputs.

### 3　What exactly does an update change?

Let $y=+1$ mean “balls” and $y=-1$ mean “bugs”. The target logit is $ywc$. The [cross-entropy loss](09.md) is the negative natural log of the target probability, so

$$
\begin{aligned}
L &= \ln Z-ywc,\\
Z &= 3e^{-1}+e^{wc}+e^{-wc}.
\end{aligned}
$$

Differentiate with respect to $w$. The first term contributes $Z'/Z$. Its two exponentials bring down factors of $c$ and $-c$. Subtract $yc$ from the second term.

$$
\begin{aligned}
g &= \frac{\partial L}{\partial w}\\
&=c\, (p_3-p_4-y).
\end{aligned}
$$

For “Cats chase balls”, $g\approx-0.416$. A learning rate of 1 gives $w-g\approx1.416$. On this prefix the score of “balls” rises and the score of “bugs” falls. If the next example happens to be “Cats chase bugs”, the update **increases** its loss.

**Back up one more step.** The diagram trains only $w$. What if $\kappa$ could also change? The value of “chase” is zero. Its score affects $c$ only through the $e^{-\kappa}$ in the denominator. Write $\alpha_2$ for the attention weight on “chase”. The quotient rule gives

$$
\begin{aligned}
\partial_\kappa c &= c\alpha_2,\\
\partial_\kappa L &= w\alpha_2\,g.
\end{aligned}
$$

For our opening example $\alpha_2=1/4$, so this derivative is about $-0.104$. Raising $\kappa$ leaves less attention for “chase” and more for “Cats”. Both parameters can raise the probability of “balls” by changing different parts of the model.

## What did it learn with the answer in view? { #research }

Take eight cards. Four start with “Cats chase”. Three end in “balls” and one in “bugs”. Of the four starting with “Frogs chase”, three end in “bugs” and one in “balls”. Call the less common ending for each prefix an **exception**. Each update uses the mean gradient of all eight cards, still with learning rate 1.

<div data-decoder="training">The table below gives all three readings at step 40.</div>

Follow the three curves. **Purple** trains and scores with a mask. **Dotted teal** trains and scores with the target visible. **Dashed orange** takes the weight of the teal model at that instant, restores the mask and scores the same eight cards again. All curves show mean negative log probability in nats per example. Lower is better.

| After 40 updates | $w$ | Mean loss |
| --- | ---: | ---: |
| Masked | 1.150 | 0.928 |
| Leaky | 4.006 | 0.057 |
| Re-masked | 4.006 | 1.558 |

**Why does the teal curve keep falling?** Write $s\in\{+1,-1\}$ for the subject's value. When the answer is visible the third position also gets weight $3/7$, so the readout becomes

$$
c=\tfrac37(s+2y).
$$

Even for exceptions, $yc$ is at least $3/7$. With any positive $w$ the target always ranks first. Increasing $w$ drives every target probability closer to 1. Restore the mask and $c=3s/4$. Now $yc<0$ on exceptions, where the extra confidence magnifies the error.

Set exceptions to **0**. Without conflicting examples the orange curve falls too. A falling curve alone cannot rule out leakage. The more direct check fixes the prefix and the parameters, changes only the future words and compares every output at the prefix.

<div class="ai-quiz" role="group" aria-label="Isolate the effect of seeing the answer">
  <strong>At step 40, which two curves isolate the effect of seeing the answer during scoring?</strong>
  <button type="button" data-why="Both training and scoring conditions change. Even the two values of w differ.">Purple and teal</button>
  <button type="button" data-correct="true" data-why="Both use w = 4.006 and the same cards. Hiding the answer only at scoring raises loss from 0.057 to 1.558.">Teal and orange</button>
  <button type="button" data-why="Both hide the answer during scoring. They compare parameters learned under different training conditions.">Purple and orange</button>
  <output aria-live="polite"></output>
</div>

### Two checks against the original work

- Inspect the decoder in Figure 1 and §§3.1 and 3.2.3 of [Vaswani et al. (2017)](https://arxiv.org/pdf/1706.03762#page=3). Locate the shifted inputs and masked attention. Shifting determines which token to predict. Masking determines which tokens may be read. A shifted target can still leak if the next position is readable.
- In the section on one-layer attention-only models in [Elhage et al. (2021)](https://transformer-circuits.pub/2021/framework/index.html), compare the paths that select positions and write values. Keep “chase” fixed and swap the subject in the diagram. Our subjects have the same key but opposite values. The prediction can flip with unchanged attention weights.

This example keeps one attention head, a residual connection and a linear readout. We omit positional encoding, feed-forward layers and normalization. We specified the embeddings and projections by hand and train a single scalar. Repeatedly scoring the same cards isolates the effect of leakage. **It cannot estimate performance on unseen examples.**

### Reproduce both paths with the standard library

The code uses $1,1/3,0$ or $1,1/3,1$ directly for the exponentiated scores at “chase”. Compare this shortcut with the diagram, which starts from embeddings. The first assertion checks invariance to a future word. Two forward evaluations later check the derivative by finite differences.

```python
from math import exp, log, isclose

def predict(s, y, peek, w):
    # s = +1 (cats) or -1 (frogs), y = +1 (balls) or -1 (bugs)
    a = (1, 1/3, int(peek))
    c = (s + a[2]*2*y) / sum(a)
    z = [-1, -1, -1, w*c, -w*c]
    Z = sum(exp(v) for v in z)
    p = [exp(v)/Z for v in z]
    loss = log(Z) - w*c*y
    return p, loss, c*(p[3] - p[4] - y)

p, loss, g = predict(1, 1, False, 1)
assert p == predict(1, -1, False, 1)[0]
assert predict(1, 1, True, 1)[0] != predict(1, -1, True, 1)[0]
print(round(p[3], 4), round(loss, 4), round(g, 4))
e = 1e-5
def cost(w):
    return predict(1, 1, False, w)[1]
assert isclose(g, (cost(1+e)-cost(1-e))/(2*e), abs_tol=1e-8)

data = [(s, s if j < 3 else -s) for s in (1, -1) for j in range(4)]
def batch(peek, w):
    results = [predict(s, y, peek, w) for s, y in data]
    return [sum(r[i] for r in results)/len(data) for i in (1, 2)]

for peek in (False, True):
    w = 1
    for _ in range(40):
        w -= batch(peek, w)[1]
    print(peek, round(w, 4), round(batch(peek, w)[0], 4),
          round(batch(False, w)[0], 4))
```

The first line gives 0.5732, 0.5564 and −0.416. The next lines train with and without the mask. The final column always scores with the target hidden. Change `j < 3` to `j < 2` and set exceptions to 2 in the second diagram. Neither ending is favored by the prefix now. The purple model's $w$ approaches zero. Its loss stays above $\ln 2$. Find the probability taken by the other three words in the denominator.

[Review masking in lesson 29](../LLM/index.md) · [Sample in lesson 30](30.md) · [Compare blockwise attention](../TOPICS/attention.md)

**Deep dive**　[Which numbers can we reuse from the first two rows when we get to “ball”?](../TOPICS/kvcache.md)

**Another question**　[Does a bigger model win on a fixed training budget?](../TOPICS/scaling.md)
