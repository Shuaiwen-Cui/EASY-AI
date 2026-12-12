# After k tries, can the model pick the right answer?

**What is 3 + 4 × 2?** Multiply first and you get 11. Work from left to right and you get 14.

Ask a model to try the problem several times independently, writing each attempt on a card. One judge has the answer key and checks whether any card says 11. A second judge has a machine that scores answers, sometimes badly, and must submit one card. **How could one extra card cost the second judge a point?**

## Who changes their answer when the fourth card arrives? { #intuition }

One form of **test-time scaling** is to spend more computation on a problem after training by trying it several times. In a common **best-of-N** procedure, another model called a verifier scores each candidate and the highest score wins. The $N$ in that name and the $k$ below both count candidates.

We made up six cards and scores for this problem. The verifier scores each card out of 10. You can see the ✓ and × marks from checking the answers afterwards. The verifier cannot. Watch the cards appear in order, with a ★ marking the submission. Press **k=3** to pause, predict what the next card might change, then press **k=4**.

<div data-passk="tickets"></div>

- **Top score**. The first three answers are 14, 11 and 11, with scores of 4, 8 and 7. Card 2 wins. Card 4 also says 14, but it scores 9 and takes the lead. Both correct cards are still on the table.
- **Vote**. Each card casts one vote for its answer. The most votes win, with ties going to the answer that appeared first. Among the first three cards, 11 wins with two votes. Card 4 creates a 2–2 tie, so 14 wins. Card 5 gives 14 a third vote. A star marks every card backing the winner. Read the total just once per answer.
- **Fix #4**. Lower just one score, from 9 to 6 on card 4, then pick by score again. Card 2 wins even with all six cards on the table. The generated answers stayed exactly the same.

The front of each card shows only the final number. Imagine the verifier also read the work on the back. That explains how two cards giving the same number can score differently. A 9 here gives a high rank. To interpret it as a 90% chance of being right, we would need evidence like the calibration check in [Lesson 11](../BASICS/11.md).

### Keep a separate tally for each judge

Fix the problem and generation procedure. Repeat the experiment of generating $k$ candidates and submitting one. Let $H_k$ be the probability that at least one is correct, and $S_k$ the probability of submitting a correct answer. A correct submission requires a correct card in the batch. For $H_k>0$, [conditional probability from Lesson 05](../BASICS/05.md) gives

$$
\begin{aligned}
r_k&=P(\text{pick}\mid\text{hit}),\\
S_k&=H_k\,r_k.
\end{aligned}
$$

Here a hit means that a correct card exists. A pick means that the chosen card is correct. Of the batches where the verifier **had a chance to succeed**, $r_k$ is the fraction where it actually succeeded. The gap $H_k-S_k$ is the share of **all batches** containing a correct answer that the verifier missed. When $H_k=0$, submissions always fail and there are no opportunities on which to measure $r_k$.

So far we have seen just one batch. The first three cards led to a correct submission this time. What chance do we have next time? Start with the six cards on the table and try different ways of drawing from them.

## Why do two draws from six cards give two percentages? { #derive }

[Chen et al., HumanEval paper, pp. 2–3, Eq. (1)](https://arxiv.org/pdf/2107.03374#page=3) use pass@k to evaluate programming tasks. Generate $k$ programs for each problem. The problem counts as solved if **any** of those programs passes the given unit tests. Report the fraction of problems solved. An error that the tests miss can still count as a success.

In practice we can save $n$ generations per problem, count the $c$ that pass, then estimate what would happen given $k$ chances. The paper used $n=200$ and considered $k$ up to 100. Our tiny **6 / 2** batch keeps the original scores from the first animation. The two numbers give the total $n$ and the correct count $c$. The slider sets the number $k$ of cards drawn together.

<div data-passk="pool"></div>

### Count the three kinds of cells by hand

Choose **6 / 2** and **k=2**. Each cell represents a set of distinct cards in any order. The digits are card IDs. Try **12**, **24** and **14**. A purple border marks the cards in the set. A heavier bottom edge marks the submission.

1. **✓ Picked right**. Set 12 contains cards 1 and 2. Card 2 scores 8 against card 1's 4, so the system submits 11.
2. **! Missed a hit**. In set 24 the wrong card 4 scores 9, beating the correct card 2. The same thing happens in set 34. Those are the only two such cells.
3. **× All wrong**. Both cards in set 14 say 14. Even a perfect ranking would fail here.

There are $6\times5/2=15$ pairs. The four wrong cards make $4\times3/2=6$ pairs on their own. Remove those six cells and **9 pairs contain a correct answer**. Remove the two missed opportunities and **7 pairs give a correct submission**. For this table we get

$$
\begin{aligned}
\widehat H_2&=9/15=60\%,\\
\widehat S_2&=7/15\approx46.67\%,\\
\widehat r_2&=7/9\approx77.78\%.
\end{aligned}
$$

The last denominator is 9. Only those nine sets give the verifier a chance. Slide to $k=6$. Just one cell remains. It contains a correct answer for sure. It also contains the highest-scoring wrong card for sure.

### Why sample the saved records without replacement?

Write $\binom nk$ for the number of ways to choose $k$ cards from $n$. There are $n-c$ wrong cards. Among equally likely subsets the fraction with at least one hit is

$$
\widehat H_k
=1-\frac{\binom{n-c}{k}}{\binom{n}{k}}.
$$

For $k>n-c$, there are too few wrong cards to fill a set, so the numerator is zero. Try **6 / 2** with **k=5**. Check the extremes **6 / 0** and **6 / 6** too. If $k>n$, there are no sets at all and the formula cannot be used.

There are two different random experiments here.

- **Generate fresh cards.** Fix the problem, prompt, model and sampling settings. Assume independent attempts, each correct with the same probability $p$. A single failure has probability $1-p$. Missing the problem requires $k$ failures in a row, so the target is $H_k=1-(1-p)^k$. Independent attempts can produce identical text.
- **Analyze saved cards.** We have $n$ independent generations. Counting one record twice would reuse a single attempt. Draw distinct **record IDs**. Even though cards 2 and 3 both say 11, each came from its own generation. Removing duplicate strings would change the question.

Fix any two distinct positions, say 2 and 4. If you regenerate the whole batch many times, the chance of at least one correct answer in those two positions is $H_2$. Give each pair a 1 for a hit and a 0 otherwise, then average. All terms have the same expectation, so the average also has expectation $H_2$. That is what **unbiased** means. The same argument works for any allowed $k$. Pairs can share cards, so the 15 cells do not give us 15 independent experiments.

### What changes if we plug the observed fraction in for p?

Keep **6 / 2** and **k=2**. Replacing $p$ by $c/n=1/3$ gives the third reading in the diagram,

$$
\begin{aligned}
&1-(1-1/3)^2\\
&=5/9\approx55.56\%.
\end{aligned}
$$

This corresponds to drawing one of the six cards, replacing it, then drawing independently again. With probability $1/6$ the same ID comes up twice. In that case both attempts share a single outcome. Splitting the 36 ordered draws by whether the IDs coincide connects 60% to 55.56%.

$$
\begin{aligned}
&\frac56\times\frac9{15}
+\frac16\times\frac26\\
&=\frac59.
\end{aligned}
$$

The first term covers different IDs and the second covers repeated IDs. Averaged over batches of independent generations, this plug-in method underestimates the target for $k=2$ by $p(1-p)/n$. Repeating an ID reduces success from $2p-p^2$ to $p$, and that happens with probability $1/n$. [Appendix A and Figure 13](https://arxiv.org/pdf/2107.03374#page=19) discuss the bias. Bias describes an average over new batches. An individual estimate can still be too high.

Switch to **3 / 1** and keep **k=2**. The single-attempt fraction is still one third, but two of the three pairs contain a hit, giving $2/3$. These small samples give different estimates. We have no reason to think collecting fewer samples made the model smarter.

<div class="ai-quiz" role="group" aria-label="Choose the denominator">
  <strong>You saved 6 independent generations for one problem. Two passed. What is the pass@1 estimate for this problem?</strong>
  <button type="button" data-why="9/15 is the hit rate for drawing two cards, which corresponds to k = 2.">60%</button>
  <button type="button" data-correct="true" data-why="One attempt means drawing one card. Two of the six IDs pass. Extra records help estimate performance on a single attempt.">About 33.33%</button>
  <button type="button" data-why="The batch contains at least one passing answer. This describes looking at all six cards.">100%</button>
  <output aria-live="polite"></output>
</div>

## Why could more tries reduce submission accuracy? { #research }

Leave the six saved cards behind. This time we know exactly how the generator works. Each attempt draws one of eight equally likely tickets and puts it back. The verifier ranks answers in the following order and submits the highest.

- **! Trap**. A persuasive wrong answer that outranks everything else. By default there is one such ticket, so $q=1/8$.
- **✓ Right**. A correct answer ranks just below a trap. There are two by default, so $p=2/8$.
- **× Other**. A low-scoring wrong answer can never beat a correct one. The five remaining tickets give probability $1-p-q=5/8$.

Start with **Copy batch ρ = 0** so the draws are independent. The horizontal axis counts candidates. The vertical axis gives probability as a percentage. The teal circle marks the chance of at least one correct answer, the purple square the chance of submitting one. The thickness of the orange band gives the gap. **Where does the purple line peak?**

<div data-passk="risk"></div>

### Count all 64 outcomes

Choose **k=2**. Each draw has 8 possibilities, giving 64 equally likely ordered outcomes. Six tickets are wrong, so $6^2=36$ outcomes are all wrong. The remaining 28 contain a hit, giving **43.75%**.

Which of those 28 outcomes lead to a wrong submission? We need one correct answer and one trap. There are 2 choices for the correct ticket, 1 for the trap and 2 possible orders. That gives 4 missed opportunities. Correct submissions account for $28-4=24$ outcomes, or **37.5%**. The graph shows a missed fraction of $4/64=6.25\%$. If we ask how often the verifier misses **given a hit**, the denominator becomes 28 and the answer is $4/28\approx14.29\%$.

### Each extra chance also gives a trap a chance

For any $k$, submitting a correct answer requires both avoiding every trap and drawing at least one correct ticket. Start with all batches that avoid traps, then subtract those made entirely of low-scoring wrong answers. The superscript 0 marks zero probability of copying the batch.

$$
\begin{aligned}
H_k^{(0)}&=1-(1-p)^k,\\
S_k^{(0)}&=(1-q)^k\\
&\quad -(1-p-q)^k.
\end{aligned}
$$

At **k=4**, the hit rate is about 68.36% and submission accuracy is about 43.36%. By **k=16**, the hit rate is close to 99% and submission accuracy is down to about 11.75%. Under this fixed ranking rule, when $p>0$ and $q>0$, sufficiently long batches will almost always contain both a correct answer and a trap. The trap always wins.

Why does the default curve peak at 4? Split the change from one extra draw into gains and losses.

$$
\begin{aligned}
&S_{k+1}^{(0)}-S_k^{(0)}\\
&=p(1-p-q)^k\\
&\quad -qS_k^{(0)}.
\end{aligned}
$$

The gain comes when all $k$ earlier tickets were low-scoring wrong answers and the new one is correct. The loss comes when the submission would have been correct but a new trap beats it. Expand $S_k^{(0)}$ and collect terms. The change is positive when

$$
\begin{aligned}
&(p+q)(1-p-q)^k\\
&>q(1-q)^k.
\end{aligned}
$$

Insert the default values and divide both sides by $(3/8)(7/8)^k$. That gives $(5/7)^k>1/3$. The left side falls from about 0.364 at $k=3$ to about 0.260 at $k=4$ and keeps falling. The fourth draw brings a net gain. Starting with the fifth, each extra draw brings a net loss.

Hold $p$ fixed and set **Trap q** to **0/8**. Now every wrong answer ranks below every correct one, and the curves coincide. Try **2/8** next. Only the ranking threat from wrong answers changes, so the teal curve stays put. Finally set **Right p** to **4/8** and compare what happens to the two curves.

### What if the whole batch repeats one idea?

Restore the default $p,q$. Flip a coin once at the start of each batch. With probability $\rho$, draw a single ticket and copy its result into every position. Otherwise draw $k$ times independently. Every position in either kind of batch has probability $p$ of being correct. But the $k$ copies give just one chance.

$$
\begin{aligned}
H_k&=\rho p+(1-\rho)H_k^{(0)},\\
S_k&=\rho p+(1-\rho)S_k^{(0)}.
\end{aligned}
$$

Try **k=2, ρ=½**. The hit rate averages 25% and 43.75%, giving 34.375%. Submission accuracy averages 25% and 37.5%, giving 31.25%. At **ρ=1**, both readings stay at 25% for every batch size.

A single-attempt success rate leaves batch performance undetermined. Here $\rho$ has a precise meaning because we specified the coin flip. With real models we need to know how similar texts, shared search prefixes or retries after feedback came about. Identical answers alone do not prove dependence. A single correlation coefficient generally cannot tell us the probability that all $k$ attempts fail for arbitrary $k$.

Write three attempts as three digits, with 1 for correct and 0 for wrong. Choose one of `000`, `011`, `101` and `110` uniformly. Cover any column. The remaining two columns show `00`, `01`, `10` and `11` exactly once each. Every pair behaves like two independent fair coins. Yet the chance of three failures is $1/4$, compared with $1/8$ for three independent attempts. **Pairwise independence alone does not let us multiply all three failure probabilities.**

If we enumerate subsets of these dependent records, the combination formula still describes drawing a **uniform subset of this particular batch** exactly. Using that number to predict fresh independent attempts would require additional justification. When a system reads the previous error and tries to correct it, run the whole procedure repeatedly and measure success through the first $k$ steps in order.

### Reproduce the three experiments with the standard library

The first part works with combinations of card IDs. The second part draws tickets in order with replacement. C, T and L stand for correct, trap and low-scoring wrong. Repeating C twice and L five times preserves their counts. The program enumerates draws through $k=4$ and uses exact fractions for larger values of $k$.

```python
from fractions import Fraction as F
from itertools import combinations, product
from math import comb

values = [14, 11, 11, 14, 14, 10]
scores = [4, 8, 7, 9, 5, 3]
n, c = len(values), values.count(11)

def estimate(n, c, k):
    if not (0 <= c <= n and 1 <= k <= n):
        raise ValueError("invalid pool")
    return 1 - F(comb(n - c, k), comb(n, k))

for k in range(1, n + 1):
    groups = list(combinations(range(n), k))
    hits = sum(any(values[i] == 11 for i in s) for s in groups)
    picks = sum(values[max(s, key=lambda i: scores[i])] == 11
                for s in groups)
    assert F(hits, len(groups)) == estimate(n, c, k)
    assert picks <= hits
    print(k, len(groups), hits, picks)

assert estimate(6, 0, 2) == 0
assert estimate(6, 6, 2) == 1
assert estimate(3, 1, 2) == F(2, 3)
assert estimate(6, 2, 2) == F(3, 5)

def fresh(k):
    hit = 1 - F(6, 8)**k
    pick = F(7, 8)**k - F(5, 8)**k
    return hit, pick

for k in range(1, 5):
    hit = pick = 0
    for hand in product("CCTLLLLL", repeat=k):
        hit += "C" in hand
        pick += "C" in hand and "T" not in hand
    assert fresh(k) == (F(hit, 8**k), F(pick, 8**k))

for k in (2, 4, 8, 16):
    print(k, *(round(100 * float(v), 2) for v in fresh(k)))

mixed = tuple((F(1, 4) + v) / 2 for v in fresh(2))
assert mixed == (F(11, 32), F(5, 16))
assert fresh(16)[1] < fresh(4)[1]
assert fresh(16)[0] > fresh(4)[0]
```

The first six lines show $k$, total groups, groups with a hit and groups with a correct submission. Find `2 15 9 7`. The last four lines show $k$ and the hit and submission percentages for independent draws. Change the fourth entry in `scores` from 9 to 6 and run again. The last two columns should match on every one of the first six lines. The final four lines stay the same because they use a separate probability model.

### When reading a paper, count saved samples and allowed attempts separately

**How can 64 samples per question still yield pass@1?** [DeepSeek-R1, version 2, Appendix D, pp. 40–41](https://arxiv.org/pdf/2501.12948v2#page=40) describes sampling 64 responses per AIME and GPQA question at temperature 0.6 and top-p 0.95. The authors average individual correctness indicators to estimate pass@1. They also report a 64-sample vote, cons@64, on AIME 2024. Their sample count $k$ plays the role of our $n$. Suppose 16 of 64 responses to one problem pass. The single-attempt estimate is 25%, and this batch gives a pass@64 estimate of 100%. To predict the vote we still need to know how the other 48 responses split among wrong answers.

**What does the verifier score?** [Lightman et al., Sections 2.5–2.6 and Figure 3](https://arxiv.org/pdf/2305.20050#page=5) compare reward models trained on outcomes with those trained on individual steps. One way they score a complete solution is to multiply the predicted probabilities of correctness for its steps. On their MATH evaluation, process supervision outperformed outcome supervision and voting across the candidate budgets shown. This comparison concerns the solution actually selected. Changing the score of card 4 in the first animation is a small controlled experiment that isolates the effect of changing the ranking.

**Does the same $k$ cost the same amount of computation?** [Snell et al., Figure 3 and budget definition](https://arxiv.org/pdf/2408.03314#page=9) compare ways to search at inference time. They include the extra generations used to look ahead in the search budget. In these MATH experiments the advantage of beam search at small budgets diminished at larger budgets, and trends varied with problem difficulty. The final candidate count alone misses differences in generation length, search branches and the cost of verification.

### How would you design an evaluation that could prove you wrong?

Suppose you expect that increasing the budget from 4 to 16 always helps. First fix the problems, [sampling procedure](../BASICS/30.md) and grading rule. Generate multiple batches of 16 per problem and save the first 4 of each for a paired comparison. Give the same cards to the original verifier, a new verifier and a voting rule. Only afterwards check submissions against an independent answer key or tests.

- **Count per problem.** For each budget, tally batches with correct submissions, missed hits and no hits. Compute hit and submission rates for each problem, then give every problem equal weight. Pooling all records would give extra weight to problems sampled more often.
- **Account for difficulty.** If one problem is always solved and another always fails, average single-attempt accuracy is 50%. With a second independent try the average hit rate is still 50%. Averaging first and plugging 50% into the formula would give 75%. Each problem has its own $p$.
- **Locate the loss.** Keeping the first 4 candidates unchanged means growing the set to 16 cannot erase an existing hit. If submission accuracy falls, inspect which new wrong answers displaced the old winners. To quantify uncertainty in the difference, resample problems in pairs across budgets, keeping both measurements for each drawn problem. Subsets sharing candidates do not count as independent new problems.
- **Track the cost.** Report generation and scoring tokens, elapsed time and parallelism. If the extra budget goes to revisions or multi-step search, the new set may omit old candidates. Evaluate that procedure separately. A system allowed to synthesize a new answer can also break the assumption behind $S_k\le H_k$ that it must select an existing card.

<div class="ai-quiz" role="group" aria-label="Compare two budgets on the same candidates">
  <strong>In 10 batches, the first 4 cards gave 7 batches with a hit and 6 correct submissions. Keep those cards, extend each batch to 16 and select one card per batch. Which report is possible?</strong>
  <button type="button" data-why="The original 7 batches still contain their correct cards. A verifier can overlook those cards, but they cannot disappear.">6 batches with a hit, 5 correct submissions</button>
  <button type="button" data-why="Submitting 8 correct cards requires at least 8 batches containing one.">7 batches with a hit, 8 correct submissions</button>
  <button type="button" data-correct="true" data-why="Two new batches could gain a hit that the verifier misses. One previous winner could also lose to a new trap.">9 batches with a hit, 5 correct submissions</button>
  <output aria-live="polite"></output>
</div>

In [DeepSeek-R1, version 2, page 61, Table 15](https://arxiv.org/pdf/2501.12948v2#page=61), compare AIME 2024 scores for two DeepSeek-R1-Distill-Qwen models. The left score estimates single-attempt accuracy. The right score measures accuracy after a vote among 64 answers per problem.

| Model | pass@1 | cons@64 |
| --- | ---: | ---: |
| 7B | 55.5% | 83.3% |
| 14B | 69.7% | 80.0% |

<div class="ai-quiz" role="group" aria-label="Compare two ways to submit answers in one table">
  <strong>Which interpretation of these measured differences matches the column headings?</strong>
  <button type="button" data-correct="true" data-why="Compute 7B minus 14B in each column. A single attempt gives 55.5 − 69.7 = −14.2. Voting gives 83.3 − 80.0 = 3.3. The leader in this table changes with the submission rule.">7B trails by 14.2 percentage points on one try and leads by 3.3 points after voting</button>
  <button type="button" data-why="The 3.3 points measure a difference in voting accuracy. Computing pass@64 also requires counting problems with a correct candidate that lost the vote. These columns omit those counts.">7B’s pass@64 exceeds 14B’s by 3.3 percentage points</button>
  <button type="button" data-why="7B gained 83.3 − 55.5 = 27.8 percentage points. 14B gained 80.0 − 69.7 = 10.3 points. The difference between those gains is 17.5 points.">7B gains 17.5 percentage points by voting instead of taking one try</button>
  <output aria-live="polite"></output>
</div>

All numbers in the three animations come from the cards and probabilities we chose for this lesson. They show how a failure can happen. To find out whether a particular model suffers from it, look for batches where **a correct answer was available and the system submitted a wrong one**.
