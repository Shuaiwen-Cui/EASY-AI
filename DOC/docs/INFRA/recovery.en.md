# Do frequent checkpoints finish training sooner?

A worker drops out and its group must restart. A morning checkpoint may lose hours by afternoon. Saving every minute can leave devices constantly waiting for writes.

## Compare costs over equal useful progress { #intuition }

One synchronous save costs 1 minute. Assume one interruption per 200 minutes of useful computation on average, roughly uniform within an interval. Normalize overhead to each 100 useful training minutes.

<div data-ai-demo="recovery" data-autoplay="true"></div>

At a five-minute interval, 20 saves consume 20 minutes. Each failure loses 2.5 minutes on average and 100 useful minutes see half a failure in expectation. Add 1.25 minutes. The denominator is useful work time.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>With saves every 20 minutes, what progress is lost per failure on average?</strong>
  <button type="button" data-why="That corresponds to failing just before a save.">20 minutes</button>
  <button type="button" data-correct="true" data-why="Failure can strike anywhere in the interval.">10 minutes</button>
  <output aria-live="polite"></output>
</div>

## Why do the two costs balance? { #derive }

Let $T$ be useful time between saves, $C$ write time and $M$ mean failure interval. Add the cost of writes and expected replay to approximate fractional overhead.

$$
h(T)=C/T+T/(2M).
$$

Setting the derivative $-C/T^2+1/(2M)$ to zero yields $T=\sqrt{2CM}$. Here that is 20 minutes. Five minutes of writes plus five of replay make 100 useful minutes take about 110. The estimate excludes restart overhead, failures during saves and repeated failures.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>If exposed save time falls to 0.25 minute with unchanged assumptions, which interval wins?</strong>
  <button type="button" data-correct="true" data-why="Quartering the cost halves the interval.">10 minutes</button>
  <button type="button" data-why="The optimum scales with the square root of write time.">5 minutes</button>
  <output aria-live="polite"></output>
</div>

## Why can training diverge after restoring weights? { #research }

The next [Adam](../BASICS/23.md) step depends on both moments and the step count. Check the learning-rate schedule, loss scale, random states, data shards and next sample position. All distributed shards must come from the same completed snapshot.

**How to test recovery?** With controlled inputs and randomness, compare next batch IDs, loss and updates against an uninterrupted run. Activation checkpointing reconstructs intermediates during backward. Recovery requires durable state. See [PyTorch’s saving and loading examples](https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html).

## Check the arithmetic in Python

```python
for t in (5, 20, 60):
    writing = 100 / t
    replay = 100 / 200 * (t / 2)
    print(t, round(writing, 2), replay, round(writing + replay, 2))
```
