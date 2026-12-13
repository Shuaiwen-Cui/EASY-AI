# Bayesian networks and collider bias

Independent causes $R$ and $S$ both influence $W$. Conditioning on their common effect can induce an association between the causes.

## From the joint to the conditional distribution { #intuition }

$$
R\longrightarrow W\longleftarrow S
$$

Here $W$ is the logical OR of two binary variables. Condition on $W=1$, then also on $S=1$. Compare the posterior probability of $R$.

<div data-ai-demo="evidence" data-autoplay="true"></div>

Hold $P(R)=0.2$ and vary $s=P(S)$. The upper row has area 0.2 and the right column has area $s$. Gray marks $W=0$. The other three areas sum to $P(W)$. Set $s=0.5$ and read off the areas.

<div class="ai-quiz" role="group" aria-label="At P(S) = 0.5, what is P(R = 1 | W = 1)?">
  <strong>At P(S) = 0.5, what is P(R = 1 | W = 1)?</strong>
  <button type="button" data-why="Include the region where R and S are both true.">1/6</button>
  <button type="button" data-correct="true" data-why="The retained area is 0.6 and the part with R true has area 0.2.">1/3</button>
  <output aria-live="polite"></output>
</div>

## How does the graph specify a joint distribution? { #derive }

A Bayesian network factors the joint distribution into a conditional for each node given its parents. Here the roots are independent and the last factor is a deterministic truth table.

$$
\begin{aligned}
&P(r,s,w)\\
&=P(r)P(s)P(w\mid r,s).
\end{aligned}
$$

The event $W=1$ splits into two disjoint regions, $R=1$ and $R=0,S=1$. Independence gives $P(W)=0.2+0.8s$. Since $R=1$ implies $W=1$, the numerator remains 0.2.

At $s=0.5$, $P(R\mid W)=1/3$. Observing $S=1$ lowers the posterior to 0.2. Observing $S=0$ raises it to 1. Conditioning on their common effect makes the independent variables dependent. In $R\to W\leftarrow S$, $W$ is a **collider**.

<div class="ai-quiz" role="group" aria-label="In this causal graph does intervening on S change the marginal probability of R?">
  <strong>In this causal graph does intervening on S change the marginal probability of R?</strong>
  <button type="button" data-correct="true" data-why="There is no directed path from S to R.">No</button>
  <button type="button" data-why="The association induced by conditioning on W does not imply a causal effect.">Yes</button>
  <output aria-live="polite"></output>
</div>

## When can adjustment introduce bias? { #research }

If either of two skills is sufficient to qualify, looking only at finalists can make the skills seem to trade off. Compare a shared cause $R\leftarrow U\to S$ with this shared effect. With no other paths, conditioning on U blocks the fork. Conditioning on W opens the collider path. Continue to [causal inference](../TOPICS/causal.md).

## Check the arithmetic in Python

```python
for s in (0.1, 0.5, 0.9):
    both = 0.2 * s
    only_rain = 0.2 * (1 - s)
    only_spray = 0.8 * s
    wet = both + only_rain + only_spray
    print(s, round((both + only_rain) / wet, 3), round(both / s, 3))
```
