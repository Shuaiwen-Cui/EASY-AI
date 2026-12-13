# Why do fewer players finish with a puzzle hint?

Fifty people come to a weekend puzzle club. Of the 25 who choose a hint, 12 finish on time. Of the 25 who skip it, 13 finish. Should the club switch hints off next time?

Two questions are easy to confuse. **How did the people who chose a hint do? What would happen if the same people all saw a hint, compared with none of them seeing it?** Let’s see how far a fictional score sheet can take us.

## Find the reversal in 50 tiles { #intuition }

Each player gets an easy or a hard puzzle, then chooses an opening screen. Those who choose a hint see the finished picture for ten seconds. The others see a blank screen for ten seconds. Everyone then has three minutes to solve their puzzle alone. They play once. Record whether they finish in time.

<div data-causal="mix">Overall, 12/25 finish with a hint and 13/25 without one. On easy puzzles the counts are 4/5 versus 12/20. On hard puzzles they are 8/20 versus 1/5.</div>

Select **Easy**. On the left, 4 of 5 bright circles have checks. On the right, 12 of 20 do. More people finished on the right, but four times as many people played there. Now select **Hard** and count the bright squares on each side. Nobody has moved or changed their result.

| Puzzles | Hint | No hint | Gap |
| --- | --- | --- | --- |
| Easy | 4/5 | 12/20 | +20 pp |
| Hard | 8/20 | 1/5 | +20 pp |
| All | 12/25 | 13/25 | −4 pp |

We always subtract the no-hint rate from the hint rate. The unit pp means percentage points. Easy puzzles give 80% minus 60%. Hard puzzles give 40% minus 20%. Both gaps are positive, yet pooling the groups gives 48% minus 52%. This is **Simpson’s reversal** from [Online evaluation](../BASICS/36.md).

### Who asks for help?

Pick someone from the hint group at random. The chance they got a hard puzzle is 20/25. In the no-hint group it is only 5/25. The hint group had to tackle many more hard puzzles.

Now turn the question around. Among players with hard puzzles, 20/25 chose a hint. Among players with easy puzzles, only 5/25 did. The numbers happen to agree in both directions because there are 25 people at each difficulty and 25 choosing each screen. In another table, check the [denominator of each conditional probability](../BASICS/05.md) again.

If difficulty affects both seeking help and finishing, it is a **confounder**. A gap between groups that chose their own screens could appear even if hints did nothing.

<div class="ai-quiz" role="group" aria-label="Explain the reversal">
  <strong>Keep the four within-group rates fixed. If both groups get 30% easy puzzles, what is the gap?</strong>
  <button type="button" data-why="−4 came from easy shares of 20% and 80%. The weights are now equal across groups.">−4 pp</button>
  <button type="button" data-why="The gaps within easy and hard puzzles remain. The two rates are 52% and 32%.">0 pp</button>
  <button type="button" data-correct="true" data-why="The gap is 20 points at both difficulties. Weighting gives 0.3 × 20 + 0.7 × 20, still 20.">+20 pp</button>
  <output aria-live="polite"></output>
</div>

## Does balancing difficulty answer the causal question? { #derive }

Let $q$ be the fraction of easy puzzles. Recalculate each group’s finish rate at that mix. Subscript 1 denotes a hint and 0 a blank screen.

$$
\begin{aligned}
r_1(q)&=0.8q+0.4(1-q)\\
      &=0.4+0.4q,\\
r_0(q)&=0.6q+0.2(1-q)\\
      &=0.2+0.4q.
\end{aligned}
$$

<div data-causal="standardize">Raise the easy share from 20% to 50% in the hint group and lower it from 80% to 50% in the other group. The finish rates tie at 50% along the way and end at 60% versus 40%.</div>

**Start with area.** Press **Reset**. Each grid has 20 columns and 5 rows. In the top grid, easy puzzles take 4 columns and their finish rate fills 4 rows, coloring 16 cells. Hard puzzles take 16 columns and fill 2 rows, coloring 32 cells. That makes 48 cells. Each cell contributes one percentage point. The 100 cells are a measuring scale. We still have just 50 players.

**Press the right arrow once.** The top grid gains one easy column and the bottom grid loses one. The top gains two filled cells and the bottom loses two, leaving both with 50. Their easy shares are 25% and 75%. **Equal finish rates can still hide very different puzzle mixes.**

**Drag all the way right.** Half the original 50 got easy puzzles. Giving each group that half-easy, half-hard mix yields 60% and 40%. Reweighting to a common target population is called **standardization**. If the gaps at the two difficulties differed, the choice of target population would affect the final gap.

Where do the extra 24 points from −4 to +20 come from? Substitute the original easy shares $q_1=0.2$ and $q_0=0.8$ into the two formulas. The gap has two parts.

$$
\begin{aligned}
&r_1(q_1)-r_0(q_0)\\
&=0.2+0.4(q_1-q_0)\\
&=0.2-0.24=-0.04.
\end{aligned}
$$

### Two questions for each player, only one recorded answer

Imagine returning to one player’s first attempt, with the same puzzle and time limit. Write $Y(1)$ for whether they would finish if shown the hint and $Y(0)$ for whether they would finish with a blank screen. These two binary values are **potential outcomes**. Call the actual screen $A$ and the recorded outcome $Y$. The outcome under the other screen is **counterfactual**. A replay could benefit from memory, so it cannot recover that first attempt under the other screen.

We want to compare this group’s finish rates if everyone saw a hint and if nobody did. For these 50 players the average effect is the difference between the two columns’ finish counts divided by 50. Choose **Blanks** to see what the scorekeeper could never record.

<div data-causal="worlds">Keep the four observed groups fixed. Copying finish rates within difficulty gives 30/50 versus 20/50. Unchanged individual results give 25/50 on both sides. Distraction could also give 20/50 versus 30/50.</div>

Start with the first row. Five players actually saw the hint and four finished. How many would have finished with a blank screen? Any integer from zero to five fits the records. Try the same question for each of the other rows.

- **Matched.** Within a difficulty, assume people switching screens would match the finish rate of those who actually saw that screen. Fill the first blank with $5\times 60\%=3$ and the second with $20\times 80\%=16$. The two columns total 30 and 20 finishes, a gap of +20 points.
- **Same.** Suppose every player’s result would stay the same if their screen changed. Both columns total 25 finishes. Perhaps experienced players are keener to see the picture and more likely to finish anyway.
- **Harm.** Perhaps small details in the picture distract some players. Fill the blanks from top to bottom with 5, 8, 12 and 0. If everyone sees the hint, $4+8+8+0=20$ finish. If nobody sees it, $5+12+12+1=30$ finish. The effect is −20 points.

Can that last scenario work player by player? Within each row put actual finishers first. In each column, count from the start of the same line to mark the required number of finishers. Everyone who would finish with a hint would also finish with a blank screen. Ten others would finish only with a blank screen. This is one possible pairing. The score sheet cannot tell us who those ten would be.

**Now change a single box.** Select **Matched** and drag the lower slider from 16 to 6. Row two contains 20 players who actually skipped the hint. Suppose only six would have finished with a hint. Keep the other three rows fixed. The All see total drops from 30 to 20. The None see total stays at 20. Move one tick farther left and the effect becomes −2 points. Which record in the first chart needs updating?

None. You changed only an outcome that this group never experienced. Select **Matched** again to undo the edit.

### How narrow a range can we justify?

Let $u$ count those who skipped the hint but would finish if shown it. Let $v$ count those who saw the hint but would finish without it. Both counts range from 0 to 25. We already know of 12 and 13 finishes in the two columns.

$$
\begin{aligned}
\tau&=\frac{12+u}{50}-\frac{13+v}{50}\\
    &=\frac{u-v-1}{50}.
\end{aligned}
$$

Select **Lower** and **Upper**. Setting $(u,v)$ to $(0,25)$ and $(25,0)$ attains −52 and +48 points. A single additional finish in either column moves the gap by two points. The line marks the range. Only 51 values are feasible for these players. We have assigned no probabilities to them. This range is distinct from a confidence interval for sampling uncertainty.

Every scenario leaves the first chart untouched. Even if we treat these 50 players as types with population weight 1/50 each and know the observable distribution exactly, the sign of the effect still has no unique answer. This is **non-identifiability**. A model that reproduces the table perfectly could still fail to tell us whether to show hints. [Pearl’s analysis of Simpson’s paradox, pp. 9–10](https://ftp.cs.ucla.edu/pub/stat_ser/r414.pdf#page=9) also distinguishes observing a choice from setting it by intervention.

<div class="ai-quiz" role="group" aria-label="Reason about counterfactuals">
  <strong>Suppose we know for sure that a hint cannot harm any individual. What can we conclude?</strong>
  <button type="button" data-why="No harm allows no effect at all. The Same scenario still qualifies.">The effect is at least +20 points.</button>
  <button type="button" data-correct="true" data-why="Every individual difference is nonnegative, so their mean is too. Both Same and Upper allow pairings that harm nobody.">The range shrinks to 0 through +48 points.</button>
  <button type="button" data-why="The added restriction rules out pairings where a hint turns a finish into a failure. That rules out the old lower bound too.">The lower bound remains −52 points.</button>
  <output aria-live="polite"></output>
</div>

### What connects an average score to an average effect?

Now consider the population generating records like these. Write $X$ for difficulty before the choice and $a$ for the screen we would assign. Giving the Matched calculation a causal interpretation requires assumptions. [Shalit et al., p. 2](https://arxiv.org/pdf/1606.03976#page=2) express identification conditions using potential outcomes.

1. **Define both screens and prevent interference.** Use the same rules for hint content and duration. One player’s screen should not affect another’s outcome. When the actual screen is $a$, we observe $Y(a)$. This last condition is consistency. If a compulsory hint changes motivation differently from a chosen one, treat them as distinct interventions.
2. **Exchangeability within difficulty.** For the average effect, it suffices to require equal means separately for each screen. Within a difficulty, if everyone saw a given screen, those who chose it and those who skipped it would have the same mean outcome. If experience influences both choice and performance, recording difficulty alone might be insufficient.
3. **Overlap.** At each difficulty in the target population, either screen must have positive probability. If hard puzzles always come with hints, records cannot reveal their no-hint rate. Even with observations, a cell of five people can fluctuate considerably.

Write $m_a(x)$ for the observed mean among players at difficulty $x$ who saw screen $a$. Exchangeability justifies the first equality below, consistency the second. Overlap makes the conditional means well defined.

$$
\begin{aligned}
&\mathbb E[Y(a)\mid X=x]\\
&=\mathbb E[Y(a)\mid X=x,A=a]\\
&=m_a(x).
\end{aligned}
$$

Now average using each difficulty’s share in the target population.

$$
\begin{aligned}
\mu_a&=\sum_x P(X=x)m_a(x),\\
\tau&=\mu_1-\mu_0.
\end{aligned}
$$

Plugging in sample proportions gives the estimate at the right end of the second chart. Even under these conditions a finite sample can fluctuate. An average difference is also a net change, so some players might benefit and others lose out. We cannot claim that exactly ten players benefited. To support exchangeability by design, assign screens randomly within each difficulty. If we randomize only an invitation that players may ignore, comparing the assigned groups estimates the effect of **sending the invitation**.

## How do researchers handle the missing half? { #research }

### What if matching rates is off by 20 points?

Return to the 50 players. Allow the finish rate in each dashed box to differ from Matched by up to 20 points. There are 5, 20, 20 and 5 players in the four rows, so we may move their counts by at most 1, 4, 4 and 1.

To minimize the effect, lower the missing counts in the All see column and raise those in None see. This reduces the gap by at most ten finishes. Reversing the changes increases it by at most ten. Both extremes are feasible here. The single value +20 expands to **0 through +40 points**. Allow 40 points of deviation and even Harm qualifies. This **sensitivity analysis** asks how much the conclusion depends on an assumption.

Another approach constrains how much hidden characteristics could affect **choice**. [Frauen et al., Section 3.3, p. 5](https://arxiv.org/pdf/2305.16988#page=5) discuss models of this kind. The observed probability of choosing a hint on easy puzzles is 1/5. The odds of choosing versus skipping are 1/4. Suppose knowing hidden experience could at most double or halve those odds. The resulting odds range from 1/8 to 1/2. Convert odds $o$ to probability using $p=o/(1+o)$ to get 1/9 through 1/3. This assumption restricts selection odds, so our previous bounds on finish rates do not carry over directly.

### How can models help with many recorded features?

If we also record previous practice, piece count and picture type, fine groups soon get small. We can learn two quantities from data. One is the finish rate $m_a(x)$, the other the chance $p_a(x)$ of seeing that screen. The latter reveals which choices are rare. Both use features available before the screen appears. The player’s first move after the hint would be a poor substitute for a baseline characteristic.

Look at [equation (5.3) and footnote 10 in the double machine learning paper](https://arxiv.org/pdf/1608.00060#page=35). Isolate the part for screen $a$. Hats denote model estimates. Set $I_a$ to 1 if this player actually saw that screen and 0 otherwise. Suppressing the feature arguments, compute a score for each person.

$$
\begin{aligned}
R_a&=Y-\hat m_a,\\
S_a&=\hat m_a+\frac{I_aR_a}{\hat p_a}.
\end{aligned}
$$

Everyone contributes a prediction. Those who actually saw the screen also contribute their prediction error. Rarer choices get larger correction weights. Average the scores for each screen, then subtract. **A single score can exceed 1. It cannot be read as an individual probability of success.**

For the 25 easy puzzles, suppose a model predicts a finish rate of 0.5 with a hint and a hint probability of 0.2. Five players saw hints and four finished. Their errors sum to $4-5\times0.5=1.5$. The mean score over the whole group is

$$
0.5+\frac{1.5}{25\times0.2}=0.8.
$$

Change just the estimated hint probability to 0.4 and the mean falls to 0.65. Why did the first calculation repair the finish prediction? Hold models trained on other data fixed. Given $X=x$, the correction comes from the fraction $p_a$ who saw this screen. Write $s_a$ for the conditional mean score and $B_a$ for the error in predicting the finish rate.

Among those who see the screen, the average residual is the actual rate minus the prediction, or $-B_a$. Others contribute no correction. Multiply that residual by the actual share and divide by the estimated share to get the second line.

$$
\begin{aligned}
B_a&=\hat m_a-m_a,\\
s_a&=\hat m_a-\frac{p_a}{\hat p_a}B_a,\\
s_a-m_a&=\left(1-\frac{p_a}{\hat p_a}\right)B_a.
\end{aligned}
$$

If either model gives the true value, the product on the right vanishes. This is the idea of **double robustness**. The correction works in expectation. In practice, cross-fitting splits players into folds, scores each fold with models trained on the others, then combines the results. This helps avoid fitting a player’s own answer and scoring it again. Inference still requires conditions on overlap and how quickly model errors shrink. See [Section 3](https://arxiv.org/pdf/1608.00060#page=24) and [Assumption 5.1](https://arxiv.org/pdf/1608.00060#page=36).

<div class="ai-quiz" role="group" aria-label="Distinguish estimation from identification">
  <strong>Experience affects both choice and performance but is unrecorded. If both models learn the observed probabilities exactly, can we rule out Harm?</strong>
  <button type="button" data-why="Double robustness can repair certain fitting errors. Causal identification still needs assumptions about hidden differences.">Yes, both models are correct.</button>
  <button type="button" data-why="Cross-fitting keeps each player's answer out of their training folds. It cannot change how they chose their screen.">Yes, with cross-fitting.</button>
  <button type="button" data-correct="true" data-why="Matched and Harm have identical screen probabilities and observed finish rates. Distinguishing them needs design, measurements or further assumptions.">No, both scenarios give the same observed probabilities.</button>
  <output aria-live="polite"></output>
</div>

### Enumerate the possible counts with the standard library

Each dashed box needs only a finish count. The four boxes allow $6\times21\times21\times6$ combinations, many with the same effect. Fractions keep the results exact. The last filter expresses the 20-point tolerance with integers.

```python
from fractions import Fraction as F
from itertools import product

# Easy with/without hint, then hard with/without hint.
n = [5, 20, 20, 5]
y = [4, 12, 8, 1]
r = [F(k, m) for k, m in zip(y, n)]
assert sum(n) == 50

def blend(easy, hard, q):
    return q * easy + (1 - q) * hard

for s in range(7):
    q = F(4 + s, 20)
    a = blend(r[0], r[2], q)
    b = blend(r[1], r[3], 1 - q)
    assert 100 * (a - b) == -4 + 4 * s
    if s in (0, 1, 6):
        print(s, 100 * a, 100 * b, 100 * (a - b))

def effect(z):
    # z[i] finishes under the other screen in row i.
    with_hint = y[0] + z[1] + y[2] + z[3]
    without = z[0] + y[1] + z[2] + y[3]
    return F(100 * (with_hint - without), sum(n))

matched = [3, 16, 4, 2]
assert effect(matched) == 20
assert effect(y) == 0
assert effect([5, 8, 12, 0]) == -20

all_gaps, near = set(), set()
for z in product(*(range(m + 1) for m in n)):
    gap = effect(z)
    all_gaps.add(gap)
    if all(5 * abs(k - h) <= m
           for k, h, m in zip(z, matched, n)):
        near.add(gap)

assert all_gaps == set(range(-52, 49, 2))
assert (min(near), max(near)) == (0, 40)
print(min(all_gaps), max(all_gaps), len(all_gaps))
print(min(near), max(near))
```

The first three lines correspond to the start, tie and end of the second chart. Then expect `-52 48 51` and `0 40`. To see when Harm also passes the filter, replace `5 * abs(k - h) <= m` with `5 * abs(k - h) <= 2 * m` and the last assertion with `assert -20 in near`. Predict whether the upper bound will gain exactly another 20 points. Then run the code.

The new upper bound is **+44 points**. The most favorable missing counts from top to bottom are 1, 20, 0 and 4. Row two cannot have more than 20 finishes, and row three cannot drop below zero. With the hint 36 finish, compared with 14 without it.

[Revisit conditional probability](../BASICS/05.md) · [Compare two quiz mixes](../BASICS/36.md) · [Review probability calibration](../BASICS/11.md)

**Change one assumption**　[How can conditioning on a shared effect create dependence?](../PRINCIPLES/evidence.md)

**Follow-up**　[Can a change in route mix reverse model rankings?](../MACHINE_LEARNING/dispatch.md)
