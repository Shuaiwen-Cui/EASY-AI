# Why can a long prompt stall a streaming response?

A is streaming a response when B submits a long prompt. Should the server read all of B first or pause to let A continue? The two readers experience speed differently.

## Start two clocks together { #intuition }

**Prefill** processes the prompt, builds KV state and yields the first output distribution. **Decode** uses that state to continue generation. TTFT measures arrival to first token. Inter-token latency (ITL) measures gaps between consecutive outputs.

A has just emitted when B arrives. B has 8 prompt tokens costing 1 ms each plus 1 ms per chunk. After every chunk, let A decode once in 1 ms. The last chunk immediately returns B’s first token. Ignore network and sampling costs.

<div data-ai-demo="prefilling" data-autoplay="true"></div>

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>With one whole prompt, who gets the next token first?</strong>
  <button type="button" data-why="A must wait for the entire chunk before computing.">A</button>
  <button type="button" data-correct="true" data-why="B at 9 ms and A at 10 ms.">B</button>
  <output aria-live="polite"></output>
</div>

## What does smoother streaming cost? { #derive }

For chunk size $k$, there are $n=8/k$ chunks. A waits $k+1$ ms for B and another 1 ms for its own token. B pays for 8 ms of work, $n$ launches and $n-1$ intervening A steps.

$$
\begin{aligned}
\mathrm{ITL}_A&=k+2,\\
\mathrm{TTFT}_B&=7+2n.
\end{aligned}
$$

At size 2 the longest A gap drops from 10 to 4 ms. B waits 15 ms, an extra 6 ms. Three come from additional launches and three from interleaved A steps.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Require A gaps at most 6 ms and B first token by 12 ms. Which size works?</strong>
  <button type="button" data-correct="true" data-why="A gap 6 ms, B first token 11 ms.">4</button>
  <button type="button" data-why="A is smoother but B waits 15 ms.">2</button>
  <output aria-live="polite"></output>
</div>

## Must a real scheduler serialize the two streams? { #research }

[Continuous batching](../BASICS/35.md) changes active requests between iterations. A real scheduler can batch prompt chunks with other decodes. Prefill can process many positions together. Small-batch decode is often sensitive to weight and cache traffic. Whether they complement each other depends on [arithmetic intensity](roofline.md), batch size and cache capacity.

The diagram serializes them to isolate delays. Compare [Sarathi-Serve](https://www.usenix.org/conference/osdi24/presentation/agrawal). Track queue time, TTFT and the distribution of individual gaps. Mean time per output token can hide a long stall.

## Check the arithmetic in Python

```python
for k in (8, 2, 4, 1):
    now = 0
    emitted = [0]
    for _ in range(8 // k):
        now += k + 1
        first_b = now
        now += 1
        emitted.append(now)
    print(k, first_b, max(b - a for a, b in zip(emitted, emitted[1:])))
```
