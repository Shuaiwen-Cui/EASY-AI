# Permutation importance and redundant features

Permutation importance measures how much a fixed model relies on a feature. If $X_1=X_2$ and only $X_1$ is used, permuting the second feature has no effect even though it could replace the first after refitting.

## Permutation, removal and refitting { #intuition }

In four held-out cases both signals happen to agree with the label. Move the last value of one column to the top, shifting the rest down. Counts of zeros and ones stay fixed. Their alignment with labels changes. Only the final frame allows retraining.

<div data-ai-demo="reliance" data-autoplay="true"></div>

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>Why does shifting the second column cause no errors?</strong>
  <button type="button" data-why="In the original table that column predicts all four rows.">The second column carries no information</button>
  <button type="button" data-correct="true" data-why="The first column stayed fixed.">The fitted rule never reads it</button>
  <output aria-live="polite"></output>
</div>

## Which question does each operation answer? { #derive }

**Permute one column.** Subtract shuffled accuracy from baseline accuracy. Shifting the first column predicts 1, 0, 0, 1 with two errors, a drop of 0.5. Repeat random permutations to estimate the mean and spread. Here every row matches half the time under uniform permutation, so the expected drop is also 0.5. A single drop can range from 0 to 1.

**Permute as a group.** Shuffling just one sensor creates conflicts unseen during training. Give both the same new row order to preserve their relationship while disrupting alignment with the label. The same 0.5 drop now measures reliance on the group.

**Drop and retrain.** Suppose the same duplication holds in training. Omitting the first sensor lets a new model learn to read the second and recover all four predictions. An important feature for the fitted model can be replaceable.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>If dropping either column alone costs nothing, can we drop both?</strong>
  <button type="button" data-correct="true" data-why="With no inputs a constant rule gets at most half right here.">That does not follow</button>
  <button type="button" data-why="Each single deletion kept a substitute.">Yes</button>
  <output aria-live="polite"></output>
</div>

## How would you select features honestly? { #research }

Split by time or entity as deployment requires. Select columns and fit within each training fold. Assess loss and collection cost on validation folds. Use an independent test only after freezing the procedure. Repeated selection by test importance leaks information. Asking whether changing a reading changes the outcome requires [causal assumptions](../TOPICS/causal.md).

## Check the arithmetic in Python

```python
from itertools import permutations
y = (0, 0, 1, 1)
def accuracy(pred):
    return sum(a == b for a, b in zip(pred, y)) / len(y)
for j in (0, 1):
    drops = []
    for order in permutations(range(4)):
        cols = [y, y]
        cols[j] = [y[i] for i in order]
        drops.append(1 - accuracy(cols[0]))
    print(j + 1, min(drops), sum(drops) / len(drops), max(drops))
```
