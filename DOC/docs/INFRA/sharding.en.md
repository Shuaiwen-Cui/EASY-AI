# Training memory and state sharding

A billion parameters at two bytes each need just 2 GB of weights. Why might a 12 GB device fail to train this model? Account for what persists across an update and what appears temporarily.

## What lives beside a parameter? { #intuition }

Take one mixed-precision Adam design. Each parameter has 2 bytes of working weights, 2 bytes of gradients, a 4-byte FP32 master copy and two 4-byte moment estimates. Group the last three as 12 optimizer bytes. The moments track gradient history in [Adam](../BASICS/23.md).

<div data-ai-demo="sharding" data-autoplay="true"></div>

Across four devices, first partition optimizer state, then gradients, then working weights. Budget 3 GB of activations and 1 GB of scratch per device. In the last mode add a 0.5 GB layer-gather buffer. The upper bar covers model state, the lower one estimates simultaneous usage.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>How much state remains with only optimizer sharding?</strong>
  <button type="button" data-why="That requires partitioning every state.">4 GB</button>
  <button type="button" data-correct="true" data-why="2 for weights, 2 for gradients and 3 for the optimizer.">7 GB</button>
  <output aria-live="polite"></output>
</div>

## Why gather after sharding? { #derive }

For $D$ devices, bytes per parameter here are 16 under ordinary data parallelism, $4+12/D$ for ZeRO-1, $2+14/D$ for ZeRO-2 and $16/D$ for ZeRO-3. A billion parameters turn these numbers into decimal GB.

If each device stores a quarter of the weights but needs a full layer for local inputs, [AllGather](collective.md) can assemble that layer before use. Release it afterward. In the backward pass ReduceScatter routes gradients to the shard owners for updates. Fully sharded data parallelism (FSDP) also faces gather and release timing decisions.

Prefetching a new layer before releasing the previous one can hide communication while raising the peak. This model assumes simultaneous allocations and excludes fragmentation, framework and communication reserves. Precision and optimizer design change the 16-byte estimate.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Does reducing state from 16 to 4 GB always quarter peak usage?</strong>
  <button type="button" data-correct="true" data-why="Activations, scratch and gathers bring this peak to 8.5 GB.">No</button>
  <button type="button" data-why="State is only part of the peak.">Yes</button>
  <output aria-live="polite"></output>
</div>

### Activation peaks after sharding { #replaymemintro }

After state sharding, backward computation still needs information from the forward pass. Consider a chain of $N$ equal-width layers. Each backward operation needs only its layer input and the upstream gradient. Split the chain into segments of $d$ layers, retaining only segment inputs. Rebuild the other inputs of one segment before backpropagating through it and freeing them.

<div data-ai-demo="replaymem" data-autoplay="true"></div>

Each cell represents a layer input in row order. Purple marks saved boundaries and orange marks inputs just rebuilt for the last segment. All boundaries are still live here. Later segments release them successively, so this is the peak. The lower plot stacks both terms.

$$
\begin{aligned}
M(d)&=N/d+(d-1),\\
F_{\mathrm{extra}}&=(N/d)(d-1).
\end{aligned}
$$

$M$ counts simultaneous inputs, while $F_{\mathrm{extra}}$ counts extra forward layer evaluations over the whole backward pass. With $N=16,\ d=4$, four saved inputs plus three temporary ones give a peak of 7 and a total of 12 layer replays. Saving only the first input forces all 15 others to be reconstructed together.

The continuous approximation has $M'(d)=1-N/d^2$, minimized at $\sqrt N$. Compare nearby divisors. This result assumes full segment reconstruction and excludes gradients, workspaces and branches. For a real network, choose boundaries using activation bytes and replay times per layer.

## What if only long sequences run out of memory? { #research }

Hold parameter count fixed and compare peak usage across lengths and microbatch sizes. If activations dominate, **activation checkpointing** saves selected boundaries and recomputes intermediates during backward. Smaller microbatches plus [gradient accumulation](../BASICS/22.md) can preserve effective batch size. Both can cost time and neither removes the parameters themselves.

Compare the [ZeRO paper](https://arxiv.org/abs/1910.02054) with [mixed precision](../TOPICS/precision.md), then see how [tensor parallelism](pipelinepp.md) splits computation within a layer.

## Check the arithmetic in Python

```python
for stage in range(4):
    weights = 2 / (4 if stage >= 3 else 1)
    gradients = 2 / (4 if stage >= 2 else 1)
    optimizer = 12 / (4 if stage >= 1 else 1)
    state = weights + gradients + optimizer
    peak = state + 4 + (0.5 if stage == 3 else 0)
    print(stage, state, peak)
```
