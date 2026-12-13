# Active learning and query value

Active learning selects which label to request next. A query that best resolves parameter uncertainty need not reduce average prediction loss the most.

## Version space of a monotone threshold { #intuition }

$$
y(x)=\mathbf1[x>k]
$$

Let $x=1,\ldots,7$ with label $y=\mathbf1[x>k]$ and unknown integer $k$ from 0 through 7. Each label eliminates the thresholds inconsistent with it.

<div data-acquire="ask">For k=5 a sequential search from 1 takes six queries. Querying 4, 6 and 5 takes three.</div>

Solid frames mark actual queries. Other colored labels follow by monotonicity. Compare the number of feasible thresholds after each query.

| Query | Label | Remaining thresholds |
| --- | --- | --- |
| 4 | 0 | 4, 5, 6, 7 |
| 6 | 1 | 4, 5 |
| 5 | 0 | 5 |

Why can two tests never guarantee success? There are eight possible cuts. Each test has two outcomes, giving at most $2^2=4$ answer sequences in two tests. Three tests allow eight. Splitting the possibilities in half each time attains this bound. See [binary search for a threshold in Dasgupta, Figure 1](https://cseweb.ucsd.edu/~dasgupta/papers/greedy.pdf#page=2).

Start at 1. Label 1 identifies $k=0$ immediately. Label 0 leaves seven possibilities. Binary search minimizes the worst-case query count.

<div class="ai-quiz" role="group" aria-label="With noisy labels, 5 may be positive and 6 negative. Do three queries still guarantee identification?">
  <strong>With noisy labels, 5 may be positive and 6 negative. Do three queries still guarantee identification?</strong>
  <button type="button" data-why="One noisy response can exclude the true threshold.">Yes</button>
  <button type="button" data-correct="true" data-why="The elimination argument assumes noise-free monotone labels.">No</button>
  <output aria-live="polite"></output>
</div>

## Is the most uncertain setting the most useful one? { #derive }

Give all eight thresholds equal prior mass. With one query left, compare expected reductions in classification risk under the deployment frequencies.

<div data-acquire="risk">Use setting 6 ten times and all others once each. Across eight possible boundaries there are 128 decisions. Without a test there are 34 mistakes. Testing 4 leaves 26, and testing 6 leaves just 10.</div>

The first strip shows the two possible answers. The middle pairs of bars count errors at each setting before and after the test. The last plot changes the meaning of the horizontal axis. **Each bar spends your only test on that setting**. Shorter is better.

### Why does setting 4 give the most information?

Setting $j$ is positive exactly when $k<j$. There are $j$ such boundaries, so the probability of a positive is $p=j/8$. The [entropy](../BASICS/information.md) of this binary answer in bits is

$$
\begin{aligned}
H&=-p\log_2 p\\
 &\quad-(1-p)\log_2(1-p).
\end{aligned}
$$

The answer is deterministic given $k$. Its entropy therefore equals the information the answer gives us about the cut. Setting 4 has an even split and supplies one bit. Setting 6 is positive with probability $6/8$ and supplies only about 0.8113 bits.

### Why can testing 6 prevent more errors?

For each input count positive and negative labels under the eight hypotheses. Majority voting minimizes error. At position 6 there are six positive and two negative cases. With weight 10 this gives $2\times10=20$ weighted errors.

Press **Reset** to give setting 6 ten uses.

1. **Query 4**. A positive forces position 6 positive. A negative leaves four hypotheses evenly split at 6. That column still contributes 20 errors. The total falls from 34 to 26.
2. **Query 6**. All 20 errors there disappear. A positive leaves $k=0,\ldots,5$ and 1, 2, 3, 2, 1 errors across the first five columns. A negative leaves $k=6,7$ and one error at 7. The total is 10.

Let $w_i$ be the usage frequency at position $i$ and $S$ the thresholds consistent with current observations. Count the thresholds $n_i$ assigning a positive label at $i$. Weighting the minority counts gives the minimum total number of errors.

$$
\begin{aligned}
n_i&=\sum_{k\in S}\mathbf{1}[k<i],\\
d_i&=\min(n_i,|S|-n_i),\\
C(S)&=\sum_{i=1}^7 w_i d_i.
\end{aligned}
$$

Testing setting $j$ divides the cuts into $S_+=\{k:k<j\}$ and $S_-=\{k:k\ge j\}$. Divide by the total number of uses across all eight worlds to get the average error rate after testing

$$
R(j)=\frac{C(S_+)+C(S_-)}
{8\sum_{i=1}^7 w_i}.
$$

The numerator already counts each cut once. If you computed separate error rates for the two groups instead, weight them by $j/8$ and $(8-j)/8$. Averaging them equally would usually give the wrong answer.

<div class="ai-quiz" role="group" aria-label="Change usage alone">
  <strong>Mirror the most frequent setting from 6 to 2 and keep everything else fixed. Which answer gives the most information? Which test leaves the fewest mistakes?</strong>
  <button type="button" data-why="Only usage changed. Each of the eight cuts is still equally likely. Setting 2 is positive with probability 2/8.">Both at 2</button>
  <button type="button" data-why="Setting 4 still halves the possibilities. Clearing the tenfold column in the middle plot saves more errors.">Both at 4</button>
  <button type="button" data-correct="true" data-why="The cut distribution stays fixed. Setting 4 still gives one bit. After reflection, the minimum of 10 errors occurs when you test 2.">Most information at 4, fewest errors at 2</button>
  <output aria-live="polite"></output>
</div>

These rules ask different questions. How much does the answer tell me? How many mistakes will I make on my task after I know it? [Roy and McCallum, algorithm on page 3](https://groups.csail.mit.edu/rrg/papers/icml01.pdf#page=3) consider possible labels for each candidate and estimate the updated model’s loss on other examples. Here we can enumerate eight worlds and also count the benefit of using the tested setting again.

**Do unlabeled data always help?** Track the first error through [semi-supervised learning](../MACHINE_LEARNING/pseudolabel.md) and identify which predictions it changes.

## Selective labeling and importance weighting { #research }

Freeze the decision threshold at 4 and the true threshold at 6. Errors occur at 5 and 6 only. Under a uniform target distribution the true risk is $2/7$. What does the empirical average estimate under selective sampling?

<div data-acquire="audit">Of 14 equal-mass units, five correspond to position 5 and one to position 6. The raw error is 6/14. The weighted mean is 2/7.</div>

Each cell represents sampling mass 1/14. Numbers identify input positions and crosses indicate errors. Move the slider to compare weighted contributions.

Positions 5 and 6 have sampling probabilities $5/14$ and $1/14$. Averaging the errors directly gives $6/14=3/7$, above target risk.

### Why can importance weights exceed 1?

Let $a_i$ cells represent position $i$, with sampling probability $q_i=a_i/14$ and error indicator $\ell_i$. With $q_i>0$ throughout the target support, use the ratio of target to sampling probability as the weight.

$$
\begin{aligned}
Z_i&=\frac{1/7}{q_i}\ell_i
=\frac{2\ell_i}{a_i},\\
\mathbb E_q[Z]&=\sum_i q_i Z_i
=\frac17\sum_i\ell_i.
\end{aligned}
$$

Five cells for position 5 contribute 0.4 each. One cell for position 6 contributes 2. Their sum is 4 and the average over 14 cells is $2/7$. A single weighted contribution can exceed 1, so a finite-sample mean can too.

| Draws | Raw error | Adjusted mean | Single-draw variance |
| --- | ---: | ---: | ---: |
| Even | 2/7 | 2/7 | 0.2041 |
| Favor 4, 5 | 3/7 | 2/7 | 0.2612 |
| Favor 5, 6 | 9/14 | 2/7 | 0.0469 |

All three weighted estimates have the same expectation but different variances. Favoring 4 and 5 makes 6 rare and heavily weighted, increasing variance. Favoring 5 and 6 concentrates labels in the error region and reduces variance. Choose the design before observing those labels.

<div class="ai-quiz" role="group" aria-label="Settings never sampled">
  <strong>Select “Only 4, 5”. Both labels are negative. Do these observations determine the equal-use error rate across all seven settings?</strong>
  <button type="button" data-correct="true" data-why="Change true k. At 5 the model misses one setting and at 6 it misses two. Every ticket you can draw looks identical in the two worlds.">No, at least two worlds fit the observations</button>
  <button type="button" data-why="Half the tickets being wrong describes this draw. Setting 6 has probability zero and cannot be recovered by weighting.">Yes, half of the settings are wrong</button>
  <button type="button" data-why="The ordering tells us 1 through 4 must be dark, but the cutoff above 5 remains unknown.">Yes, monotonicity fills in the rest</button>
  <output aria-live="polite"></output>
</div>

### Look for two denominators in the papers

- [Roy and McCallum, Figure 3](https://groups.csail.mit.edu/rrg/papers/icml01.pdf#page=7) take six job categories in turn, distinguishing one from the other five. Each category has ten trials before averaging. The caption reports 82% accuracy after 5 documents for the entropy-reducing method and 36 for each alternative. The comparison counts documents needed to reach the same accuracy on this task. This method considers entropy on other examples after an update, distinct from just the candidate’s own entropy.
- [Kossen et al., Figure D.1](https://arxiv.org/pdf/2103.05331#page=19) study evaluation of a fixed model. Check whether the horizontal axis counts draws or newly labeled examples. Replacement can draw the same example twice. Then inspect [equation (19)](https://arxiv.org/pdf/2103.05331#page=18). It divides by the sum of weights. Our estimator divides by the number of draws. Active testing in the main paper samples without replacement, so the remaining pool and step probabilities change. Our ticket formula cannot be transferred directly.

### Check every outcome without random numbers

Use only the Python standard library. The first two rows compare the cost of learning all settings. The next three try every possible first test for “Even”, “6 ×10” and “2 ×10”. The last part checks weighted means and variances with exact fractions.

```python
from fractions import Fraction as F

cuts = range(8)
levels = range(1, 8)

def search(k, split):
    left = list(cuts)
    tests = []
    while len(left) > 1:
        j = left[len(left)//2] if split else left[1]
        tests.append(j)
        left = [b for b in left if (b < j) == (k < j)]
    assert left == [k]
    return tests

for split in (False, True):
    costs = [len(search(k, split)) for k in cuts]
    print(costs, F(sum(costs), 8))

def mistakes(possible, usage):
    total = 0
    for i, count in zip(levels, usage):
        on = sum(k < i for k in possible)
        total += count * min(on, len(possible) - on)
    return total

for busy in (None, 6, 2):
    usage = [10 if i == busy else 1 for i in levels]
    after = []
    for j in levels:
        groups = [[k for k in cuts if (k < j) == y]
                  for y in (True, False)]
        after.append(sum(mistakes(g, usage) for g in groups))
    print(mistakes(cuts, usage), after)

def audit(counts, k):
    m = sum(counts)
    if min(counts) == 0:
        return "missing"
    raw, corrected = [], []
    for i, n in zip(levels, counts):
        loss = int((i > 4) != (i > k))
        raw += [loss] * n
        corrected += [F(m*loss, 7*n)] * n
    mean = sum(corrected)/m
    assert mean == F(abs(k-4), 7)
    var = sum((u-mean)**2 for u in corrected)/m
    return F(sum(raw), m), mean, var

for counts in ([2]*7, [1,1,1,4,5,1,1], [1,1,1,1,4,5,1]):
    for k in cuts:
        audit(counts, k)
    print(*audit(counts, 6))
print(audit([0,0,0,7,7,0,0], 6))
```

First check for `34 [30, 28, 26, 26, 17, 10, 21]`. Change the usage weight from 10 to 1. Testing 3, 4 or 5 leaves eight errors. The highest-entropy setting 4 now shares first place. Finally replace the “Only 4, 5” ticket counts with `[1,1,1,4,4,2,1]`. Predict the contribution of one ticket for 6, then check with `audit`. Two tickets contribute 1 each. The extreme value 2 disappears.

[Keep test information out of training](../BASICS/03.md) · [Entropy and cross-entropy](../BASICS/information.md) · [Who gets randomized?](../BASICS/36.md#randomization)
