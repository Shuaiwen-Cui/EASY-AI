# Same 98% accuracy, how many cats did we find?

Return to the photo filter in lesson 05. This time two of 100 photos show cats. Higher scores mean the model thinks a cat is more likely. The chart sorts scores from high to low. **Squares show cats and circles show other photos.** Compare **0.95** and **0.40**. Both yield 98% accuracy. Do they find the same cats?

<div data-ai-demo="classification" data-autoplay="true"></div>

## Move a sample between cells

Select photos scoring **at least** the threshold. The first four score 0.90, 0.80, 0.60 and 0.40. Photos one and four show cats. The other 96 have no cat and score at most 0.24.

Sort into rows by actual content and columns by model decision. This is a **confusion matrix**. The first letter T or F indicates a correct or incorrect decision. P or N tells you whether the model picked or skipped a photo.

| Actual | Picked P | Skipped N |
| --- | --- | --- |
| Cat | Found TP | Missed FN |
| No cat | False pick FP | Correct skip TN |

Accuracy adds both correct cells and divides by the total. At 0.95 the filter selects nothing, correctly skipping 98. At 0.40 it finds two cats and correctly skips 96. Both make 98 correct decisions.

| Threshold | Hits TP | False picks FP | Misses FN | Accuracy | Recall |
| --- | --- | --- | --- | --- | --- |
| 0.95 | 0 | 0 | 2 | 98% | 0% |
| 0.85 | 1 | 0 | 1 | 99% | 50% |
| 0.75 | 1 | 1 | 1 | 98% | 50% |
| 0.40 | 2 | 2 | 0 | 98% | 100% |

Dropping from 0.85 to 0.75 adds the second photo. It moves from TN to FP without adding a hit. A lower cutoff can expand the selection but cannot move the fourth photo into second place.

## Which denominator?

$$
\begin{aligned}
\text{Precision}&=\frac{TP}{TP+FP}\\[4pt]
\text{Recall}&=\frac{TP}{TP+FN}
\end{aligned}
$$

Precision asks what fraction of picks show cats. Read the “Picked” column in the confusion matrix. Recall asks what fraction of cat photos were found. Read the “Cat” row.

The lower plot puts recall on the horizontal axis and precision on the vertical axis. Teal points show possible selections. Orange marks the current one. At **0.95** the filter picks nothing. Recall is $0/2=0$, but precision would require $0/0$. It is undefined, so the readout shows a dash and the orange marker disappears. Lower the cutoff to **0.85** and compare the two fractions below the plot. The marker appears at $(1/2,1)$.

At **0.75**, the extra photo has no cat. Recall stays at $1/2$ while precision drops from $1/1$ to $1/2$. Lowering the cutoff keeps every earlier pick, so recall cannot fall. Precision depends on whether the new picks contain cats.

## Price the mistakes

Suppose missing a precious cat photo costs 10 points. Removing a false pick costs 1. Total cost is $10FN+FP$. At 0.95 this costs 20, versus 2 at 0.40. Both make two errors.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>Reverse the costs. A false pick now costs 10 and a miss costs 1. Which is cheaper?</strong>
  <button type="button" data-why="One miss costs 1. The other setting produces two false picks at a cost of 20." data-correct="true">0.85</button>
  <button type="button" data-why="It eliminates misses at the expense of two costly false picks.">0.40</button>
  <output aria-live="polite"></output>
</div>

## Combine both mistakes

[F1](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.f1_score.html) is the harmonic mean of precision and recall. Its count form is $F_1=2TP/(2TP+FP+FN)$. At 0.40 this gives $4/(4+2+0)=2/3$. At 0.85 it gives $2/(2+0+1)=2/3$. Equal F1 hides a difference of one miss. A costly miss still deserves its own price.

## Check the boundary

Scores use integer hundredths. Change `>=` to `>` and track the fourth photo when the threshold is exactly 40.

```python
scores = [90, 80, 60, 40] + [s for s in range(24, 0, -1) for _ in range(4)]
actual = {0, 3}
for cutoff in (95, 85, 75, 40):
    picked = {i for i, s in enumerate(scores) if s >= cutoff}
    tp, fp, fn = len(picked & actual), len(picked - actual), len(actual - picked)
    print(cutoff, tp, fp, fn, 100 - fp - fn, fp + 10 * fn)
```

In practice, define the costs, tune the cutoff on validation data, and evaluate on a held-out test set. This dataset is synthetic.

## Can the same filter have different precision in another album?

Suppose the filter finds every cat and picks one in a hundred photos with no cat. Album A has 100 cat photos and 900 others, giving precision $100/(100+9)$, about 92%. Album B has 10 cat photos and 900 others, giving $10/(10+9)$, about 53%.

Both albums give 100% recall and a 1% false positive rate. Only the share of cat photos changed. Recall the two branches from lesson 05. Next we will plot the results across thresholds.

[Precision and recall](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_curve.html)
