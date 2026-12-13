# How many pages will I read tomorrow? Can I trust the range?

You have 28 pages left in a book. A model guesses that tomorrow you will have time for 20. How surprising would it be to finish? If the model usually misses by two or three pages, finishing would be quite a surprise. If it often misses by a dozen, the guess tells you very little about how much time to set aside.

In [The regression example](../EXPERIMENTS/two-lines.md) we used errors to choose a line. This time we freeze the model and use errors on fresh records to draw an interval for **one new reading session**. We will start with a reading club where we can count the odds, then see what carries over to your own diary.

## Intuition · Hide one card. What do the other nine tell us? { #intuition }

Suppose a reading club randomly picks ten members for one session each. Everyone gets the same amount of time and a book long enough to keep reading. The model predicts 20 pages for everyone. Hide one result at random. The other nine results are our **calibration data**.

The nine guesses were off by **0, 1, 2, 3, 4, 5, 6, 7 and 9** pages. Ignore the direction of the error for now. We want the range to cover the hidden result at least 80% of the time in this game. That means covering eight of ten possible draws. Sort the nine visible errors and take the **eighth** as the radius. The radius is 7 pages, giving the prediction interval $[20-7,20+7]=[13,27]$.

Now turn over the hidden card. This reader managed **28 pages**. An error of 8 exceeds the radius by one. We missed. Choose **Reset** to return to this turn, then change the target to 90%. Which card sets the new radius?

<div data-conformal="rank"></div>

Each number in the top row is an absolute error. To make the picture easy to read, the actual page count is always $20+\text{error}$ here. The outlined card is hidden this turn. Checks and crosses show how each card fares **on its own turn** as the hidden one. The second row sorts the **other nine**. Inside the purple outline, the small number above is the rank and the large number below is the radius. We see the dot on the page scale only because this is a replay. It is hidden when choosing the interval.

- At **80%**, hiding either 8 or 9 gives a miss. What if you hide 7? Now 8 is back among the calibration errors. The eighth error is 8, enough to cover 7.
- At **90%**, with 8 hidden, we take the ninth error, 9. The interval becomes $[11,29]$, four pages wider on this turn. Across all ten draws, one more card is covered.
- At **95%**, we run out of observed errors. We put $+\infty$ in position ten. Every nonnegative page count is allowed. Arrows show that the interval continues beyond the scale.

The 80% here comes from **varying the hidden card and recalculating the interval each time**. Once your calibration data are fixed, this result alone cannot tell you the probability of finishing the remaining 28 pages tomorrow. There is also a difference between how many pages you have time for and how many you actually read in this book. The second quantity has a known cap of 28. If you change the outcome, use calibration records measured the same way.

## Derivation · Why count one extra position? { #derive }

In **split conformal prediction**, one part of the data trains a prediction function $\hat f$. A separate calibration set determines the interval. Choose the model, its settings and the scoring rule before looking at calibration errors. When reading [Lei et al., Section 2.2, Algorithm 2 and Theorem 2.2](https://arxiv.org/pdf/1604.04173#page=10), keep in mind that our $n$ counts calibration records only.

Each record contains information $X_i$ available at prediction time and the number of pages $Y_i$ revealed afterward. Let $S_i=|Y_i-\hat f(X_i)|$ be the error. If we allow a miss rate $\alpha$, our target coverage is $1-\alpha$. Add one $+\infty$ to the $n$ calibration errors, sort in ascending order and call the value at position $k$ the radius $q$.

$$
k=\left\lceil(n+1)(1-\alpha)\right\rceil.
$$

The brackets $\lceil\cdot\rceil$ round up. Once we have the radius $q$, extend the prediction by $q$ pages in each direction to get the interval.

$$
C(x)=[\hat f(x)-q,\ \hat f(x)+q].
$$

We can keep just the nonnegative integers in the interval since those are the only possible page counts. The new reader's count falls in the interval exactly when the new error satisfies $S_{n+1}\le q$.

### A proof by drawing one card

The key assumption is **exchangeability**. Given the fitted model, the joint distribution of the calibration errors and the new error stays the same under any permutation. Independent draws from the same population using the same procedure suffice. In the club game the ten results could even be written down in advance. After a thorough random shuffle, the last position has no special status.

1. Imagine all cards face up. With no ties, the new card's rank $R$ among all $n+1$ cards is equally likely to be any position.
2. If $R\le k$, removing that card brings a larger value into position $k$, with $+\infty$ available at the end. The interval covers the hidden card.
3. If $R>k$, removing it leaves the first $k$ positions unchanged. The error at position $k$ is smaller than the hidden error. We miss.

With no ties we therefore have

$$
\begin{aligned}
&\Pr\{Y_{n+1}\in C(X_{n+1})\}\\
&\quad=\Pr\{R\le k\}\\
&\quad=\frac{k}{n+1}\ge 1-\alpha.
\end{aligned}
$$

The extra person in the denominator is the new reader. Set the target to **75%**. We need at least 7.5 successes in ten possible draws, so we round up to 8. Taking the $\lceil9\times0.75\rceil=7$th of the nine calibration errors would cover only 70%. A percentile function that interpolates between values can also change the guarantee.

**What about ties?** Return to 80% and select **Two 7s**. In the proof, break ties at random to give every card an equal chance of occupying each rank. In the actual test, $\le$ includes all cards right at the cutoff. This can only add successes. Both 7s get in, bringing coverage from 8/10 to 9/10. The lower bound survives.

**When do we need infinity?** When $\alpha<1/(n+1)$, even the largest observed error cannot supply the requested distribution-free guarantee in general. This rule returns $q=+\infty$. For 95% coverage we need at least 19 calibration examples before a finite radius is possible. With the known lower limit of zero pages, the display shows $[0,\infty)$.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>All nine calibration errors are small. Does doubling the largest guarantee 95% coverage?</strong>
  <button type="button" data-why="Nine errors might be close to zero and the tenth much larger. We could still miss when we hide the largest.">Yes, we doubled the radius</button>
  <button type="button" data-correct="true" data-why="Imagine nine 1s and a 100. When 100 is hidden the radius is 2. We still miss one draw in ten.">We might still cover only nine draws out of ten</button>
  <output aria-live="polite"></output>
</div>

### Count the cost of skipping the extra position

Ten draws are enough to check every possibility. Enter `target` as an integer percentage from 1 to 100, so 80% becomes 80. Entering zero would give rank zero and Python would read index `k-1` as the last item, infinity. The code rejects this input before indexing.

```python
from math import inf

def radius(scores, target):
    if type(target) is not int or not 1 <= target <= 100:
        raise ValueError("Use an integer percentage from 1 to 100")
    k = ((len(scores) + 1) * target + 99) // 100
    return (sorted(scores) + [inf])[k - 1]

def covered(cards, target, naive=False):
    hits = 0
    for i, unseen in enumerate(cards):
        known = cards[:i] + cards[i + 1:]
        q = radius(known, target)
        if naive:
            rank = (len(known) * target + 99) // 100
            q = sorted(known)[rank - 1]
        hits += unseen <= q
    return hits

scores = list(range(10))
known = scores[:8] + [9]
assert radius(known, 1) == 0
assert radius(known, 80) == 7
assert radius(known, 90) == 9
assert radius(known, 91) == radius(known, 100) == inf
corrected = covered(scores, 75)
naive = covered(scores, 75, naive=True)
print("75%", corrected, naive)
assert (corrected, naive) == (8, 7)

before = covered(scores, 80)
scores[8] = 7
after = covered(scores, 80)
print("80%", before, after)
assert (before, after) == (8, 9)
```

The first line, `75% 8 7`, counts successes with the corrected and ordinary ranks. The second, `80% 8 9`, compares distinct scores with the two 7s. Change `scores[8] = 7` back to 8. The second line will show two 8s and the last assertion will flag the loss of that extra success.

### How could we get 80% overall and miss every weekend?

Suppose eight cards represent short stories with errors from 0 to 7. Two represent weekends with a novel, with errors 8 and 9. Keep the 80% rule. A randomly hidden card is covered eight times out of ten. **Given that the hidden card is a weekend, coverage is zero.**

The first number describes **marginal coverage**, averaging over the calibration sample and the new reader's circumstances. The second describes coverage conditional on being in a particular group. In [Online evaluation](../BASICS/36.md), changing the proportions of groups changed the total score. Here too, it matters where the two misses occur.

Could we leave more room on weekends? Suppose a separate diary suggested twice as much error on weekends before we saw any of these ten cards. Divide weekend errors by two before ranking them, then multiply the radius by two when predicting for a weekend. This is the idea behind [locally weighted scores in Lei et al., Section 5.2](https://arxiv.org/pdf/1604.04173#page=31).

Try sorting the ten scores. The 8 and 9 become 4 and 4.5, pushing 6 and 7 out of the first eight positions. Each row below repeats all ten draws for a prespecified multiplier.

| Weekend radius multiplier | Short stories | Weekend novels | Total |
| ---: | ---: | ---: | ---: |
| 1 | 8/8 | 0/2 | 8/10 |
| 1.4 | 7/8 | 1/2 | 8/10 |
| 1.5 | 7/8 | 2/2 | 9/10 |
| 2 | 6/8 | 2/2 | 8/10 |

Why does 1.5 cover an extra card? Since $9/1.5=6$, positions eight and nine tie. Both count as successes. Adjusting widths can change who gets missed without guaranteeing that each group meets the target. If you choose 1.5 after inspecting this table, you will need fresh data for calibration.

## Research · How do we recalibrate when habits change? { #research }

Return to the [overlapping windows in the reading diary](../BASICS/03.md#windows). Where you stopped yesterday may affect how far you get today. Neighboring records can share most of their inputs. Dependence alone does not rule out exchangeability, but adjacent dates often have a special relationship. Swapping Monday and Sunday might change the pattern of the whole sequence. Shuffling your diary cannot turn tomorrow into a randomly drawn day.

Here is a claim we can test. **Will updating the radius every day always cover eight days in ten?** The model still predicts 20. For the first ten days you read 2, 1, 3, 8, 2, 5, 9, 0, 6 and 4 pages more than predicted. A holiday starts on day 11. Each day you read eight more pages than on the corresponding day of the first block. Choose **Repeat** to remove the change.

<div data-conformal="drift"></div>

Days run left to right. The vertical scale measures **both the absolute error and the allowed radius** in pages. The dashed orange line stays at 7. Each purple bar shows the adaptive radius chosen before reading that day. A dot means the error fits inside the bar, a cross means it exceeds the radius. An $\infty$ at the top means there is no upper limit. The three counters below track days covered. We start with nine historical errors, 0 through 7 followed by 9, in that order.

| How today's radius is chosen | Repeat | Eight extra pages from day 11 |
| --- | ---: | ---: |
| Keep the original radius of 7 | 16/20 | 8/20 |
| Take the eighth smallest of the last nine errors | 16/20 | 13/20 |
| Use the same rolling window and raise the rank after misses | 16/20 | 15/20, including 5 unbounded intervals |

The fixed radius covers eight days in the first block and none in the second. The rolling window needs time to replace older errors with examples of the new habit. The adaptive method covers two more days than the rolling method, yet it accepts every page count on five days. To decide how much the predictions help you plan, **check the widths and any unbounded intervals alongside the hit count**.

<div class="ai-quiz" role="group" aria-label="Count useful intervals">
  <strong>In the scenario with an eight-page shift on day 11, count a day as useful only if the interval covers the outcome and has a finite upper limit. How many of the 20 days qualify for the adaptive rule?</strong>
  <button type="button" data-correct="true" data-why="Five of the 15 hits accepted every page count. That leaves 15 − 5 = 10 hits with a finite bound.">10 days</button>
  <button type="button" data-why="This counts all hits. The extra condition asks for a finite upper limit.">15 days</button>
  <button type="button" data-why="Thirteen belongs to the other rolling rule. Follow the last row and check how many upper limits are infinite.">13 days</button>
  <output aria-live="polite"></output>
</div>

### From one miss to the long-run average

Let $e_t=1$ for a miss and $e_t=0$ for a hit. The target miss rate stays at $\alpha=0.2$. What changes is the value $\alpha_t$ used to select today's rank. Start at $\alpha_1=0.2$. Use the previous nine days to select rank $\lceil10(1-\alpha_t)\rceil$. Update only after observing today's result.

$$
\alpha_{t+1}=\alpha_t+\gamma(\alpha-e_t).
$$

The plot uses a step size $\gamma=0.1$. On a miss the term in parentheses is $0.2-1=-0.8$. Multiplying by the step size gives $-0.08$.

Pause at **day 11**. The radius is 8 and the error is 10. This miss lowers $\alpha_t$ from 20% to 12%. Rounding up gives rank nine for tomorrow. Each hit raises the value by two percentage points. Another miss on day 13 forces rank ten the next day, giving an infinite radius. Compare days 1 and 11. Both use rank eight, yet the radius changes from 7 to 8 because the nine observations also change.

Sum the updates from day 1 through day $T$. The intermediate $\alpha_t$ terms cancel in pairs.

$$
\frac{1}{T}\sum_{t=1}^{T}e_t-\alpha
=\frac{\alpha_1-\alpha_{T+1}}{\gamma T}.
$$

The adjustment is allowed to go briefly out of bounds. We accept every count for ranks above 9 and return the empty set for ranks at or below zero. The first case guarantees a hit, the second a miss, so feedback pushes the adjustment back. Starting in $[0,1]$, it stays in $[-\gamma,1+\gamma]$. The numerator on the right stays bounded as the denominator grows. The **long-run average miss rate** therefore approaches the target. Clipping the update to $[0,1]$ would introduce extra terms and change the identity.

This is the feedback principle of [Gibbs and Candès, Adaptive Conformal Inference, Section 4.1, Proposition 4.1](https://proceedings.neurips.cc/paper_files/paper/2021/file/0d441de75945e5acbc865406fc9a2559-Paper.pdf#page=6), illustrated with a nine-day window. A good long-run average permits a streak of misses at the start of a holiday. It gives no 80% guarantee for tomorrow alone.

Use the initial value and step size from the plot to check page 6, Equation (5). The adjustment stays between −0.1 and 1.1. The endpoint farther from the initial 0.2 is 1.1, so the numerator in our formula has magnitude at most 0.9. The miss rate over the first $T$ days therefore differs from the target of 20% by at most $0.9/(0.1T)=9/T$. Coverage differs from 80% by the same amount.

<div class="ai-quiz" role="group" aria-label="Read the cumulative coverage bound">
  <strong>Suppose we keep predicting for 300 days with the same rule. What does the bound in Equation (5) guarantee?</strong>
  <button type="button" data-why="The equation bounds a cumulative rate. Even with the total in range, the distribution of errors could change the next day.">The hit probability on day 301 is between 77% and 83%</button>
  <button type="button" data-correct="true" data-why="9 ÷ 300 = 0.03, allowing 3 percentage points either way. Then 300 × 0.77 = 231 and 300 × 0.83 = 249.">The first 300 days include 231 to 249 hits</button>
  <button type="button" data-why="For the first 30 days, 9 ÷ 30 = 0.30. Even 50% coverage falls within this bound. Later hits can make up for earlier misses.">Each 30-day block includes at least 23 hits</button>
  <output aria-live="polite"></output>
</div>

### Change the holiday

This Python example updates in integer percentage points. It predicts before adding today's error to the window. The four numbers count days covered by the fixed, rolling and adaptive methods, then days with unbounded adaptive intervals.

```python
from math import inf

def replay(extra):
    block = [2, 1, 3, 8, 2, 5, 9, 0, 6, 4]
    past = list(range(8)) + [9]
    a = 20
    fixed = rolling = adaptive = unbounded = 0
    for s in block + [x + extra for x in block]:
        ordered = sorted(past) + [inf]
        k = (100 - a + 9) // 10
        q = ordered[min(k, 10) - 1] if k > 0 else -inf
        fixed += s <= 7
        rolling += s <= ordered[7]
        adaptive += s <= q
        unbounded += q == inf
        a += 2 if s <= q else -8
        past = past[1:] + [s]
    assert a == 20 + 2 * 20 - 10 * (20 - adaptive)
    return fixed, rolling, adaptive, unbounded

repeat = replay(0)
holiday = replay(8)
print("repeat", repeat)
print("holiday", holiday)
assert repeat == (16, 16, 16, 0)
assert holiday == (8, 13, 15, 5)
```

Compare the results with the display on day 20. A repeat gives `(16, 16, 16, 0)` and the holiday gives `(8, 13, 15, 5)`. Add `print(replay(4))` at the end. Which method changes most when you read just four extra pages a day?

### What if weekends matter most?

One approach is to define weekdays and weekends in advance and calibrate them separately. If calibration and new errors are exchangeable within each group, the same rank proof applies within the group. The cost is easy to calculate. With just two calibration examples in a group, 80% requires rank three, giving no upper limit. Separate groups still leave the problem of changing habits during a holiday.

Two papers explore how specific we can be about whom a guarantee covers.

1. [Barber et al., Proposition 1](https://arxiv.org/pdf/1903.04684#page=7) considers real-valued outcomes and arbitrary data distributions. Requiring conditional coverage for almost every input $x$ forces infinite expected prediction-set length almost everywhere in the nonatomic part of the input distribution. Think of inputs where each exact value has zero probability. The conclusion does not transfer directly to a book with a known cap on pages.
2. [Gibbs, Cherian and Candès, Theorem 2 and Corollary 1](https://arxiv.org/pdf/2305.12616#page=9) work with a prespecified family of conditions. Groups such as weekends and novel reading can overlap. When reading the corollary, identify each group's indicator function and follow how the constraints on these functions imply group coverage. The method has its own sampling assumptions. Labeling the diary with two groups alone cannot restore them.
