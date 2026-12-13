# Paired tests for classifiers

Two classifiers label 80 and 86 of the same 100 cases correctly. The accuracy gap is always six percentage points. Its statistical evidence also depends on the number of discordant pairs.

## Vary disagreements at a fixed net difference { #intuition }

Set aside cases where both agree. They contribute zero to the difference. The upper right cell counts A-only wins $t$, the lower left B-only wins $t+6$. Each bar below gives the null probability of an A-only win count, assuming equal chances.

<div data-ai-demo="compare" data-autoplay="true"></div>

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>If A alone wins 7, how many questions distinguish the models?</strong>
  <button type="button" data-correct="true" data-why="7 plus 13 counts disagreements. 13 minus 7 gives net wins.">20</button>
  <button type="button" data-why="Canceling opposing wins removes information about variability.">6</button>
  <output aria-live="polite"></output>
</div>

## How extreme is the result under equal odds? { #derive }

Assume independent identically distributed questions and two models fixed in advance. Under the null, A-only and B-only wins have equal population probabilities. Conditional on $m=2t+6$ disagreements, each discordant outcome behaves like a fair toss. The total for A is binomial.

For $t=0$, a clean sweep in either direction has probability $2/2^6=0.03125$. We count both directions by design. For $t=7$, at most 7 or at least 13 A wins out of 20 are equally extreme. Counting arrangements gives the two-sided exact McNemar test.

$$
p=2\sum_{j=0}^{t}\binom mj 2^{-m}.
$$

The second result is about 0.263. The combined orange tails have grown. Each disagreement contributes +1 or −1, so the sum has standard deviation $\sqrt m$ under the null. A gain of 6 looks less unusual relative to $\sqrt{20}$.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>What does 0.03125 measure?</strong>
  <button type="button" data-why="Inferring a probability for a hypothesis needs further modeling and a prior.">The probability that the models are equally good</button>
  <button type="button" data-correct="true" data-why="We assumed equal odds and counted both tails.">A result at least this extreme given the null and discordant count</button>
  <output aria-live="polite"></output>
</div>

## What if each question has ten paraphrases? { #research }

Errors may cluster by original question. Preserve the pairing, resample whole question groups and examine an interval for the difference. If tuning repeatedly used the test set, obtain an independent evaluation. Report the six percentage points, paired counts, sampling unit and practical cost together. See [model selection](../BASICS/pipeline.md).

**One significant feature in ten tests?** Compare the risk of any false alarm with the expected fraction of false discoveries in [multiple testing](../MACHINE_LEARNING/multitest.md).

## Check the arithmetic in Python

```python
from math import comb
for t in (0, 7, 14):
    m = 2 * t + 6
    p = 2 * sum(comb(m, j) for j in range(t + 1)) / 2**m
    print(t, t + 6, m, round(p, 5))
```

**Follow-up**　[With errors in minutes, should we resample trips or drivers?](../MACHINE_LEARNING/pairedboot.md)
