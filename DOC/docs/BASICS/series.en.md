# Is forecasting a week tonight the same as forecasting tomorrow every day?

It's Sunday evening. Your book club wants to know how many pages you expect to read each day next week. To set the group's schedule, you need to submit all seven numbers tonight. For your own reading, you can place tomorrow's bookmark at bedtime and wait until tomorrow evening to set the next one.

Both plans end up with seven numbers. If you read far less than expected on Monday, **who gets to revise Tuesday's forecast?**

Page counts in chronological order form a time series. For **time series forecasting**, start by marking two dates on the calendar. The forecast origin is when you make the decision. The target day is the date you're predicting. The number of days between them is the forecast horizon.

## Close tomorrow's page and make a guess { #intuition }

Return to the [reading diary from Lesson 03](03.md#windows). Start on a Monday. Each night you record the day's page count and then predict tomorrow's. We made up five weeks of data so you can check each step by hand. The first three weeks supply initial history, week 4 helps choose a method and week 5 stays on hold until the choice is made. For now, each entry is visible as soon as you write it.

In each cell, the small number above is the day and the larger number below is the page count. Press **Day 22**, then choose **3 pairs** and **Predict**. The orange outline marks the coming Monday. The purple outline marks the previous Monday. Look at the teal stripes. Would you go above or below the purple number? Press **Reveal**. The teal boxes below the calendar show the later day in each pair above the change in pages. A negative number means you read less.

<div data-series="fit"></div>

### Why look back to last Monday?

Day 21 was a Sunday with 17 pages. Copying yesterday would give a forecast of 17 for Monday. But the first three Sundays had 14, 15 and 17 pages, while Mondays had only 2, 4 and 3. Knowing that tomorrow is a Monday can help us account for the weekend difference.

Our first rule copies the same day of the previous week. Let $y_d$ denote the pages actually read on day $d$. A hat marks a prediction.

$$
\hat y_d=y_{d-7}.
$$

This is a **seasonal naïve forecast**. A season here is a repeating cycle of 7 days. Our targets are at most 7 days beyond the last known entry, so last week's value is available. If we wanted to forecast two weeks at once, for the second week we would go back another week to find the latest known value for that weekday. [Hyndman and Athanasopoulos, Section 5.2](https://otexts.com/fpp3/toolbox.html) give the rule for any horizon.

### Have you been reading a little more lately?

For day 22, start with **3 pages** from day 15. Now pair the striped cells vertically. For each of the last three days, calculate the change from a week earlier.

- Days 19 and 12 give $7-6=1$.
- Days 20 and 13 give $14-11=3$.
- Days 21 and 14 give $17-15=2$.

Their mean is 2. If you've been reading about 2 extra pages each day compared with last week, adjust 3 to **5 pages**. Reveal day 22 and you see 6 pages. Copying yesterday missed by 11, copying last week missed by 3 and the adjusted forecast missed by 1.

Press **Day 23**. Yesterday's hidden 6 has now entered the diary. The oldest pair drops out and a new one joins. The changes are 3, 2 and 3, averaging $8/3$. Last Tuesday had 6 pages, so our forecast is about 8.67 pages. Keep fractional predictions for scoring. Round only what you display.

Switch to **7 pairs**. The purple cell now has stripes too. Last Tuesday provides the starting value for this prediction and forms a pair with the Tuesday before it. **Seven weekly differences span 14 consecutive days of records.** Count the pairs and the calendar days separately.

## How do we score a model that learns just one number? { #derive }

### Why use the mean as the adjustment?

Suppose the last visible entry is day $r$. Subtract the value seven days earlier from each observed day $i$ with a full pair. Call this weekly difference $z_i$. Take the latest $w$ pairs and try to explain their changes with a single adjustment $b$.

$$
\begin{aligned}
z_i&=y_i-y_{i-7},\\
\hat y_d&=y_{d-7}+b.
\end{aligned}
$$

We fix the coefficient of the previous week's value at 1 and fit the intercept $b$. Choose it to minimize the sum of squared errors on those $w$ pairs.

$$
L(b)=\sum_{i=r-w+1}^{r}(z_i-b)^2.
$$

Write $\bar z$ for the mean change. Move the adjustment $u$ pages away from that mean. Subtract $u$ from each residual $z_i-\bar z$. Expanding the square gives two extra terms.

$$
\begin{aligned}
&L(\bar z+u)-L(\bar z)\\
&=wu^2\\
&\quad-2u\sum_i(z_i-\bar z)\\
&=wu^2.
\end{aligned}
$$

The last step uses the fact that deviations from the mean sum to zero. For $w>0$ moving either way increases the loss. For the three pairs used to predict day 22, adjusting by 2 gives a squared error sum of $1+1+0=2$. Adjusting by 3 gives $4+0+1=5$, an increase of exactly $3\times1^2$.

This is a least-squares fit. It assumes that a recent change can carry over across weekdays. If you found extra time to read only on weekends, those weekend gains might pull Monday's forecast too high. Averaging more pairs smooths out isolated bumps but also keeps old habits in the window for longer.

### Fit with squares, score in pages

The club wants to know how far the bookmark lands from the right page on average. Take the absolute difference between forecast and actual on each day and average over the $m$ days scored so far. This is the **mean absolute error**, or MAE.

$$
\begin{aligned}
a_d&=|y_d-\hat y_d|,\\
\mathrm{MAE}&=\frac1m\sum_d a_d.
\end{aligned}
$$

Fitting and evaluation serve different purposes. With changes of 1, 1 and 10, squared loss favors the mean of 4. The absolute errors then sum to 12, whereas the median of 1 gives a sum of 9. We could include a median rule as another candidate if we specified it before evaluation. Revisit [the two lines in Lesson 07](../EXPERIMENTS/two-lines.md) to see how changing the penalty can change the ranking.

### Write the forecast tonight, check it tomorrow

Before starting, agree to compare only **3 pairs** and **7 pairs**. Pick the lower validation MAE, breaking an exact tie in favor of 7. Compare both with the seasonal naïve baseline. Each evening, fit again using only the records available then, write the prediction and check it once the result arrives. The entry you just checked may join the next window.

Begin with **Validation**. The horizontal axis shows target days. Within each day, bars follow the legend from left to right. The vertical axis shows how many pages each forecast missed by. Lower is better. The Error column below covers just the current day. MAE covers the period so far. Press **Day 23** to check the first two days, then **Day 28** for the full week.

<div data-series="walk"></div>

The 3-pair model missed by 1 page on day 22 and $2/3$ of a page on day 23. Its MAE is $(1+2/3)/2=5/6$, about **0.83** on screen. Rounding the forecast of 8.67 to 9 before scoring would give a different result.

At the end of week 4, multiply the exact heights of the seven teal bars by 3. You get **3, 2, 5, 3, 5, 1, 4**, summing to 23. Undo the scaling and divide by 7 to get $23/21$ pages. The three results for the week are

- Last week, $17/7\approx2.43$ pages.
- 3 pairs, $23/21\approx1.10$ pages.
- 7 pairs, $9/7\approx1.29$ pages.

We choose **3 pairs**. Now switch to **Test**. Both methods face the same target days in week 5. On Monday, day 29, you read only 3 pages. Last Monday's 6 pages and a +2 adjustment put the model **5 pages** off. By Sunday the baseline and model have accumulated 21 and 13 pages of absolute error, for MAEs of **3 pages** and about **1.86 pages**. On which day does the teal bar first dip below the purple one?

To check on paper, line up week 4's page counts **6, 8, 9, 8, 8, 16, 20** and week 5's **3, 4, 7, 6, 4, 13, 17** from Monday to Sunday. Every day in week 5 falls below its match from the week before.

**Can we keep fitting during the test?** Yes, if updating $b$ as records arrive is part of the agreed procedure. Changing $w$, switching to the median or dropping a slow Monday after seeing the results would use the test week to make decisions. Reserve later days to evaluate any new idea that comes from these results. See [the rolling forecast origin diagrams in Section 5.10](https://otexts.com/fpp3/toolbox.html).

<div class="ai-quiz" role="group" aria-label="What may change during the test?">
  <strong>Sync is immediate. You've finished reading on day 29 and want to predict day 30. What follows the agreed test procedure?</strong>
  <button type="button" data-why="That would freeze the weekly plan, changing the nightly update rule we agreed to evaluate.">Use records only through day 28</button>
  <button type="button" data-correct="true" data-why="Day 29 is available. The original rule takes changes from days 27, 28 and 29, which are 2, 3 and −3.">Update the three pairs using day 29</button>
  <button type="button" data-why="This picks another method based on test performance. Save the idea and evaluate it on later days.">Switch to seven pairs after seeing Monday's larger miss</button>
  <output aria-live="polite"></output>
</div>

## How different can two forecasts for the same week be? { #research }

Back at the book club, both plans use the 3-pair adjustment we just selected. One member submits the entire schedule on Sunday evening, day 28. The other moves the bookmark each night. Start with **On time** and **Downturn**. Which line can turn as new entries arrive?

The horizontal axis shows target days and the vertical axis gives page counts. The dashed purple line with squares has all seven points from the first frame. That is the plan set on Sunday. Teal circles mark nightly predictions. Solid orange dots show the actual counts checked afterwards. The small cells below recreate the evening of the nightly prediction. Teal borders mark the three available differences used in the fit. The day with a question mark is still in the future at that point. Press **Day 31** and use the cells to check both lines.

<div data-series="horizon"></div>

### Two forecast origins for day 31

- **Submit the week at once.** The origin stays on the evening of day 28. Days 26, 27 and 28 had changes of 1, 2 and 3 pages from the week before. The adjustment is 2. Day 31 is three steps ahead. Its previous match was day 24, with 9 pages. Predict **11 pages**.
- **Predict tomorrow each night.** The origin moves to the evening of day 30. The latest changes are $3,-3,-4$, with a mean of $-4/3$. Starting from the same 9 pages gives a prediction of **7.67 pages**. You actually read 7. This is also when the teal test bar first falls below the purple one.

Signing off on day 28 fixed the seven numbers at **8, 10, 11, 10, 10, 18, 22**. Each target has an observed match from last week. We can fill in Tuesday without using either Monday's forecast or Monday's actual count. By day 35 the fixed plan has an MAE of $35/7=5$ pages. The nightly forecasts give $13/7$ pages. Filling Sunday's schedule with those nightly forecasts would use information from six later evenings.

If our goal is to choose a weekly plan, validation should also forecast seven days at once. Return to the evening of day 21 and freeze either the 3-pair adjustment of +2 or the 7-pair adjustment of $3/7$. Week 4's actual changes were **3, 2, 4, 2, 1, 2, 3**. The two plans give MAEs of $5/7$ and $14/7$ pages. Here the weekly comparison also picks 3 pairs. A single validation week gives little reason to expect that ranking to persist.

### What must leave the window if entries arrive one day late?

Starting with day 29, each diary entry syncs the following evening, just before forecasting. Earlier records all arrived on time, so the validation choice stays unchanged. Select **1 day late** and stay on day 31. Reading on day 30 has finished, but the record has yet to sync. An ellipsis marks day 30. As with the [scoreboard in Lesson 34](34.md), check the arrival time.

Let $A(i)$ be the arrival day of entry $i$, and $o$ the evening of the forecast. Records arrive in order here. The latest visible day is

$$
\begin{aligned}
A(i)&=
\begin{cases}
i & i\le 28,\\
i+1 & i\ge 29,
\end{cases}\\
r&=\max\{i:A(i)\le o\}.
\end{aligned}
$$

On night 30 we see through day 29. The three changes are $2,3,-3$, averaging $2/3$. The forecast must be **9.67 pages**. Replaying the completed diary as though every entry arrived immediately would give 7.67 pages. The red text shows that misleading calculation. Orange dots are for scoring after the fact. Keep them out of the forecast window until they arrive.

Switch to **Day 32**. The feasible forecast is about 6.67 pages. Ignoring the delay predicts 5, against an actual count of 6. Leakage can even make an individual day's score look worse. Over the full week, the feasible MAE with delayed entries is $16/7$ pages. Ignoring the delay would report $13/7$.

In this example visible entries still form a continuous block. If Tuesday's entry could arrive before Monday's, a single cutoff would be insufficient. Check both dates in every pair and handle missing entries using a rule fixed in advance. Reading zero pages and receiving no record mean different things.

### Does using fresh data always win?

Restore **On time**, then press **One-day spike**. Keep the same history and give it an alternative fifth week. On Monday you devour a few extra chapters, reaching 14 pages. The remaining six days match Sunday's plan exactly. Try a prediction that the graph can refute. **If only Monday is unusual, which weekday is the last one affected?**

Monday is 8 pages above the previous Monday. That +8 enters the windows used to predict Tuesday, Wednesday and Thursday. By the time we predict Friday it has just slipped out. Press day 32, then move the slider one day to the right and check the teal cells. The weekly plan misses only the first day, by 6 pages. Nightly forecasts add errors of $7/3$, $7/3$ and 2 pages. Their MAE rises to $38/21$ pages, higher than the fixed plan's $6/7$.

Fast updates helped during the persistent downturn. When the surge lasted only one day, those updates carried its effect into later forecasts. This alternative week tests our explanation. It shares the same history and cannot count as another independent sample.

<div class="ai-quiz" role="group" aria-label="Which entries were actually visible?">
  <strong>New entries take one day to arrive. On night 30 you want to forecast day 31. Which three weekly changes should you average and add to day 24's 9 pages?</strong>
  <button type="button" data-why="The day 30 entry only syncs on night 31. It is still unavailable.">Days 28, 29 and 30</button>
  <button type="button" data-why="Those three pairs work for the plan submitted on night 28. By night 30 the day 29 entry has arrived.">Days 26, 27 and 28</button>
  <button type="button" data-correct="true" data-why="Day 29 syncs just before the forecast on night 30. The changes are 2, 3 and −3, giving about 9.67 pages.">Days 27, 28 and 29</button>
  <output aria-live="polite"></output>
</div>

### Reproduce all five weeks with exact fractions

The Python code uses only the standard library. A `None` in position 0 keeps the indices aligned with the diary dates. The `predict` function receives only the visible portion of the diary. The scoring function retrieves the target after forecasting. Setting `w=0` copies the same day last week. Assertions reject insufficient history and targets eight or more days beyond the last visible entry.

```python
from fractions import Fraction as F

pages = [None,
         2, 4, 6, 4, 2, 10, 14,
         4, 6, 7, 6, 6, 11, 15,
         3, 6, 5, 6, 7, 14, 17,
         6, 8, 9, 8, 8, 16, 20,
         3, 4, 7, 6, 4, 13, 17]

def predict(history, day, w):
    cut = len(history) - 1
    assert 1 <= day - cut <= 7 and 0 <= w <= cut - 7
    base = history[day - 7]
    if w == 0:
        return F(base)
    diffs = [history[i] - history[i - 7]
             for i in range(cut - w + 1, cut + 1)]
    return base + F(sum(diffs), w)

def backtest(data, start, w, fixed=False, late=False):
    errors = []
    for day in range(start, start + 7):
        origin = start - 1 if fixed else day - 1
        cut = origin - int(late and origin >= 29)
        guess = predict(data[:cut + 1], day, w)
        errors.append(abs(guess - data[day]))
    return sum(errors) / len(errors)

valid = {w: backtest(pages[:29], 22, w) for w in (0, 3, 7)}
best = min((3, 7), key=lambda w: (valid[w], -w))
assert best == 3 and valid[best] == F(23, 21)
print("valid", *(valid[w] for w in (0, 3, 7)))

spike = pages[:29] + [14, 10, 11, 10, 10, 18, 22]
for label, data in [("test", pages), ("spike", spike)]:
    base = backtest(data, 29, 0)
    weekly = backtest(data, 29, best, fixed=True)
    daily = backtest(data, 29, best)
    late = backtest(data, 29, best, late=True)
    print(label, base, weekly, daily, late)
    assert predict(data[:29], 35, best) == 22
assert predict(pages[:31], 31, best) == F(23, 3)
assert predict(pages[:30], 31, best) == F(29, 3)
assert backtest(pages, 29, best, late=True) == F(16, 7)
assert backtest(spike, 29, best) == F(38, 21)
```

The first line gives validation MAE for last week, 3 pairs and 7 pairs. The next two lines give the seasonal baseline, fixed plan, nightly forecast with immediate sync and nightly forecast with delayed sync. The test line for the original diary should read `test 3 5 13/7 16/7`.

Try one more check. Copy `pages` and add 9 pages to day 30. All seven forecasts issued on day 28 must remain unchanged. With immediate sync the predictions for days 31 through 33 should each rise by 3 pages. With one day's delay the effect shifts to days 32 through 34. Check the **predictions** here. Changing the actual count on day 30 naturally changes that day's error. If the effect appears too early, check the slice boundaries and sync times.

### Read a results table by checking the comparison first

Repeating day 28's **20 pages** seven times gives a total absolute error of 86 in week 5. Check with `sum(abs(20 - y) for y in pages[29:])`. The fixed plan's total of 35 reduces error by about **59.3%** against that rule. But the seasonal baseline totals 21. Against that baseline the fixed plan makes about **66.7%** more error. Both claims about the same model are correct.

[Zeng et al., *Are Transformers Effective for Time Series Forecasting?*, p. 4](https://arxiv.org/pdf/2205.13504#page=4) describe linear forecasters and their variants. DLinear uses a moving average to separate trend from the remainder, maps each part through a linear layer and adds the results. Our model fits a single adjustment. [Tables 1 and 2 on p. 5](https://arxiv.org/pdf/2205.13504#page=5) provide a comparison we can check directly.

Find the 96-step row for Electricity. Hourly observations make 96 steps four days. Read only the **MAE** columns. DLinear scores 0.237, FEDformer 0.308 and Repeat 0.946. The caption says that Repeat copies the final historical value. From the printed numbers, the relative reduction $1-0.237/0.946$ is about 74.9%. Change the comparison to $1-0.237/0.308$ and it becomes about 23.1%. The table's IMP. column uses **MSE**, so it cannot verify those two MAE percentages.

How much of that gap could a weekly cycle explain? Add a comparison on the same series, forecast origins and 96 target hours. For each hour use the known value from 168 hours earlier. Match preprocessing, units and aggregation, then compare errors with the original model at each horizon. The table does not show this weekly baseline, so that row alone cannot tell us who would win.

Take this question back to the club. Reserve several more Sundays as forecast origins. Keep paired errors by week and look at the first, third and seventh days separately. If the origin moves daily, two neighboring weekly plans share six target days. Treating every error as independent evidence would be misleading. To leave some room around your bookmark, continue to [forecasting a range of page counts](../TOPICS/conformal.md). Pay particular attention to whether old errors still represent future ones when reading habits change.
