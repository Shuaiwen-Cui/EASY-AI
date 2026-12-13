# Is the GPU limited by compute or memory traffic?

One layer needs a large set of weights from device memory. If several inputs reuse the same tile of weights on chip, traffic need not grow in proportion to the batch.

## Separate arithmetic from traffic { #intuition }

Assume peak throughput of 40 TFLOP/s and memory bandwidth of 1 TB/s. Each input requires 8 GFLOP. Each batch reads 4 GB of weights once plus 0.1 GB of traffic per input. Units are decimal.

<div data-ai-demo="roofline" data-autoplay="true"></div>

The horizontal axis is **arithmetic intensity**, floating-point operations per byte transferred. The orange dot marks the theoretical ceiling. The teal slope rises with reuse until the purple compute ceiling takes over. The larger time bound below is the shortest duration permitted by both limits.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>With batch 8, what is the time lower bound?</strong>
  <button type="button" data-why="That covers only arithmetic.">1.6 ms</button>
  <button type="button" data-correct="true" data-why="4.8 GB requires 4.8 ms. The compute floor is 1.6 ms.">4.8 ms</button>
  <output aria-live="polite"></output>
</div>

## Why do the limits meet at 40? { #derive }

Let $F$ be work, $Q$ bytes, $P$ peak throughput and $W$ bandwidth. Time is at least $\max(F/P,Q/W)$. Divide work by that bound for the Roofline ceiling.

$$
F/t\le\min(P,W F/Q).
$$

The crossover intensity is $P/W=40$ FLOP/B. For batch $b$ the bounds in milliseconds are $0.2b$ and $4+0.1b$. Equating them yields $b=40$. Those two forties have different units. Changing the layer can change the crossover batch.

**Why fuse kernels?** Compute $u=x+b$ and then $y=\max(u,0)$. Writing and rereading a million FP32 intermediate values costs 8 MB. A fused kernel keeping the intermediate in registers can avoid this traffic with little change in arithmetic.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>At the compute ceiling, does doubling bandwidth lift the bound?</strong>
  <button type="button" data-correct="true" data-why="Compute remains the tighter limit.">No</button>
  <button type="button" data-why="That would require bandwidth to remain limiting.">It doubles</button>
  <output aria-live="polite"></output>
</div>

## Why do measurements fall below the roof? { #research }

CUDA kernels divide work among thread blocks. Registers and shared memory allow reuse, but heavy use can limit resident blocks. Scattered access can trigger extra transactions. Small matrices may expose too little parallel work. Measure actual bytes and execution time, then inspect [blockwise attention](../TOPICS/attention.md).

Further reading in [NVIDIA’s GPU performance guide](https://docs.nvidia.com/deeplearning/performance/dl-performance-gpu-background/index.html).

## Check the arithmetic in Python

```python
for b in (8, 40, 64):
    work, traffic = 8 * b, 4 + 0.1 * b
    compute_ms, memory_ms = work / 40, traffic
    print(b, round(work / traffic, 2), compute_ms, memory_ms)
```
