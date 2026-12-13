# Why does a fourfold kernel speedup yield a modest gain?

**AI infrastructure** brings data, accelerators, interconnects and services together. Keep three questions in view. How much useful work finishes per second? How long does one task wait? How much memory and device time does it consume?

Start with [one accelerator](roofline.md), [data delivery](prefetch.md), [communication](collective.md), [memory](sharding.md), [parallelism](pipelinepp.md) and [recovery](recovery.md). For inference follow [paging](paging.md), [scheduling](prefilling.md) and [service objectives](goodput.md). Device specifications and workloads are illustrative throughout.

## Trace one update { #intuition }

One training update processes 256 samples in 100 ms. The diagram separates four non-overlapping portions of elapsed time. Only matrix multiplication can be accelerated here. Predict the new sample throughput at a fourfold kernel speedup.

<div data-ai-demo="profile" data-autoplay="true"></div>

Matmul drops from 40 ms to 10 ms, saving 30 ms per step. Throughput moves from 2560 to about 3657 samples per second, a gain of about 43%.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>What is the limiting overall speedup?</strong>
  <button type="button" data-correct="true" data-why="The unchanged 60 ms gives 100 divided by 60.">About 1.67×</button>
  <button type="button" data-why="Input and waiting still take time.">Unbounded</button>
  <output aria-live="polite"></output>
</div>

## From serial fractions to a critical path { #derive }

Normalize baseline time to 1. A fraction $f$ sped up by $s$ now takes $f/s$ of the old total. Add unchanged time and invert to obtain Amdahl’s speedup.

$$
S=\frac{1}{(1-f)+f/s}.
$$

Real traces overlap. Suppose backprop runs from 0 to 40 ms and a transfer runs from 25 to 55 ms. Both must finish. Elapsed time is 55 ms, including 15 ms of exposed communication. Reducing the transfer from 30 to 10 ms saves only 15 ms overall. The longest dependency chain is the **critical path**.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Would shortening a transfer ending at 35 ms help here?</strong>
  <button type="button" data-why="The tasks overlap.">It saves the full reduction</button>
  <button type="button" data-correct="true" data-why="Computation still ends at 40 ms.">No</button>
  <output aria-live="polite"></output>
</div>

## How would you investigate low GPU utilization? { #research }

Fix the workload, precision, effective batch and input length distribution. Warm up, then time many complete updates. Ensure the device has finished at the timing boundaries so that host submission time alone cannot masquerade as execution time. Separate input gaps, kernel execution and synchronization waits on a timeline.

**Name a falsifiable experiment.** Substitute same-shape inputs already on device. If gaps persist, check synchronization and compute dependencies. Compare useful samples per second, peak memory and time to the same validation quality, changing one factor at a time.

### Design follow-up · Why does four-way training only double speed?

Hold model, precision and 256 examples per update fixed. One device needs 100 ms and four need 50 ms. Does this prove the devices are idle half the time?

| Question | What the evidence supports |
|---|---|
| Speed | Throughput rises from 2560 to 5120 examples per second. Strong-scaling speedup is 2 and parallel efficiency is $2/4=50\%$. This does not measure device busy time. |
| Cost | One update costs 0.1 device-seconds versus 0.2. At equal prices, quality and sample count the device cost per example doubles. |
| Attribution | A 20 ms synchronization event may overlap backward computation. Removing it saves the entire 20 ms only if all of it is exposed, bringing 50 down to 30 ms. |
| Test | Compare arrival times at synchronization. If one rank is late, inspect sequence lengths and inputs. If ranks arrive together, investigate message size, topology and bandwidth. |

Now fix 256 examples on each device. Global batch becomes 1024. Comparing time to the same validation quality requires tracking the number of updates as well.

## Check the arithmetic in Python

```python
for speed in (1, 4, 8):
    step_ms = 60 + 40 / speed
    print(speed, step_ms, round(100 / step_ms, 2), round(256000 / step_ms))
```
