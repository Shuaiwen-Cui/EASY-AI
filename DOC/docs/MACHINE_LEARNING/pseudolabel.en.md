# Can unlabeled data help a mistake spread?

Arrange eleven samples by a measured value, at positions 0 through 10. Human labels give class 0 at the left end and class 1 at the right. Can the nine unlabeled samples help?

## Move one step per round { #intuition }

Semi-supervised learning uses both labeled and unlabeled data. Here a simple neighborhood rule shows how pseudo-labels enter later rounds. An unlabeled point checks its immediate neighbors. If any are labeled and their votes agree, adopt that class. With silence or disagreement, abstain. Update simultaneously each round and freeze accepted labels.

<div data-ai-demo="pseudolabel" data-autoplay="true"></div>

The upper row contains the algorithm’s labels. Bold frames are human annotations and dots mean unresolved. The lower row is for auditing only. Positions 0 through 2 are class 0 and the rest are class 1. The algorithm never sees this row. Pause at round 3 and locate the first underline.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>With endpoints only, which label first reaches position 3?</strong>
  <button type="button" data-correct="true" data-why="Position 2 sends 0 while position 4 is unknown.">0</button>
  <button type="button" data-why="That is the audit truth, which has not reached this position.">1</button>
  <output aria-live="polite"></output>
</div>

## Why can a unanimous vote still be wrong? { #derive }

At round 3 position 3 accepts an incorrect 0. At round 4 it passes that error to position 4. At round 5 the middle receives both classes and abstains. Eight pseudo-labels include two mistakes. Coverage of the nine initially unlabeled cases is $8/9$. Accuracy among accepted pseudo-labels is $6/8$.

One vote out of one is 100%, yet the evidence comes from one source. The two wrong labels also share a propagation chain. Treating a prediction as fresh evidence can reinforce the initial mistake, an instance of **confirmation bias**.

Restart with a verified 1 at position 5. Position 4 receives 1 in round one and position 3 in round two, placing the boundary correctly for this particular dataset.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>If positions 0 through 4 become class 0 and the rest 1, do predictions change with labels at 0, 5 and 10?</strong>
  <button type="button" data-why="The hidden change is unavailable to the algorithm.">Yes</button>
  <button type="button" data-correct="true" data-why="All three seeds stay fixed. Positions 3 and 4 now receive wrong labels.">No</button>
  <output aria-live="polite"></output>
</div>

## When does unlabeled data help? { #research }

Extra assumptions link geometry to labels. Similar examples might share classes or boundaries may lie in sparse regions. Here equal spacing gives no obvious boundary. For propagation, inspect [graph shortcuts](geodesic.md) between classes. Self-training often accepts confident model predictions and refits. Both approaches need error checks.

**Evaluation.** Reserve genuinely labeled validation cases. Compare a labeled-only baseline against pseudo-labeling and report coverage and errors by class. Choosing which examples humans should label under a fixed budget leads to [active learning](../TOPICS/acquire.md). See [semi-supervised methods](https://scikit-learn.org/stable/modules/semi_supervised.html).

## Check the arithmetic in Python

```python
for seeds in ({0: 0, 10: 1}, {0: 0, 5: 1, 10: 1}):
    labels = dict(seeds)
    for _ in range(5):
        old = dict(labels)
        for i in range(1, 10):
            votes = {old[j] for j in (i-1, i+1) if j in old}
            if i not in old and len(votes) == 1:
                labels[i] = votes.pop()
    errors = [i for i, v in labels.items() if v != int(i >= 3)]
    print(len(seeds), sorted(errors), 11 - len(labels))
```
