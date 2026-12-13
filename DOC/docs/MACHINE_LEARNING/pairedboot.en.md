# Why can duplicating records shrink an interval?

Return to the [sampling lesson](sampling.md), now with an unknown population win rate. An independent test contains four drivers. The new model reduces mean absolute error by 1 minute. Does copying the table eight times make that finding more convincing?

## Pair the errors before choosing what to resample { #intuition }

| Driver | Old error | New error | Old minus new |
|---|---:|---:|---:|
| A | 4 | 1 | +3 |
| B | 4 | 1 | +3 |
| C | 4 | 5 | −1 |
| D | 4 | 5 | −1 |

The errors for the same trip travel together. Resampling row differences is equivalent to paired resampling. The **bootstrap** treats the observed rows as a temporary population and draws four times with replacement. A, A, C, D gives 1. C, D, C, D gives −1.

<div data-ai-demo="pairedboot" data-autoplay="true"></div>

The slider only creates copies. The upper chart draws rows independently. The lower draws drivers with all their rows, including a whole group twice when selected twice. Both axes show mean minutes saved. Heights use separate peak scales. The line connects percentile endpoints.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>With 32 rows, how many independent sources are present?</strong>
  <button type="button" data-why="Rows from one duplicated source are dependent.">32</button>
  <button type="button" data-correct="true" data-why="The copies agree perfectly.">4</button>
  <output aria-live="polite"></output>
</div>

## Why does just one interval cross zero? { #derive }

In the empirical distribution, +3 and −1 each have probability one half. After $n$ draws, $k$ occurrences of +3 give mean $-1+4k/n$ with probability $\binom nk/2^n$. Exact enumeration replaces random simulation.

Accumulate probability from the left. Take the first values reaching 2.5% and 97.5% as percentile endpoints. With four drivers the two extremes each have mass $1/16$, giving $[-1,3]$. Treating copies as 32 independent observations gives $[0.25,1.75]$ and spurious precision.

**95% is a nominal coverage target for a procedure.** Four independent units may miss rare outcomes entirely. Actual coverage of this percentile method can be far from 95%. The displayed SE is the standard deviation of bootstrap means conditional on this sample.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>With unequal trip counts, are driver and trip averages always equal?</strong>
  <button type="button" data-correct="true" data-why="Trip averaging weights frequent drivers more heavily.">No</button>
  <button type="button" data-why="Grouping addresses dependence. The estimand is a separate choice.">Yes</button>
  <output aria-live="polite"></output>
</div>

## Can bootstrapping undo tuning on the test table? { #research }

If the test set selected the winner, resampling its fixed errors retains selection bias. Evaluate the whole tuning procedure with [nested validation](nesting.md). For a range covering an individual future outcome see [prediction intervals](../TOPICS/conformal.md).

The calculation uses discrete quantiles without interpolation. Compare interval methods in [SciPy’s bootstrap guide](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.bootstrap.html).

## Check the arithmetic in Python

```python
from math import comb
def interval(n):
    def quantile(q):
        count = 0
        for k in range(n + 1):
            count += comb(n, k)
            if count >= q * 2**n:
                return -1 + 4 * k / n
    return quantile(0.025), quantile(0.975)
for repeats in (1, 8):
    print(repeats, interval(4 * repeats), interval(4))
```
