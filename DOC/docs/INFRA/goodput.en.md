# Can higher throughput mean fewer on-time responses?

Two configurations consume equal device time. One completes 10 requests per second, the other 12. Which would you choose if users need a response within 100 ms?

## Account for every request { #intuition }

These are four hypothetical 10-second steady-state windows with comparable, correct, completed requests and no net backlog. Each window has at most two latency values. Purple is timely and teal late. Switching windows shows observations and cannot prove concurrency caused delays.

<div data-ai-demo="goodput" data-autoplay="true"></div>

Throughput divides completions by window length. **Goodput** here counts only correct, timely responses. With 99 of 100 on time we get 9.9 per second. With 84 of 120 the result falls to 8.4.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>At equal cost, which window has cheaper timely results?</strong>
  <button type="button" data-correct="true" data-why="The same cost covers 99 timely results.">100 completions</button>
  <button type="button" data-why="More completions did not increase goodput.">120 completions</button>
  <output aria-live="polite"></output>
</div>

## How can P99 be 80 ms when someone waited 140 ms? { #derive }

Sort latencies and use the one-based nearest rank $\lceil0.99N\rceil$. Of 100 requests the first 99 take 80 ms and the last 140 ms. P99 is 80 ms. Of 120 requests rank 119 lies in the slow group, giving P99 of 180 ms.

An **SLI** measures behavior and an **SLO** states a target. For a target of at least 99% correct responses within 100 ms, one late request among 100 just meets it. If 10 additional eligible requests were rejected, include them in the denominator. The rate becomes $99/110=90\%$.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Can we average per-replica P99 values for the fleet?</strong>
  <button type="button" data-why="A quantile loses the rest of the distribution.">Yes</button>
  <button type="button" data-correct="true" data-why="Combine observations or compatible histograms before computing quantiles.">No</button>
  <output aria-live="polite"></output>
</div>

## How would you detect a regression after launch? { #research }

Record [feature availability](../BASICS/34.md), model and data versions and request lengths. Track queues, errors, timeouts and memory by group. If latency rises, compare similar lengths and versions to isolate traffic shifts. A fast service can still lose quality. Use delayed labels and [online evaluation](../BASICS/36.md).

**Design question.** A new version raises throughput by 20%. Should it receive more traffic? Match workload, hardware and quality, then report goodput, tail latency and unit cost. Set criteria for canary evaluation and rollback in advance. See [Google SRE on service objectives](https://sre.google/sre-book/service-level-objectives/).

## Check the arithmetic in Python

```python
from math import ceil
for n, timely, fast, slow in [(60, 60, 45, 150), (100, 99, 80, 140),
                              (120, 84, 90, 180), (140, 70, 95, 300)]:
    samples = [fast] * timely + [slow] * (n - timely)
    p99 = samples[ceil(0.99 * n) - 1]
    print(n / 10, sum(t <= 100 for t in samples) / 10, p99)
```
