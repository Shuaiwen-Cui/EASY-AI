# After four heads, is the probability of another head 1?

A coin of unknown bias lands heads four times in a row. Two people report 1 and 0.75. Before checking their arithmetic, ask what each is estimating.

## Fix the observations and vary the unknown { #intuition }

Assume a fixed probability $p$ of heads and independent tosses given $p$. At $p=0.5$ this sequence has probability $1/16$. Now fix the sequence and vary $p$. The **likelihood** $L(p)=p^4$ compares how well different parameter values support this observation.

<div data-ai-demo="likelihood" data-autoplay="true"></div>

Purple shows likelihood, teal shows posterior density after adding a prior. Each curve is divided by its own maximum to compare location and shape. The horizontal axis is the parameter. The slider controls the count of heads in four tosses.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>If purple reaches 1 at the right edge, must the parameter equal 1?</strong>
  <button type="button" data-why="Even a fair coin has a 1/16 chance of four heads.">Yes</button>
  <button type="button" data-correct="true" data-why="Likelihood does not assign probabilities to parameters. The chart also scales by peak height.">No</button>
  <output aria-live="polite"></output>
</div>

## Three answers from one dataset { #derive }

**Maximum likelihood.** For $k$ heads in a specific order the likelihood is $p^k(1-p)^{4-k}$. Counting heads adds a combinatorial factor independent of $p$. The negative log likelihood of the sequence divided by 4 is [mean binary cross-entropy](../BASICS/09.md). At an interior optimum $k/p=(4-k)/(1-p)$, giving $k/4$. For all heads or all tails monotonicity puts the peak on a boundary.

**Maximum a posteriori.** Choose a Beta(2,2) prior with density $6p(1-p)$, favoring moderate biases. By [Bayes’ rule](../BASICS/05.md) the posterior is proportional to prior times likelihood. Both exponents rise by 1. The same derivative puts its mode at $(k+1)/6$, or $5/6$ for four heads.

**Predict the next toss.** Average the possible values of $p$ using posterior weights. After four heads these weights are proportional to $p^5(1-p)$. The numerator includes the extra factor $p$ and the denominator normalizes the weights.

$$
\frac{1/7-1/8}{1/6-1/7}=\frac34.
$$

This uses $\int_0^1 p^j\,dp=1/(j+1)$. In general the Beta posterior mean gives $(k+2)/8$.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Which value gives the Bayesian prediction after four heads?</strong>
  <button type="button" data-correct="true" data-why="This averages over parameter uncertainty.">3/4</button>
  <button type="button" data-why="This is the mode. A skewed distribution can have a different mean.">5/6</button>
  <output aria-live="polite"></output>
</div>

## What if all four tosses are one replay? { #research }

Three copies add no independent evidence. For a single head the posterior is Beta(3,2), predicting $3/5$. Near-duplicates across train and test can create a similar illusion. Revisit [data splitting](../BASICS/03.md) and identify the independent unit.

## Check the arithmetic in Python

```python
for n, k in [(4, 2), (4, 4), (40, 40)]:
    mle = k / n
    mode = (k + 1) / (n + 2)
    predictive = (k + 2) / (n + 4)
    print(n, k, round(mle, 4), round(mode, 4), round(predictive, 4))
```
