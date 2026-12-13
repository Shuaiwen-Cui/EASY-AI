# Time-series backtesting and forecast horizons

Forecast origin $t$, horizon $h$ and available information $\mathcal F_t$ define a task. A seven-step forecast fixed today and seven rolling one-step predictions use different information.

## Fixed and rolling origins { #intuition }

$$
\hat y_{t+h\mid t}=f_h(\mathcal F_t)
$$

Use three weeks of history, one week for selection and one for testing. At day 22 compare the latest value with the one at the same position in the previous weekly cycle.

<div data-series="fit"></div>

### Lags and seasonality

Let $y_t$ denote daily observations. The first three Sundays are 14, 15, 17 and the first three Mondays 2, 4, 3. Day 22 is a Monday. Lags of 1 and 7 predict 17 and 3. Compare adjacent columns and vertically aligned cells to see which preserves seasonality.

For target day $d$ and period 7 the seasonal naive forecast uses the observation at the same position in the previous cycle.

$$
\hat y_d=y_{d-7}.
$$

The horizon here is at most 7 days. At longer horizons use the latest available observation from the same seasonal position at the forecast origin.

### Local trend adjustment

For day 22 the seasonal prediction is $y_{15}=3$. Compare vertically aligned cells to obtain the three latest available differences $y_i-y_{i-7}$.

- Days 19 and 12 give $7-6=1$.
- Days 20 and 13 give $14-11=3$.
- Days 21 and 14 give $17-15=2$.

The mean change is 2, giving an adjusted forecast of 5. Day 22 has value 6. The daily lag, weekly lag and adjusted weekly forecasts have absolute errors 11, 3 and 1.

Move to day 23. The previous target 6 is now available. The three latest differences are 3, 2, 3 with mean $8/3$. The previous seasonal value is 6, giving a forecast of about 8.67.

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

Write $\bar z$ for the mean change. Move the adjustment $u$ away from that mean. Subtract $u$ from each residual $z_i-\bar z$. Expanding the square gives two extra terms.

$$
\begin{aligned}
&L(\bar z+u)-L(\bar z)\\
&=wu^2\\
&\quad-2u\sum_i(z_i-\bar z)\\
&=wu^2.
\end{aligned}
$$

The last step uses the fact that deviations from the mean sum to zero. For $w>0$ moving either way increases the loss. For the three pairs used to predict day 22, adjusting by 2 gives a squared error sum of $1+1+0=2$. Adjusting by 3 gives $4+0+1=5$, an increase of exactly $3\times1^2$.

This least-squares model shares a short-term trend across weekdays. Growth confined to weekends may bias Monday forecasts upward. A longer window smooths variation but slows adaptation.

### Training loss and backtest metric

The adjustment minimizes squared error. To evaluate average error magnitude over $m$ target days, use **mean absolute error**.

$$
\begin{aligned}
a_d&=|y_d-\hat y_d|,\\
\mathrm{MAE}&=\frac1m\sum_d a_d.
\end{aligned}
$$

Fitting and evaluation serve different purposes. With changes of 1, 1 and 10, squared loss favors the mean of 4. The absolute errors then sum to 12, whereas the median of 1 gives a sum of 9. We could include a median rule as another candidate if we specified it before evaluation. Revisit [the two lines](../EXPERIMENTS/two-lines.md) to see how changing the penalty can change the ranking.

### Walk-forward evaluation and available information

Before starting, agree to compare only **3 pairs** and **7 pairs**. Pick the lower validation MAE, breaking an exact tie in favor of 7. Compare both with the seasonal naïve baseline. Each evening, fit again using only the records available then, write the prediction and check it once the result arrives. The entry you just checked may join the next window.

Begin with **Validation**. The horizontal axis shows target days. Within each day, bars follow the legend from left to right. The vertical axis shows how much each forecast missed by. Lower is better. The Error column below covers just the current day. MAE covers the period so far. Press **Day 23** to check the first two days, then **Day 28** for the full week.

<div data-series="walk"></div>

The 3-pair model missed by 1 on day 22 and $2/3$ of a unit on day 23. Its MAE is $(1+2/3)/2=5/6$, about **0.83** on screen. Rounding the forecast of 8.67 to 9 before scoring would give a different result.

At the end of week 4, multiply the exact heights of the seven teal bars by 3. You get **3, 2, 5, 3, 5, 1, 4**, summing to 23. Undo the scaling and divide by 7 to get $23/21$. The three results for the week are

- Last week, $17/7\approx2.43$.
- 3 pairs, $23/21\approx1.10$.
- 7 pairs, $9/7\approx1.29$.

Select **3 pairs** and switch to **Test**. On day 29 the actual value is 3, last week’s value is 6 and the adjustment is +2. The adjustment increases absolute error to 5. Weekly absolute errors total 21 and 13, with MAEs of 3 and about 1.86. Locate the crossover.

To check on paper, line up week 4's observations **6, 8, 9, 8, 8, 16, 20** and week 5's **3, 4, 7, 6, 4, 13, 17** from Monday to Sunday. Every day in week 5 falls below its match from the week before.

**Can we keep fitting during the test?** Yes, if updating $b$ as records arrive is part of the agreed procedure. Changing $w$, switching to the median or dropping a slow Monday after seeing the results would use the test week to make decisions. Reserve later days to evaluate any new idea that comes from these results. See [the rolling forecast origin diagrams in Section 5.10](https://otexts.com/fpp3/toolbox.html).

<div class="ai-quiz" role="group" aria-label="What may change during the test?">
  <strong>Sync is immediate. You've observed the value on day 29 and want to predict day 30. What follows the agreed test procedure?</strong>
  <button type="button" data-why="That would freeze the weekly plan, changing the nightly update rule we agreed to evaluate.">Use records only through day 28</button>
  <button type="button" data-correct="true" data-why="Day 29 is available. The original rule takes changes from days 27, 28 and 29, which are 2, 3 and −3.">Update the three pairs using day 29</button>
  <button type="button" data-why="This picks another method based on test performance. Save the idea and evaluate it on later days.">Switch to seven pairs after seeing Monday's larger miss</button>
  <output aria-live="polite"></output>
</div>

## How different can two forecasts for the same week be? { #research }

Keep the three-pair adjustment. One strategy forecasts seven targets from day 28. The other updates daily. Compare the available information for identical target dates.

The horizontal axis shows target days and the vertical axis gives observations. The dashed purple line with squares has all seven points from the first frame. That is the plan set on Sunday. Teal circles mark nightly predictions. Solid orange dots show the actual counts checked afterwards. The small cells below recreate the evening of the nightly prediction. Teal borders mark the three available differences used in the fit. The day with a question mark is still in the future at that point. Press **Day 31** and use the cells to check both lines.

<div data-series="horizon"></div>

### Two forecast origins for day 31

- **Fixed origin**. On day 28 the recent differences are 1, 2, 3 with mean 2. The baseline for day 31 is 9 from day 24. The forecast is 11.
- **Rolling origin**. At day 30 the differences are $3,-3,-4$ with mean $-4/3$. The baseline remains 9. The forecast is about 7.67 and the observed value is 7.

The seven fixed-origin predictions are 8, 10, 11, 10, 10, 18, 22. MAE is $35/7=5$ versus $13/7$ with rolling updates. Only the fixed-origin backtest evaluates a seven-day forecast issued at once.

If our goal is to choose a weekly plan, validation should also forecast seven days at once. Return to the evening of day 21 and freeze either the 3-pair adjustment of +2 or the 7-pair adjustment of $3/7$. Week 4's actual changes were **3, 2, 4, 2, 1, 2, 3**. The two plans give MAEs of $5/7$ and $14/7$. Here the weekly comparison also picks 3 pairs. A single validation week gives little reason to expect that ranking to persist.

### What must leave the window if entries arrive one day late?

Introduce one day of latency from day 29. When forecasting day 31, day 30 has occurred but its observation has not arrived. An ellipsis marks the missing value. See [event and availability times](34.md).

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

On night 30 we see through day 29. The three changes are $2,3,-3$, averaging $2/3$. The forecast must be **9.67**. Replaying the complete sequence as though every entry arrived immediately would give 7.67. The red text shows that misleading calculation. Orange dots are for scoring after the fact. Keep them out of the forecast window until they arrive.

Switch to **Day 32**. The feasible forecast is about 6.67. Ignoring the delay predicts 5, against an actual count of 6. Leakage can even make an individual day's score look worse. Over the full week, the feasible MAE with delayed entries is $16/7$. Ignoring the delay would report $13/7$.

Under constant latency the available records form a prefix. For out-of-order arrivals check each observation in each pair. Distinguish missing observations from true zeros.

### Does using fresh data always win?

Select immediate arrival and a single spike. Set day 29 to 14 and keep the other six observations equal to their fixed-origin predictions. Track when the spike enters the three-pair window, affects forecasts and drops out.

The +8 difference on day 29 enters the windows for days 30, 31, 32 and leaves on day 33. Fixed-origin error is 6 on the first day and zero thereafter. Rolling updates add errors $7/3$, $7/3$, 2. MAE reaches $38/21$, exceeding the fixed-origin $6/7$.

Fast updates helped during the persistent downturn. When the surge lasted only one day, those updates carried its effect into later forecasts. This alternative week tests our explanation. It shares the same history and cannot count as another independent sample.

<div class="ai-quiz" role="group" aria-label="Which entries were actually visible?">
  <strong>New entries take one day to arrive. On night 30 you want to forecast day 31. Which three weekly changes should you average and add to day 24's 9?</strong>
  <button type="button" data-why="The day 30 entry only syncs on night 31. It is still unavailable.">Days 28, 29 and 30</button>
  <button type="button" data-why="Those three pairs work for the plan submitted on night 28. By night 30 the day 29 entry has arrived.">Days 26, 27 and 28</button>
  <button type="button" data-correct="true" data-why="Day 29 syncs just before the forecast on night 30. The changes are 2, 3 and −3, giving about 9.67.">Days 27, 28 and 29</button>
  <output aria-live="polite"></output>
</div>

### Reproduce all five weeks with exact fractions

The Python code uses only the standard library. A `None` in position 0 keeps the indices aligned with the observation dates. The `predict` function receives only the visible portion of the sequence. The scoring function retrieves the target after forecasting. Setting `w=0` copies the same day last week. Assertions reject insufficient history and targets eight or more days beyond the last visible entry.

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

The first line gives validation MAE for last week, 3 pairs and 7 pairs. The next two lines give the seasonal baseline, fixed plan, nightly forecast with immediate sync and nightly forecast with delayed sync. The test line for the original sequence should read `test 3 5 13/7 16/7`.

Try one more check. Copy `pages` and add 9 to day 30. All seven forecasts issued on day 28 must remain unchanged. With immediate sync the predictions for days 31 through 33 should each rise by 3. With one day's delay the effect shifts to days 32 through 34. Check the **predictions** here. Changing the actual count on day 30 naturally changes that day's error. If the effect appears too early, check the slice boundaries and sync times.

### Read a results table by checking the comparison first

Repeating day 28's **20** seven times gives a total absolute error of 86 in week 5. Check with `sum(abs(20 - y) for y in pages[29:])`. The fixed plan's total of 35 reduces error by about **59.3%** against that rule. But the seasonal baseline totals 21. Against that baseline the fixed plan makes about **66.7%** more error. Both claims about the same model are correct.

[Zeng et al., *Are Transformers Effective for Time Series Forecasting?*, p. 4](https://arxiv.org/pdf/2205.13504#page=4) describe linear forecasters and their variants. DLinear uses a moving average to separate trend from the remainder, maps each part through a linear layer and adds the results. Our model fits a single adjustment. [Tables 1 and 2 on p. 5](https://arxiv.org/pdf/2205.13504#page=5) provide a comparison we can check directly.

Find the 96-step row for Electricity. Hourly observations make 96 steps four days. Read only the **MAE** columns. DLinear scores 0.237, FEDformer 0.308 and Repeat 0.946. The caption says that Repeat copies the final historical value. From the printed numbers, the relative reduction $1-0.237/0.946$ is about 74.9%. Change the comparison to $1-0.237/0.308$ and it becomes about 23.1%. The table's IMP. column uses **MSE**, so it cannot verify those two MAE percentages.

How much of that gap could a weekly cycle explain? Add a comparison on the same series, forecast origins and 96 target hours. For each hour use the known value from 168 hours earlier. Match preprocessing, units and aggregation, then compare errors with the original model at each horizon. The table does not show this weekly baseline, so that row alone cannot tell us who would win.

Compare paired errors separately by horizon across multiple origins. Consecutive seven-day forecasts share six target days, so the errors cannot be treated as independent. See [conformal prediction](../TOPICS/conformal.md) for intervals.
