# Why can the GPU still wait after faster reads?

Reading, decoding, transforming and delivering a batch takes 8 ms. The GPU takes 5 ms to process it. Waiting until computation finishes to start the next read makes every batch cost 13 ms. Could preparation begin earlier?

## Follow each batch across two lanes { #intuition }

Treat preparation as one producer and the GPU as its consumer. Assume independent resources and enough buffering. A teal batch can start only after its purple counterpart finishes. Hatching marks idle space.

<div data-ai-demo="prefetch" data-autoplay="true"></div>

At 8 ms per input, batches are ready at 8, 16, 24 and 32 ms. The first computation ends at 13 ms, leaving 3 ms until the next batch. Three gaps cost 9 ms.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>Can a deeper buffer close the persistent 3 ms gap?</strong>
  <button type="button" data-why="Preloading only delays starvation.">Yes, just queue more</button>
  <button type="button" data-correct="true" data-why="Consumption outruns production, eventually draining any stock.">No sustained fix</button>
  <output aria-live="polite"></output>
</div>

## When should we stop adding readers? { #derive }

Let $d$ be preparation time and $g$ compute time. Batch $i$ is ready at $id$. It must also wait for the preceding computation. Starting at $e_0=0$, its finish time is

$$
e_i=\max(id,e_{i-1})+g.
$$

The first batch takes $d+g$. Each later completion costs another $\max(d,g)$. Reducing $d$ from 5 to 2 cuts the four-batch time from 25 to 22 ms entirely at startup. Both approach 200 batches per second.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Does mean preparation of 4 ms rule out stalls?</strong>
  <button type="button" data-correct="true" data-why="A slow file or long item can drain the queue.">Stalls remain possible</button>
  <button type="button" data-why="A mean hides runs of slow batches.">Guaranteed</button>
  <output aria-live="polite"></output>
</div>

## Diagnose a data pipeline { #research }

Replace raw inputs first with decoded data in host memory and then fixed device tensors. The first test removes storage and decoding, the second also removes transfers. Track queue depth, high-percentile waits and useful throughput. Check that parallel readers do not duplicate samples.

Pinned host memory can support asynchronous transfers. Overlap depends on hardware, streams and dependencies. Buffers also consume memory. See the [PyTorch tuning guide](https://docs.pytorch.org/tutorials/recipes/recipes/tuning_guide.html).

## Check the arithmetic in Python

```python
for prep in (8, 5, 2):
    end = 0
    for i in range(1, 5):
        end = max(i * prep, end) + 5
    print(prep, end, end - prep - 20)
```
