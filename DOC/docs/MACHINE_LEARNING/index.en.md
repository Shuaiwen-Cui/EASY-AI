# Confusion matrix and error costs

With two positives among 100 samples, an all-negative rule is 98% accurate and has zero recall. Separate false negatives from false positives to evaluate the decision.

$$
C=c_{\rm FN}\,\mathrm{FN}+c_{\rm FP}\,\mathrm{FP}
$$

Slide the threshold and track the samples crossing it. Which cells exchange counts, and does total cost decrease?

<div data-ai-demo="classification" data-autoplay="true"></div>

## Thresholds and the confusion matrix

Squares are positive and circles negative. The four largest scores are 0.90, 0.80, 0.60 and 0.40. The first and fourth are positive and all other 96 negatives score at most 0.24. Classify at or above the threshold as positive.

| Threshold | TP | FP | FN | TN | Accuracy |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 0.95 | 0 | 0 | 2 | 98 | 98% |
| 0.85 | 1 | 0 | 1 | 98 | 99% |
| 0.75 | 1 | 1 | 1 | 97 | 98% |
| 0.40 | 2 | 2 | 0 | 96 | 98% |

## Precision and recall normalize different sets

$$
\begin{aligned}
\mathrm{Precision}&=\frac{TP}{TP+FP}\\
\mathrm{Recall}&=\frac{TP}{TP+FN}
\end{aligned}
$$

Precision normalizes by predicted positives, recall by actual positives. Lowering the threshold from 0.95 to 0.40 moves recall from 0 to 1. With no predicted positives at 0.95, precision has a zero denominator. Report the convention used.

## Cost-sensitive decisions

When a miss costs 10 and a false alarm costs 1, thresholds 0.95 and 0.40 give total costs of 20 and 2. Their accuracies are equal.

<div class="ai-quiz" role="group" aria-label="If a miss costs 1 and a false alarm costs 10, which costs less?">
  <strong>If a miss costs 1 and a false alarm costs 10, which costs less?</strong>
  <button type="button" data-correct="true" data-why="One missed case costs 1 compared with 20 for two false positives.">0.85</button>
  <button type="button" data-why="Two false positives cost 20.">0.40</button>
  <output aria-live="polite"></output>
</div>

## Classification with a reject option { #review-cost }

Suppose a perfect external review costs $c$. Let $p$ be the conditional probability of a positive label. False positives cost 10 and false negatives cost 15. The three risks are

$$
\begin{aligned}
R_+&=10(1-p)\\
R_-&=15p\\
R_{\rm review}&=c.
\end{aligned}
$$

<div data-ai-demo="b10a" data-autoplay="true"></div>

[Positive](?lab=b10a&x=6&mode=1#figure-b10a) · [Allow review](?lab=b10a&x=6&mode=0#figure-b10a) · [Left crossing](?lab=b10a&x=2&mode=0#figure-b10a) · [Maximal saving](?lab=b10a&x=4&mode=0#figure-b10a) · [Right crossing](?lab=b10a&x=7&mode=0#figure-b10a) · [Three-way tie](?lab=b10a&x=4&mode=2#figure-b10a)

The lower envelope of the sloping lines peaks at $p=0.4$ with risk 6. For $c=3$, review is strictly better only on $0.2<p<0.7$, where both lines lie above 3. With a single review, maximize $\min(R_+,R_-)-c$. See [Franc et al. on rejection](https://jmlr.org/papers/volume24/21-0048/21-0048.pdf#page=4).

<div class="ai-quiz" role="group" aria-label="At review cost 3, which observation offers the greatest saving?">
  <strong>At review cost 3, which observation offers the greatest saving?</strong>
  <button type="button" data-correct="true" data-why="Direct risk 6 saves 3.">40%</button>
  <button type="button" data-why="Direct risk 5 saves 2.">50%</button>
  <button type="button" data-why="Direct risk 4 saves 1.">60%</button>
  <output aria-live="polite"></output>
</div>

## F1 and decision costs

[F1](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.f1_score.html) is the harmonic mean of precision and recall. Thresholds 0.85 and 0.40 both give $F_1=2/3$ with different error types.

$$
F_1=\frac{2TP}{2TP+FP+FN}.
$$

## Verify threshold behavior

```python
scores = [90, 80, 60, 40] + [s for s in range(24, 0, -1) for _ in range(4)]
actual = {0, 3}
for cutoff in (95, 85, 75, 40):
    picked = {i for i, s in enumerate(scores) if s >= cutoff}
    tp, fp, fn = len(picked & actual), len(picked - actual), len(actual - picked)
    print(cutoff, tp, fp, fn, 100 - fp - fn, fp + 10 * fn)
```

## Class prevalence and precision

Replicating negatives tenfold at the same score distribution leaves two true positives at 0.40 but raises false positives from 2 to 20. Recall stays at 1 and precision falls to $2/22$. Compare [ROC and PR](../BASICS/11.md).

<div class="ml-next" markdown>

As the threshold falls, which two counts in the confusion matrix can never decrease?

[Evaluation and generalization](../ROUTES/ml.md#core-4) [ROC, PR and calibration :material-arrow-right:](../BASICS/11.md)

</div>
