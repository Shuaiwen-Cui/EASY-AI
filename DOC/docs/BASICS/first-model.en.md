# Perfect on five examples. Better on the sixth?

Take five reading cards. Each gives the time spent on a fresh passage and the number of pages finished. On the sixth card you only know the time, **six minutes**. How many pages would you write down? Make a guess before doing any programming.

## Two readers, one picture { #intuition }

| Time in minutes | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Pages finished | 2 | 5 | 5 | 7 | 11 | ? |

Each solid dot represents a card. Find four minutes on the horizontal axis, then look up to find seven pages. Two readers draw different lines through the same picture.

- **The purple straight line** assumes a constant reading speed. The first five sessions give a rate of two pages per minute. At six minutes it predicts **12 pages**.
- **The teal broken line** connects the dots and extends its last segment by one minute. The 4-minute session covered 7 pages and the 5-minute session covered 11 pages. Adding that same gain of 4 gives **15 pages**.

<div data-forecast="cases">The straight line predicts 12 pages, the broken line 15. The outcome of the sixth session is unknown.</div>

Try **12 pages**, then **15 pages**. Neither line moves, yet the winner changes. What you changed was the **observed outcome** of the sixth session. Both outcomes are compatible with all five cards.

### What does it mean to learn?

A **model** is a rule that turns minutes into pages. Restricting ourselves to straight lines through zero selects a family of models. Trying different speeds and using the errors on the five cards to choose a good speed is **training**. The speed is a **parameter**, a number training can change.

Compute the error as **prediction minus actual**. Look at the orange brackets. At 2 minutes the straight line predicts 4 pages against an actual 5, an error of −1. At 3 minutes it predicts 6 against 5, an error of +1. Adding would cancel the two errors. Squaring gives 1 in both cases. Average the five squares to get the **mean squared error**.

| Rule | First five predictions | Squared errors | Mean |
| --- | --- | --- | ---: |
| Straight line | 2, 4, 6, 8, 10 | 0, 1, 1, 1, 1 | 0.8 |
| Broken line | 2, 5, 5, 7, 11 | 0, 0, 0, 0, 0 | 0 |

**Can a line through the same five dots give another answer?** Keep the solid part of the teal line. Use the 3-minute and 5-minute cards to estimate the next increase. The times differ by 2 minutes and the counts by 11 − 5 = 6 pages. At 3 extra pages per minute, the sixth prediction becomes **14 pages**. Both versions have a training error of 0. The table gives us no way to choose between the extensions.

The forecast of 15 pages assumes **the latest trend will continue**. The two cards describe different passages. Illustrations in the fifth might account for some of those 4 extra pages. The straight line makes an assumption too. If the reader speeds up with practice, a constant rate could underestimate the page count.

**Generalization** concerns how the rule performs on new records. Holding out the sixth card simulates having to predict before we know the answer. One trial can expose a problem, but luck and skill are hard to separate.

<div class="ai-quiz" role="group" aria-label="Try a change">
  <strong>You choose the straight line after seeing the sixth card, then score it on that card. Is this still an independent test?</strong>
  <button type="button" data-why="The rate stayed fixed, but you used the answer to choose the rule. Selection is part of learning.">Yes, the rate stayed fixed</button>
  <button type="button" data-correct="true" data-why="The sixth card helped select the rule. Assess the selected rule on fresh records that played no part in the choice.">No, the card helped select the line</button>
  <output aria-live="polite"></output>
</div>

Once you can distinguish training from prediction, continue to [problem definition](01.md). For the 14-page estimate, read on or return after [probability](05.md) and [losses](../EXPERIMENTS/two-lines.md).

## When two outcomes are possible { #derive }

To make the calculation exact, consider a game. Only 12 or 15 pages are possible. Write $p$ for the probability of 15 pages, leaving $1-p$ for 12. **This probability is a setting of the game. The first five cards alone cannot tell us what it is.**

Each guess costs you **the square of its error**. The horizontal axis now shows your guess in pages and the vertical axis shows mean loss. Start at **50%**. A guess of 12 is right half the time and off by 3 pages half the time, for an average loss of $(0+9)/2=4.5$. Guessing 15 reverses the cases. Set “My guess” to **14 pages**. Will the mean loss fall below 4.5?

<div data-forecast="risk">When the outcomes are equally likely, predicting 13.5 pages has expected squared error 2.25. Predicting 12 or 15 gives 4.5.</div>

Guessing 14 gives errors of 2 and −1, for a mean loss of just $(4+1)/2=2.5$. Press **Go to minimum**. The ring lands on **13.5 pages**. This guess is always wrong, yet it keeps both misses to 1.5 pages, bringing the average loss down to 2.25.

### Split the average loss into two parts

Write $a$ for your prediction and $R(a)$ for its long-run average squared loss. Multiply each possible loss by the probability of that outcome, then add.

Let $d=a-12$. A guess of 11 pages gives $d$ equal to −1. If you read 12 pages the error is $d$. If you read 15 it is $d-3$.

$$
\begin{aligned}
R(a)&=(1-p)d^2+p(d-3)^2\\
&=d^2-6pd+9p\\
&=(d-3p)^2+9p(1-p).
\end{aligned}
$$

In the last step, add $9p^2$ to the first two terms to complete the square, then subtract it again.

- **The part you can change** is $(a-12-3p)^2$. Its smallest possible value is zero. So the best prediction is $a^*=12+3p$, the weighted average of the outcomes.
- **The part no guess can remove** is $9p(1-p)$. With the information in the game, even the best prediction incurs that much loss on average. Knowing in advance whether the passage is illustrated or text-heavy might change the conditional probabilities and therefore the minimum loss.

**What if we change the scoring rule?** With absolute error and equal odds, every guess between 12 and 15 does equally well. Its two distances add to three, so the average is 1.5. If answers must be integers, under squared error with $p=0.5$ the guesses 13 and 14 tie at 2.5.

<div class="ai-quiz" role="group" aria-label="Unequal outcomes">
  <strong>Suppose 15 pages happens one time in four, and otherwise the reader finishes 12. Fractional guesses are allowed. Which guess minimizes mean squared loss?</strong>
  <button type="button" data-why="Twelve is the most frequent outcome. Moving a little toward 15 reduces the cost of an occasional three-page miss.">12</button>
  <button type="button" data-why="The midpoint weights the two outcomes equally. Now 12 is three times as likely as 15.">13.5</button>
  <button type="button" data-correct="true" data-why="Picture four equally likely cards, three showing 12 and one showing 15. Their sum divided by four is 12.75.">12.75</button>
  <output aria-live="polite"></output>
</div>

[Compare losses](../EXPERIMENTS/two-lines.md) · [Derive two pages per minute](../MACHINE_LEARNING/descent.md#reading)

## Testing a claim on new data { #research }

### Try to disprove your own explanation

Suppose we claim that the broken line must do better in the long run because its training loss is lower. Keep the five records and both predictions fixed. Change only the probability of 15 pages. Enumerating 100 equally likely cases gives the exact average for each probability below, without sampling noise.

```python
from statistics import mean

history = [2, 5, 5, 7, 11]
minutes = range(1, 6)
speed = sum(x*y for x, y in zip(minutes, history)) / sum(x*x for x in minutes)
line = 6 * speed
bend = history[-1] + (history[-1] - history[-2])
assert (line, bend) == (12, 15)

for n in (0, 25, 50, 75, 100):
    outcomes = [12] * (100-n) + [15] * n
    best = mean(outcomes)
    def risk(a):
        return mean((a-y)**2 for y in outcomes)
    assert risk(best) <= min(risk(line), risk(bend))
    print(n, risk(line), risk(bend), risk(best))
```

At $p=25\%$ the straight and broken lines incur losses of 2.25 and 6.75. We can check the **14-page** guess by hand since the program omits it. Its losses in four equally likely cases are 4, 4, 4 and 1. The mean is $(3\times4+1)/4=3.25$. The guess that beat both rules earlier now loses to the straight line.

In the $75\%$ row the straight and broken lines swap scores. The training cards have not changed, which defeats the claim. The best guess in the code uses the **entire known distribution of future outcomes** as a benchmark. A real forecaster does not have this list.

### How do researchers make a fresh test?

[Recht and colleagues](https://proceedings.mlr.press/v97/recht19a.html) collected new test images for CIFAR-10 and ImageNet. Many models lost accuracy, yet improvements between models on the original tests carried over to the new ones. Ask two separate questions when reading the plots. Did scores fall? Did the advantage of better models disappear? A lower score alone cannot identify repeated reuse of a test set as the cause.

[The iWildCam example in WILDS](https://proceedings.mlr.press/v139/koh21a/koh21a.pdf#page=4) adds the location of the camera. Photos taken in one place can share backgrounds. Holding out random images may tell us little about identifying animals at a new location.

Here is a comparison you could run with reading records.

1. Record reader, date, passage, time and page count. Declare which fields are available at prediction time. Split by time to predict the same reader’s future, or hold out entire readers to predict for new people.
2. Keep the scoring rule and candidate models fixed. Fit on training records, select on validation records and report results on untouched records. Evaluate both candidates on the same test examples.
3. Report both the overall average and each reader’s errors. If the conclusions differ, check whether frequent readers dominate the overall score. A diary from just one person cannot establish how well a rule will work for a new reader.

Continue with [data splitting](03.md#windows), [repeated training runs](12.md) and [why aggregate and group results can disagree](36.md).

<div class="ml-next" markdown>

If the goal is ten pages, do predictions of twelve and fifteen lead to different decisions?

[Data and tasks](../ROUTES/ml.md#core-1) [Problem definition :material-arrow-right:](01.md)

</div>
