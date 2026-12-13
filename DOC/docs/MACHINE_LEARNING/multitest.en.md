# What changes when we run ten tests at once?

Suppose ten proposed features are all ineffective. Test each and announce an improvement if any p-value is at most 0.05. Under independent tests with continuous uniform null p-values, a single test has a 5% false alarm probability. What is the probability of at least one false alarm across ten?

## From one test to a family { #intuition }

Use the complement. No false alarms has probability $0.95^{10}$, so at least one occurs about 40.1% of the time across repeated runs of the entire procedure. When tests reuse validation data, independence needs justification.

Now inspect a different set of observations. Here are ten sorted p-values. The true null hypotheses are unknown.

| Rank | p | Rank | p |
|---:|---:|---:|---:|
| 1 | .003 | 6 | .090 |
| 2 | .011 | 7 | .180 |
| 3 | .014 | 8 | .320 |
| 4 | .030 | 9 | .540 |
| 5 | .048 | 10 | .900 |

<div data-ai-demo="multitest" data-autoplay="true"></div>

The horizontal axis is rank and the vertical axis is the p-value. Only the first six points are shown for clarity. All ten enter the calculation. The gray dashed line is the unadjusted cutoff, orange is Bonferroni and purple shows the BH thresholds. Teal marks BH selections. Below the plot, compare the p-value on the left with the rank-specific cutoff on the right for ranks 2 and 3. Pause at 5%. Which one exceeds its own cutoff but still gets selected?

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>What does 40.1% refer to in the opening example?</strong>
  <button type="button" data-correct="true" data-why="It concerns the whole family.">The probability of at least one false alarm</button>
  <button type="button" data-why="This calculation does not assign a posterior probability to a discovery.">The chance that each discovery is false</button>
  <output aria-live="polite"></output>
</div>

## What do the corrections control? { #derive }

Let $R$ count rejections and $V$ count false rejections. The **family-wise error rate** is $P(V\ge 1)$. If even one false rejection is costly, allocate $q/m$ per test. The union probability is bounded by the sum, so Bonferroni controls this rate at $q$ even under dependence when the null p-values are valid.

The **false discovery rate** is the expected fraction of false rejections among discoveries, counted as zero when there are none.

$$
\mathrm{FDR}=E\!\left[\frac{V}{\max(R,1)}\right].
$$

Benjamini–Hochberg (BH) sorts the p-values and finds the **largest rank** satisfying $p_{(i)}\le iq/m$. If none qualifies, select nothing. Otherwise include that rank and all earlier ones. BH controls FDR under independence or suitable positive dependence conditions.

At $q=0.05$ the first three thresholds are .005, .010 and .015. The second p-value .011 exceeds its own threshold but .014 passes the third. No later rank qualifies. BH takes the first three, Bonferroni only the first.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>What happens if we stop at the first failure at rank two?</strong>
  <button type="button" data-why="Later ranks must be checked too.">That gives the BH result</button>
  <button type="button" data-correct="true" data-why="The last qualifying rank is 3.">We miss ranks 2 and 3</button>
  <output aria-live="polite"></output>
</div>

## What if dozens of charts were inspected first? { #research }

Correcting only ten tests chosen after inspecting results cannot automatically undo earlier screening. Account for the family actually tried, reserve independent confirmation data and report effect sizes with uncertainty. FDR cannot promise at most one false result in a particular set of three.

Compare [paired testing](../PRINCIPLES/compare.md) of fixed models with [nested validation](nesting.md) of a selection procedure. See [SciPy on false discovery control](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.false_discovery_control.html) for dependence conditions.

## Check the arithmetic in Python

```python
p = [.003, .011, .014, .030, .048, .090, .180, .320, .540, .900]
m = len(p)
for q in (.01, .05, .10):
    raw = sum(v <= q for v in p)
    bonf = sum(v <= q/m for v in p)
    last = max((i for i, v in enumerate(sorted(p), 1) if v <= i*q/m),
               default=0)
    print(q, raw, bonf, last)
```
