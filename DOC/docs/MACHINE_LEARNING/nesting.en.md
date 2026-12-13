# Can the winning score also evaluate the selection process?

The [trip prediction example](../BASICS/pipeline.md) sealed a test set before choosing a neighbor count. With scarce data, can every group judge once without influencing the selection it judges?

## Hide a row, choose a rule, then score { #intuition }

Start with two predefined rules A and B that need no fitting. Three independent equal-sized groups of trips give mean absolute errors in minutes. Lower is better. The orange row evaluates a choice made using only the teal rows.

<div data-ai-demo="nesting" data-autoplay="true"></div>

Hold out group one. A averages $(1+7)/2=4$ on the rest and B averages $(4+2)/2=3$. Choose B. Record its 4 on group one. Seeing a better score for A there cannot justify switching after the fact.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>What goes on the outer scorecard for group three?</strong>
  <button type="button" data-correct="true" data-why="The first two groups favor A. The third must evaluate A.">7</button>
  <button type="button" data-why="That selects B using the held-out result.">2</button>
  <output aria-live="polite"></output>
</div>

## Why do we get both 3 and 5? { #derive }

After seeing all rows A averages 3 and B averages $10/3$, so A wins. Reporting its winning score as independent evidence reuses selection data. Holding out one row at a time chooses B, B and A. Their outer mean is $(4+4+7)/3=5$.

The two numbers answer different questions. Five estimates performance after selecting on two groups. Future loss of the fixed rule A selected on all three remains unknown. The two-minute gap is not a universal bias correction.

**Add an inner loop for fitted models.** Hold out an outer test fold. Split the remaining data again into inner training and validation folds. Fit imputation, scaling and model from scratch per candidate and inner split. Choose by mean validation score. Refit on the whole outer training portion before scoring the outer test fold.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>With the outer test untouched, may we fit imputation once before inner splitting?</strong>
  <button type="button" data-why="Inner selection also needs to simulate unseen cases.">Yes, protecting the outer fold is enough</button>
  <button type="button" data-correct="true" data-why="A validation fold influenced the training transformation.">Inner validation would still leak</button>
  <output aria-live="polite"></output>
</div>

## What if we change candidates after seeing outer scores? { #research }

Repeated changes based on outer scores reuse the outer level for selection. Reserve a fresh final evaluation or predefine the entire procedure. Outer training sets overlap, so fold count cannot stand in for independent repetitions. Revisit [validation winners](../BASICS/12.md#selection) and the [nested validation example](https://scikit-learn.org/stable/auto_examples/model_selection/plot_nested_cross_validation_iris.html).

## Check the arithmetic in Python

```python
from statistics import mean
rows = [(1, 4), (1, 4), (7, 2)]
outer = []
for i, held in enumerate(rows):
    rest = rows[:i] + rows[i+1:]
    scores = list(map(mean, zip(*rest)))
    choice = scores.index(min(scores))
    outer.append(held[choice])
    print(i+1, "AB"[choice], held[choice])
print(min(map(mean, zip(*rows))), mean(outer))
```
