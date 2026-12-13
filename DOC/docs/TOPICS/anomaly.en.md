# Temperature and current are both in range. Why is this still an anomaly?

A motor carries two sensors, one for temperature and one for current. A heavier load draws more current and runs hotter, so the two readings usually rise and fall together. The most common alarm rule sets limits on each reading separately, such as the mean plus or minus 3 standard deviations. That rule misses a kind of fault where each reading looks normal on its own but the combination makes no sense.

First we compare the two rules, then derive the Mahalanobis distance and how to set its threshold, and finally look at high-dimensional data and time series.

## Each reading is normal, the combination is not { #intuition }

The left panel shows 150 readings from normal operation, with temperature across and current up. Their correlation is about 0.91. Three squares are added: A is hot with low current, B is hot with high current, and C is cool with high current. Points inside the violet region count as normal and orange means an alarm. Drag the threshold $k$, then switch rules.

<div data-ai-demo="b18c" data-autoplay="true"></div>

The “each axis ±kσ” region is a box. At $k=3$ it catches only B, because each reading of A and C is within 1.5 standard deviations of its mean. The “Mahalanobis” region is an ellipse stretched along the diagonal. At $k=3$ it catches all three, with just 1 false alarm among the 150 normal points.

The right panel shows the same data after whitening: the correlation between the readings is removed and each direction is rescaled to a standard deviation of 1. The ellipse becomes a circle, and A and C land far outside it.

<div class="ai-quiz" role="group" aria-label="Why A is an anomaly">
  <strong>Temperature and current of A are each only about 1.4σ from their means. Why does the Mahalanobis rule still flag it?</strong>
  <button type="button" data-correct="true" data-why="The readings are strongly correlated, so high temperature usually comes with high current. A is hot with low current and lies along the narrowest direction of the data, at a Mahalanobis distance of about 6.8.">It breaks the correlation between the two readings</button>
  <button type="button" data-why="The Mahalanobis distance is standardized by the covariance, so units do not affect it.">Temperature has larger units than current</button>
  <button type="button" data-why="The box and the ellipse use the same mean and covariance. They differ only in whether the relation between readings counts.">The mean was estimated incorrectly</button>
  <output aria-live="polite"></output>
</div>

## Where does the Mahalanobis distance come from, and how is the threshold set? { #derive }

Let normal data have mean $\mu$ and covariance matrix $\Sigma$. The **Mahalanobis distance** is

$$
d(x)=\sqrt{(x-\mu)^\top\Sigma^{-1}(x-\mu)}.
$$

Factor $\Sigma$ as $LL^\top$ (the Cholesky decomposition) and let $u=L^{-1}(x-\mu)$. Then $d(x)=\lVert u\rVert$. The components of $u$ are uncorrelated with variance 1, which is the whitening on the right. The Mahalanobis distance is simply the ordinary distance to the origin after whitening.

With two readings, write the standardized readings as $z_1,z_2$ and their correlation as $\rho$. The formula becomes

$$
d^2=\frac{z_1^2-2\rho z_1z_2+z_2^2}{1-\rho^2}.
$$

For A, $z=(1.40,-1.45)$ and $\rho=0.91$. The cross term $-2\rho z_1z_2$ is positive, about 3.7, so the numerator totals about 7.8. The denominator is only 0.17, giving $d^2\approx45$ and $d\approx6.7$. B has the larger $z=(3.21,3.02)$, but both components share a sign, so the cross term cancels most of the numerator and $d$ is only 3.22.

For a fresh observation from a bivariate normal with known mean and positive definite covariance, $d^2$ follows a chi-squared distribution with 2 degrees of freedom, whose tail is exactly exponential:

$$
P(d>k)=e^{-k^2/2}.
$$

At $k=3$ the false-alarm rate is about $e^{-4.5}\approx1.1\%$, so about 1.7 false alarms are expected among 150 points. The figure shows 1. With estimated parameters this is approximate. Check it on independent normal data. For an acceptable false-alarm rate $\alpha$, take $k=\sqrt{-2\ln\alpha}$. In higher dimensions, use the chi-squared quantile with $p$ degrees of freedom instead.

Estimate $\mu$ and $\Sigma$ from data known to be normal. If faults slip into the training data, they inflate $\Sigma$, the ellipse grows, and similar faults end up hidden. When the data are not clean, use a robust estimate such as the minimum covariance determinant (MCD).

<div class="ai-quiz" role="group" aria-label="Threshold from a false-alarm rate">
  <strong>For bivariate normal data you want a false-alarm rate of e⁻⁸ ≈ 0.034%. What should k be?</strong>
  <button type="button" data-why="e^(−k²/2) = e⁻⁸ gives k²/2 = 8, not k² = 8.">About 2.8</button>
  <button type="button" data-correct="true" data-why="k²/2 = 8, so k² = 16 and k = 4.">4</button>
  <button type="button" data-why="At k = 8 the false-alarm rate is e⁻³², far below the target.">8</button>
  <output aria-live="polite"></output>
</div>

### Same marginal magnitudes, different alarms { #verify }

The last line inverts a 1% false-alarm probability under the ideal model.

```python
from math import sqrt, log

for rho in (0, 0.91):
    for a, b in [(1.4, -1.45), (1.4, 1.45)]:
        d = sqrt((a*a - 2*rho*a*b + b*b)/(1-rho*rho))
        print(rho, b, round(d, 3), d > 3)
print(round(sqrt(-2*log(0.01)), 3))
```

## More dimensions, and data that change over time { #research }

**High-dimensional data.** With $p$ readings the covariance matrix has $p(p+1)/2$ parameters, which are hard to estimate from few samples and unstable to invert. A common approach is to run [principal component analysis](../BASICS/18.md) first, compute the Mahalanobis distance within the leading components, and add the **reconstruction error**, the distance from a point to the principal subspace. An autoencoder replaces that flat subspace with a curved surface and uses its reconstruction error as the anomaly score. [Isolation forests](https://doi.org/10.1109/ICDM.2008.17) take another angle: split the data at random, and anomalies tend to be isolated after very few cuts.

**Time series.** Sensor readings are correlated over time. A better approach predicts the next reading and measures how far the actual value strays from the prediction. The innovation $z-\hat x^-$ of a [Kalman filter](kalman.md#research) is exactly such a residual and should normally stay within $\pm2\sqrt{P^-+r}$.

**Drift and evaluation.** Sensors age, and their readings may slowly shift as a whole. An exponentially weighted average can update $\mu$ and $\Sigma$ gradually, but updates should pause during alarms so real faults are not learned as normal. Fault labels are usually scarce, so thresholds are often set by an alarm budget, such as at most one alarm per device per day, followed by checking how many of the top alarms are real. See [the scikit-learn guide to outlier detection](https://scikit-learn.org/stable/modules/outlier_detection.html) for more methods.

<div class="ai-quiz" role="group" aria-label="Sensor drift">
  <strong>A sensor ages and its readings slowly drift upward, but μ and Σ still come from factory data. What happens?</strong>
  <button type="button" data-correct="true" data-why="The whole cloud moves away from the fixed center, so more and more normal readings cross the threshold.">False alarms keep increasing</button>
  <button type="button" data-why="Drift moves the data away from the old center, so the first effect is a flood of false alarms.">False alarms keep decreasing</button>
  <button type="button" data-why="The Mahalanobis distance is centered on μ. An outdated μ makes distances systematically too large.">Nothing changes</button>
  <output aria-live="polite"></output>
</div>

[Principal component analysis](../BASICS/18.md) · [Kalman filter](kalman.md) · [Calibration](../BASICS/calibration.md)
