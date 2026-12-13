# With one test, should you pick the most uncertain setting?

A lamp has seven brightness settings numbered 1 through 7. Below a certain setting, it stays completely dark. Assume that **once the lamp lights up, every higher setting works too**. Each test takes a minute. Must we budget seven minutes to learn how the whole lamp behaves?

Think of each setting as an unlabeled example and each test as asking a person to supply a label. **Active learning** lets a model use the answers so far to choose which example to ask about next.

## Seven blanks in three tests { #intuition }

Let $k$ count the dark settings. If $k=5$, the first five stay dark and the last two light up. If $k=0$, they all light up. You choose **True k**. Both methods have to work from their own test results.

<div data-acquire="ask">At k = 5, working up from setting 1 takes six tests to find the first light. Testing 4, 6 and 5 reveals all seven labels in three tests.</div>

Press **Reset** and look at the borders in the lower panel. A solid outline marks an answer that cost a minute. A lamp without that outline can already have color if we can infer its label from the ordering. The row marked $k$ tracks the remaining possible boundaries. Press plus to follow the steps.

| Test | Result | Remaining k |
| --- | --- | --- |
| 4 | Off | 4, 5, 6, 7 |
| 6 | On | 4, 5 |
| 5 | Off | 5 |

Why can two tests never guarantee success? There are eight possible cuts. Each test has two outcomes, giving at most $2^2=4$ answer sequences in two tests. Three tests allow eight. Splitting the possibilities in half each time attains this bound. See [binary search for a threshold in Dasgupta, Figure 1](https://cseweb.ucsd.edu/~dasgupta/papers/greedy.pdf#page=2).

Change **First test** to 1. If it lights up, one question settles everything. Otherwise seven possibilities remain. Minimizing the worst case and betting on one specific outcome can lead to different choices.

<div class="ai-quiz" role="group" aria-label="What does monotonicity buy us?">
  <strong>Setting 6 has its own faulty contact. Even if 5 lights up, 6 can stay dark. Can we still rely on the three-test guarantee?</strong>
  <button type="button" data-why="Testing 4 first splits the original eight possibilities. One cut k can no longer represent all allowed patterns.">Yes, just ask 4 first</button>
  <button type="button" data-correct="true" data-why="Even a confirmed light at 5 can leave 6 unresolved. Some labels we once inferred no longer follow.">No, the inference rule has changed</button>
  <button type="button" data-why="Only 6 has the extra fault. The other six settings retain their order. Test the exceptional setting separately.">All seven tests are now necessary</button>
  <output aria-live="polite"></output>
</div>

## Is the most uncertain setting the most useful one? { #derive }

Take a fresh lamp. Each of the eight values of $k$ is **equally likely**. This time there is enough time for just one test. Afterward, predict whether each setting will light up for other users. Lose one point per mistake. You can update every prediction after seeing the answer. Should your choice depend on which setting they use most?

<div data-acquire="risk">Use setting 6 ten times and all others once each. Across eight possible boundaries there are 128 decisions. Without a test there are 34 mistakes. Testing 4 leaves 26, and testing 6 leaves just 10.</div>

The first strip shows the two possible answers. The middle pairs of bars count errors at each setting before and after the test. The last plot changes the meaning of the horizontal axis. **Each bar spends your only test on that setting**. Shorter is better.

### Why does setting 4 give the most information?

Setting $j$ lights up exactly when $k<j$. There are $j$ such boundaries, so the probability of light is $p=j/8$. The [entropy](../BASICS/information.md) of this binary answer in bits is

$$
\begin{aligned}
H&=-p\log_2 p\\
 &\quad-(1-p)\log_2(1-p).
\end{aligned}
$$

The answer is deterministic given $k$. Its entropy therefore equals the information the answer gives us about the cut. Setting 4 has an even split and supplies one bit. Setting 6 lights up with probability $6/8$ and supplies only about 0.8113 bits.

### Why can testing 6 prevent more errors?

Count the lit and dark outcomes at each setting across the eight possible worlds. To minimize average mistakes, guess the majority and break ties either way. Setting 6 lights up in six worlds and stays dark in two. Guess on and miss twice. Use it ten times in each world and that column accounts for $2\times10=20$ errors.

Press **Reset** to give setting 6 ten uses.

1. **Test 4**. When it lights up, 6 is certainly on. When it stays dark, $k$ is one of 4, 5, 6 or 7. At setting 6 this gives two lit and two dark outcomes. This column still contributes 20 mistakes overall. Other settings benefit and the total falls from 34 to 26.
2. **Move the slider to 6**. All 20 mistakes at 6 disappear. A light leaves six cuts, $k=0$ through $5$. Settings 1 to 5 contribute 1, 2, 3, 2 and 1 errors respectively. Darkness leaves $k=6,7$, with one possible mistake at setting 7. Total remaining errors come to 10.

Try it on paper. Let $w_i$ count uses of setting $i$ and $S$ be the surviving cuts. Let $n_i$ count the cuts in this set that light up setting $i$. The minimum total number of mistakes over those worlds is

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
  <button type="button" data-why="Only usage changed. Each of the eight cuts is still equally likely. Setting 2 lights up with probability 2/8.">Both at 2</button>
  <button type="button" data-why="Setting 4 still halves the possibilities. Clearing the tenfold column in the middle plot saves more errors.">Both at 4</button>
  <button type="button" data-correct="true" data-why="The cut distribution stays fixed. Setting 4 still gives one bit. After reflection, the minimum of 10 errors occurs when you test 2.">Most information at 4, fewest errors at 2</button>
  <output aria-live="polite"></output>
</div>

These rules ask different questions. How much does the answer tell me? How many mistakes will I make on my task after I know it? [Roy and McCallum, algorithm on page 3](https://groups.csail.mit.edu/rrg/papers/icml01.pdf#page=3) consider possible labels for each candidate and estimate the updated model’s loss on other examples. Here we can enumerate eight worlds and also count the benefit of using the tested setting again.

**Do unlabeled data always help?** Track the first error through [semi-supervised learning](../MACHINE_LEARNING/pseudolabel.md) and identify which predictions it changes.

## Can we score a model directly on the examples we chose? { #research }

Now **freeze the model**. It always predicts off for the first four settings and on for the rest. Our target is its error rate under equal use of the seven settings. With true $k=6$ it misses just settings 5 and 6, giving $2/7$. The figure reveals the full truth so you can check the arithmetic. A real evaluation would reveal only the answer at the sampled setting.

<div data-acquire="audit">Among fourteen tickets, five show setting 5 and just one shows setting 6. The raw fraction wrong is 6/14. After correction five tickets contribute 0.4 each and one contributes 2. The average is 2/7 again.</div>

Press **Reset** and inspect the 14 equally likely tickets. Their numbers are settings. Crosses mark errors. Draw one ticket, test that setting and put the ticket back. The slider visits each ticket’s contribution. The bottom row averages over all tickets, showing what this sampling rule gives in the long run.

The draw favors settings 4 and 5. The same error at 5 gets five tickets. Counting errors directly gives $6/14=3/7$. To estimate equal-use performance, give less weight to each occurrence of a frequently sampled setting.

### How can a single contribution exceed 1?

Setting $i$ has $a_i$ tickets, giving draw probability $q_i=a_i/14$. Write $\ell_i=1$ for an error and 0 otherwise. As long as every setting can be drawn, weight each observation by **target probability divided by draw probability**.

$$
\begin{aligned}
Z_i&=\frac{1/7}{q_i}\ell_i
=\frac{2\ell_i}{a_i},\\
\mathbb E_q[Z]&=\sum_i q_i Z_i
=\frac17\sum_i\ell_i.
\end{aligned}
$$

Each of five wrong tickets for 5 contributes 0.4. The single wrong ticket for 6 contributes 2. The total is 4 and dividing by 14 gives $2/7$. **The 2 is one weighted contribution to a mean**. It can exceed 1. Even an average over a few draws can exceed 1.

| Draws | Raw error | Adjusted mean | Single-draw variance |
| --- | ---: | ---: | ---: |
| Even | 2/7 | 2/7 | 0.2041 |
| Favor 4, 5 | 3/7 | 2/7 | 0.2612 |
| Favor 5, 6 | 9/14 | 2/7 | 0.0469 |

All three corrected means agree. Their variability differs. Favoring 4 and 5 occasionally yields a contribution of 2, making this estimate more variable than uniform sampling. Favoring 5 and 6 happens to allocate extra draws to both mistakes. In practice you must design the draw before seeing the answers. Choosing a rule after seeing the errors would overstate the labeling savings.

<div class="ai-quiz" role="group" aria-label="Settings never sampled">
  <strong>Select “Only 4, 5”. Both settings are dark. Do these observations determine the equal-use error rate across all seven settings?</strong>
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
