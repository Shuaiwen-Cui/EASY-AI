# Must we recompute the prefix for every new token?

After “Cats / chase”, attention assigns **3/4** of its weight to “Cats”. Append “balls” and the new query gives “Cats” only **1/3**. If the share changes, how can we reuse any work from the first two positions? What should we discard if someone edits “Cats” to “Frogs”?

## Explore · Follow the 1 in the cache { #intuition }

Use the vocabulary and projections of the [miniature decoder](../BASICS/decoder.md). Feed “Cats”, “chase” and “balls” in order. Each time we want just the latest row. The incoming tokens are fixed so you can check the numbers without sampling.

Press **Reset**, then **Next** twice to reach **3/6**. Find the value $V=1$ beside “Cats” at the top. Find its weight $p=3/4$ underneath. Advance to **5/6**. Which number changed?

<div data-kvcache="trace">The attention output is 0.75 after “chase” and 1 after appending “balls”. Correct reuse agrees with recomputation.</div>

The top panel records the **key K** and **value V** at each position. Purple marks new writes. Teal marks entries carried over from the previous step. The lower panel shows scores, weights and contributions calculated for the current query $q$. A full bar means weight 1. Sum the last column to obtain the attention output $c$.

### Read two rows, then add a third

In [Causal attention](../LLM/index.md), a query asks which positions match, keys determine those matches, and values supply the content. Here a key and a value are each just one number, so the scale factor is 1. Write each token’s two input coordinates as $(a,b)$. The projections are

$$
\begin{aligned}
q&=b\\
K&=-b\ln 3\\
V&=a.
\end{aligned}
$$

| Token | $(a,b)$ | Query $q$ | Key $K$ | Value $V$ |
| --- | --- | ---: | ---: | ---: |
| Cats | $(1,0)$ | 0 | 0 | 1 |
| chase | $(0,1)$ | 1 | $-\ln 3$ | 0 |
| balls | $(2,0)$ | 0 | 0 | 2 |

**Row 1 reads “Cats”.** Only its own value is visible. It receives weight 1 and gives output 1. Keep the pair $(0,1)$. This is the first entry in the KV cache.

**Row 2 reads “chase”.** Write its key and value. Multiply the new query $q=1$ by each key. The scores are 0 and $-\ln 3$. Exponentiating gives 1 and $1/3$. Dividing by the sum gives the shares $3/4$ and $1/4$.

$$
c_2=\tfrac34\times1+\tfrac14\times0=0.75
$$

Even with value 0, “chase” takes part of the denominator. In the miniature decoder, 0.75 passes through a residual connection and a vocabulary readout before we obtain about 57.3% probability for “balls” as the next word.

**Row 3 reads “balls”.** Following [Sampling](../BASICS/30.md), first select “balls” and then feed it back to the model. Only now do we have the third K/V pair. The new query $q=0$ gives three zero scores. All three exponentials equal 1, giving a simple average.

$$
c_3=\frac{1+0+2}{3}=1.
$$

**The first entry kept its value 1 and key 0.** The new query decides how much of the weight “Cats” gets. A standard KV cache has no need to retain old queries or old attention probabilities.

Even if we set the third query to 1 again, we cannot copy the old probabilities. The exponentials would be $1,1/3,1$. The first two are still in a ratio of 3 to 1, but “Cats” now gets $3/7$. The new position changed the denominator.

### Edit a word and locate the error

Choosing a case pauses on the last step. Use Back to review it or Play to watch from the start.

- **Cats · bugs.** The last value changes from 2 to −2. Both old K/V pairs remain valid. All three weights are still one third. The new output is $(1+0-2)/3=-1/3$.
- **Frogs · stale.** Change the subject after row 2. The input now says “Frogs”, but the red 1 came from “Cats”. Both have key 0. All three weights look correct, yet the output is still 1.
- **Frogs · rebuild.** The value for “Frogs” should be −1. Rebuilding gives $(-1+0+2)/3=1/3$. Identical attention maps can produce different outputs.

<div class="ai-quiz" role="group" aria-label="Check the cached quantities">
  <strong>Why can’t we use 0.75 as the average over the first two positions in the “balls” row?</strong>
  <button type="button" data-why="After appending “balls”, the first key remains 0 and the second remains −ln 3. Both keys can still be matched.">Both old keys must change</button>
  <button type="button" data-correct="true" data-why="The old query weighted those positions in a 3 to 1 ratio. The new zero query gives a 1 to 1 ratio. The old average alone cannot recover the average under the new ratio.">The new query changes the relative weights of the old positions</button>
  <button type="button" data-why="A weighted average can include values of 2, 1 and 0 together.">The new value exceeds 1 so it cannot enter the average</button>
  <output aria-live="polite"></output>
</div>

## Derive · How much storage buys how much reuse? { #derive }

### Why is an unchanged prefix safe to reuse?

In our one-layer example, the first cell gets K/V from its own embedding. Now imagine a second layer storing the key for “chase”. Its input already includes information about the subject from layer one. Changing the subject can change the second-layer key for “chase” even if that token stays put.

Now append only at the end. Assume the old tokens, positions, visibility rules and model parameters stay fixed, with no random perturbations at inference. In the first layer, the causal mask keeps old positions from seeing the new token, so their outputs stay fixed. The next layer receives the same old inputs and again gives the same old outputs. Repeat across layers to see why we can keep old K/V entries **at each layer**.

After an edit, a conservative approach is to recompute the suffix starting at the first changed position. The animation even recomputes “chase” after replacing the first token. This is more than our one-layer example needs, but covers the multilayer dependency above. When comparing implementations, mathematically equivalent calculations can differ in the last few digits due to floating-point summation order.

### Three appends versus a single prefill

The first diagram feeds three positions one at a time. Its last readout counts **new K/V pairs produced** for one head in one layer. On the left is the cumulative count with caching. On the right is the count from recomputing the entire prefix each time.

| Tokens seen | Reused now | New now | From scratch |
| ---: | ---: | ---: | ---: |
| 1 | 0 | 1 | 1 |
| 2 | 1 | 1 | 2 |
| 3 | 2 | 1 | 3 |

Ordinary appends give 3 pairs versus 6. Rebuilding after the edit produces $1+1+3=5$ pairs in total. **When the entire prompt is available, it is usually processed in parallel to populate the caches. This is prefill.** We split the first two positions to show what each append saves.

Follow `prev_K` and `prev_V` through the [incremental decoding pseudocode in Shazeer, 2019, Section 2.4](https://arxiv.org/pdf/1911.02150#page=4). The $m$ old positions become $m+1$. This is a logical append. An implementation can write directly into a free slot.

Suppose $P$ positions are already cached and we feed $D$ additional tokens one at a time. During those appends one KV head in one layer adds only $D$ pairs. Each query head still matches against all visible positions, including its own. The number $S_D$ of scores per query head is

$$
\begin{aligned}
S_D&=\sum_{j=1}^{D}(P+j)\\
&=DP+\frac{D(D+1)}2.
\end{aligned}
$$

The original $P$ positions are read $D$ times. The number of new positions grows from 1 to $D$. Pairing first and last gives an average of $(D+1)/2$ new positions per step. If “Cats” is the prompt, the next two inputs require $2+3=5$ scores.

Caching saves repeated projections of old positions. **Full attention still reads an increasingly long history at each step.** [Blockwise attention](attention.md) can normalize as it reads to avoid a large intermediate table for the current calculation. The next query needs fresh matches, so the earlier keys and values still matter.

### Do eight query heads need eight sets of keys and values?

Imagine eight queries reading the same passage at once. Multi-head attention (MHA) gives each its own K/V heads. Grouped-query attention (GQA) lets a group of queries share one K/V pair of heads. One pair for all eight gives multi-query attention (MQA).

The second diagram compares four model architectures. **Select GQA-2 and choose Q5 in the Trace menu.** Purple marks the selected path and teal marks its group mates. Do Q5 and Q4 read the same group? Change the number of tokens from 1024 to 4096. The bars use the current MHA footprint as their common scale. To compare different lengths, read the numbers at the right.

<div data-kvcache="heads">With 16 layers, 64 dimensions per head, 2 bytes per number and one sequence of 1024 positions, 8, 4, 2 and 1 KV heads use 32, 16, 8 and 4 MiB respectively.</div>

The 2 in GQA-2 means **two groups**. Q1 through Q4 read group one. Q5 through Q8 read group two. Each query still computes its own scores. The bottom-right count is for **one sequence, one layer and one new row**. The $N$ visible positions include the new position. This count is always $8N$, regardless of the number of groups or the batch size.

### From one position to a batch

Suppose each layer has $G$ KV heads. Keys and values both have dimension $d$, and each number takes $b$ bytes. One position in one layer has $Gd$ key components and just as many value components. Let there be $L$ layers and $B$ independent sequences without shared storage, each with $N$ stored positions.

$$
\begin{aligned}
M_{\mathrm{token}}&=2LGdb\\
M_{\mathrm{batch}}&=BNM_{\mathrm{token}}
\end{aligned}
$$

The first line counts bytes for one position across all layers. The leading 2 accounts for both K and V. The diagram fixes $L=16,d=64,b=2$. For $G=2$, calculate a single position first.

$$
\begin{aligned}
M_{\mathrm{token}}&=2\times16\times2\\
&\quad{}\times64\times2\\
&=8192\,\mathrm{bytes}
\end{aligned}
$$

One sequence of 1024 tokens needs $8192\times1024$ bytes. At $2^{20}$ bytes per MiB that is exactly **8 MiB**. Multiply both length and batch size by four. The total rises sixteenfold to **128 MiB**. Switch to MHA and it becomes **512 MiB**.

<div class="ai-quiz" role="group" aria-label="Check memory and score counts">
  <strong>For one sequence of 1024 positions, change MHA to GQA-2. How much KV memory and how many scores per new row in one layer?</strong>
  <button type="button" data-why="There are 2 sets of keys and values but still 8 queries. Each query compares 1024 positions.">8 MiB and 2048 scores</button>
  <button type="button" data-why="This counts keys alone. Values need just as much space.">4 MiB and 8192 scores</button>
  <button type="button" data-correct="true" data-why="The KV head count drops from 8 to 2 and the cache from 32 to 8 MiB. Each of 8 query heads scores 1024 positions.">8 MiB and 8192 scores</button>
  <output aria-live="polite"></output>
</div>

The formula counts live KV data only. Model weights, temporary tensors, replication across devices and memory allocation also affect actual usage. Consider the block management in [Kwon et al., 2023, Section 4.2](https://arxiv.org/pdf/2309.06180#page=5). With four positions per block, nine positions require three blocks, leaving three slots unused in the last one. Paging changes how data is stored. Grouping changes how many K/V sets each position stores. Both can be used together.

## Research · Does merging two heads preserve both outputs? { #research }

### Read Figure 2, then try the conversion

[Ainslie et al., 2023, Section 2.2 and Figure 2](https://aclanthology.org/2023.emnlp-main.298.pdf#page=2) divide query heads into $G$ groups, each sharing one key head and one value head. To convert a trained MHA model, the authors **average the key projection matrices and the value projection matrices separately within each group**, then continue training. We isolate the initialization step.

Switch to a two-position, two-query example. Merging both heads into one group gives MQA, the single-group case of GQA. The inputs at those positions are 1 and 0. A key projection simply multiplies each input by one number, making it easy to inspect the resulting keys. Start with queries $+1,-1$, key projection coefficients $\ln 9$ and 0, and value projection coefficients both equal to 1.

<div data-kvcache="pool">The two heads read 0.9 and 0.5 before pooling. Sharing keys and values changes the outputs to 0.75 and 0.25.</div>

At the top are the two original sets of projections. Their pooled version sits in the middle. At the bottom are the two reads with sharing. Bar length $p_1$ is the probability assigned to the first position. With values $(1,0)$ the output $c$ happens to equal $p_1$.

**Before pooling.** The left scores are $(\ln9,0)$ with exponentials $(9,1)$, so position one gets $9/10$. On the right both keys are zero and each position gets half.

**After pooling.** The mean key projection coefficient is $(\ln9+0)/2=\ln3$, so both heads read keys $(\ln3,0)$. Write the probability on position one as a function $p_1(q)$ and substitute the two queries.

$$
\begin{aligned}
p_1(+1)&=\frac{3}{3+1}=0.75\\
p_1(-1)&=\frac{1/3}{1/3+1}=0.25.
\end{aligned}
$$

This explains how the second diagram can still have eight attention distributions. Two heads sharing keys and values can focus on different positions.

### Three changes, one at a time

Each button changes one condition from the “Opposite queries” case.

1. **Same query.** Set the right query to $+1$ too. The old outputs average to $(0.9+0.5)/2=0.7$. Pooling projections before softmax gives 0.75. Even identical queries do not make output averaging equivalent to projection averaging.
2. **Same projections.** Set the right key projection to $\ln9$. The two K/V projections already match, so averaging leaves them intact. The outputs remain 0.9 and 0.1. This is a special case of lossless merging.
3. **V differs too.** Set the right value projection to 3. The first shared value becomes 2 and the left output becomes $0.75\times2=1.5$. The weights remain probabilities. The output can exceed 1.

### What did the paper measure?

Return to [Table 1 and the timing protocol in Section 3.1](https://aclanthology.org/2023.emnlp-main.298.pdf#page=3). Locate the three T5-XXL rows. Check the reported inference time per sample per TPUv4 chip and the column labeled Average.

| Architecture | Time (s) | Average score |
| --- | ---: | ---: |
| MHA-XXL | 1.51 | 47.2 |
| GQA-8-XXL | 0.28 | 47.1 |
| MQA-XXL | 0.24 | 46.6 |

The paper averages different metrics for summarization, translation and question answering. A score of 47.1 does not mean 47.1% of answers were correct. The GQA-8 and MQA models received additional training equal to 5% of the original pretraining steps. GQA-8 here means eight groups. Our second diagram fixes eight query heads in total.

Look at two summarization columns in Table 1. On PubMed and MultiNews respectively, MHA-XXL scored 47.5 and 46.9 on ROUGE-1, while GQA-8-XXL scored 47.7 and 47.2. Higher scores are better on both.

<div class="ai-quiz" role="group" aria-label="Recomputing the average for your tasks">
  <strong>Suppose you only need these two summarization tasks and weight them equally. Using the displayed scores, how does the mean change when you switch from MHA-XXL to GQA-8-XXL?</strong>
  <button type="button" data-why="47.1 − 47.2 uses the overall average across tasks. Both of the selected columns show gains.">Down 0.10 points</button>
  <button type="button" data-correct="true" data-why="The gains are 0.2 and 0.3 points. The equal-weight mean is (0.2 + 0.3) ÷ 2 = 0.25, moving in the opposite direction from the overall average.">Up 0.25 points</button>
  <button type="button" data-why="0.2 + 0.3 adds the two gains. Each carries half the weight, so divide the sum by 2.">Up 0.50 points</button>
  <output aria-live="polite"></output>
</div>

The authors timed eight TPUs using the largest batch size that fit up to 32 per TPU, optimizing parallelization separately for each model. The reported seconds do not give single-token latency, and the diagram’s byte ratios cannot predict a speedup on their own.

**What could you test next?** Fix the inputs and compare per-layer outputs from cached and full-prefix computation. Separately vary the head grouping and record task scores before and after continued training. To investigate speed, hold hardware, batch size, numerical precision and input and output lengths fixed. Time prompt prefill and incremental decoding separately. As the sequence grows, how much does a smaller KV footprint reduce the wait per step?

### Reproduce all three experiments with the standard library

The first two loops compare appending and recomputing row by row. Then we deliberately leave the old value for “Cats” to expose the divergence after the edit. Finally we calculate cache sizes and check the pooling counterexample in the third diagram. The script reproduces these small mathematical examples. Training and timing the paper’s models are outside this experiment.

```python
from math import exp, log, isclose

# One-dimensional heads. Each token stores (a, b).
cat, frog, chase = (1, 0), (-1, 0), (0, 1)
ball, bug = (2, 0), (-2, 0)

def project(token):
    a, b = token
    return (-b * log(3), a)

def read(q, pairs):
    scores = [q * k for k, v in pairs]
    top = max(scores)
    weights = [exp(s - top) for s in scores]
    return sum(w * v for w, (k, v) in zip(weights, pairs)) / sum(weights)

def fresh(tokens):
    return read(tokens[-1][1], [project(t) for t in tokens])

for last in (ball, bug):
    tokens = [cat, chase, last]
    cache, outputs = [], []
    for i, token in enumerate(tokens):
        cache.append(project(token))
        c = read(token[1], cache)
        assert isclose(c, fresh(tokens[:i+1]))
        outputs.append(round(c, 4))
    print("rows", outputs)

stale = [project(t) for t in (cat, chase, ball)]
bad = read(ball[1], stale)
good = fresh([frog, chase, ball])
assert isclose(bad, 1) and isclose(good, 1/3)
print("edit", round(bad, 4), round(good, 4))

def mib(groups, n=1024, batch=1):
    return 2 * 16 * batch * n * groups * 64 * 2 / 2**20

print("MiB", [mib(g) for g in (8, 4, 2, 1)])
assert mib(2, 4096, 4) == 128

def head(q, key):
    return read(q, [(key, 1), (0, 0)])

k1, k2 = log(9), 0
pooled = (k1 + k2) / 2
before = [head(1, k1), head(-1, k2)]
after = [head(q, pooled) for q in (1, -1)]
print("heads", [round(v, 4) for v in before + after])
# Same query in both heads. Pooling outputs is a different operation.
mean = (head(1, k1) + head(1, k2)) / 2
assert isclose(mean, 0.7) and isclose(after[0], 0.75)
assert not isclose(mean, after[0])
```

**Another question**　[Can a wrong draft still give the target distribution?](speculative.md)

**AI Infra**　[How much capacity is stranded across variable-length requests?](../INFRA/paging.md)
