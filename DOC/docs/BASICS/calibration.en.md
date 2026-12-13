# Does 80% confidence mean exactly eight hits in ten photos?

A model labels photos of cats and dogs. For each photo it first picks an animal, then reports how sure it is that its choice is right. Ten pictures all get 80% confidence. You reveal the labels and find only seven correct. Should you turn down the model’s confidence?

Start with a fictional album and learn to read a chart. Then see if moving just two boundaries can turn 12% calibration error into zero. Finally, use new photos to adjust the model’s confidence yourself.

## Group photos by confidence { #intuition }

[The calibration example](11.md) asked about the probability that a photo **contains a cat**. Here we ask whether **the chosen label is correct**. We use the highest class probability as confidence. If the model gives cat 20% and dog 80%, it picks dog with 80% confidence. If it gives cat 80% and dog 20%, it picks cat with the same 80% confidence.

<div data-calibration="reliability">The first ten photos at 80% confidence yield seven hits. Another ten bring the total to 15/20. With all 50 photos, confidence levels of 60%, 70%, 80% and 90% have observed accuracies of 40%, 90%, 75% and 100%.</div>

### Follow the dot at 80%

Select **10**. Each row holds ten photos. The horizontal axis gives reported confidence. The vertical axis gives accuracy after checking the labels. Hollow squares on the dashed line mark perfect agreement. The ringed dot sits at 80 horizontally and 70 vertically, ten percentage points below the line. The chart uses pp for percentage points.

Select **20**. The new row adds eight hits. Both rows report 80%, so we draw a single dot. It rises to $(7+8)/20=75\%$, halving its distance from the line. **The horizontal coordinate stayed fixed. We gained evidence without retraining the model.**

Select **50** to see all four points. A dot below the line means fewer hits than predicted in that group. A dot above means more. Compare the 70% and 80% groups. The more confident group did worse here. Check how many photos each group contains before deciding how seriously to take the gaps.

| Score | Expected hits | Hits |
| --- | ---: | ---: |
| 60% | 6 | 4/10 = 40% |
| 70% | 7 | 9/10 = 90% |
| 80% | 16 | 15/20 = 75% |
| 90% | 9 | 10/10 = 100% |

This is a **reliability diagram**. Let $C$ denote confidence and let $H$ be 1 for a hit and 0 for a miss. In a discrete example like this, perfect confidence calibration requires the following for each possible value $c$.

$$
P(H=1\mid C=c)=c.
$$

In words, keep bringing in similar photos. Among predictions made with 80% confidence, 80% should be right in the long run. Real models rarely repeat some exact scores, so the next chart groups nearby scores in bins. Compare the definition and binning procedure in [Guo et al., Section 2](https://proceedings.mlr.press/v70/guo17a/guo17a.pdf#page=2).

### Suppose the chance really is 80%

Make one more assumption. The ten judgments are independent, each with probability 0.8 of being right. Getting eight right means choosing two positions for misses. Missing the first and last is just one pattern. There are $10\times9/2=45$ patterns in all.

$$
\begin{aligned}
&P(K=8)\\
&=45\times0.8^8\times0.2^2\\
&\approx0.3020.
\end{aligned}
$$

Here $K$ counts hits. Even perfectly honest confidence gives only about a 30% chance of exactly eight hits in ten. If the photos are consecutive shots of the same cat, errors might come in clusters. Then the independence assumption deserves another look.

<div class="ai-quiz" role="group" aria-label="Check overall and group calibration">
  <strong>Suppose the second row at 80% includes five cat guesses, all correct, and five dog guesses, three correct. What do you learn?</strong>
  <button type="button" data-why="The two rates are 100% and 60%. Their combined 80% hides that difference.">Both cat and dog guesses were exactly 80% correct.</button>
  <button type="button" data-correct="true" data-why="The ten photos gave eight hits, but splitting by predicted class reveals a difference. Five per group is still too little for a firm conclusion.">The overall rate matches, but the two predicted classes differ.</button>
  <button type="button" data-why="An 80% cat probability applies when the model picked cat. When it chose dog at 80%, it assigned cat only 20%.">Each photo had an 80% predicted chance of showing a cat.</button>
  <output aria-live="polite"></output>
</div>

## How can moving boundaries erase the error? { #derive }

Across 50 photos the model expected $6+7+16+9=38$ hits and got 38. All four dots missed the diagonal, yet the totals match. Keep every photo, score and label fixed. Change only which rows we count together.

<div data-calibration="bins">At the four confidence levels the differences between observed and expected hits are −2, +2, −1 and +1. Binned ECE is 6/50. Pooling the first pair and the last pair cancels both gaps and gives zero ECE. The original Brier score stays at 0.1600.</div>

A highlighted percentage is an active cut. For example, keeping **75%** sends scores below 75% to the left and the rest to the right. Each colored box shows observed minus expected hits above the hit count and total.

1. Choose **Four bins**. Two fewer hits, two extra, one fewer and one extra. The absolute differences add to six. Divide by 50 to get 12%.
2. Switch off only **65%**. The first two groups now predict 13 hits together and record 13. Two other groups still miss by one each, so error falls to 4%.
3. Switch off **85%** too. The last two groups predict 25 hits together and record 25. Both remaining bins match. The error is zero. Choose **One bin** and it stays zero.

### Write the calculation as ECE

Sum the confidences in bin $B$ to get the predicted number of hits. Write $d_B$ for observed hits minus that number. Use probabilities as fractions. There are $n_B$ photos in this bin and $N$ in total.

$$
\begin{aligned}
d_B&=\sum_{i\in B}(H_i-C_i),\\
\bar H_B-\bar C_B&=\frac{d_B}{n_B}.
\end{aligned}
$$

We use the common binned version of **expected calibration error**, or ECE. For each nonempty bin, take the absolute difference between accuracy and mean confidence. Weight it by the bin’s share of photos.

$$
\begin{aligned}
\mathrm{ECE}
&=\sum_B\frac{n_B}{N}\left|\frac{d_B}{n_B}\right|\\
&=\frac1N\sum_B |d_B|.
\end{aligned}
$$

Why not give each of the four dots a quarter of the weight? Twenty photos received 80% confidence, making up 40% of the album. Equal weighting across groups gives 13.75% and answers a different question.

When two bins merge, $|a+b|\leq |a|+|b|$. So **on fixed records, merging alone cannot increase this ECE**. Moving boundaries in a way that both splits and merges bins gives no such guarantee. Even with the same number of bins, their boundaries matter.

<div class="ai-quiz" role="group" aria-label="Recalculate with a different cut">
  <strong>Choose One bin, then activate only 65%. That makes two bins again. What is ECE?</strong>
  <button type="button" data-why="Two bins need not cancel each pair of gaps. The single cut at 75% paired −2 with +2 and −1 with +1.">0%</button>
  <button type="button" data-correct="true" data-why="The left gap is −2. The right is +2 − 1 + 1 = +2. Their absolute values add to 4. Divide by 50 for 8%.">8%</button>
  <button type="button" data-why="12% was the four-bin result. The −1 and +1 on the right now cancel.">12%</button>
  <output aria-live="polite"></output>
</div>

### Would reporting 76% every time be better?

Try a retrospective comparison. Keep each chosen animal but replace every confidence with the album’s accuracy, $38/50=76\%$. Any choice of cuts puts all these photos in a single bin. ECE is always zero. Confidence alone no longer helps us decide which pictures deserve a second look.

Now consider the **Brier score**. Treat a correct chosen label as one binary event. For every photo, square the gap between its probability and the outcome 0 or 1. Average these scores. Lower is better.

$$
S=\frac1N\sum_i (C_i-H_i)^2.
$$

Of ten photos at 60% confidence, four hits cost $0.4^2$ each and six misses cost $0.6^2$ each. Together they cost $0.64+2.16=2.8$. The other groups contribute 1.3, 3.8 and 0.1.

$$
\begin{aligned}
S_{\rm orig}&=8/50=0.1600,\\
S_{\rm flat}&=0.76\times0.24\\
&=0.1824.
\end{aligned}
$$

With four bins the original forecasts have higher ECE but a better Brier score. ECE checks agreement after grouping. Brier also rewards distinguishing easier photos from harder ones. We chose the constant 76% after seeing the answers, so this comparison only describes the current album. For a fresh evaluation, choose your baseline in advance.

**Change one photo.** Select **Four bins**, then **One fewer hit at 90%**. The last group drops from 10/10 to 9/10 and now matches its confidence. Four-bin ECE falls from 12% to 10% even though the model made one more mistake. That photo’s squared cost rises from 0.01 to 0.81, so Brier rises by $0.8/50=0.016$. The fixed 76% forecast also stops matching. Actual accuracy is now 37/50, two points lower. Use **Reset** to restore the album.

**Why pay a squared penalty for reporting the wrong probability?** For pictures with true hit probability $r$, suppose we always report $c$. Weight the costs of hits and misses by their probabilities, expand, then complete the square.

$$
\begin{aligned}
&r(1-c)^2+(1-r)c^2\\
&=c^2-2rc+r\\
&=(c-r)^2+r(1-r).
\end{aligned}
$$

The final term is independent of the report. The first vanishes only at $c=r$. We kept the selected labels fixed and evaluated the probability of being right. When reading papers, check whether they score one event or sum or average squared differences across all classes. [Ovadia et al., p. 4](https://proceedings.neurips.cc/paper_files/paper/2019/file/8558cb408c1d76621371888657d2eb1d-Paper.pdf#page=4) give the class-averaged version.

## Can confidence improve without changing any answers? { #research }

Start a separate experiment. The classifier has already been trained. Freeze its parameters. Use **24 fresh photos** to tune one parameter, then hold out two more albums of 20 photos each for testing. The three sets are disjoint, with fictional counts chosen for hand calculation.

<div data-calibration="temperature">Two calibration groups of 12 have eight and nine hits. Temperature 2 changes 80% and 90% to about 66.7% and 75%. Mean log loss drops from 0.6700 to 0.5994. The fixed temperature improves loss on album A but worsens it on album B.</div>

Select **Fit**. Drag from 1 to 2 and then to 3. Bars represent adjusted confidence. Vertical ticks mark observed accuracy. Check when the bars meet their ticks, then look at the dot on the curve. Select **Lock** and the program chooses the candidate temperature with the lowest mean log loss on calibration data. Even if you stopped at 3, it locks at 2.

### Why does temperature 2 match both groups here?

Recall [Softmax](09.md). In our two-class problem, let the winning raw score exceed the other by $d$. The winning probability is $c$. Divide it by the probability of the other class to get odds $o$. The two Softmax denominators cancel.

$$
o=\frac{c}{1-c}=e^d.
$$

**Temperature scaling** divides both raw scores by the same positive number $T$. Their order stays fixed, so the chosen animal and accuracy stay fixed too. The new odds and confidence are

$$
\begin{aligned}
o_T&=e^{d/T}=o^{1/T},\\
q_T&=\frac{o_T}{1+o_T}.
\end{aligned}
$$

- 80% gives odds of 4. At $T=2$, taking the square root gives odds of 2 and confidence $2/3$. This group recorded 8/12 hits.
- 90% gives odds of 9. The square root gives odds of 3 and confidence $3/4$. This group recorded 9/12 hits.

Temperatures above 1 pull these confidences toward 50%. Temperatures below 1 push them toward 100%. For more than two classes, divide all raw scores by the temperature before applying Softmax. The largest probability alone is generally insufficient for the binary shortcut because how other classes share the remaining mass also matters.

### How do we know where to stop?

Suppose a group has observed accuracy $r$ and adjusted confidence $q$. Compute mean log loss using [cross-entropy](09.md) and natural logarithms. A hit costs $-\log q$ and a miss costs $-\log(1-q)$.

$$
\begin{aligned}
L(q)&=-r\log q\\
&\quad-(1-r)\log(1-q),\\
L'(q)&=\frac{q-r}{q(1-q)}.
\end{aligned}
$$

When $0<r<1$, reporting too little gives a negative derivative, so raising the report lowers the loss. Reporting too much reverses the sign. Each group minimizes loss at $q=r$. Here the same temperature 2 reaches both groups’ minima, so it also minimizes their average. Real groups may need adjustments in opposite directions. In our first album, the 70% group needed a higher report and the 80% group needed a lower one.

### Take the temperature to two new albums

Select **Test A**, then **Test B**. Each album has ten photos originally scored at 80% and ten at 90%. The curve always uses calibration data. Read the test results alongside it and compare them with the original predictions.

| Album | Group hits | Loss before → after |
| --- | --- | ---: |
| A | 7, 8 | 0.5919 → 0.5604 |
| B | 8, 9 | 0.4127 → 0.4708 |

In A, both groups’ hit rates are closer to the reduced confidences. In B, both rates originally matched 80% and 90%, so the adjustment moves them farther away. Accuracy remains 75% in A and 85% in B. A worse result could reflect sampling noise or a change in where the photos came from. This small table cannot distinguish those explanations.

<div class="ai-quiz" role="group" aria-label="Distinguish tuning from independent testing">
  <strong>After seeing B, you switch back to temperature 1 and report B as the test of the chosen temperature. What went wrong?</strong>
  <button type="button" data-why="Positive temperature leaves the winning label unchanged. Accuracy on B stayed at 85%.">The temperature changed the predicted classes.</button>
  <button type="button" data-correct="true" data-why="B now helped select the temperature. You can use it for tuning, but evaluating that decision requires fresh photos.">B helped choose the temperature and lost its independence as a test.</button>
  <button type="button" data-why="Loss on B did improve after switching back. Reporting performance on data used for selection can still be optimistic.">Nothing went wrong because loss fell.</button>
  <output aria-live="polite"></output>
</div>

### Which numbers should you look up in a paper?

Read [equation (9) and Table 1 in Guo et al.](https://proceedings.mlr.press/v70/guo17a/guo17a.pdf#page=6). They choose temperature using validation negative log-likelihood, while the table compares **15-bin ECE**. Find ResNet 110 on CIFAR-100. The original 16.53% falls to 1.26% after scaling, a difference of 15.27 percentage points. Now find DAN 3 on Reuters. Its 0.85% rises to 0.91%. The first row’s direction is no guarantee for another model.

In [Roelofs et al. on bias in calibration error estimates](https://proceedings.mlr.press/v151/roelofs22a/roelofs22a.pdf#page=2), watch the sample size, bin count and binning rule. Coarse bins can hide opposing gaps. In the other direction, a perfectly calibrated model may show positive ECE in small samples. Return to our independent ten-photo experiment. Enumerate the probabilities of zero through ten hits. The expected single-bin gap $|K/10-0.8|$ is about **9.66 percentage points** from sampling variation alone.

[Conformal prediction](../TOPICS/conformal.md) also uses calibration data. There we pick a prediction radius and check whether the next observation falls inside the range. Here we adjust confidence in a label and check agreement with accuracy. The two procedures answer different questions.

### Reproduce the calculations with the standard library

The program stores original confidence as integer percentages. It sums signed differences within bins before dividing by 100. Only the 24 calibration photos select the temperature.

```python
from math import comb, isclose, log

# Confidence in percent, number of photos, correct labels
data = [(60, 10, 4), (70, 10, 9), (80, 20, 15), (90, 10, 10)]
N = sum(n for _, n, k in data)
hits = sum(k for _, n, k in data)
assert N == 50 and hits == 38

def ece(cuts):
    gaps = [0] * (len(cuts) + 1)
    for c, n, k in data:
        i = sum(c >= cut for cut in cuts)
        gaps[i] += 100 * k - n * c
    return sum(map(abs, gaps)) / (100 * N)

def brier(report):
    total = 0
    for c, n, k in data:
        p = report(c)
        total += k * (1 - p)**2 + (n - k) * p**2
    return total / N

assert ece([65, 75, 85]) == 0.12
assert ece([75]) == ece([]) == 0
assert ece([65]) == 0.08
print("ECE", ece([65, 75, 85]), ece([75]), ece([]))
raw = brier(lambda c: c / 100)
flat = brier(lambda c: hits / N)
assert isclose(raw, 0.16) and isclose(flat, 0.1824)
print(f"Brier {raw:.4f} {flat:.4f}")

dist = [comb(10, k) * .8**k * .2**(10-k) for k in range(11)]
noise = sum(p * abs(k / 10 - .8) for k, p in enumerate(dist))
assert isclose(sum(dist), 1) and noise > 0
print(f"8 of 10 {dist[8]:.4f} mean gap {noise:.4f}")

def scale(odds, T):
    return 1 / (1 + odds**(-1 / T))

def loss(album, T):
    n, a, b = album
    total = 0
    for odds, k in [(4, a), (9, b)]:
        q = scale(odds, T)
        total -= k * log(q) + (n - k) * log(1 - q)
    return total / (2 * n)

fit = (12, 8, 9)
grid = [1 + j / 4 for j in range(9)]
T = min(grid, key=lambda t: loss(fit, t))
assert T == 2 and isclose(scale(4, T), 2 / 3)
assert isclose(scale(9, T), 3 / 4)

A, B = (10, 7, 8), (10, 8, 9)
assert loss(A, T) < loss(A, 1)
assert loss(B, T) > loss(B, 1)
for name, album in [("Fit", fit), ("A", A), ("B", B)]:
    print(f"{name} {loss(album, 1):.4f} {loss(album, T):.4f}")
```

Expect `ECE 0.12 0.0 0.0` on the first line. To check the second chart’s one-miss experiment, append `data[-1] = (90, 10, 9)` and call `ece([65, 75, 85])` and `brier(lambda c: c / 100)` again. Expect 0.10 and about 0.1760. The variable `hits` still stores the original 38, so `brier(lambda c: hits / N)` checks the fixed 76% forecast’s score of 0.1928.
