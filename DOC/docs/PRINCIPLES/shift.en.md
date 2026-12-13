# Why do the same alerts become less reliable?

A filter catches 80% of positives and flags 10% of negatives. Does an alert mean an 80% chance of a positive? First ask what fraction of the incoming cases are positive. That fraction is the **base rate**.

## Two populations in one column { #intuition }

Hold the threshold and class-specific alert rates fixed. Read across each row of 1000 total cases to find the errors. Then read down just the alert column. The bars split that column into two shares.

<div data-ai-demo="shift" data-autoplay="true"></div>

At 10% prevalence, 100 positives give 80 true alerts and 900 negatives give 90 false alerts. Precision is $80/170$, about 47.1%. At 1% the numerator falls to 8 while false alerts grow to 99.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>At 1% prevalence, how often is an alert correct?</strong>
  <button type="button" data-correct="true" data-why="Divide 8 by 107.">7.5%</button>
  <button type="button" data-why="That starts from positives and counts alerts, reversing the condition.">80%</button>
  <output aria-live="polite"></output>
</div>

## Separate the forecast from the action { #derive }

Write $\pi$ for prevalence. Divide the population share of true alerts by the combined share of true and false alerts.

$$
\mathrm{PPV}=\frac{0.8\pi}{0.8\pi+0.1(1-\pi)}.
$$

Suppose a case has **calibrated probability** $p$ in the target population. A false alarm costs 1, a miss costs 4 and correct actions cost zero. Alerting costs $1-p$ in expectation against $4p$ for silence. Alert above $p=0.2$, with a tie at equality. Individual risks can vary within the column.

**What if we oversample positives?** Under a pure change in class prior, feature distributions given class stay fixed. Posterior odds equal likelihood ratio times prior odds. From balanced training to a 1% target prevalence, multiply calibrated training odds by $1/99$. Training probability 0.8 means odds of 4 and target probability $4/103$. Preferential sampling of easy positives would break that argument.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>At target probability 0.3, which action wins?</strong>
  <button type="button" data-why="A 0.5 cutoff assumes a different cost balance.">Stay silent</button>
  <button type="button" data-correct="true" data-why="0.7 is below 1.2.">Alert</button>
  <output aria-live="polite"></output>
</div>

## Do equal error rates settle fairness? { #research }

Treat the frames as two groups. Equal class-conditional error rates can coexist with different alert reliability and burdens. Ask who bears mistakes, how reliable labels are in each group and who receives review capacity. A single metric cannot settle these value choices. Revisit [calibration](../BASICS/calibration.md) and [thresholds](../BASICS/11.md).

## Check the arithmetic in Python

```python
for positives in (100, 10):
    tp = positives * 8 // 10
    fp = (1000 - positives) // 10
    print(tp, fp, round(tp / (tp + fp), 4))
```
