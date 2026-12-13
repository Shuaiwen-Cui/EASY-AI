# How does a mixture of experts route tokens and balance load?

Compare “chase the ball” with “a formal ball.” Suppose both uses of “ball” occupy one token each. After reading different contexts, the model can represent them with different vectors. Must those vectors still go through exactly the same computations?

[Attention in Lesson 29](../LLM/index.md) lets a position read information from other positions. At the [feed-forward stage of a Transformer](../BASICS/30.md), a mixture of experts (MoE) can also use each position’s vector to choose which feed-forward networks to run. These networks are **experts**. The module that scores and selects them is the **router**. We can call the experts A, B and C. Discovering what each learns takes experiments.

## Follow “ball” through one layer { #intuition }

Call the context-dependent input vector $x$. To keep the arithmetic small, follow one coordinate of the output. If called, the three experts would produce **3, −3 and 7** at this coordinate. Will C necessarily get picked because it has the largest output?

<div data-moe="mix"></div>

Choose **k = 2** and press **Replay**. This teaching example takes positive scores, picks the largest two and redistributes the weight among the selected experts.

1. **Steps 0–1.** The router assigns scores $s$ of 0.60, 0.30 and 0.20 to A, B and C. They sum to 1.10. They need not sum to one. Choosing the highest two scores is called top-2 routing. Since C misses the cut, the implementation can skip running its feed-forward network.
2. **Step 2.** Add only A’s and B’s scores. The denominator is 0.90. A receives $0.60/0.90=2/3$ and B receives $1/3$. The **gate weight** $g$ determines how much of each expert’s output to include.
3. **Steps 3–4.** Give the same $x$ to A and B. Before the paths merge, A contributes $+2$ and B contributes $-1$. The final coordinate is

$$
y=\tfrac23(3)+\tfrac13(-3)=1.
$$

Pause at **4** and switch to **k = 1**. A gets the entire weight, so the output becomes 3. Now choose **k = 3**. C joins in, A’s and B’s weights change too, and the result is about 2.091. **Routing scores decide who runs. The weights and expert outputs together determine the result.** All three settings score every expert but run different numbers of them.

### Why can a lone winner receive a weight below one?

Let $S$ be the set of selected expert indices and $E_i(x)$ the vector returned by expert $i$. The chart shows just the routed branch. All coordinates use the same weights.

$$
\begin{aligned}
g_i&=\frac{s_i}{\sum_{j\in S}s_j},\quad i\in S,\\
y&=\sum_{i\in S}g_i E_i(x).
\end{aligned}
$$

With just one winner the numerator equals the denominator, so the gate is always 1. As long as the winner stays the same, small score changes cannot affect the result through this gate.

[Figure 2 and Equation (2) of Switch Transformers](https://www.jmlr.org/papers/volume23/21-0998/21-0998.pdf#page=4) use a different rule. Compute softmax over **all experts**, choose the most probable one and keep its original probability as the gate. If softmax gives $(0.6,0.3,0.1)$, A still wins and the routed branch contributes $0.6\times3=1.8$ here.

This distinction affects learning. While A remains the winner, the derivative of A’s softmax probability with respect to its own input score is $0.6(1-0.6)=0.24$. Hold the expert output at 3. The derivative of this coordinate with respect to that score is 0.72, so loss gradients can reach the router through the probability. The discrete choice itself still jumps when the winner changes.

## Six tokens and six slots. Why do two miss out? { #derive }

Switch to a different batch for a separate example of **top-1 routing with fixed capacity** in Switch. Each row at the top shows one token’s full probability distribution across experts, summing to 100%. The columns below show expert slots. A dashed line marks each limit. To make the overflow easy to trace, our example accepts requests in order from t1 through t6. A full expert skips that request without rerouting it.

<div data-moe="capacity"></div>

Keep **Busy · 2** and choose **3**. Tokens t1 and t2 have occupied both of A’s slots. B has taken t3. If t4 wants A, we cannot just move it to an empty slot at C and expect the computation to stay the same.

Choose **4**. Token t4 appears in the red “Skip” row. Advance to **6**. Experts A, B and C have received 4, 1 and 1 requests. Tokens t4 and t6 missed out. B and C each have one unused slot.

**The skipped computation is this layer’s expert branch.** In a residual sum $x+y$, a zero contribution $y$ still lets the original $x$ through. The token stays in the sequence. This treatment of overflow comes from [Switch §2.2 and Figure 3](https://www.jmlr.org/papers/volume23/21-0998/21-0998.pdf#page=5). The numbered arrival order is our convention for this example.

### Add capacity or change the distribution of requests?

Let $T$ count the tokens in the group, $N$ the experts, $C$ the slots per expert and $r$ the capacity factor. With one request per token, Switch Equation (3) gives

$$
C=r\,T/N.
$$

Here $T=6,N=3$. Our factors give whole numbers of slots. Pause at **6** and switch settings. Why can the numbers of both served tokens and empty slots increase?

| Setting | Slots | Skipped | Empty |
| --- | ---: | ---: | ---: |
| Busy, $r=1$ | 6 | 2 | 2 |
| Busy, $r=1.5$ | 9 | 1 | 4 |
| Busy, $r=2$ | 12 | 0 | 6 |
| Even, $r=1$ | 6 | 0 | 0 |

The first three rows make identical expert choices. Give every expert one more slot and only A uses the extra space. In a fixed-shape implementation, padded slots can still cost memory, computation and communication. The final row changes the probabilities so that each expert gets two requests. It illustrates balance. It tells us nothing about whether the new assignments preserve prediction quality.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Keep the Busy probabilities. With three slots at each expert, what happens to t6?</strong>
  <button type="button" data-why="There are nine slots overall, but t1, t2 and t4 have already used all three at A.">There are more slots than tokens, so A takes t6</button>
  <button type="button" data-why="That would be another overflow policy. Here each token requests only its highest-probability expert.">Send it to C, its second choice</button>
  <button type="button" data-correct="true" data-why="Token t6 makes the fourth request to A. A has only three slots. The residual path preserves this token’s representation.">Skip the expert and continue along the residual path</button>
  <output aria-live="polite"></output>
</div>

### Can average probabilities reveal congestion?

At **6**, switch between **Busy · 2** and **Even · 2**. In each batch A’s column sums to 200%, giving a mean probability of $1/3$. The same holds for B and C. Yet A wins four times in the first batch and twice in the second. **Mean probability and the fraction of wins measure different things.**

[Switch Equations (4)–(6)](https://www.jmlr.org/papers/volume23/21-0998/21-0998.pdf#page=6) use both quantities in an auxiliary training loss. Let $f_i$ be the fraction of tokens picking expert $i$ before capacity limits apply, and $P_i$ its mean probability across all tokens. Divide out the loss coefficient $\alpha$ and call the result $J$.

$$
\begin{aligned}
P_i&=\tfrac1T\sum_t p_{ti},\\
J&=N\sum_i f_iP_i.
\end{aligned}
$$

All $P_i$ equal $1/3$ in both batches, so both have $J=1$. This number cannot tell us how many tokens missed out. **If the loss values match, do the routers also get the same training signal?**

Let $z_{tj}$ be token $t$’s score for expert $j$ before softmax. Stay away from ranking boundaries and hold the fractions $f_i$ fixed. Focus on one row and temporarily omit $t$. Differentiate the numerator and denominator of [softmax from Lesson 09](../BASICS/09.md). Every probability feels the change in the denominator. Only term $j$ also changes its numerator. Let $I_{ij}$ equal 1 if the indices match and 0 otherwise. This gives

$$
\frac{\partial p_i}{\partial z_j}
=p_i(I_{ij}-p_j).
$$

Multiply each term by $f_i$ and sum. Only $f_jp_j$ survives from the part containing $I_{ij}$. The other part is $-p_j$ times this row’s weighted mean. Restore the token index and the factor $N/T$ in the loss to obtain

$$
\begin{aligned}
m_t&=\sum_i f_i p_{ti},\\
\frac{\partial J}{\partial z_{tj}}
&=\frac NT p_{tj}(f_j-m_t).
\end{aligned}
$$

- In the **even batch**, every $f_i=1/3$, so $m_t=1/3$ and all derivatives vanish.
- In the **busy batch**, $f=(4,1,1)/6$. For t1, A gets probability 0.4. The other 0.6 goes to B and C, each with just one win. Therefore,

$$
\begin{aligned}
m_1&=0.4\tfrac46+0.6\tfrac16\\
   &=11/30,\\
\frac{\partial J}{\partial z_{1A}}
&=\tfrac36(0.4)(\tfrac46-\tfrac{11}{30})\\
&=0.06.
\end{aligned}
$$

Gradient descent on this term alone would lower busy A’s score. In training we also multiply by $\alpha$ and add the main task’s gradient. A can still rank first after a small decrease.

**Try another counterexample.** With two experts and four tokens, assign probabilities 0.51, 0.51, 0.51 and 0.01 to A. B gets the rest. A wins three times but has mean probability just 0.385. Substitution gives

$$
\begin{aligned}
J/2&=0.75\times0.385\\
&\quad+0.25\times0.615,\\
J&=0.885.
\end{aligned}
$$

That is below the value of 1 for a perfectly even split. The uniform value is a useful reference point. It cannot serve as a universal lower bound.

## Should changing the ranking also change the weights? { #research }

Return to the first three experts and hold **top-2** fixed. Make a fresh assumption that B was too busy and C too idle in previous batches. Subtract $\delta$ from B’s ranking score, add $\delta$ to C’s and leave A alone. This direction comes from hypothetical past loads, independent of the six rows above.

<div data-moe="bias"></div>

At the top, $s$ is the original score and $b$ the bias. The outlined $s+b$ entries select the pair. The $g$ row gives the final gates. The middle graph plots our output coordinate against the bias magnitude. Switch buttons to inspect the gates under each rule.

- **0.04.** B ranks at 0.26 and C at 0.24. A and B still win. The solid purple curve uses original scores for weighting, so the output stays at 1. The dashed orange curve also puts the bias into the weights and already reads about 1.186.
- **0.05.** Both rank at 0.25. This example breaks ties alphabetically, keeping B. The filled point is the actual value. The open point shows the limiting value for a tiny increase. Tie rules vary across implementations.
- **0.06.** C replaces B. The solid curve normalizes the original scores of 0.60 for A and 0.20 for C. Their weights become $3/4$ and $1/4$, and the result jumps to $3\times3/4+7\times1/4=4$.

Even a bias used only for ranking can change the output. With fixed raw scores and expert outputs, **the solid curve is flat until the selected pair changes**. At that point different scores enter the denominator. The dashed curve is our counterfactual. In general a shifted score could even be negative, making it unsuitable as a nonnegative weight.

<div class="ai-quiz" role="group" aria-label="Ties in expert selection">
  <strong>At bias 0.05, use the bias only for ranking. What output do we get if a tie now favors C over B?</strong>
  <button type="button" data-why="That keeps B on a tie. The new rule changes which expert gets the second slot.">1</button>
  <button type="button" data-why="This averages the two outcomes. The rule chooses a single winner deterministically.">2.5</button>
  <button type="button" data-correct="true" data-why="A and C win. Normalize their original scores 0.60 and 0.20 to 3/4 and 1/4. Weight the outputs 3 and 7 with those shares.">4</button>
  <output aria-live="polite"></output>
</div>

### Can the adjustment overshoot?

The bottom of the diagram calls our “ball” token u and adds two more tokens, v and w. The curves above track only u. The bottom counts requests from all three. Hold their original scores fixed.

| Token | A | B | C |
| --- | ---: | ---: | ---: |
| u | 0.60 | 0.30 | 0.20 |
| v | 0.60 | 0.45 | 0.15 |
| w | 0.10 | 0.80 | 0.50 |

Two selections per token make six requests, or two per expert under perfect balance. Suppose we repeat this batch with frozen networks. After each batch, decrease the bias of overloaded experts, increase it by the same amount for underused experts and leave it unchanged for anyone with exactly two requests.

1. Choose **0.00**. A, B and C receive 2, 3 and 1 requests. B needs a decrease and C an increase.
2. Use a step of **0.06**. Only u changes its pair next time. Everyone receives two requests, so the biases can stay there.
3. Start from zero again with a step of **0.20**. Both u and v switch. Loads become 2, 1 and 3. The next update goes exactly the other way, bringing the biases back to zero. Repeat and the system oscillates between those endpoints.

This counterexample exaggerates the feedback. Real training batches and network weights also change. Switch the weighting rule and the counts stay put because both curves select the same pairs.

### Compare the papers with the implementation

[DeepSeekMoE Figure 2 and §§3.1–3.2](https://arxiv.org/pdf/2401.06066#page=5) split wide experts into smaller ones by reducing intermediate width, while allowing more of them to run. Some experts become shared and run for every token. Equations (9)–(11) use softmax scores for routed experts. [The 16B model in §5.1.2](https://arxiv.org/pdf/2401.06066#page=15) uses **two shared experts plus six of 64 routed experts**.

[Equations (12)–(16) in the DeepSeek-V3 technical report](https://arxiv.org/pdf/2412.19437#page=8) use sigmoid for individual affinity scores. Consider one token and set aside grouping restrictions. With $e_i$ as each expert’s routing vector, the sequence is

$$
\begin{aligned}
s_i&=\sigma(x^\top e_i),\\
S&=\operatorname{TopK}_i(s_i+b_i),\\
g_i&=\frac{s_i}{\sum_{j\in S}s_j},\quad i\in S.
\end{aligned}
$$

Here TopK returns indices and unselected gates are zero. The solid line in the third diagram reproduces this selection and normalization order. The full layer also adds shared expert outputs and a residual connection. The [public inference code in Gate.forward](https://github.com/deepseek-ai/DeepSeek-V3/blob/main/inference/model.py#L535-L557) also filters expert groups, gathers original scores, normalizes them and finally multiplies by a scale of 2.5 from the [671B configuration](https://github.com/deepseek-ai/DeepSeek-V3/blob/main/inference/configs/config_671B.json). Our results of 1 and 4 are teaching values before scaling.

During training, [Algorithm 1 of Wang and colleagues](https://arxiv.org/pdf/2408.15664#page=4) uses completed batches to measure load. It decreases biases for overloaded experts and increases them for underused experts, affecting the next batch. The diagram lets us move the bias directly, skipping this update across batches. V3 uses biases as its main balancing mechanism while retaining a small **per-sequence auxiliary loss** against extreme imbalance within a sequence. [Section 4.2 of the report](https://arxiv.org/pdf/2412.19437#page=23) gives the sequence loss coefficient as 0.0001. The actual bias step was much smaller than in the diagram. It was 0.001 for the first 14.3 trillion training tokens and zero for the final 500 billion.

Measure balance and model quality separately. [Wang and colleagues’ Table 3](https://arxiv.org/pdf/2408.15664#page=7) compares updating by the sign of load error with updating by its magnitude and sign, both at rate 0.001. The latter reduced global maximum relative overload from 0.044 to 0.036 while validation perplexity went from 9.50 to 9.51. This small comparison does not establish significance. It illustrates why improving balance alone cannot guarantee better predictions.

Table 3 includes another run that uses both the magnitude and sign of the error, with an update rate of 0.0001. Its global maximum relative overload is 0.040 and its validation perplexity is 9.51.

<div class="ai-quiz" role="group" aria-label="Changing the update rate versus changing the rule">
  <strong>Keep the rule that uses both magnitude and sign. When the rate rises from 0.0001 to 0.001, by what percentage does global maximum relative overload fall from its starting value?</strong>
  <button type="button" data-correct="true" data-why="Under the same rule the metric falls from 0.040 to 0.036. (0.040 − 0.036) ÷ 0.040 = 10%. Both rows report validation perplexity of 9.51 at the precision shown.">10.0%</button>
  <button type="button" data-why="0.004 ÷ 0.036 uses the final value. It measures the increase needed to go from 0.036 back to 0.040.">11.1%</button>
  <button type="button" data-why="(0.044 − 0.036) ÷ 0.044 compares two different rules at rate 0.001. Here only the rate should change.">18.2%</button>
  <output aria-live="polite"></output>
</div>

### If 37 billion parameters are active, why does communication matter?

[DeepSeek-V3 §4.2](https://arxiv.org/pdf/2412.19437#page=22) reports 671 billion total parameters and 37 billion active per token. The first three layers use dense feed-forward networks. Subsequent MoE layers each run one shared expert plus eight of 256 routed experts. **8/256 measures the selection fraction among routed experts in one layer. 37/671 measures parameter use across the whole model.**

Check a more concrete quantity against the [official Expert implementation](https://github.com/deepseek-ai/DeepSeek-V3/blob/main/inference/model.py#L575-L589). Suppose input and output have width $d$ and the intermediate width is $m$. Two matrices take $d$ dimensions to $m$, and one maps back. Ignoring small terms such as biases, the matrices have $3dm$ weights.

An expert’s intermediate width is 2048. Adding one shared expert and eight selected experts gives $9\times2048=18432$, exactly the intermediate width of the dense feed-forward network in the configuration above. **Counting only these three linear projections**, the active matrix weight counts per token match. At $d=7168$, both require about 396 million multiply-accumulates per layer per token. Routing, elementwise operations, attention and data movement carry additional costs. Inactive weights still need storage.

When experts live on different devices, token representations have to reach those devices and the results have to be combined. Other devices may have to wait for one busy expert. [Page 10 of the V3 report](https://arxiv.org/pdf/2412.19437#page=10) describes node-limited routing and its no-token-dropping policy. The actual configuration sends a token to at most four nodes. The overflow behavior in the second diagram belongs to the Switch example. Dividing total parameters by active parameters does not predict an inference speedup.

### Reproduce the jump and the gradients in Python

This example uses only the standard library. The first five rows compare scores in integer hundredths so that floating-point roundoff cannot break the tie. They print the integer bias, selected pair, solid-line value and dashed-line value.

The final two rows print demand, skipped requests with two slots per expert, $J$ and the absolute value of the derivative. Adding $h$ to t1’s score for A **before** softmax is equivalent to multiplying its current probability by $e^h$ and normalizing the entire row again. Try both directions to verify 0.06 by a finite difference.

```python
from math import exp, isclose

def route(d, shifted=False):
    s = [60, 30, 20]
    rank = [60, 30 - d, 20 + d]
    top = sorted(range(3), key=lambda i: (-rank[i], i))[:2]
    source = rank if shifted else s
    z = sum(source[i] for i in top)
    values = [3, -3, 7]
    y = sum(source[i] * values[i] for i in top) / z
    return "".join("ABC"[i] for i in top), y

for d in (0, 4, 5, 6, 10):
    pair, y = route(d)
    print(d, pair, y, round(route(d, True)[1], 4))

busy = [[40, 35, 25], [40, 25, 35], [20, 60, 20],
        [40, 35, 25], [20, 20, 60], [40, 25, 35]]
even = [[45, 30, 25], [45, 25, 30], [20, 60, 20],
        [35, 40, 25], [20, 20, 60], [35, 25, 40]]

def probe(batch, h=0):
    # Perturb only the first logit of the first token.
    p = [[a / 100 for a in row] for row in batch]
    p[0][0] *= exp(h)
    p[0] = [v / sum(p[0]) for v in p[0]]
    wins = [row.index(max(row)) for row in p]
    load = [wins.count(i) for i in range(3)]
    means = [sum(col) / len(p) for col in zip(*p)]
    loss = 3 * sum(n * m for n, m in zip(load, means)) / len(p)
    return load, loss

h = 1e-5
for batch, expected in [(busy, 0.06), (even, 0)]:
    load, loss = probe(batch)
    skipped = sum(max(n - 2, 0) for n in load)
    grad = (probe(batch, h)[1] - probe(batch, -h)[1]) / (2*h)
    assert isclose(loss, 1) and abs(grad - expected) < 1e-8
    print(load, skipped, round(loss, 2), round(abs(grad), 4))
```

If you increase the perturbation from 0.00001 enough to change the winner, the two sides of the finite difference may use different experts. The measured change then crosses a routing boundary and no longer checks the local derivative for a fixed set of winners.

**AI Infra**　[How do layer and matrix splits compare with expert routing?](../INFRA/pipelinepp.md)
