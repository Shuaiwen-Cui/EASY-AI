# How can independent causes become associated?

Either rain or an automatic sprinkler wets the ground. The timer ignores the weather. Wet ground makes rain seem more likely. Then you learn that the sprinkler ran. Why does rain seem less likely again?

## Generate forward and update with evidence { #intuition }

Let R denote rain, S spraying and W wet ground. Draw $R\to W\leftarrow S$. The causes are independent. Either one guarantees wet ground, and the ground stays dry if neither occurs.

<div data-ai-demo="evidence" data-autoplay="true"></div>

The top 20% represents rain. The right column is spraying. Gray means dry. Set the sprinkler probability to 0.5 and imagine 100 plots. Expect 10 with rain alone, 10 with both, 40 with spraying alone and 40 dry.

<div class="ai-quiz" role="group" aria-label="Check 1">
  <strong>Among wet plots, what is the chance of rain?</strong>
  <button type="button" data-why="Include the plots with both causes.">1/6</button>
  <button type="button" data-correct="true" data-why="20 of the 60 wet plots had rain.">1/3</button>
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

Let $P(S)=s$. Wet ground comes from rain, or from spraying without rain. These disjoint possibilities give $P(W)=0.2+0.8s$. Rain guarantees wet ground, hence $P(R,W)=0.2$. Divide to obtain the displayed probability.

Fix $s=0.5$. Wet ground raises rain probability to $1/3$. Given spraying too, rain falls to $10/50=0.2$. Given no spraying, rain becomes certain. Conditioning on the common effect makes the causes dependent. W is called a **collider**.

<div class="ai-quiz" role="group" aria-label="Check 2">
  <strong>Rain and spraying are negatively associated on wet plots. Will switching the sprinkler off increase rain?</strong>
  <button type="button" data-correct="true" data-why="Changing the timer leaves the weather mechanism alone.">No</button>
  <button type="button" data-why="Selecting wet ground changed the mixture.">Yes</button>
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
