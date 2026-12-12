# Do different windows contain different data?

Suppose we want to recognize **unseen vibration segments**. Each window contains eight samples. The top row is training data and the bottom row is test data. The labels identify original sample indices. Change the stride and watch the orange overlap.

<div data-ai-demo="windows" data-autoplay="true"></div>

## Two records share seven inputs

The interval $[0,8)$ contains indices 0 through 7. With stride 1 the next window reuses indices 1 through 7. Randomly assigning these adjacent windows to different sets can place part of the test input in training.

$$
\text{Shared samples}=\max(0,L-S)
$$

Here $L$ is the window length and $S$ is the separation between starts. At stride 1, the test window reuses $7/8=87.5\%$ of its samples. This measures reuse. It does not tell us how much an accuracy estimate changes.

## Choose the split to match the question

- **New segments on one device.** Split raw records in time, then window each partition separately. Drop windows that cross the boundary. Fit scaling parameters on training data only.
- **New devices.** Hold out entire devices. Even nonoverlapping segments may share device-specific frequency patterns.
- **Forecasting.** Past inputs available at prediction time can be legitimate. Check the horizon of every label so that training cannot use future targets prematurely.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>At stride 8 the orange area vanishes. Does this establish generalization to new devices?</strong>
  <button type="button" data-why="Only direct overlap of these two windows has been ruled out.">Yes</button>
  <button type="button" data-why="Neighboring segments can still be correlated and share a device. Test on held-out devices." data-correct="true">No</button>
  <output aria-live="polite"></output>
</div>

## Verify with the original sample indices

```python
L = 8
train = set(range(L))
for stride in (1, 4, 8, 10):
    test = set(range(stride, stride + L))
    shared = train & test
    print(stride, sorted(shared), len(shared) / L)
    assert len(shared) == max(0, L - stride)
```

For an interview, design a comparison using the same held-out devices and evaluation metrics. Compare validation strategies on development data, then evaluate the chosen models on the held-out devices to see whether validation was predictive.

## One-minute interview practice

Can a training target cross a split even if the inputs are disjoint?

??? question "Explain it first, then check"
    Use indices 0 through 7 for the training input and the mean of 8 through 10 as its target. If evaluation starts at index 8, the training label is unavailable at that point. A model trained on it would use later data. Track input and target intervals separately and check when each label becomes available.

[Revisit the alert threshold](../MACHINE_LEARNING/index.md) · [Time series validation and gaps](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html)
