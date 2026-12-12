# Comparing two lines

Move only the fifth observation in orange. Keep the lines and five other observations fixed. **Where do two error metrics prefer different lines?** The solid line predicts 10 and the dashed line predicts 7. Short vertical segments show the residual distances.

<div data-ai-demo="lines" data-autoplay="true"></div>

## What does each error cost?

Pause at **11**. The fifth observation sits 1 unit from the solid line and 4 from the dashed line. In absolute error, the second mistake costs four times as much. Squaring makes it sixteen times as costly. Average the costs over the sample to get the two metrics.

$$
\mathrm{MAE}=\frac1n\sum_i |y_i-\hat y_i|,\qquad
\mathrm{MSE}=\frac1n\sum_i (y_i-\hat y_i)^2
$$

## Find the reversal

Choose **7**. The dashed line now hits this point exactly. But the other five points contribute a total squared error of 4 for the solid line and 20 for the dashed line. Let the fifth observation be $t$.

$$
6(\mathrm{MSE}_{s}-\mathrm{MSE}_{d})=4+(t-10)^2-20-(t-7)^2=35-6t
$$

Below $35/6\approx5.83$ the dashed line has lower MSE. Choose **5**. Its MSE is 4, versus about 4.83 for the solid line. MAE still favors the solid line, 1.50 versus 1.67. Compare the two lines within each metric.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>If we lower the fifth observation to 0, can the dashed line win on MAE?</strong>
  <button type="button" data-why="Check the other five points. The dashed line trails by 4 in total absolute error.">Yes</button>
  <button type="button" data-why="The predictions differ by 3, so this point can recover at most 3 of the deficit of 4." data-correct="true">No</button>
  <output aria-live="polite"></output>
</div>

## Let the model fit its own line

Keep the same six observations. The teal dashed line stays at $2x$. The purple line refits slope $w$ and intercept $b$ each frame. Move the fifth point from 11 to 5 and watch the other orange residuals change too.

<div data-ai-demo="b07" data-autoplay="true"></div>

At a fixed slope, shift the line vertically until signed residuals sum to zero. This gives $b=\bar y-w\bar x$, so the line passes through the centroid. Substitute the intercept into the sum of squares, differentiate with respect to the slope and set the result to zero.

$$
w=\frac{\sum_i (x_i-\bar x)(y_i-\bar y)}{\sum_i (x_i-\bar x)^2}.
$$

For inputs 1 through 6 the denominator is 17.5. Lowering the fifth point by 1 reduces the numerator by $5-3.5=1.5$ and the slope by $1.5/17.5$. Identical inputs would give a zero denominator and no unique slope.

[Least squares regression](https://d2l.ai/chapter_linear-regression/linear-regression.html)

## Run the experiment

```python
x = [1, 2, 3, 4, 5, 6]
for fifth in [11, 7, 5]:
    y = [2, 5, 5, 9, fifth, 11]
    for slope, intercept in [(2, 0), (1, 2)]:
        predictions = [slope * value + intercept for value in x]
        d = [p - t for p, t in zip(predictions, y)]
        mse = sum(e**2 for e in d) / len(d)
        mae = sum(abs(e) for e in d) / len(d)
        print(f"y5={fifth}, slope={slope}, MSE = {mse:.2f}, MAE = {mae:.2f}")
```

At `y5=11` the MSEs are 0.83 and 6.00. These are fixed candidates. If we refit each model, an outlier can also change the intercept and slope.

Check the second diagram with the same observations. Change `fifth` from 11 to 5 and verify the slope difference.

```python
from statistics import mean

x = [1, 2, 3, 4, 5, 6]
fifth = 11
y = [2, 5, 5, 9, fifth, 11]
dx = [v - mean(x) for v in x]
w = sum(d*(v - mean(y)) for d, v in zip(dx, y)) / sum(d*d for d in dx)
b = mean(y) - w*mean(x)
print(round(w, 3), round(b, 3))
```

## One-minute interview practice

What if the model can choose only a constant prediction?

??? question "Explain it first, then check"
    Take targets 0, 0 and 9. The sum of squares is $2c^2+(9-c)^2$, with derivative $6c-18$. The minimum is at the mean, 3. For $0\le c\le 9$ the absolute errors sum to $9+c$. Moving left of zero also increases their sum, so the median, 0, minimizes MAE. Replace 9 with 90 and predict which optimum moves.

[Next experiment · How does a learning rate affect fitting? →](../MACHINE_LEARNING/descent.md) · [Regression metrics](https://scikit-learn.org/stable/modules/model_evaluation.html)
