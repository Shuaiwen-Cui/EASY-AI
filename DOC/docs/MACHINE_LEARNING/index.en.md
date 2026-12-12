# Same 98% accuracy, different misses

Two of 100 vibration records are anomalous. They appear in descending score order. **Squares are true anomalies. Circles are normal records.** Compare thresholds **0.95** and **0.40**. Which catches both anomalies?

<div data-ai-demo="classification" data-autoplay="true"></div>

## Move a sample between cells

Raise an alert when the score is **at least** the threshold. The first four scores are 0.90, 0.80, 0.60 and 0.40. Records one and four are anomalous. The other 96 records are normal and score at most 0.24.

| Threshold | Hits TP | False alerts FP | Misses FN | Accuracy | Recall |
| --- | --- | --- | --- | --- | --- |
| 0.95 | 0 | 0 | 2 | 98% | 0% |
| 0.85 | 1 | 0 | 1 | 99% | 50% |
| 0.75 | 1 | 1 | 1 | 98% | 50% |
| 0.40 | 2 | 2 | 0 | 98% | 100% |

Dropping from 0.85 to 0.75 adds the second record to the alerts. It moves from TN to FP without adding a hit. The ranking stays fixed as the alert rule changes.

## Which denominator?

$$
\text{Precision}=\frac{TP}{TP+FP}
\qquad
\text{Recall}=\frac{TP}{TP+FN}
$$

Precision asks how many alerts are real. Recall asks how many real anomalies were caught. At 0.95 there are no alerts, so precision is undefined and shown as a dash. Each teal point represents one alert set. Orange marks the current choice. Lowering the threshold cannot reduce recall on fixed data, but precision can move either way.

## Price the mistakes

If a miss costs 10 and a false alarm costs 1, total cost is $10FN+FP$. At 0.95 this costs 20, versus 2 at 0.40. Both make two errors.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Reverse the costs. A false alert now costs 10 and a miss costs 1. Which is cheaper?</strong>
  <button type="button" data-why="One miss costs 1. The other setting produces two false alerts at a cost of 20." data-correct="true">0.85</button>
  <button type="button" data-why="It eliminates misses at the expense of two costly false alarms.">0.40</button>
  <output aria-live="polite"></output>
</div>

## Combine both mistakes

[F1](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.f1_score.html) is the harmonic mean of precision and recall. Its count form is $F_1=2TP/(2TP+FP+FN)$. At 0.40 this gives $4/(4+2+0)=2/3$. At 0.85 it gives $2/(2+0+1)=2/3$. Equal F1 hides a difference of one miss. A costly miss still deserves its own price.

## Check the boundary

Scores use integer hundredths. Change `>=` to `>` and track the fourth record when the threshold is exactly 40.

```python
scores = [90, 80, 60, 40] + [s for s in range(24, 0, -1) for _ in range(4)]
actual = {0, 3}
for cutoff in (95, 85, 75, 40):
    alerts = {i for i, s in enumerate(scores) if s >= cutoff}
    tp, fp, fn = len(alerts & actual), len(alerts - actual), len(actual - alerts)
    print(cutoff, tp, fp, fn, 100 - fp - fn, fp + 10 * fn)
```

In practice, define the costs, tune the cutoff on validation data, and evaluate on a held-out test set. This dataset is synthetic.

## One-minute interview practice

Why can precision fall at another factory even at the same recall?

??? question "Explain it first, then check"
    Suppose all anomalies are found and one in a hundred normal records triggers a false alarm. At plant A, 100 anomalies and 900 normal records give precision $100/(100+9)$, about 92%. At plant B, 10 anomalies and 900 normal records give $10/(10+9)$, about 53%. Recall and the false positive rate stayed fixed. The prevalence changed.

[Extension · Overlapping windows](../EXPERIMENTS/windows.md) · [Precision and recall](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_curve.html)
