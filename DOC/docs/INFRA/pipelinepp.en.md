# Where does time go in a four-stage pipeline?

Split a network into four consecutive groups of layers, each on a different device. When the first receives input, the last has nothing to do. By the time that input reaches the final stage, is there more work for the first?

## Follow one number diagonally { #intuition }

Consider only a forward pass. Each stage takes one tick per microbatch and transfers are free. Rows are devices, columns are time. Hatching marks idle bubbles. Increase the microbatch count and watch the empty triangles at both ends.

<div data-ai-demo="pipelinepp" data-autoplay="true"></div>

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>When do all four microbatches finish?</strong>
  <button type="button" data-why="The fourth microbatch has just finished stage one.">Tick 4</button>
  <button type="button" data-correct="true" data-why="The first finishes at tick 4 and three more ticks complete the rest.">Tick 7</button>
  <output aria-live="polite"></output>
</div>

## Three ways to partition one computation { #derive }

**Data parallelism (DP)** partitions examples and synchronizes gradients. **Tensor parallelism (TP)** partitions dimensions within operations. For $Y=XW$, splitting the output columns of $W$ produces different columns of $Y$. Splitting the contracted dimension produces partial sums that need addition.

**Pipeline parallelism (PP)** partitions layers. Activations travel forward and their gradients travel back. With $p$ stages and $m$ microbatches, the first needs $p$ ticks, then one finishes per tick. Of $p(m+p-1)$ device slots, $pm$ are busy.

$$
U=\frac{m}{m+p-1}.
$$

This is an ideal forward pipeline. Training must also schedule backward work. Running all forwards first or interleaving forward and backward changes activation lifetimes. At fixed total batch, tiny microbatches can also make matrix operations inefficient and change tick duration.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>16 devices use TP=2, PP=4 and the rest for DP. Each replica processes 8 examples. Global count?</strong>
  <button type="button" data-correct="true" data-why="Each replica needs 8 devices, leaving just 2 replicas.">16</button>
  <button type="button" data-why="TP and PP cooperate on the same examples.">128</button>
  <output aria-live="polite"></output>
</div>

## What if a stage takes twice as long? { #research }

For stages lasting 1, 1, 2 and 1 ms, the first output takes 5 ms and later ones arrive every 2 ms. Four take 11 ms. Rebalance using measured durations and inspect transfer volume. Speeding up only the other stages leaves the steady bottleneck.

Read [GPipe](https://arxiv.org/abs/1811.06965) and [Megatron-LM](https://arxiv.org/abs/2104.04473) to compare microbatch schedules and device groups.

## Check the arithmetic in Python

```python
for m in (1, 4, 8):
    stages = 4
    ticks = m + stages - 1
    busy = stages * m
    print(m, ticks, busy, round(busy / (ticks * stages), 3))
```
