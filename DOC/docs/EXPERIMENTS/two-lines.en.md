# Linear regression and loss functions

The same residuals $r_i=y_i-\hat y_i$ can rank models differently. Absolute loss grows linearly with distance. Squared loss amplifies large errors.

$$
\ell_1(r)=\lvert r\rvert,\quad\ell_2(r)=r^2
$$

Compare $\hat y=2x$ and $\hat y=x+2$. Move only the fifth observation and watch how the two losses rank the lines.

<div data-ai-demo="lines" data-autoplay="true"></div>

## From residuals to loss

Pause at **11**. The fifth observation sits 1 unit from the solid line and 4 from the dashed line. In absolute error, the second mistake costs four times as much. Squaring makes it sixteen times as costly. Average the costs over the sample to get the two metrics.

$$
\begin{aligned}
\mathrm{MAE}&=\frac1n\sum_i |y_i-\hat y_i|,\\[3pt]
\mathrm{MSE}&=\frac1n\sum_i (y_i-\hat y_i)^2.
\end{aligned}
$$

Here $y_i$ is the observed time and $\hat y_i$ the prediction. If one estimate is two minutes early and another two minutes late, their signed errors cancel. Mean absolute error counts two minutes for each mistake. Mean squared error counts four squared minutes for each.

## When the model ranking reverses

Choose **7**. The dashed line now hits this point exactly. But the other five points contribute a total squared error of 4 for the solid line and 20 for the dashed line. Let the fifth observation be $t$.

$$
\begin{aligned}
6\,\mathrm{MSE}_{s}&=4+(t-10)^2,\\
6\,\mathrm{MSE}_{d}&=20+(t-7)^2.
\end{aligned}
$$

Subtract the dashed total from the solid one. The two $t^2$ terms cancel.

$$
\begin{aligned}
&6(\mathrm{MSE}_{s}-\mathrm{MSE}_{d})\\
&=4-20+(100-49)\\
&\quad{}+(-20+14)t\\
&=35-6t.
\end{aligned}
$$

Below $35/6\approx5.83$ the dashed line has lower MSE. Choose **5**. Its MSE is 4, versus about 4.83 for the solid line. MAE still favors the solid line, 1.50 versus 1.67. Compare the two lines within each metric.

<div class="ai-quiz" role="group" aria-label="Check your understanding">
  <strong>If we lower the fifth observation to 0, can the dashed line win on MAE?</strong>
  <button type="button" data-why="Check the other five points. The dashed line trails by 4 in total absolute error.">Yes</button>
  <button type="button" data-why="The predictions differ by 3, so this point can recover at most 3 of the deficit of 4." data-correct="true">No</button>
  <output aria-live="polite"></output>
</div>

## Least-squares fitting

Keep the same six observations. The teal dashed line stays at $2x$. The purple line refits slope $w$ and intercept $b$ each frame. Move the fifth point from 11 to 5 and watch the other orange residuals change too.

<div data-ai-demo="b07" data-autoplay="true"></div>

The teal point is the mean position of the six observations. Its horizontal coordinate stays at 3.5. Let $r_i=y_i-wx_i-b$. Increasing the intercept reduces each residual by the same amount. The derivative of the sum of squares with respect to the intercept is $-2\sum_i r_i$.

At a fixed slope, shift the line vertically until signed residuals sum to zero. This gives $b=\bar y-w\bar x$, so the line passes through the centroid. Define $u_i=x_i-\bar x$ and $v_i=y_i-\bar y$. Substitute the intercept to obtain residuals $v_i-wu_i$. The slope derivative of the sum of squares is $-2\sum_i u_i(v_i-wu_i)$. Set it to zero and rearrange.

$$
w=\frac{\sum_i (x_i-\bar x)(y_i-\bar y)}{\sum_i (x_i-\bar x)^2}.
$$

For inputs 1 through 6 the denominator is 17.5. Lowering the fifth point by 1 reduces the numerator by $5-3.5=1.5$ and the slope by $1.5/17.5$. Identical inputs would give a zero denominator and no unique slope.

<div class="ai-quiz" role="group" aria-label="Move the whole line">
  <strong>Add 3 to all six observed heights. Fit least squares again with an intercept at the same horizontal coordinates. What changes?</strong>
  <button type="button" data-why="The slope reflects differences in height across positions. Every pair of points still has its original height difference.">Slope rises by 3</button>
  <button type="button" data-why="On the original line each residual would grow by 3. Their sum would no longer be zero.">Both parameters stay fixed</button>
  <button type="button" data-correct="true" data-why="Each height and its mean increase by 3. The centered values stay fixed. Raising the line by 3 restores every residual.">Same slope, intercept up by 3</button>
  <output aria-live="polite"></output>
</div>

[Least squares regression](https://d2l.ai/chapter_linear-regression/linear-regression.html)

## Iterative gradient updates { #algorithm-07 }

Fix observation five at 11 minutes and start with a horizontal line. Watch the orange residuals on the left and the total effect on the right. Compare updates 1 and 6.

<div data-ai-demo="b07b" data-autoplay="true"></div>

Every line passes through $(3.5,43/6)$. Choose a slope $w$ and the intercept becomes $43/6-3.5w$. The flat line overestimates short walks and underestimates long ones. Turning it upward helps both ends.

Each position on the right represents a line. The horizontal axis gives its slope, the vertical axis the mean of six squared residuals. Subtract 0.1 times the derivative of this curve from the current slope. The first update takes the slope from 0 to about 1.117. The last two points nearly touch. **The updates shrink as the curve flattens.** [Derive the rule in the next lesson](../MACHINE_LEARNING/descent.md).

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

## Mean and median as constant predictors

Take targets 0, 0 and 9. The sum of squares is $2c^2+(9-c)^2$, with derivative $6c-18$. The derivative switches from negative to positive at the mean, 3.

For $0\le c\le9$ the absolute errors sum to $9+c$. Each step right increases both distances to zero and decreases only the distance to 9. A step left from zero increases all three distances. The median, 0, minimizes MAE. Replace 9 with 90 and the mean moves to 30 while the median stays at 0.

### From noise distributions to robust estimates { #robust }

Keep $0,0,9$. Purple shows summed loss. Teal marks the minimum and orange the current prediction $\mu$. Bars give the individual derivatives with respect to $\mu$, with negatives extending left.

<div data-ai-demo="influence" data-autoplay="true"></div>

Fix $\mu=0.5$. Use $r=\mu-y$ here to differentiate directly with respect to the prediction. Under $r^2/2$, the derivatives $0.5,0.5,-8.5$ have a negative sum, so descent increases the prediction. Huber loss keeps the quadratic for $|r|\le1$ and extends its tangent lines beyond those limits.

$$
\begin{aligned}
\ell'(r)&=\max(-1,\min(1,r))\\
L'(0.5)&=0.5+0.5-1=0
\end{aligned}
$$

The estimates are mean 3, median 0 and Huber solution 0.5. At the absolute-value kink the plot selects subgradient 0. Optimality requires zero to belong to the total subgradient set. One selected value can mislead.

**The probability connection.** Assume independent observations with a shared location and write noise density as $p(r)\propto e^{-\ell(r)}$. At fixed scale minimizing summed loss maximizes [likelihood](../PRINCIPLES/likelihood.md). Squared loss implies Gaussian noise and absolute loss implies Laplace noise. Huber combines a Gaussian core with exponential tails. Capping the slope limits the effect of extreme responses. High-leverage inputs can still amplify weight gradients.

[How does a learning rate affect fitting? →](../MACHINE_LEARNING/descent.md) · [Regression metrics](https://scikit-learn.org/stable/modules/model_evaluation.html)

**Deep dive**　[Keep the line fixed. How do fresh errors give us a prediction interval?](../TOPICS/conformal.md)

## Is an error of about a minute good? { #r2 }

[Return to the first plot](#figure-lines) and set the fifth point to 11. The line $2x$ makes five errors of magnitude 1 and one zero. Its sum of squared errors is 5, so root mean square error is $\mathrm{RMSE}=\sqrt{5/6}\approx0.913$ minutes. The square root restores minutes. Even this could be poor for almost constant times.

The **coefficient of determination** $R^2$ compares with the mean of the observations being evaluated. Here the mean is $43/6$ and the total sum of squares is $377-43^2/6=413/6$.

$$
\begin{aligned}
R^2&=1-\frac{\sum_i(y_i-\hat y_i)^2}{\sum_i(y_i-\bar y)^2}\\
&=1-\frac{5}{413/6}\approx0.927.
\end{aligned}
$$

This reduces squared error by about 92.7% relative to that constant reference. On new data the model can do worse and score below zero. Constant targets give a zero denominator. A test mean may define a metric, but a deployable constant predictor must learn its value from training data.

**Add another feature.** Stack rows $(1,x_1,x_2)$ of a constant, block count and crossing count into $X$. The constant supplies the intercept. Setting the derivative along each column to zero yields the normal equations $X^\top Xw=X^\top y$. If there are always two crossings per block, adding 2 to the first slope and subtracting 1 from the second leaves every prediction unchanged. This perfect collinearity makes the least-squares solution nonunique. Explore the missing direction with [SVD](../BASICS/svd.md) or constrain the weights with [ridge regression](../BASICS/12.md).

**Further study**　[Why can the same bend help one regression and hurt another?](../MACHINE_LEARNING/residuals.md)

<div class="ml-next" markdown>

How can the current loss and its slope guide us toward a minimum?

[Regression and classification](../ROUTES/ml.md#core-3) [Gradient descent :material-arrow-right:](../MACHINE_LEARNING/descent.md)

</div>
