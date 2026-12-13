# Same 98% accuracy, how many cats did we find?

Return to the photo filter from [conditional probability](../BASICS/05.md). This time two of 100 photos show cats. Higher scores mean the model thinks a cat is more likely. The chart sorts scores from high to low. **Squares show cats and circles show other photos.** Compare **0.95** and **0.40**. Both yield 98% accuracy. Do they find the same cats?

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

## With one chance to flip a card, which photo would you check? { #review-cost }

Print 10 cards using two photos from the album, the first with a cat and the second without. You know how many cards show a cat. Shuffle and draw one face down. **Pick it, skip it, or pay to turn it over before deciding?**

Use new costs for this game. A false pick costs 10 points, a miss costs 15, and a correct guess costs nothing. Flipping reveals the answer, so you pay only the flip fee. Aim for the lowest average cost per draw.

<div data-ai-demo="b10a" data-autoplay="true"></div>

<div class="frame-picks" markdown>

**Same 6 cat cards** [No flip](?lab=b10a&x=6&mode=1#figure-b10a) [Flip for 3 points](?lab=b10a&x=6&mode=0#figure-b10a)

</div>

Each column is a possible draw. Squares show cats and circles show other photos. The slider changes the fraction $p$ of cat cards in the deck. Each row tries one action. A taller solid bar means a higher cost on that draw.

At $p=60\%$, **Pick** costs points only in the 4 columns on the right. The mean cost is $4\times10/10=4$. **Skip** costs points in the 6 columns on the left, averaging $6\times15/10=9$. With a direct decision you would pick. If you can flip for 3 points, you save 1 more point on average.

### Why is the most valuable flip away from 50%?

The graph puts cat probability on the horizontal axis and mean cost on the vertical axis. Skipping costs 15 only on a cat draw. Its mean cost $15p$ rises along the purple line. Picking costs 10 only on a draw without a cat. Its mean cost $10(1-p)$ falls along the teal line. Follow the **lower of the two** for the cheapest direct decision. Where do the lines meet?

$$
\begin{aligned}
15p&=10(1-p)\\
25p&=10\\
p&=0.4
\end{aligned}
$$

Skip to the left of the crossing and pick to the right. A miss costs more, so picking can pay even below a 50% chance of a cat. Trace the lower line. The mean cost climbs to 6 at the crossing, then falls.

<div class="frame-picks" markdown>

**Trace the orange triangle** [Left end](?lab=b10a&x=2&mode=0#figure-b10a) [Peak](?lab=b10a&x=4&mode=0#figure-b10a) [Right end](?lab=b10a&x=7&mode=0#figure-b10a) [Raise the fee to 6](?lab=b10a&x=4&mode=2#figure-b10a)

</div>

The horizontal orange line is the flip fee. The large dot on the vertical guide tracks the cheapest action. For a 3-point flip to save anything, it must beat both direct decisions.

$$
\begin{aligned}
3&<15p\\
3&<10(1-p)
\end{aligned}
$$

Together these give $20\%<p<70\%$. At each end one direct action ties with flipping. The **vertical height** of the orange triangle at the current probability is the saving. Raise the fee to 6 and the triangle vanishes. Even at 40% the best you can get is a three-way tie.

<div class="ai-quiz" role="group" aria-label="Spend a single flip wisely">
  <strong>Draw independently from three decks with cat probabilities of 40%, 50% and 60%. You may flip just one card for 3 points. Take the cheapest direct action on each of the others. Which card should you flip?</strong>
  <button type="button" data-correct="true" data-why="A direct decision averages 6 points. Flipping costs 3, saving 3 points. The other two flips would save only 2 and 1 respectively.">40%</button>
  <button type="button" data-why="The outcomes are equally likely but the mistakes have different costs. Picking averages 5 points. Flipping saves 2, and another card offers a larger saving.">50%</button>
  <button type="button" data-why="Skipping would cost 9 on average, but you can already pick for an average of 4. Flipping saves just 1 point.">60%</button>
  <output aria-live="polite"></output>
</div>

This is [classification with a reject option, Franc et al., section 2.1, equations (3)–(4)](https://jmlr.org/papers/volume24/21-0048/21-0048.pdf#page=4). Here we decline to decide automatically and pay for a perfect check. If the check can fail, include the expected cost of its remaining errors.

Back in the album, the fourth photo’s 0.40 is just a ranking score. The deck’s 40% comes from equally likely draws. Before treating model scores as probabilities, [check them on fresh photos](../BASICS/calibration.md).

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

Both albums give 100% recall and a 1% false positive rate. Only the share of cat photos changed. Recall the two branches of the probability tree. Next we will plot the results across thresholds.

[Precision and recall](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_curve.html)

<div class="ml-next" markdown>

As the threshold falls, which two counts in the confusion matrix can never decrease?

[Evaluation and generalization](../ROUTES/ml.md#core-4) [ROC, PR and calibration :material-arrow-right:](../BASICS/11.md)

</div>
