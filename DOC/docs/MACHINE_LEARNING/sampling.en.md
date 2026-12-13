# Why can a better model lose on a fresh sample?

Two models predict the same trip. Take one trip per driver. Subtract the new absolute error from the old one. A positive difference means fewer minutes of error. Suppose the new model saves 3 minutes for half of drivers and loses 1 for the rest.

## Each bar represents many possible test sets { #intuition }

Before drawing a driver we do not know the difference. A number determined by a random outcome is a **random variable**, here $D$. Its expectation is $(3-1)/2=1$. Draw independent batches of drivers and record the mean for each batch. Those means have their own **sampling distribution**.

<div data-ai-demo="sampling" data-autoplay="true"></div>

The axis gives the mean gain of a whole batch. Orange means a tie or loss. Heights are relative to the tallest bar in that frame. The chart enumerates every possible count of wins.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>With 4 drivers and only 1 win, what is the mean gain?</strong>
  <button type="button" data-why="Counting wins ignores their sizes.">−0.5</button>
  <button type="button" data-correct="true" data-why="The gain of 3 offsets three losses of 1.">0</button>
  <output aria-live="polite"></output>
</div>

## What do standard deviation and standard error measure? { #derive }

Four draws have 16 equally likely orderings. One has no wins and four have one win. Hence the chance of a tie or loss is $5/16$. With $k$ wins in $n$ draws the total is $3k-(n-k)$, giving

$$
\bar D=-1+4k/n.
$$

Each individual difference is 2 minutes from the population mean, giving variance 4. Independent terms contribute variances adding to $4n$. Dividing the sum by $n$ divides its variance by $n^2$. Thus the mean has variance $4/n$. Its standard deviation is the **standard error**.

$$
\mathrm{SE}(\bar D)=2/\sqrt n.
$$

At 4 drivers the standard error is 1 minute. At 16 it is half a minute. Individual variation is unchanged.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>From 2 to 4 drivers the standard error falls. Must tie-or-loss probability fall too?</strong>
  <button type="button" data-correct="true" data-why="It rises from 25% to 31.25%. A single win among 4 now ties.">No</button>
  <button type="button" data-why="Smaller variance does not ensure monotonic tails at every discrete cutoff.">Yes</button>
  <output aria-live="polite"></output>
</div>

## What if there is only one test set? { #research }

Exact probabilities were possible because the population was specified. In practice there may be only one test set. Identify independent units before [bootstrapping](pairedboot.md). Repeated trips from one driver challenge the independence assumption.

## Check the arithmetic in Python

```python
from math import comb, sqrt
for n in (2, 4, 16, 32):
    ways = sum(comb(n, k) for k in range(n // 4 + 1))
    print(n, round(2 / sqrt(n), 3), round(ways / 2**n, 5))
```
